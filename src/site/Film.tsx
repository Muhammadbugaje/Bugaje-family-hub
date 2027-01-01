import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, BookOpen, Headphones, List, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useList, usePic, useStore, useT } from '../lib/store'
import { usePlayer, useStory } from '../lib/player'
import { useBack } from '../lib/resume'
import { useNavigate } from 'react-router-dom'
import { openFilm, STAY, type Film3 } from '../three/film'
import { Btn, Lens, Sheet, useStill } from '../ui/kit'
/* One long scroll through the whole story. The page is only tall; everything seen is one picture standing behind it. Each stop remembers itself in the address, so closing a chapter brings the reader back to the same place on the road. */
const EACH = 1.5
export default function Film() {
  const { t, lang } = useT(); const pic = usePic(); const list = useList('film'); const stops = useMemo(() => list.filter((s) => !s.off), [list]); const story = useStory(); const still = useStill(); const box = useRef<HTMLDivElement>(null), film = useRef<Film3>(); const [now, setNow] = useState(0); const [seen, setSeen] = useState(true); const [ready, setReady] = useState(false), [bad, setBad] = useState(false), [auto, setAuto] = useState(false), [all, setAll] = useState(false), [big, setBig] = useState(false); const [sp, setSp] = useSearchParams(); const bar = useRef<HTMLElement>(null); const nav = useNavigate(); const close = useBack(() => nav('/story')); const player = usePlayer(); const pos = useRef(0), goal = useRef(0); const inside = useStore((s) => s.access === 'in')
  const span = stops.length - 1 + STAY, top = useCallback((i: number) => i * innerHeight * EACH, [])
  /* Start where the address says. */
  useEffect(() => { const i = Math.max(0, stops.findIndex((s) => s.id === sp.get('at'))); scrollTo(0, top(i) + (i ? innerHeight * EACH * 0.3 : 0)); document.title = `${t('The story', 'Tarihi')} | Bugaje`; pos.current = goal.current = scrollY / innerHeight / EACH }, [])
  useEffect(() => {
    let f: Film3; try { f = openFilm(box.current!, stops, { still, lang, label: t('The story of the family as a journey in three dimensions', 'Tarihin iyali a matsayin tafiya a siffar 3D'), ready: () => setReady(true) }) } catch (e) { console.warn(e); setBad(true); setReady(true); return }
    film.current = f; f.loaded.catch(() => { setBad(true); setReady(true) }); f.to(pos.current); return () => { f.close(); film.current = undefined; setReady(false) }
  }, [stops, lang, still])
  /* The wheel moves in steps; the road does not. */
  useEffect(() => {
    let raf = 0, last = performance.now(), first = true; const go = (n: number) => { raf = requestAnimationFrame(go); const dt = Math.min(0.05, (n - last) / 1000); last = n; goal.current = Math.min(span, scrollY / innerHeight / EACH); const d = goal.current - pos.current; if (Math.abs(d) < 0.00002 && !first) return; first = false; pos.current += still ? d : d * (1 - Math.exp(-dt * 7)); const v = pos.current; film.current?.to(v); bar.current?.style.setProperty('transform', `scaleX(${v / span})`); const i = Math.min(stops.length - 1, Math.floor(v)), q = v - i; const s = q > STAY + 0.12 && i < stops.length - 1 ? i + 1 : i; setNow(s); setSeen(s === i ? q < STAY + 0.02 : q > 0.92) }
    raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf)
  }, [stops, span, still])
  useEffect(() => { const s = stops[now]; if (!s || sp.get('at') === s.id) return; const i = setTimeout(() => { const q = new URLSearchParams(sp); q.set('at', s.id); setSp(q, { replace: true, preventScrollReset: true }) }, 500); return () => clearTimeout(i) }, [now])
  /* Plays by itself, like a film, until a hand touches it. */
  useEffect(() => { if (!auto) return; let raf = 0, last = performance.now(), y = scrollY; const end = () => setAuto(false); const go = (n: number) => { const dt = Math.min(0.05, (n - last) / 1000); last = n; const q = (y / innerHeight / EACH) % 1, slow = q < STAY ? 0.075 : 0.13; y += dt * slow * innerHeight * EACH; scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }); if (y >= document.documentElement.scrollHeight - innerHeight - 2) return end(); raf = requestAnimationFrame(go) }; raf = requestAnimationFrame(go); addEventListener('wheel', end, { passive: true }); addEventListener('touchstart', end, { passive: true }); return () => { cancelAnimationFrame(raf); removeEventListener('wheel', end); removeEventListener('touchstart', end) } }, [auto])
  const go = (i: number) => { setAuto(false); scrollTo({ top: top(Math.max(0, Math.min(stops.length - 1, i))) + innerHeight * EACH * 0.3, behavior: still || Math.abs(i - now) > 3 ? 'auto' : 'smooth' }) }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (document.querySelector('.sheet')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(now + 1); if (e.key === 'ArrowLeft') go(now - 1) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  const s = stops[now], ch = s?.chapter ? story.findIndex((c) => c.id === s.chapter) : -1, on = player.shown && player.ch === ch, last = now === stops.length - 1
  return <main className="film night" style={{ height: `${(span * EACH + 1) * 100}vh` }}><div className="stage" ref={box}><div className="veil" />{bad && <div className="flat" />}
    <AnimatePresence>{!ready && <motion.div className="load" exit={{ opacity: 0 }} transition={{ duration: 0.8 }}><div className="spin" /></motion.div>}</AnimatePresence>
    <AnimatePresence mode="wait">{s && seen && ready && <motion.section key={s.id} className={`say ${now === 0 ? 'first' : ''}`} initial={{ opacity: 0, y: still ? 0 : 34 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: still ? 0 : -26 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} aria-live="polite">
      {s.year && <b className="num yr">{s.year}</b>}{now === 0 ? <h1>{s[lang]}</h1> : <h2>{s[lang]}</h2>}<p>{t(s.more_en, s.more_ha)}</p>
      {s.pic && <button className="old" onClick={() => setBig(true)}><img src={pic(s.pic)} alt="" /><span>{t('Look closer', 'Duba kusa')}</span></button>}
      <div className="row wrap acts">{ch > 0 || (ch === 0 && s.chapter) ? <><Btn kind="white" onClick={() => (on ? player.toggle() : void player.play(ch))}>{on && player.playing ? <Pause /> : <Headphones />}{on && player.playing ? t('Pause', 'Dakata') : t('Listen', 'Saurara')}</Btn><Link className="b clearb" to={`/story/${s.chapter}`}><BookOpen />{t('Read the chapter', 'Karanta babin')}</Link></> : null}
        {now === 0 && <Btn kind="white" size="big" onClick={() => setAuto(true)}><Play fill="currentColor" />{t('Play it like a film', 'Kunna kamar fim')}</Btn>}{last && <><Link className="b white big" to={inside ? '/home/tree' : '/houses'}>{t('See the family', 'Ga iyali')}</Link><Link className="b clearb big" to="/share">{t('Add what you know', 'Ƙara abin da ka sani')}</Link><Btn className="clearb" size="big" onClick={() => go(0)}>{t('From the beginning', 'Daga farko')}</Btn></>}</div></motion.section>}</AnimatePresence>
    {now === 0 && ready && seen && !auto && <div className="cue" aria-hidden><span>{t('Scroll', 'Gungura')}</span><ArrowDown size={18} /></div>}
    <Btn icon className="filmx" onClick={close} aria-label={t('Close', 'Rufe')}><X /></Btn>
    <Lens className="clear cap filmbar" radius={30}><Btn kind="none" icon onClick={() => go(now - 1)} disabled={now === 0} aria-label={t('Earlier', 'Baya')}><SkipBack /></Btn><Btn kind="none" icon onClick={() => setAuto(!auto)} aria-label={auto ? t('Pause', 'Dakata') : t('Play it like a film', 'Kunna kamar fim')}>{auto ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</Btn><Btn kind="none" icon onClick={() => go(now + 1)} disabled={last} aria-label={t('Later', 'Gaba')}><SkipForward /></Btn><Btn kind="none" onClick={() => setAll(true)}><List /><span className="num">{now + 1} / {stops.length}</span></Btn></Lens><div className="filmline" aria-hidden><i ref={bar as never} /></div></div>
    <Sheet open={all} onClose={() => setAll(false)} title={t('Go to', 'Je zuwa')} width={560}><div className="panel list">{stops.map((x, i) => <button key={x.id} className="it" aria-current={i === now} onClick={() => { setAll(false); setTimeout(() => go(i), 60) }}><span className="grow" style={{ fontWeight: i === now ? 650 : 500 }}>{x[lang]}</span>{x.year && <small className="num">{x.year}</small>}</button>)}</div></Sheet>
    <Sheet open={big} onClose={() => setBig(false)} title={s?.[lang] ?? ''} width={1000}>{s?.pic && <figure className="oldbig"><img src={pic(s.pic)} alt={s.by ?? ''} /><figcaption className="mut">{s.by}{s.url && <> <a href={s.url} target="_blank" rel="noreferrer">{t('See the source', 'Duba asali')}</a></>}</figcaption></figure>}</Sheet></main>
}
