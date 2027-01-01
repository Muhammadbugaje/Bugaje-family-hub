import { Hand, Mail, MessageCircle, Phone } from 'lucide-react'
import { useCan, useStore, useT } from '../lib/store'
import { grown, short, type Person } from '../lib/family'
import { Btn, toast } from '../ui/kit'
import { wa } from './Person'
/** May this person be reached here? Only a grown-up who has chosen to let the family see the number. The database holds the same rule. */
export const reach = (p: Person) => grown(p) && !p.died && !!p.share && !!(p.phone || p.email)
export function Reach({ p, size = 'small' }: { p: Person; size?: 'small' }) { const { t } = useT(); if (!reach(p)) return null; return <>{p.phone && <><a className={`b fill ${size}`} href={wa(p.phone)} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a><a className={`b fill ${size}`} href={`tel:${p.phone}`}><Phone />{t('Call', 'Kira')}</a></>}{p.email && <a className={`b fill ${size}`} href={`mailto:${p.email}`}><Mail />{t('Email', 'Imel')}</a>}</> }
export function useHello() {
  const { t } = useT(); const s = useStore()
  return async (p: Person) => { const y = await s.know(p.id, 'hello'); const n = short(p.name); toast(!y ? t('That was not sent. Check your connection and try again.', 'Ba a aika ba. Duba intanet ka sake gwadawa.') : !s.links.some((l) => l.person === p.id) ? t(`Kept. ${n} will see it once they have an account`, `An adana. ${n} zai gani idan ya sami asusu`) : reach(p) ? t(`Sent. You can also write to ${n} now`, `An aika. Kana iya rubuta wa ${n} yanzu`) : t(`Sent. ${n} will see your hello`, `An aika. ${n} zai ga gaisuwarka`), !y); return y }
}
export function SayHello({ p }: { p: Person }) { const { t } = useT(); const s = useStore(); const { write } = useCan(); const hello = useHello(); const was = s.knows.find((k) => k.user_id === s.uid && k.person === p.id && k.state === 'hello'); if (!s.meOk || s.me === p.id || p.gen < 1 || p.died || !grown(p)) return null; return was ? <span className="tag" style={{ minHeight: 40 }}><Hand size={15} />&nbsp;{t('You said hello', 'Ka gaishe shi')}</span> : <Btn size="small" disabled={!write} onClick={() => void hello(p)}><Hand />{t('Say hello', 'Gaishe shi')}</Btn> }
