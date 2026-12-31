import { useId } from 'react'
import { short } from '../lib/family'
/* The arch of the family's own logo. Point at a door and it opens. */
const ARCH = 'M8 152V70C8 36 28 14 60 4c32 10 52 32 52 66v82Z', IN = 'M22 152V73c0-26 14-43 38-52 24 9 38 26 38 52v79Z'
const TRI = [[15, 140], [15, 122], [15, 104], [15, 86], [18, 68], [25, 51], [36, 37], [50, 26]]
export function Door({ n, name, years, inside, gone, open, onClick }: { n: number; name: string; years?: string; inside: string; gone?: boolean; open?: boolean; onClick?: () => void }) {
  const id = useId(); const col = ['#0f6b45', '#1d3579', '#b4562a'][n % 3]
  return <button type="button" className={`door ${open ? 'open' : ''}`} onClick={onClick} aria-label={`${n}. ${name}${years ? ', ' + years : ''}. ${inside}`}>
    <span className="fr"><svg viewBox="0 0 120 152" aria-hidden>
      <defs><clipPath id={id}><path d={IN} /></clipPath><linearGradient id={id + 'g'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffd999" /><stop offset="1" stopColor="#e89b45" /></linearGradient><linearGradient id={id + 'w'} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#5d3219" /><stop offset=".5" stopColor="#7d4825" /><stop offset="1" stopColor="#5d3219" /></linearGradient></defs>
      <path d={ARCH} fill="#f6efe2" stroke="#15204d" strokeWidth="3.4" strokeLinejoin="round" />
      {TRI.map(([x, y], i) => [0, 1].map((s) => <path key={i + '-' + s} d="M-4.6 5h9.2L0-4Z" fill={['#b4562a', '#0f6b45', '#1d3579'][(i + n) % 3]} transform={`translate(${s ? 120 - x : x} ${y}) rotate(${(s ? -1 : 1) * (i < 4 ? 90 : 62 - (i - 4) * 11)})`} />))}
      <g clipPath={`url(#${id})`}><path d={IN} fill={`url(#${id}g)`} />
        <text className="in-n" x="60" y="98" textAnchor="middle" fontSize="9.4" fontWeight="650" fill="#43240f">{inside.split('\n').map((l, i) => <tspan key={i} x="60" dy={i ? 12 : 0}>{l}</tspan>)}</text>
        {[0, 1].map((s) => <g key={s} className={`lf ${s ? 'r' : 'l'}`}><rect x={s ? 60 : 20} y="16" width="40" height="138" fill={`url(#${id}w)`} />{[58, 88, 118].map((y) => <g key={y}><rect x={s ? 60 : 20} y={y} width="40" height="4.4" fill="#2c160a" />{[0, 1, 2, 3].map((i) => <circle key={i} cx={(s ? 65 : 26) + i * 9.4} cy={y + 2.2} r="1.4" fill="#e3b155" />)}</g>)}</g>)}
        <path d="M60 18v136" stroke="#2c160a" strokeWidth="1.2" className="no" /></g>
      <path d={IN} fill="none" stroke="#c18a2c" strokeWidth="1.6" />
      <g className="no"><circle cx="60" cy="76" r="14.5" fill={col} stroke="#e3b155" strokeWidth="1.8" /><text x="60" y="81.4" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{n}</text></g>
    </svg></span><span><b>{short(name)}</b>{years && <small className="sm num" style={{ display: 'block' }}>{years}{gone ? '' : ''}</small>}</span></button>
}
