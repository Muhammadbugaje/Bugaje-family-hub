import { motion, useScroll, useTransform, useMotionValueEvent, AnimatePresence } from 'motion/react'
import { BookOpen, Headphones, LogIn, Pause, Play, SkipBack, SkipForward, TreePine } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePublicTree, useStore, useT, type Design } from '../lib/store'
import { STORY, usePlayer, sentences } from '../lib/player'
import { Btn, Lens, useStill } from '../ui/kit'
import { drawTree, layoutTree, NIGHT } from '../ui/treeCanvas'

const FRAMES = 64
const Life = () => <span className="num" style={{ whiteSpace: 'nowrap' }}>1901–1978</span>
export const NAME = 'Alhaji Muhammadu ɗan Giɗaɗo'

function DoorHero({ d }: { d: Design }) {
  const { t, pick } = useT(); const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null); const still = useStill(); const { scrollYProgress: s } = useScroll({ target: box, offset: ['start start', 'end end'] }); const paint = useRef<(f: number) => void>(() => {})
  useEffect(() => {
    const c = cv.current!, g = c.getContext('2d')!; const tall = innerHeight > innerWidth * 1.1, dir = tall ? 'p' : 'd'; const im: HTMLImageElement[] = []; let want = 0, live = true
    const draw = () => { let i = Math.round(want); while (i >= 0 && !im[i]?.naturalWidth) i--; const m = im[Math.max(0, i)]; if (!m?.naturalWidth) return; const W = c.width, H = c.height, k = Math.max(W / m.naturalWidth, H / m.naturalHeight), w = m.naturalWidth * k, h = m.naturalHeight * k; g.drawImage(m, (W - w) / 2, (H - h) / 2, w, h) }
    const size = () => { const r = Math.min(devicePixelRatio, 1.75); c.width = c.clientWidth * r; c.height = c.clientHeight * r; draw() }
    const load = (i: number) => new Promise<void>((ok) => { const m = new Image(); m.onload = () => { im[i] = m; if (live) draw(); ok() }; m.onerror = () => { if (m.src.includes('/p/')) m.src = m.src.replace('/p/', '/d/'); else ok() }; m.src = `/gate/${dir}/${String(i).padStart(3, '0')}.webp` })
    /* First every eighth picture, so scrolling works at once, then the ones between. */
    void (async () => { await load(still ? FRAMES - 1 : 0); if (still) return; for (const step of [8, 4, 2, 1]) { const a: number[] = []; for (let i = 0; i < FRAMES; i += step) if (!im[i]) a.push(i); a.push(...(im[FRAMES - 1] ? [] : [FRAMES - 1])); for (let i = 0; i < a.length && live; i += 6) await Promise.all(a.slice(i, i + 6).map(load)) } })()
    paint.current = (p) => { want = still ? FRAMES - 1 : p * (FRAMES - 1); draw() }; size(); addEventListener('resize', size); return () => { live = false; removeEventListener('resize', size) }
  }, [still])
  useMotionValueEvent(s, 'change', (v) => requestAnimationFrame(() => paint.current(Math.min(1, v / 0.72))))
  const a = useTransform(s, [0, 0.1, 0.18], [1, 1, 0]), ay = useTransform(s, [0, 0.18], [0, -60]); const manO = useTransform(s, [0.66, 0.78], [0, 1]), manY = useTransform(s, [0.64, 0.86], [90, 0]), manS = useTransform(s, [0.64, 1], [0.93, 1.02]), nm = useTransform(s, [0.78, 0.88], [0, 1]), nmY = useTransform(s, [0.78, 0.9], [40, 0]); const pe = useTransform(a, (v) => (v > 0.5 ? 'auto' : 'none')), pn = useTransform(nm, (v) => (v > 0.5 ? 'auto' : 'none'))
  return <section className="gate" ref={box} style={still ? { height: '100dvh' } : undefined}><div className="pin"><canvas ref={cv} aria-hidden />
    {!still && <motion.div className="tx" style={{ opacity: a, y: ay }}><motion.div className="t1" style={{ pointerEvents: pe as never }}><div><h1>{pick(d.title)}</h1><p>{pick(d.line)}</p></div><Lens className="clear" radius={28}><button className="b big" onClick={() => scrollTo({ top: box.current!.offsetHeight * 0.76, behavior: 'smooth' })}>{t('Open the door', 'Buɗe ƙofa')}</button></Lens></motion.div></motion.div>}
    <motion.img className="man" src="/img/magaji.webp" alt={t(`Portrait of ${NAME} in a white turban`, `Hoton ${NAME} da farin rawani`)} style={still ? { x: '-50%' } : { opacity: manO, y: manY, scale: manS, x: '-50%' }} />
    <motion.div style={still ? { position: 'absolute', inset: 'auto 16px 5vh', display: 'grid', placeItems: 'center' } : { opacity: nm, y: nmY, position: 'absolute', inset: 'auto 16px 5vh', display: 'grid', placeItems: 'center', pointerEvents: pn as never }}><HeroCard /></motion.div>
  </div></section>
}
function HeroCard() {
  const { t } = useT(); const play = usePlayer((s) => s.play)
  return <Lens className="clear h-card" radius={34} style={{ width: 'min(720px,100%)' }}><div className="row wrap" style={{ padding: '16px 16px 16px 26px', gap: 14 }}><div className="grow" style={{ flexBasis: 260 }}><h2 style={{ fontSize: 'clamp(21px,2.4vw,28px)' }}>{NAME}</h2><p style={{ opacity: 0.92, marginTop: 4 }}>{t('Magajin Bugaje for fifty years,', 'Magajin Bugaje na shekara hamsin,')} <Life /></p></div><Btn kind="white" onClick={() => void play(0)}><Headphones />{t('Hear his story', 'Saurari tarihinsa')}</Btn></div></Lens>
}
function PortraitHero({ d }: { d: Design }) {
  const { t, pick } = useT(); const still = useStill(); const r = useRef<HTMLElement>(null); const { scrollYProgress: s } = useScroll({ target: r, offset: ['start start', 'end start'] }); const y = useTransform(s, [0, 1], [0, still ? 0 : 170]), k = useTransform(s, [0, 1], [1, still ? 1 : 1.12])
  return <section className="h-port" ref={r}><motion.div className="name" style={{ y }} aria-hidden initial={still ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.3, ease: [0.32, 0.72, 0, 1] }}>{t('Magaji', 'Magaji')}</motion.div>
    <motion.div style={{ position: 'absolute', inset: 0, scale: k, transformOrigin: '50% 100%' }}><motion.img src="/img/magaji.webp" alt={NAME} initial={still ? { x: '-50%' } : { x: '-50%', y: 90, opacity: 0 }} animate={{ x: '-50%', y: 0, opacity: 1 }} transition={{ duration: 1.2, delay: 0.15, ease: [0.32, 0.72, 0, 1] }} /></motion.div>
    <div style={{ position: 'absolute', inset: 'auto 0 0', height: '38%', background: 'linear-gradient(transparent,var(--indigo))' }} /><div style={{ position: 'absolute', inset: 'auto 16px clamp(20px,5vh,54px)', display: 'grid', placeItems: 'center' }}><h1 className="sr">{pick(d.title)}</h1><HeroCard /></div></section>
}
const YEARS: [string, string, string, string][] = [
  ['1764', '/img/vault.jpg', 'Malam Muhammadu Ara, the scholar this family descends from, is born in Dange-Shuni.', 'An haifi Malam Muhammadu Ara, malamin da wannan zuri’a ta fito daga gare shi, a Dange-Shuni.'],
  ['1901', '/img/gobarau.jpg', 'Muhammadu ɗan Giɗaɗo is born in the town of Ƙusa.', 'An haifi Muhammadu ɗan Giɗaɗo a garin Ƙusa.'],
  ['1928', '/img/palace.jpg', 'Sarkin Katsina Muhammadu Dikko names him Magajin Bugaje. He gives up his place to study in England.', 'Sarkin Katsina Muhammadu Dikko ya naɗa shi Magajin Bugaje. Ya haƙura da tafiya karatu Ingila.'],
  ['1970', '/img/eid1970.jpg', 'The family sits for a photograph on the day of Eid.', 'Iyali sun zauna aka ɗauki hoto a ranar sallar Idi.'],
  ['1978', '/img/dam.jpg', 'He dies after fifty years as Magaji. He leaves thirty-six living children.', 'Allah ya yi masa rasuwa bayan shekara hamsin yana Magaji. Ya bar ’ya’ya talatin da shida.'],
  ['2008', '/img/kofar-sauri.jpg', 'The yearly family gathering begins, so that the children know one another.', 'An fara taron zumunci na shekara-shekara, domin ’ya’ya su san juna.'],
]
function YearsHero({ d }: { d: Design }) {
  const { t, pick, lang } = useT(); const r = useRef<HTMLDivElement>(null); const go = (n: number) => r.current?.scrollBy({ left: n * Math.min(innerWidth * 0.86, 900), behavior: 'smooth' })
  return <section className="h-chr night"><h1 className="sr">{pick(d.title)}</h1><div className="tr" ref={r} tabIndex={0} aria-label={t('Years of the family', 'Shekarun iyali')} onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1) } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) } }}>{YEARS.map(([y, im, en, ha]) => <article className="yr" key={y}><img src={im} alt="" /><div><b className="num">{y}</b><p>{lang === 'ha' ? ha : en}</p></div></article>)}</div>
    <div style={{ position: 'absolute', zIndex: 3, insetInline: 0, bottom: 28, display: 'grid', placeItems: 'center' }}><Lens className="clear cap" radius={30}><Btn kind="none" icon onClick={() => go(-1)} aria-label={t('Earlier', 'Baya')}><SkipBack /></Btn><Btn kind="none" onClick={() => void usePlayer.getState().play(0)}><Headphones />{t('Hear the story', 'Saurari tarihin')}</Btn><Btn kind="none" icon onClick={() => go(1)} aria-label={t('Later', 'Gaba')}><SkipForward /></Btn></Lens></div></section>
}
function TreeHero({ d }: { d: Design }) {
  const { t, pick } = useT(); const ix = usePublicTree(); const cv = useRef<HTMLCanvasElement>(null); const still = useStill(); const nodes = useMemo(() => layoutTree(ix), [ix])
  useEffect(() => {
    const c = cv.current!, g = c.getContext('2d')!; const img = new Image(); img.src = '/img/portrait.jpg'; let f = 0; const t0 = performance.now()
    const step = (now: number) => { const W = c.clientWidth, H = c.clientHeight, r = Math.min(devicePixelRatio, 1.5); if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r) } const k = Math.max(W * 0.62, H) / 1900, p = still ? 1 : Math.min(1, (now - t0) / 3600), e = 1 - Math.pow(1 - p, 2.4); const wide = W > 860; drawTree(g, nodes, { x: wide ? W * 0.68 : W / 2, y: wide ? H * 0.52 : H * 0.37, k: wide ? k : W / 1500 }, W, H, NIGHT, { grow: e, img }); if (p < 1 || !img.complete) f = requestAnimationFrame(step) }
    f = requestAnimationFrame(step); const re = () => { cancelAnimationFrame(f); f = requestAnimationFrame(step) }; addEventListener('resize', re); img.onload = re; return () => { cancelAnimationFrame(f); removeEventListener('resize', re) }
  }, [nodes, still])
  return <section className="h-tree"><canvas ref={cv} role="img" aria-label={t('The family drawn as a round tree with the Magaji at its centre', 'Bishiyar iyali, Magaji a tsakiya')} /><div className="tx"><h1 style={{ fontSize: 'clamp(42px,6vw,84px)', letterSpacing: '-.045em', lineHeight: 0.98 }}>{pick(d.title)}</h1><p className="lead" style={{ color: '#fff', margin: '18px 0 24px' }}>{t('One man, and everyone who came from him. Each ring is a generation.', 'Mutum ɗaya, da duk waɗanda suka fito daga gare shi. Kowane zagaye tsara ɗaya ne.')}</p><Lens className="clear" radius={26} style={{ width: 'fit-content' }}><Link className="b" to="/houses"><TreePine />{t('See the forty houses', 'Ga gidaje arba’in')}</Link></Lens></div></section>
}
function BookHero({ d }: { d: Design }) {
  const { t, pick, lang } = useT(); const [open, set] = useState(false); useEffect(() => { const x = setTimeout(() => set(true), 1100); return () => clearTimeout(x) }, [])
  return <section className="h-book"><div><h1 style={{ fontSize: 'clamp(42px,6vw,84px)', letterSpacing: '-.045em', lineHeight: 0.98 }}>{pick(d.title)}</h1><p className="lead" style={{ margin: '20px 0 26px', maxWidth: '27em' }}>{t('In 2026 the family put his life and his descendants into a book. This is that book, with voices, and with room for what comes next.', 'A 2026 iyali suka rubuta tarihin rayuwarsa da zuri’arsa a littafi. Wannan shi ne littafin, tare da murya, da kuma wurin ƙara abin da zai biyo baya.')}</p><div className="row wrap"><Link className="b solid big" to="/story"><BookOpen />{t('Read the story', 'Karanta tarihin')}</Link><Btn size="big" onClick={() => void usePlayer.getState().play(0)}><Headphones />{t('Listen', 'Saurara')}</Btn></div></div>
    <div className="bookobj"><div className="pg"><h3 style={{ fontSize: 23, marginBottom: 12, fontFamily: 'var(--book)', letterSpacing: 0 }}>{t('Contents', 'Kumshiya')}</h3><ol>{STORY.map((c, i) => <li key={c.id}><button style={{ display: 'flex', width: '100%', minHeight: 40, alignItems: 'center', justifyContent: 'space-between', textAlign: 'left', borderTop: i ? '.5px solid #d9dbe4' : 0 }} onClick={() => void usePlayer.getState().play(i)}>{c[lang]}<span style={{ color: '#6a6f86' }}>{c.page}</span></button></li>)}</ol></div>
      <button className="cv" style={{ transform: open ? 'rotateY(-152deg)' : 'rotateY(0)' }} onClick={() => set(!open)} aria-label={t('Open or close the book', 'Buɗe ko rufe littafin')}><img src="/img/book-cover.jpg" alt={t('Cover of the book Magajin Bugaje', 'Bangon littafin Magajin Bugaje')} /></button></div></section>
}
function CourtHero({ d }: { d: Design }) {
  const { t, pick } = useT(); const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); const R = ({ onClick, title, sub, i }: { onClick: () => void; title: string; sub: string; i: number }) => <motion.button className="glass clear" onClick={onClick} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.15, duration: 0.8, delay: 0.1 + i * 0.07 }}><b>{title}</b><span style={{ opacity: 0.92 }}>{sub}</span></motion.button>
  return <section className="h-court"><img src="/gate/court.jpg" alt={t('An artist’s picture of a Hausa compound at dawn', 'Zanen gidan Hausawa da asuba')} /><div className="rooms"><div className="glass clear" style={{ background: 'rgba(14,18,48,.42)' }}><img src="/img/portrait.jpg" alt={NAME} style={{ width: 104, height: 126, objectFit: 'cover', borderRadius: 24 }} /><div><h1>{pick(d.title)}</h1><p style={{ fontSize: 19, marginTop: 12 }}>{pick(d.line)}</p></div></div>
    <R i={1} title={t('His life', 'Rayuwarsa')} sub={t('From an orphan in Ƙusa to fifty years as Magaji', 'Daga maraya a Ƙusa zuwa shekara hamsin yana Magaji')} onClick={() => go('story')} /><R i={2} title={t('Forty houses', 'Gidaje arba’in')} sub={t('One for each of his children', 'Ɗaya ga kowane ɗansa')} onClick={() => go('houses')} /><R i={3} title={t('The town', 'Garin Bugaje')} sub={t('A wall, three gates and Doka Hill', 'Ganuwa, ƙofa uku da Tsaunin Doka')} onClick={() => go('town')} /><R i={4} title={t('Listen', 'Saurara')} sub={t('The whole story, read aloud', 'Duk tarihin, ana karantawa')} onClick={() => void usePlayer.getState().play(0)} /></div></section>
}
function ListenHero({ d }: { d: Design }) {
  const { t, pick, lang } = useT(); const p = usePlayer(); const para = p.at[0] >= 0 ? STORY[p.ch].p[p.at[0]] : null; const say = para ? sentences(para[lang])[p.at[1]] : p.shown ? STORY[p.ch][lang] : t('Sit down. He is about to be remembered.', 'Zauna. Za a tuna da shi.')
  return <section className="h-lis"><img src="/gate/court.jpg" alt="" /><div className="in2"><h1 className="sr">{pick(d.title)}</h1><img className="face" src="/img/portrait.jpg" alt={NAME} /><div className="say"><AnimatePresence mode="wait"><motion.p key={say} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28 }}>{say}</motion.p></AnimatePresence></div>
    <Lens className="clear cap" radius={36}><Btn kind="none" icon onClick={() => p.next(-1)} aria-label={t('Previous chapter', 'Babin baya')}><SkipBack /></Btn><Btn kind="white" size="big" onClick={() => (p.shown ? p.toggle() : void p.play(0))}>{p.playing ? <Pause /> : <Play />}{p.playing ? t('Pause', 'Dakata') : t('Hear his story', 'Saurari tarihinsa')}</Btn><Btn kind="none" icon onClick={() => p.next(1)} aria-label={t('Next chapter', 'Babi na gaba')}><SkipForward /></Btn></Lens></div></section>
}
export const HEROES = { door: DoorHero, portrait: PortraitHero, chronicle: YearsHero, grove: TreeHero, book: BookHero, courtyard: CourtHero, listen: ListenHero }
export function Enter({ kind = 'solid' }: { kind?: 'solid' | 'white' }) { const { t } = useT(); const role = useStore((s) => s.access === 'in'); return <Link className={`b ${kind}`} to={role ? '/home' : '/sign-in'} aria-label={role ? t('Family home', 'Gidan iyali') : t('Sign in', 'Shiga')}><LogIn /><span className="lb">{role ? t('Family home', 'Gidan iyali') : t('Sign in', 'Shiga')}</span></Link> }
