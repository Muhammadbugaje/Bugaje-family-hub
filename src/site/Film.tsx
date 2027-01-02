import { AnimatePresence, motion } from 'motion/react'
import { AudioLines, BookOpen, Headphones, List, LocateFixed, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDesign, useList, usePic, useStore, useT, useTell } from '../lib/store'
import { sentences, usePlayer, useStory } from '../lib/player'
import { useBack } from '../lib/resume'
import { openFilm, type Film3 } from '../three/film'
import { VoicePick } from '../ui/Voices'
import { Looks, useLooked } from '../ui/Looks'
import { Btn, Lens, Seg, Sheet, useStill } from '../ui/kit'
import { RideButton } from '../ui/ride'
import { allStops, legs, placeOf, sceneAt, spotAt, type Spot } from './road'
/* One long scroll through the whole story. The page is only tall; everything seen is one picture standing behind it, with the words in front.
   The scroll can be moved by a hand, by the silent film, or by the voice that is reading. Only one of them holds it at a time, and a hand always wins. */
type Hold = { k: 'hand' } | { k: 'film' } | { k: 'voice' } | { k: 'glide'; from: number; to: number; t: number; d: number; then?: 'voice' | 'film' }
const size = () => ({ W: innerWidth, H: innerHeight }), SHORT = 'bugaje.film.short'
export default function Film() {
  const { t, lang: site } = useT(), lang = useTell(), { t: st } = useT(lang); const pace = useDesign().ride ?? 1, pace0 = useRef(pace); pace0.current = pace; const pic = usePic(); const list = useList('film'); const story = useStory(); const stops = useMemo(() => allStops(list, story), [list, story]); const still = useStill(); const [sp, setSp] = useSearchParams(); const nav = useNavigate(); const close = useBack(() => nav('/story')); const inside = useStore((s) => s.access === 'in')
  const box = useRef<HTMLDivElement>(null), film = useRef<Film3>(), bar = useRef<HTMLElement>(null), win = useRef<HTMLDivElement>(null), col = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(0), [part, setPart] = useState<Spot['part']>('intro'), [away, setAway] = useState(false), [ready, setReady] = useState(false), [bad, setBad] = useState(false), [all, setAll] = useState(false), [big, setBig] = useState(false), [voice, setVoice] = useState(false)
  const [whole, setWhole] = useState(() => localStorage.getItem(SHORT) !== '1'), [opened, setOpened] = useState<ReadonlySet<string>>(new Set()); const [scr, setScr] = useState(size)
  const playing = usePlayer((p) => p.playing), pch = usePlayer((p) => p.ch), shown = usePlayer((p) => p.shown), said = usePlayer((p) => p.at), trouble = usePlayer((p) => p.error || p.stale)
  const [tell, setTell] = useState(() => usePlayer.getState().playing), [hold, setHoldK] = useState<Hold['k']>('hand'); const H0 = useRef<Hold>({ k: 'hand' }); const take = useCallback((h: Hold) => { H0.current = h; setHoldK(h.k) }, [])
  const road = useMemo(() => legs(stops, story, lang, (c) => whole || opened.has(c), scr.W, scr.H), [stops, story, lang, whole, opened, scr]); const L = road.legs
  const R = useRef(road), HH = useRef(scr.H); const pos = useRef(0), eye = useRef(0)
  /* A phone hides its address bar while scrolling. Only a real change of width measures the road again. */
  useEffect(() => { const f = () => setScr((o) => (o.W === innerWidth && Math.abs(o.H - innerHeight) < 160 ? o : size())); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const jump = useCallback((u: number) => scrollTo({ top: u * HH.current, behavior: 'instant' as ScrollBehavior }), [])
  /* When a chapter opens or closes the road changes length, and the reader stays exactly where they stood. */
  useLayoutEffect(() => { const was = R.current; HH.current = scr.H; if (was === road) return; const u = placeOf(road.legs, spotAt(was.legs, pos.current)); R.current = road; pos.current = u; if (H0.current.k === 'glide') H0.current = { k: 'hand' }; jump(u) }, [road, scr])
  /* Start where the address says, or where the voice already is. */
  useLayoutEffect(() => { const p = usePlayer.getState(); let i = Math.max(0, stops.findIndex((s) => s.id === sp.get('at'))); if (p.playing) { const j = L.findIndex((l) => l.ch === p.ch); if (j >= 0) { i = j; take({ k: 'voice' }) } } const u = i ? L[i].at + L[i].intro * 0.5 : 0; pos.current = u; eye.current = sceneAt(L, spotAt(L, u)); jump(u); document.title = `${t('The story', 'Tarihi')} | Bugaje` }, [])
  const looked = useLooked(); useEffect(() => {
    let f: Film3; try { f = openFilm(box.current!, stops, { still, lang: site, label: t('The story of the family as a journey in three dimensions', 'Tarihin iyali a matsayin tafiya a siffar 3D'), ready: () => setReady(true) }) } catch (e) { console.warn(e); setBad(true); setReady(true); return }
    film.current = f; f.loaded.catch(() => { setBad(true); setReady(true) }); f.to(eye.current); return () => { f.close(); film.current = undefined; setReady(false) }
  }, [stops, site, still, looked])

  /** Where on the road the voice is at this moment. */
  const heard = (): number | null => {
    const p = usePlayer.getState(), L = R.current.legs, a = L.findIndex((l) => l.ch === p.ch && l.back === undefined), c = story[p.ch]; if (a < 0 || !c) return null
    let [para, sent] = p.at
    if (para < 0) { if (p.own || !p.dur || p.at[0] === -2) { const len = c.p.map((x) => x[lang].length), sum = len.reduce((x, y) => x + y, 0); let q = p.dur ? (p.time / p.dur) * sum : 0; if (!p.dur || p.time < 4) return L[a].at + L[a].intro * 0.6; para = 0; while (para < len.length - 1 && q > len[para]) q -= len[para++]; sent = -1; const ss = sentences(c.p[para][lang]); sent = 0; while (sent < ss.length - 1 && q > ss[sent].length) q -= ss[sent++].length } else return L[a].at + L[a].intro * 0.6 }
    let i = a; while (L[i + 1]?.ch === p.ch && para >= L[i].to) i++; const l = L[i]; if (!l.read) return l.at + l.intro * 0.6
    const e = col.current?.querySelector<HTMLElement>(`[data-k="${para}-${sent}"]`) ?? col.current?.querySelector<HTMLElement>(`[data-k="${para}-0"]`); if (!e || !win.current || !col.current) return l.at + l.intro + l.read * 0.04
    const Wh = win.current.clientHeight, C = col.current.offsetHeight, y = e.offsetTop + e.offsetHeight / 2; return l.at + l.intro + Math.max(0, Math.min(1, (y + Wh * 0.13) / (C + Wh * 0.1))) * l.read
  }
  const heard0 = useRef(heard); heard0.current = heard
  useEffect(() => {
    let raf = 0, last = performance.now(), first = true, tau = -1, li = -1, lp = '', la = false
    const go = (n: number) => { raf = requestAnimationFrame(go); const dt = Math.min(0.05, (n - last) / 1000); last = n; const { legs: L, end } = R.current, h = H0.current, max = end, cur = spotAt(L, pos.current); let u = pos.current, drive = true
      if (h.k === 'glide') { h.t += dt; const k = Math.min(1, h.t / h.d), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; u = h.from + (h.to - h.from) * e; if (k === 1) take(h.then ? { k: h.then } : { k: 'hand' }) }
      else if (h.k === 'film') { const l = L[cur.i], secs = cur.part === 'read' ? story[l.ch].p.slice(l.from, l.to).reduce((a, p) => a + p[lang].length, 0) / 15 : cur.part === 'intro' ? (l.read ? 7 : 8.5) : 3.2, len = cur.part === 'read' ? l.read : cur.part === 'intro' ? l.intro : l.go; u += (dt * len * pace0.current) / secs; if (u >= max - 0.002) take({ k: 'hand' }) }
      else if (h.k === 'voice') { const to = heard0.current(); if (to !== null) { const d = to - u, near = spotAt(L, to).i === cur.i && cur.part !== 'go'; if (Math.abs(d) > 5) u = to; else u += Math.sign(d) * Math.min(Math.abs(d) * (1 - Math.exp(-dt * 1.5)), dt * (near ? 0.34 : 0.75)) } }
      else { const g = Math.min(max, scrollY / HH.current), d = g - u; u += still ? d : d * (1 - Math.exp(-dt * 5.2)); drive = false }
      u = Math.max(0, Math.min(max, u)); pos.current = u; if (drive) { const y = Math.round(u * HH.current); if (Math.abs(scrollY - y) >= 1) jump(u) }
      const s = spotAt(L, u), v = sceneAt(L, s); eye.current += still || first ? v - eye.current : (v - eye.current) * (1 - Math.exp(-dt * 7)); first = false
      if (Math.abs(eye.current - tau) > 0.00002) { tau = eye.current; film.current?.to(tau) } bar.current?.style.setProperty('transform', `scaleX(${end ? u / end : 0})`)
      /* The words of a chapter move with the scroll itself, never by themselves. */
      if (s.part === 'read' && win.current && col.current) { const Wh = win.current.clientHeight, C = col.current.offsetHeight; col.current.style.transform = `translate3d(0,${(Wh * 0.55 - s.k * (C + Wh * 0.1)).toFixed(2)}px,0)` }
      const next = s.part === 'go' && s.k > 0.5 && s.i < L.length - 1, i = next ? s.i + 1 : s.i, pt = next ? 'intro' : s.part, aw = s.part === 'go' && s.k > 0.06 && s.k < 0.8; if (i !== li) setNow((li = i)); if (pt !== lp) setPart((lp = pt)); if (aw !== la) setAway((la = aw)) }
    raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf)
  }, [story, lang, still])
  useEffect(() => { const s = stops[now]; if (!s || sp.get('at') === s.id) return; const i = setTimeout(() => { const q = new URLSearchParams(sp); q.set('at', s.id); setSp(q, { replace: true, preventScrollReset: true }) }, 500); return () => clearTimeout(i) }, [now])
  /* A hand on the page takes the scroll. The voice goes on speaking, and one button brings the page back to it. */
  useEffect(() => { const f = (e: Event) => { if ((e.target as HTMLElement).closest?.('.sheet,.filmbar,button,a')) return; if (H0.current.k !== 'hand') take({ k: 'hand' }) }; addEventListener('wheel', f, { passive: true }); addEventListener('touchmove', f, { passive: true }); return () => { removeEventListener('wheel', f); removeEventListener('touchmove', f) } }, [take])

  /* When the page has been still for a moment, offer to carry on by itself. The first time, the picture leans forward to show that it moves. */
  const [rest, setRest] = useState(false); useEffect(() => { if (!ready || still) return; let a = 0, b = 0; const f = () => { clearTimeout(a); if (scrollY > 30) clearTimeout(b); setRest(false); a = window.setTimeout(() => setRest(true), scrollY < 30 ? 900 : 2400) }; f(); addEventListener('scroll', f, { passive: true }); b = window.setTimeout(() => { if (H0.current.k === 'hand' && scrollY < 4 && !document.querySelector('.sheet')) take({ k: 'glide', from: 0, to: 0.16, t: 0, d: 2.2 }) }, 3200); return () => { clearTimeout(a); clearTimeout(b); removeEventListener('scroll', f) } }, [ready, still, take])
  const glide = (u: number, then?: 'voice' | 'film') => { const d = Math.abs(u - pos.current); if (still || d > 9) { pos.current = u; jump(u); take({ k: then ?? 'hand' }) } else take({ k: 'glide', from: pos.current, to: u, t: 0, d: Math.min(2.4, 0.7 + d * 0.45), then }) }
  const later = useRef<(() => void) | null>(null); useEffect(() => { const f = later.current; later.current = null; f?.() }, [road])
  const openCh = (id: string, then: () => void) => { if (whole || opened.has(id)) return then(); later.current = then; setOpened(new Set(opened).add(id)) }
  const listen = (i: number, para?: number) => { const l = R.current.legs[i]; if (!l || l.ch < 0) return; const id = story[l.ch].id; openCh(id, () => { setTell(true); take({ k: 'voice' }); void usePlayer.getState().play(l.ch, para ?? (l.from || undefined)) }) }
  const read = (i: number) => { const j = R.current.legs[i].back ?? i, id = stops[j].chapter!; openCh(id, () => { const l = R.current.legs[j]; glide(l.at + l.intro + Math.min(0.28 * l.read, 0.2)) }) }
  const go = (i: number) => { const j = Math.max(0, Math.min(stops.length - 1, i)), l = R.current.legs[j]; if (tell && l.ch >= 0 && l.back === undefined) return listen(j); if (tell) stop(); glide(l.at + (j ? l.intro * 0.35 : 0), H0.current.k === 'film' ? 'film' : undefined) }
  const stop = () => { setTell(false); usePlayer.getState().stop() }
  /* After a chapter the voice walks on to the next one along this road, which is not always the next one in the book. */
  const wait = useRef(0)
  useEffect(() => { if (!tell) return; usePlayer.setState({ after: (ch) => { const L = R.current.legs; let i = L.findIndex((l) => l.ch === ch); while (i < L.length && (L[i].ch === ch || L[i].ch < 0 || L[i].back !== undefined)) i++; if (i >= L.length) { setTell(false); usePlayer.getState().stop(); glide(L[L.length - 1].at + 0.3); return } clearTimeout(wait.current); wait.current = window.setTimeout(() => listen(i), 900) } }); return () => { usePlayer.setState({ after: undefined }) } }, [tell, whole, opened, road])
  useEffect(() => () => clearTimeout(wait.current), []); useEffect(() => { if (!shown) setTell(false) }, [shown])
  const main = () => { if (tell) usePlayer.getState().toggle(); else if (hold === 'film') take({ k: 'hand' }); else take({ k: 'film' }) }
  const first = Math.max(0, L.findIndex((l) => l.ch >= 0)), here = L[now]?.ch >= 0 ? now : first
  useEffect(() => { const k = (e: KeyboardEvent) => { if (document.querySelector('.sheet') || /INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target as HTMLElement).tagName ?? '')) { if (e.key !== 'Escape' || document.querySelector('.sheet')) return } if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(now + 1); if (e.key === 'ArrowLeft') go(now - 1); if (e.key === ' ') { e.preventDefault(); main() } if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) && H0.current.k !== 'hand') take({ k: 'hand' }) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  const s = stops[now], leg = L[now], last = now === stops.length - 1, reading = part === 'read' && !!leg?.read, c = leg?.ch >= 0 ? story[leg.ch] : undefined, mine = tell && leg?.ch === pch, busy = tell ? playing : hold === 'film' || hold === 'glide'
  const mode = (v: 'whole' | 'short') => { localStorage.setItem(SHORT, v === 'short' ? '1' : '0'); setOpened(new Set()); setWhole(v === 'whole') }
  const Length = <Seg label={t('How much to tell', 'Nawa za a faɗa')} value={whole ? 'whole' : 'short'} onChange={mode} items={[['whole', t('The whole story', 'Tarihin duka')], ['short', t('In short', 'A taƙaice')]]} />
  return <main className={`film night ${reading ? 'reading' : ''}`} style={{ height: road.end * scr.H + scr.H }}><div className="stage" ref={box}><div className="veil" />{bad && <div className="flat" />}
    <AnimatePresence>{!ready && <motion.div className="load" exit={{ opacity: 0 }} transition={{ duration: 0.8 }}><div className="spin" /></motion.div>}</AnimatePresence>
    <AnimatePresence mode="wait">{s && !away && ready && (reading && c ? <motion.section key={s.id + 'r'} className="tell" ref={win} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} aria-label={c[lang]}><div ref={col} className={mine && playing ? 'live' : ''}>{leg.from === 0 && <h2>{c[lang]}</h2>}{c.p.slice(leg.from, leg.to).map((p, i) => <p key={i} className={mine && said[0] === leg.from + i ? 'on' : ''}>{sentences(p[lang]).map((x, j) => <span key={j} data-k={`${leg.from + i}-${j}`} className={mine && said[0] === leg.from + i && said[1] === j ? 'on' : ''}>{x} </span>)}</p>)}</div></motion.section>
      : <motion.section key={s.id} className={`say ${now === 0 ? 'first' : ''}`} initial={{ opacity: 0, y: still ? 0 : 34 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: still ? 0 : -26 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} aria-live="polite">
      {s.year && <b className="num yr">{s.year}</b>}{now === 0 ? <h1>{s[lang]}</h1> : <h2>{s[lang]}</h2>}<p>{st(s.more_en, s.more_ha)}</p>
      {s.pic && <button className="old" onClick={() => setBig(true)}><img src={pic(s.pic)} alt="" /><span>{t('Look closer', 'Duba kusa')}</span></button>}
      <div className="row wrap acts">{leg.ch >= 0 && <><Btn kind="white" onClick={() => (mine ? usePlayer.getState().toggle() : listen(leg.back ?? now))}>{mine && playing ? <Pause /> : <Headphones />}{mine && playing ? t('Pause', 'Dakata') : t('Listen', 'Saurara')}</Btn><Btn className="clearb" onClick={() => read(now)}><BookOpen />{t('Read the full chapter', 'Karanta babin duka')}</Btn></>}
        {now === 0 && <><Btn kind="white" size="big" onClick={() => listen(first, 0)}><Headphones />{t('Tell me the story', 'Ba ni labarin')}</Btn><Btn className="clearb" size="big" onClick={() => take({ k: 'film' })}><Play fill="currentColor" />{t('Play it in silence', 'Kunna shiru')}</Btn></>}{last && <><Link className="b white big" to={inside ? '/home/tree' : '/houses'}>{t('See the family', 'Ga iyali')}</Link><Link className="b clearb big" to="/share">{t('Add what you know', 'Ƙara abin da ka sani')}</Link><Btn className="clearb" size="big" onClick={() => go(0)}>{t('From the beginning', 'Daga farko')}</Btn></>}</div>{now === 0 && <div className="len">{Length}</div>}</motion.section>)}</AnimatePresence>
    <div className="ridebox"><AnimatePresence>{ready && !tell && (hold === 'film' || rest) && !last && <RideButton key="r" on={hold === 'film'} full={now === 0} done={now / Math.max(1, stops.length - 1)} onClick={() => take({ k: hold === 'film' ? 'hand' : 'film' })} />}</AnimatePresence></div>
    <Btn icon className="filmx" onClick={close} aria-label={t('Close', 'Rufe')}><X /></Btn>
    {tell && trouble ? <p className="filmback" role="alert">{t('This chapter has no recording yet. Choose another voice.', 'Babu naɗin wannan babi tukuna. Zaɓi wata murya.')}</p> : tell && hold === 'hand' && <Btn className="filmback" onClick={() => take({ k: 'voice' })}><LocateFixed />{t('Back to the voice', 'Koma inda ake karatu')}</Btn>}
    <Lens className="clear cap filmbar" radius={30}><Btn kind="none" icon onClick={() => go(now - 1)} disabled={now === 0} aria-label={t('Earlier', 'Baya')}><SkipBack /></Btn><Btn kind="none" icon onClick={main} aria-label={busy ? t('Pause', 'Dakata') : t('Play', 'Kunna')}>{busy ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</Btn><Btn kind="none" icon onClick={() => go(now + 1)} disabled={last} aria-label={t('Later', 'Gaba')}><SkipForward /></Btn><Btn kind="none" icon onClick={() => setVoice(true)} aria-label={t('Voice, speed and length', 'Murya, gudu da tsawo')}><AudioLines /></Btn><Btn kind="none" onClick={() => setAll(true)}><List /><span className="num">{now + 1} / {stops.length}</span></Btn></Lens><div className="filmline" aria-hidden><i ref={bar as never} /></div></div>
    <Sheet open={voice} onClose={() => setVoice(false)} title={t('Sound and picture', 'Sauti da hoto')} width={540}><div className="stack">{Length}<Btn kind="solid" onClick={() => { setVoice(false); if (tell) stop(); else listen(L[here].back ?? here) }}>{tell ? <Pause /> : <Headphones />}{tell ? t('Stop the voice', 'Tsayar da muryar') : t('Read to me from here', 'Karanta mini daga nan')}</Btn><VoicePick sample={() => listen(L[here].back ?? here)} /><Looks /></div></Sheet>
    <Sheet open={all} onClose={() => setAll(false)} title={t('Go to', 'Je zuwa')} width={560}><div className="panel list">{stops.map((x, i) => <button key={x.id} className="it" aria-current={i === now} onClick={() => { setAll(false); setTimeout(() => go(i), 60) }}><span className="grow" style={{ fontWeight: i === now ? 650 : 500 }}>{x[lang]}</span>{x.year && <small className="num">{x.year}</small>}</button>)}</div></Sheet>
    <Sheet open={big} onClose={() => setBig(false)} title={s?.[lang] ?? ''} width={1000}>{s?.pic && <figure className="oldbig"><img src={pic(s.pic)} alt={s.by ?? ''} /><figcaption className="mut">{s.by}{s.url && <> <a href={s.url} target="_blank" rel="noreferrer">{t('See the source', 'Duba asali')}</a></>}</figcaption></figure>}</Sheet></main>
}
