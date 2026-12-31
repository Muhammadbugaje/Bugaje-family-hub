import { motion, useTransform, type MotionValue } from 'motion/react'
import { useRef } from 'react'
import { useList, useT } from '../lib/store'
import type { Place } from '../content/lists'
import { useGlide } from '../ui/scroll'
/* A map drawn from the real coordinates of each place. Two journeys: the Shehu's, and Malam Muhammadu Ara's to Katsina. */
const X0 = 4.1, X1 = 8.25, Y0 = 13.78, Y1 = 12.28, W = 1160, KX = W / (X1 - X0), KY = KX * 1.026, H = (Y0 - Y1) * KY
const at = (p: { lat?: number; lng?: number }): [number, number] => [(p.lng! - X0) * KX, (Y0 - p.lat!) * KY]
const curve = (a: [number, number][], bend = 0.13) => a.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const [u, v] = a[i - 1], mx = (x + u) / 2 + (y - v) * bend, my = (y + v) / 2 - (x - u) * bend; return `${d}Q${mx} ${my} ${x} ${y}` }, '')
const SIDE: Record<string, [number, number, 'start' | 'end' | 'middle']> = { bugaje: [-12, 26, 'end'], kusa: [-2, -14, 'end'], katsina: [14, 6, 'start'], zandam: [0, 0, 'start'], dange: [14, 20, 'start'], degel: [-13, 18, 'end'], sokoto: [12, -12, 'start'], rabah: [4, 26, 'start'], gudu: [14, -8, 'start'], gwandu: [14, 14, 'start'] }
export function RouteMap({ pick, on, only }: { pick?: (p: Place) => void; on?: string; only?: boolean }) {
  const { t } = useT(); const r = useRef<HTMLDivElement>(null); const p = useGlide(r, ['start 0.8', 'center 0.45']); const all = useList('places').filter((x) => x.lat && x.lng); const by = new Map(all.map((x) => [x.id, x])); const list = all.filter((x) => { const [a, b] = at(x); return a > 0 && a < W && b > 0 && b < H && x.id !== 'zandam' })
  const way = (...id: string[]) => id.map((x) => by.get(x)).filter((x): x is Place => !!x).map(at); const shehu = way('degel', 'gudu', 'gwandu', 'sokoto'), ara = way('dange', 'katsina', 'kusa')
  return <div className="route" ref={r}><div className="scroller" tabIndex={0} aria-label={t('Map of the two journeys', 'Taswirar tafiya biyu')}><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('Map from Sokoto to Katsina with the places in the story', 'Taswira daga Sakkwato zuwa Katsina da wuraren da tarihin ya ambata')}>
    {[5, 6, 7, 8].map((x) => <line key={x} x1={(x - X0) * KX} x2={(x - X0) * KX} y1="0" y2={H} className="gr" />)}{[13.5, 13, 12.5].map((y) => <line key={y} x1="0" x2={W} y1={(Y0 - y) * KY} y2={(Y0 - y) * KY} className="gr" />)}
    {shehu.length > 1 && <Way d={curve(shehu, 0.16)} p={p} a={0} b={0.5} c="var(--mark)" />}{ara.length > 1 && <Way d={curve(ara)} p={p} a={0.4} b={1} c="var(--c2)" wide />}
    {list.map((x) => { const [a, b] = at(x), s = SIDE[x.id] ?? [13, 5, 'start']; const big = x.kind === 'family'; return <g key={x.id} className={`pl ${on === x.id ? 'on' : ''} ${big ? 'big' : ''}`} transform={`translate(${a} ${b})`} onClick={() => pick?.(x)} style={{ cursor: pick ? 'pointer' : undefined }}><circle r="22" fill="transparent" /><circle r={big ? 7 : 5} className="dt" /><text x={s[0]} y={s[1]} textAnchor={s[2]}>{t(x.en, x.ha)}</text></g> })}
    <g transform={`translate(26 ${H - 22})`} className="sc"><path d={`M0 -7V0H${(50 / 108.4) * KX}V-7`} /><text x={(50 / 108.4) * KX + 10} y="1">50 km</text></g></svg></div>
    {!only && <div className="row wrap sm" style={{ gap: 22, marginTop: 14 }}><span className="row" style={{ gap: 9 }}><i style={{ width: 26, height: 4, borderRadius: 4, background: 'var(--mark)' }} />{t('The Shehu: Degel, Gudu, Gwandu, Sokoto', 'Shehu: Degel, Gudu, Gwandu, Sakkwato')}</span><span className="row" style={{ gap: 9 }}><i style={{ width: 26, height: 4, borderRadius: 4, background: 'var(--c2)' }} />{t('Muhammadu Ara: Dange-Shuni, Katsina, Ƙusa', 'Muhammadu Ara: Dange-Shuni, Katsina, Ƙusa')}</span><span>{t('The lines join the places. The exact roads are not known.', 'Layukan sun haɗa wuraren ne kawai. Ba a san ainihin hanyoyin ba.')}</span></div>}</div>
}
function Way({ d, p, a, b, c, wide }: { d: string; p: MotionValue<number>; a: number; b: number; c: string; wide?: boolean }) { const l = useTransform(p, [a, b], [0, 1]); return <motion.path d={d} fill="none" stroke={c} strokeWidth={wide ? 5 : 3.4} strokeLinecap="round" style={{ pathLength: l }} /> }
