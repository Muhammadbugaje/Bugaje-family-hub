import type { Kin } from '../lib/family'
import { useT } from '../lib/store'
export function Kinship({ k }: { k: Kin }) { const { lang } = useT(); return <div className="anc"><div className={`node ${k.main ? 'main' : ''}`}>{k.name}{k.role && <small>{k.role[lang === 'ha' ? 1 : 0]}</small>}{k.years && <small className="num">{k.years}</small>}</div>{k.kids && <div className={`kids ${k.kids.length > 4 ? 'many' : ''}`}>{k.kids.map((x) => <Kinship key={x.id} k={x} />)}</div>}</div> }
