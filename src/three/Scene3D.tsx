import { Minus, Plus, RotateCcw, RotateCw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { MotionValue } from 'motion/react'
import { useStore, useT } from '../lib/store'
import type { Index } from '../lib/family'
import { Btn, Lens, useStill } from '../ui/kit'
import { openStage, type StageApi } from './stage'
import { treeView } from './tree3d'
import { compoundView, villageView } from './village'
export interface SceneProps { kind: 'tree' | 'village' | 'house'; ix: Index; id?: string; at?: string | null; me?: string; onPick?: (id: string) => void; /** The page's scroll drives the picture instead of the pointer. */ guide?: MotionValue<number>; night?: boolean; children?: ReactNode; className?: string }
export default function Scene3D({ kind, ix, id, at, me, onPick, guide, night, children, className = '' }: SceneProps) {
  const { t, lang } = useT(); const box = useRef<HTMLDivElement>(null), api = useRef<StageApi>(); const still = useStill(); const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null); const [bad, setBad] = useState(false); const look = useStore((s) => `${s.themeOwn}${s.design.mode}`); const [dark, setDark] = useState(night ?? document.documentElement.dataset.mode === 'dark'); const cb = useRef(onPick); cb.current = onPick
  useEffect(() => { if (night === undefined) setDark(document.documentElement.dataset.mode === 'dark') }, [look, night])
  const focus = useMemo(() => { if (kind !== 'tree' || !at || at === 'm') return; const s = new Set<string>(); let p = ix.by.get(at); while (p) { s.add(p.id); p = p.parent ? ix.by.get(p.parent) : undefined } const w = (x: string) => (ix.kids.get(x) ?? []).forEach((k) => { s.add(k.id); w(k.id) }); w(at); return s }, [kind, at, ix])
  useEffect(() => {
    if (ix.list.length < 2 || !box.current) return
    const o = { dark }; const view = kind === 'tree' ? treeView(ix, { ...o, me, focus, root: at ?? undefined }) : kind === 'village' ? villageView(ix, { ...o, town: 'Bugaje', hill: t('Doka Hill', 'Tsaunin Doka') }) : compoundView(ix, id!, { ...o, room: t('Room', 'Ɗaki') }); if (!view) return
    let a: StageApi; try { a = openStage(box.current, view, { still: still || !!focus, dark, guided: !!guide, onPick: onPick ? (x) => cb.current?.(x) : undefined, onTip: setTip, label: kind === 'tree' ? t('The family as a tree in three dimensions', 'Bishiyar iyali a siffar 3D') : t('The houses in three dimensions', 'Gidaje a siffar 3D') }) } catch { setBad(true); return }
    api.current = a; const shift = guide && innerWidth > 860 ? 5 : 0; if (guide) a.guide(still ? 1 : guide.get(), shift); const off = guide && !still ? guide.on('change', (v) => a.guide(v, shift)) : undefined; if (at) a.to(at)
    return () => { off?.(); a.close(); api.current = undefined }
  }, [kind, ix, id, at, me, dark, still, lang, focus, guide])
  const who = tip && ix.by.get(tip.id)
  return <div ref={box} className={`s3 ${className}`}>{bad && <p className="mut" style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', padding: 30, textAlign: 'center' }}>{t('This device cannot draw in three dimensions. The flat view has everything too.', 'Wannan na’urar ba ta iya nuna 3D. Duba siffar 2D, komai yana can.')}</p>}{who?.name && <div className="tip glass" style={{ left: tip!.x + 14, top: tip!.y + 14, bottom: 'auto' }}>{who.name}</div>}{children}
    {!guide && !bad && <Lens className="cap float" radius={30} style={{ position: 'absolute', right: 14, bottom: 14 }}><Btn kind="none" icon onClick={() => api.current?.turn(-0.5)} aria-label={t('Turn', 'Juya')}><RotateCw /></Btn><Btn kind="none" icon onClick={() => api.current?.zoom(1 / 1.35)} aria-label={t('Smaller', 'Ƙarami')}><Minus /></Btn><Btn kind="none" icon onClick={() => api.current?.zoom(1.35)} aria-label={t('Larger', 'Babba')}><Plus /></Btn><Btn kind="none" icon onClick={() => api.current?.home()} aria-label={t('Show all of it', 'Nuna duka')}><RotateCcw /></Btn></Lens>}</div>
}
