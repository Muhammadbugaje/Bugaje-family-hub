import { brief, type Index, type Person } from '../lib/family'
/* The whole family as one round tree. The Magaji is at the centre and each ring is a generation. */
export interface Node { p: Person; x: number; y: number; a: number; r: number; parent?: Node }
export function layoutTree(ix: Index, R = [0, 250, 560, 900]): Node[] {
  const leaves = (id: string): number => { const k = ix.kids.get(id); return k?.length ? k.reduce((n, c) => n + leaves(c.id), 0) : 1 }
  const out: Node[] = []; const root = ix.by.get('m'); if (!root) return out
  const c: Node = { p: root, x: 0, y: 0, a: 0, r: 0 }; out.push(c)
  const houses = ix.kids.get('m') ?? []; const w = (id: string) => leaves(id) + 5; const total = houses.reduce((n, h) => n + w(h.id), 0); let a = -Math.PI / 2
  const place = (p: Person, from: number, to: number, depth: number, parent: Node) => {
    const m = (from + to) / 2, r = R[depth] + (depth === 3 ? (p.order % 2) * 34 : 0); const n: Node = { p, a: m, r, x: Math.cos(m) * r, y: Math.sin(m) * r, parent }; out.push(n)
    const kids = ix.kids.get(p.id) ?? []; const s = kids.reduce((q, k) => q + leaves(k.id), 0); let b = from; const pad = depth === 1 ? (to - from) * 0.06 : 0; b += pad
    if (depth < 3) for (const k of kids) { const d = ((to - from - pad * 2) * leaves(k.id)) / s; place(k, b, b + d, depth + 1, n); b += d }
  }
  for (const h of houses) { const d = (Math.PI * 2 * w(h.id)) / total; place(h, a, a + d, 1, c); a += d }
  return out
}
export interface Look { ink: string; line: string; hot: string; dot: string[]; paper: string }
export function drawTree(g: CanvasRenderingContext2D, nodes: Node[], v: { x: number; y: number; k: number }, W: number, H: number, look: Look, o: { grow?: number; focus?: Set<string>; labels?: boolean; me?: string; turn?: number }) {
  const dpr = g.canvas.width / W; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.translate(v.x, v.y); g.scale(v.k, v.k); if (o.turn) g.rotate(o.turn)
  const grow = o.grow ?? 1, stage = (d: number) => Math.max(0, Math.min(1, grow * 3.4 - (d - 1) * 0.95)); const depth = (n: Node) => n.p.gen
  g.lineCap = 'round'
  for (const pass of [0, 1]) for (const n of nodes) {
    if (!n.parent) continue; const hot = !!o.focus?.has(n.p.id); if ((pass === 1) !== hot) continue
    const d = depth(n), t = stage(d); if (t <= 0) continue
    g.globalAlpha = (o.focus && !hot ? 0.16 : d === 1 ? 0.95 : d === 2 ? 0.62 : 0.4) * Math.min(1, t * 2); g.strokeStyle = hot ? look.hot : look.line; g.lineWidth = (hot ? 2.4 : d === 1 ? 3.2 : d === 2 ? 1.6 : 0.9) / Math.max(0.8, Math.sqrt(v.k))
    const q = n.parent, m = (q.r + n.r) / 2, ex = q.x + (n.x - q.x) * t, ey = q.y + (n.y - q.y) * t
    g.beginPath(); g.moveTo(q.x, q.y); g.bezierCurveTo(Math.cos(q.r ? q.a : n.a) * m * t, Math.sin(q.r ? q.a : n.a) * m * t, Math.cos(n.a) * m * t + q.x * (1 - t), Math.sin(n.a) * m * t + q.y * (1 - t), ex, ey); g.stroke()
  }
  for (const n of nodes) {
    const d = depth(n), t = d ? stage(d) : 1; if (t < 0.7) continue; const hot = o.focus?.has(n.p.id); g.globalAlpha = o.focus && !hot ? 0.24 : 1
    const r = d === 0 ? 74 : d === 1 ? 17 : d === 2 ? 6.6 : 4; g.fillStyle = hot && d ? look.hot : look.dot[d]; g.beginPath(); g.arc(n.x, n.y, r * Math.min(1, (t - 0.7) / 0.3 || 1), 0, 7); g.fill()
    if (d === 0) { g.fillStyle = look.paper; g.font = '700 21px Onest,system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.turn) { g.save(); g.rotate(-o.turn) } ['Magajin', 'Bugaje'].forEach((s, i) => g.fillText(s, 0, i * 25 - 12)); if (o.turn) g.restore() }
    if (n.p.id === o.me) { g.strokeStyle = look.hot; g.lineWidth = 3; g.beginPath(); g.arc(n.x, n.y, r + 6, 0, 7); g.stroke() }
    if (d === 1) { g.fillStyle = look.paper; g.font = '700 15px Onest,system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n.p.house), n.x, n.y + 0.5) }
  }
  if (o.labels) for (const n of nodes) {
    const d = depth(n); if (!d || stage(d) < 1) continue; const size = d === 1 ? 15 : d === 2 ? 11 : 8.5, px = size * v.k; const hot = o.focus?.has(n.p.id); if (px < 8.5 && !(hot && v.k > 0.3)) continue
    const sx = n.x * v.k + v.x, sy = n.y * v.k + v.y; if (sx < -140 || sy < -40 || sx > W + 140 || sy > H + 40) continue
    g.globalAlpha = o.focus && !hot ? 0.24 : Math.min(1, (px - 7) / 3); g.fillStyle = look.ink; g.font = `${d === 1 ? 640 : 480} ${size}px Onest,system-ui`; g.textBaseline = 'middle'
    g.save(); g.translate(n.x, n.y); const flip = Math.cos(n.a) < 0; g.rotate(flip ? n.a + Math.PI : n.a); g.textAlign = flip ? 'right' : 'left'; g.fillText(n.p.name && brief(n.p), (flip ? -1 : 1) * (d === 1 ? 23 : 10), 0); g.restore()
  }
  g.globalAlpha = 1
}
export const NIGHT: Look = { ink: '#fff', line: '#e9bf67', hot: '#fff', dot: ['#efc46a', '#efc46a', '#9fd8b4', '#fff'], paper: '#12183d' }
