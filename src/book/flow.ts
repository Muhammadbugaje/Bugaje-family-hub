import { svg, type Canvas } from '../lib/canvas'
import { indexPeople } from '../lib/family'
import { compose, css, empty, esc, mirror, over, pages0, say1, words, type Block } from './compose'
import { SIZES, type Book, type Data, type Sec } from './types'
/* Breaks the blocks into real pages by measuring them in the book's own type, a line at a time. */
export interface Page { key: string; sec: string; i: number; /** The number printed on it. Covers have none. */ n: number; html: string; label: string; cover?: 'front' | 'back' }
interface Raw { html: string; mark?: string; op: boolean }
let host: HTMLDivElement | undefined
const bench = (style: string) => { if (!host) { host = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none;contain:layout style'; document.body.append(host) } host.innerHTML = `<style>${style}</style><div class="bk"></div>`; return host.lastElementChild as HTMLDivElement }
/** The place in the text where a new line begins that no longer fits above `y`. */
function lineAt(el: Element, y: number): [Text, number] | null {
  const nodes: [Text, number][] = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n = 0; while (w.nextNode()) { const t = w.currentNode as Text; nodes.push([t, n]); n += t.length } const r = document.createRange()
  const at = (i: number): [Text, number] => { let a = 0, b = nodes.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (nodes[m][1] <= i) a = m; else b = m - 1 } return [nodes[a][0], i - nodes[a][1]] }
  const low = (i: number) => { for (let j = i; j < Math.min(n, i + 6); j++) { const [t, o] = at(j); r.setStart(t, o); r.setEnd(t, Math.min(t.length, o + 1)); const q = r.getClientRects(); if (q.length && q[q.length - 1].width) return q[q.length - 1].bottom } return Infinity }
  let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (low(m) > y + 0.5) b = m; else a = m + 1 } return a > 0 && a < n ? at(a) : null
}
const part = (el: HTMLElement, from: [Text, number] | null, to: [Text, number] | null) => { const r = document.createRange(); r.selectNodeContents(el); if (from) r.setStart(...from); if (to) r.setEnd(...to); const c = el.cloneNode(false) as HTMLElement; c.append(r.cloneContents()); if (from) c.classList.add('cont'); if (to) c.classList.add('cut'); return c.outerHTML }
function flow(blocks: Block[], box: { w: number; h: number }, cols: number, style: string): Raw[] {
  const gap = 26, cw = (box.w - gap * (cols - 1)) / cols, out: Raw[] = []; const groups: Block[][] = []; for (const b of blocks) { if (b.brk || !groups.length) groups.push([]); groups[groups.length - 1].push(b) }
  for (const g of groups) {
    const nLead = cols > 1 ? g.findIndex((b) => !b.full) : 0, lead = nLead > 0 ? g.slice(0, nLead) : nLead < 0 ? g : [], rest = nLead < 0 ? [] : g.slice(lead.length); let leadH = 0, leadHtml = ''
    /* While measuring, pictures are not fetched: their room is known already. */ const still = (h: string) => h.replace(/<img src=/g, '<img data-s='), back2 = (h: string) => h.replace(/<img data-s=/g, '<img src=')
    if (lead.length) { const k = bench(style); k.style.width = box.w + 'px'; k.innerHTML = still(`<div class="blead">${lead.map((b) => b.h).join('')}</div>`); leadH = k.getBoundingClientRect().height + 14; leadHtml = `<div class="blead" style="margin-bottom:14px">${lead.map((b) => b.h).join('')}</div>` }
    const m = bench(style); m.style.width = cw + 'px'; m.innerHTML = `<div class="col" style="width:${cw}px">${rest.map((b) => still(b.h)).join('')}</div>`; const els = [...(m.firstElementChild as HTMLElement).children] as HTMLElement[]; const R = els.map((e) => { const q = e.getBoundingClientRect(); return [q.top, q.bottom] }); const lh = parseFloat(getComputedStyle(m).lineHeight)
    const colsOut: { html: string[]; idx: number[] }[] = []; let cur: string[] = [], idx: number[] = [], i = 0, from: [Text, number] | null = null, y0 = 0, used = 0; const H = () => box.h - (colsOut.length < cols ? leadH : 0)
    const close = () => { colsOut.push({ html: cur, idx }); cur = []; idx = [] }
    while (i < els.length) {
      const top = from ? used : R[i][0], bot = R[i][1]; if (!cur.length) y0 = top
      if (bot - y0 <= H() + 0.6) { cur.push(from ? part(els[i], from, null) : els[i].outerHTML); idx.push(i); from = null; i++; continue }
      if (rest[i].split) { const l2 = parseFloat(getComputedStyle(els[i]).lineHeight) || lh; let fit = Math.floor((H() - (top - y0) + 0.6) / l2); const left = Math.round((bot - top) / l2); if (left - fit < 2) fit = left - 2; if (fit >= 2) { const yc = top + fit * l2, at = lineAt(els[i], yc); if (at) { cur.push(part(els[i], from, at)); idx.push(i); from = at; used = yc; close(); continue } } }
      if (!cur.length) { cur.push(from ? part(els[i], from, null) : els[i].outerHTML); idx.push(i); from = null; i++; close(); continue }
      /* A heading never stands alone at the foot of a page. */
      let back = 0; if (!from) while (back < cur.length - 1 && rest[idx[idx.length - 1 - back]].keep) back++; if (back) { cur.splice(-back); idx.splice(-back); i -= back } close()
    }
    if (cur.length || !colsOut.length) close()
    for (let c = 0; c < colsOut.length; c += cols) { const set = colsOut.slice(c, c + cols), first = c === 0; let mark: string | undefined = first ? lead.find((b) => b.mark !== undefined)?.mark : undefined; for (const x of set) for (const q of x.idx) if (rest[q].mark !== undefined && (mark === undefined || rest[q].op)) mark = rest[q].mark
      let end: string | undefined; for (const x of set) for (const q of x.idx) if (rest[q].mark !== undefined) end = rest[q].mark; out.push({ html: `${first ? leadHtml : ''}${cols > 1 ? `<div class="bcols" style="gap:${gap}px">` : ''}${set.map((x) => `<div class="col" style="width:${cw}px">${back2(x.html.join(''))}</div>`).join('')}${cols > 1 ? '</div>' : ''}`, mark: mark ?? end, op: first && !!g[0]?.op }) }
  }
  return out
}
/* Sections that did not change are not measured again. */
let kept = new Map<string, { raws: Raw[]; subs: string[] }>()
export interface Laid { pages: Page[]; css: string; W: number; H: number; names: number }
export async function readyType(b: Book) { if (!document.getElementById('bookfonts')) { const l = document.createElement('link'); l.id = 'bookfonts'; l.rel = 'stylesheet'; l.href = '/fonts/book/book.css'; const done = new Promise((ok) => { l.onload = ok; l.onerror = ok }); document.head.append(l); await done } const { FONTS } = await import('../lib/canvas'); await Promise.all([b.look.body, b.look.head].flatMap((f) => ['', 'bold ', 'italic '].map((s) => document.fonts.load(`${s}16px ${FONTS[f][1].split(',')[0]}`, 'aɓɗƙƴ’').catch(() => [])))) }
export function layout(b: Book, d: Data, stamp: string, pic: (s: string) => string): Laid {
  const { W, H, w, h, t, i: inner, o: outer } = pages0(b), style = css(b.look), lh = (b.look.pt * 4 * b.look.line) / 3, ix = indexPeople(d.people), secs = b.secs.filter((s) => !s.off && !empty(s, d)); const L = words(b); const fresh: typeof kept = new Map()
  const make = (s: Sec, toc: { t: string; sub?: boolean; n: number }[], where: Map<string, number[]>, extra = '') => { const key = JSON.stringify([s, b.look, b.lang, b.young, s.kind === 'title' ? [b.title, b.line, b.by] : 0, stamp, extra]); let x = kept.get(key) ?? fresh.get(key); if (!x) { const c = compose(s, b, d, ix, { w, h, lh }, toc, where, pic); x = { raws: s.kind === 'page' ? [{ html: '', op: true }] : flow(c.blocks, { w, h }, s.cols ?? 1, style), subs: c.subs } } fresh.set(key, x); return x }
  /* First everything but the contents and the index, then those two with guessed numbers to learn how long they are, and at last with the true ones. */
  const tocOf = (starts: Map<string, number>) => secs.filter((s) => !['title', 'contents', 'blank', 'page'].includes(s.kind) || (s.kind === 'page' && false)).flatMap((s) => { const n = starts.get(s.id) ?? 0; const head = { t: say1(b, s), n }; return s.kind === 'story' ? [head, ...(s.chapters ?? d.story.map((c) => c.id)).map((id, i) => { const c = d.story.find((x) => x.id === id), e = s.edits?.[id]; return { t: c ? say1(b, e ?? c) : '', sub: true, n: starts.get(`${s.id}:${i}`) ?? 0 } }).filter((x) => x.t)] : [head] })
  const place = (got: Map<string, { raws: Raw[] }>) => { const starts = new Map<string, number>(), where = new Map<string, number[]>(); let n = 0; const order: { s: Sec; r?: Raw; i: number; n: number }[] = []; for (const s of secs) { const raws = got.get(s.id)!.raws; if (s.right && n % 2 === 1) { n++; order.push({ s, i: -1, n }) } starts.set(s.id, n + 1); let ch = 0; raws.forEach((r, i) => { n++; order.push({ s, r, i, n }); if (s.kind === 'story' && r.op) starts.set(`${s.id}:${ch++}`, n); if (s.kind !== 'index') for (const m of r.html.matchAll(/data-n="([^"]+)"/g)) { const a = where.get(m[1]); if (!a) where.set(m[1], [n]); else if (a[a.length - 1] !== n) a.push(n) } }) } return { starts, where, order } }
  const got = new Map(secs.map((s) => [s.id, make(s, s.kind === 'contents' ? tocOf(new Map()) : [], new Map())])); let p = place(got)
  for (let k = 0; k < 3; k++) { const sig = JSON.stringify([[...p.starts], [...p.where]]); for (const s of secs) if (s.kind === 'contents' || s.kind === 'index') got.set(s.id, make(s, tocOf(p.starts), p.where, sig)); p = place(got); if (JSON.stringify([[...p.starts], [...p.where]]) === sig) break }
  kept = fresh
  const E = b.edge ? 11 : 0, PW = W + E * 2, PH = H + E * 2, vals = (n: string, chapter = '') => ({ page: n, chapter, title: say1(b, b.title), line: say1(b, b.line), by: say1(b, b.by), year: String(new Date().getFullYear()) }); const art = (c: Canvas, v: Record<string, string>) => svg(c, v, 'preserveAspectRatio="none"'); const wrap = (bg: string, html: string, ov: string, left: number) => `<div class="bp" style="width:${PW}px;height:${PH}px;background:${esc(b.look.paper)}"><div class="bg">${bg}</div>${html ? `<div class="bk" style="left:${left + E}px;top:${t + E}px;width:${w}px;height:${h}px">${html}</div>` : ''}${ov ? `<div class="ov">${ov}</div>` : ''}</div>`
  const mir = mirror(b.page); let mark = ''; const pages: Page[] = [{ key: 'front', sec: 'front', i: 0, n: 0, html: wrap(art(b.cover, vals('')), '', '', 0), label: '', cover: 'front' }]
  for (const q of p.order) { const key = `${q.s.id}:${q.i}`, right = q.n % 2 === 1, free = q.s.kind === 'page'; if (q.r?.mark !== undefined) mark = q.r.mark; const c0 = right ? b.page : mir, bare = q.i < 0 || ['title', 'part', 'blank'].includes(q.s.kind), c = bare ? { ...c0, layers: c0.layers.filter((l) => !/\{page\}|\{chapter\}|\{title\}/.test(l.text ?? '') && !(q.i < 0 && l.skip)) } : q.r?.op ? { ...c0, layers: c0.layers.filter((l) => !l.skip) } : c0
    pages.push({ key, sec: q.s.id, i: q.i, n: q.n, label: L(q.s.en, q.s.ha, true), html: wrap(free && q.s.canvas ? art(q.s.canvas, vals(String(q.n), mark)) : art(c, vals(String(q.n), mark)), free ? '' : q.r?.html ?? '', over(W, H, b.over[key] ?? []), right ? inner : outer) }) }
  if (p.order.length % 2) pages.push({ key: 'end', sec: '', i: -1, n: p.order.length + 1, html: wrap(art({ ...mir, layers: [] }, {}), '', '', 0), label: '' })
  pages.push({ key: 'back', sec: 'back', i: 0, n: 0, html: wrap(art(b.back, vals('')), '', '', 0), label: '', cover: 'back' })
  return { pages, css: style, W: PW, H: PH, names: p.where.size }
}
/** Opens the printer with every page at its true size. It can also be saved there as a PDF, with words that can be searched. */
export async function print(x: Laid, b: Book, html: (s: string) => Promise<string>) {
  const size = b.edge ? SIZES[b.look.size][4].split(' ').map((m) => `${parseFloat(m) + 6}mm`).join(' ') : SIZES[b.look.size][4]; const body = await html(x.pages.map((p) => p.html).join('')); const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:-30000px;top:0;width:${x.W}px;height:${x.H}px;border:0;visibility:hidden`; document.body.append(f); const d = f.contentDocument!; d.title = say1(b, b.title)
  const sheet = d.createElement('link'); sheet.rel = 'stylesheet'; sheet.href = '/fonts/book/book.css'; const got = new Promise((ok) => { sheet.onload = ok; sheet.onerror = ok }); d.head.append(sheet); const st = d.createElement('style'); st.textContent = `@page{size:${size};margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0}.bp{break-after:page;break-inside:avoid}.bp:last-child{break-after:auto}${x.css}`; d.head.append(st); await got; d.body.innerHTML = body; d.documentElement.lang = b.lang === 'ha' ? 'ha' : 'en'
  await Promise.race([Promise.all([...d.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = ok; i.onerror = ok })))), new Promise((ok) => setTimeout(ok, 45000))]); await d.fonts.ready; const old = document.title; document.title = say1(b, b.title); f.contentWindow!.focus(); f.contentWindow!.print(); setTimeout(() => { document.title = old }, 1500); setTimeout(() => f.remove(), 120000)
}
