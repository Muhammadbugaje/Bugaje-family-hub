import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { VoicePick } from './Voices'
import { usePic, useStore, useT, useTell } from '../lib/store'
import { clock, usePlayer, useNarrators, useStory, useVoiceIn, VOICES } from '../lib/player'
import { Btn, Lens, Sheet } from './kit'
export function Player() {
  const { t } = useT(), lang = useTell(); const story = useStory(), pic = usePic(); const p = usePlayer(); const { rate, set } = useStore(), voice = useVoiceIn(lang); const people = useNarrators(lang), all = [...people, ...VOICES.filter((x) => x.lang === lang)]; const bar = useRef<HTMLDivElement>(null)
  const at = (e: React.PointerEvent) => { const r = bar.current!.getBoundingClientRect(); p.seek(((e.clientX - r.left) / r.width) * p.dur) }
  const rates = [0.8, 1, 1.2, 1.5]; const [open, setOpen] = useState(false)
  return <AnimatePresence>{p.shown && <motion.div className="player" style={{ x: 0 }} initial={{ opacity: 0, y: 90, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 90, scale: 0.94 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.55 }}>
    <Lens radius={30} className="pl-bg" style={{ position: 'absolute', inset: 0, zIndex: -1, ['--gl' as string]: 0.85 }} aria-hidden>{null}</Lens>
    <img className="art" src={pic('/img/portrait.jpg')} alt="" /><div className="grow"><div className="row sp" style={{ gap: 8 }}><b className="trunc" style={{ fontSize: 15 }}>{story[p.ch]?.[lang]}</b><span className="sm num x">{p.stale ? t('The words were changed. Record this chapter again.', 'An canja rubutun. A sake naɗar wannan babin.') : p.error ? t('This recording could not be played', 'An kasa kunna wannan murya') : `${clock(p.time)} / ${clock(p.dur)}`}</span></div>
      <div className="bar" ref={bar} role="slider" tabIndex={0} aria-label={t('Position', 'Wuri')} aria-valuemin={0} aria-valuemax={Math.round(p.dur)} aria-valuenow={Math.round(p.time)} aria-valuetext={clock(p.time)} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at(e) }} onPointerMove={(e) => { if (e.buttons) at(e) }} onKeyDown={(e) => { if (e.key === 'ArrowRight') p.seek(p.time + 5); if (e.key === 'ArrowLeft') p.seek(p.time - 5) }}><i><b style={{ transform: `scaleX(${p.dur ? p.time / p.dur : 0})` }} /></i></div></div>
    <div className="row" style={{ gap: 0 }}><Btn kind="none" icon className="x" onClick={() => p.next(-1)} disabled={!p.ch} aria-label={t('Previous chapter', 'Babin baya')}><SkipBack /></Btn><Btn kind="solid" icon onClick={p.toggle} aria-label={p.playing ? t('Pause', 'Dakata') : t('Play', 'Kunna')}>{p.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</Btn><Btn kind="none" icon onClick={() => p.next(1)} disabled={p.ch === story.length - 1} aria-label={t('Next chapter', 'Babi na gaba')}><SkipForward /></Btn>
      <Btn kind="none" className="x num" style={{ padding: '0 10px', fontSize: 14 }} onClick={() => set({ rate: rates.find((x) => x > rate + 0.01) ?? rates[0] })} aria-label={t(`Speed ${rate}`, `Gudu ${rate}`)}>{rate}×</Btn>
      {!p.own && <Btn kind="none" className="vb" style={{ padding: '0 8px', fontSize: 14 }} onClick={() => setOpen(true)} aria-label={t('Choose the voice', 'Zaɓi murya')}>{(all.find((v) => v.id === voice) ?? all[people.length])?.name.split(' ').pop()}</Btn>}
      <Btn kind="none" icon onClick={p.stop} aria-label={t('Close the player', 'Rufe')}><X /></Btn></div><Sheet open={open} onClose={() => setOpen(false)} title={t('How you hear it', 'Yadda kake ji')} width={520}><VoicePick /></Sheet></motion.div>}</AnimatePresence>
}
