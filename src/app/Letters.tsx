import { useRef, useState } from 'react'
import { useStore, useT, type Lang } from '../lib/store'
import { FILL, fill, lacking, letterOf, pretty, type Letter } from '../lib/invite'
import { factsFor } from './Invite'
import { Btn, Field, Seg } from '../ui/kit'
/** The messages that carry a one-time code, in the admin's own words. */
export function LettersEdit() {
  const { t, lang } = useT(); const d = useStore((s) => s.draft), ed = useStore((s) => s.editDraft), from = useStore((s) => s.name ?? ''); const [k, setK] = useState<'new' | 'again'>('new'), [l, setL] = useState<Lang>(lang), [way, setWay] = useState<'chat' | 'mail'>('chat'); const x = letterOf(d, k, l), box = useRef<HTMLTextAreaElement>(null)
  const put = (p: Partial<Letter>) => ed({ letters: { ...d.letters, [k]: { ...d.letters?.[k], [l]: { ...d.letters?.[k]?.[l], ...p } } } }); const miss = lacking(x[way]), changed = !!d.letters?.[k]?.[l]
  const add = (w: string) => { const b = box.current; if (!b) return; const a = b.selectionStart, v = x[way].slice(0, a) + w + x[way].slice(b.selectionEnd); put({ [way]: v }); requestAnimationFrame(() => { b.focus(); b.setSelectionRange(a + w.length, a + w.length) }) }
  const f = factsFor({ name: 'Aisha Bugaje', house: 1, email: 'aisha@example.com', code: 'K7PM-3XQD', from }, l)
  return <div className="stack"><p className="mut">{t('These go out when you make an account or a new code. The words in curly brackets are filled in for each person.', 'Ana aika waɗannan idan ka yi asusu ko sabuwar lamba. Ana cike kalmomin da ke cikin baka ga kowane mutum.')}</p>
    <div className="row wrap"><Seg label={t('Which message', 'Wane saƙo')} value={k} onChange={setK} items={[['new', t('New account', 'Sabon asusu')], ['again', t('New code', 'Sabuwar lamba')]]} /><Seg label={t('Language', 'Harshe')} value={l} onChange={setL} items={[['en', 'English'], ['ha', 'Hausa']]} /><Seg label={t('Sent by', 'Ta hanyar')} value={way} onChange={setWay} items={[['chat', 'WhatsApp'], ['mail', t('Email', 'Imel')]]} /></div>
    {way === 'mail' && <Field label={t('Subject', 'Take')}><input className="in" value={x.subject} maxLength={160} onChange={(e) => put({ subject: e.target.value })} /></Field>}
    <Field label={t('Message', 'Saƙo')}><textarea ref={box} className="in" style={{ minHeight: 300 }} maxLength={3000} lang={l} value={x[way]} onChange={(e) => put({ [way]: e.target.value })} /></Field>
    <div className="chips" role="group" aria-label={t('Add a word that fills itself in', 'Ƙara kalmar da ke cike kanta')}>{FILL.map(([w, en, ha]) => <button key={w} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => add(w)}>{t(en, ha)}</button>)}</div>
    {miss.length > 0 && <p role="alert" style={{ color: 'var(--bad)' }}>{t(`Without ${miss.join(', ')} the person cannot sign in.`, `Idan babu ${miss.join(', ')}, mutumin ba zai iya shiga ba.`)}</p>}
    {way === 'chat' && <p className="sm">{t('In WhatsApp, *stars* make words bold, and ```three back-ticks``` put the code in a box.', 'A WhatsApp, *taurari* suna sa rubutu ya yi kauri, ```alamomi uku``` kuma suna sa lambar a akwati.')}</p>}
    <b>{t('How it will look', 'Yadda zai kasance')}</b>{way === 'chat' ? <div className="bubble" lang={l}>{fill(x.chat, f).split('\n').map((y, i) => /^```.*```$/.test(y) ? <code key={i}>{y.slice(3, -3)}</code> : <p key={i}>{y.split(/(\*[^*]+\*)/).map((z, j) => (/^\*[^*]+\*$/.test(z) ? <b key={j}>{z.slice(1, -1)}</b> : z))}</p>)}</div> : <div style={{ borderRadius: 20, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: pretty(x.mail, f, l === 'ha' ? 'Buɗe ƙofar' : 'Open the door') }} />}
    {changed && <Btn onClick={() => ed({ letters: { ...d.letters, [k]: { ...d.letters?.[k], [l]: undefined } } })}>{t('Go back to the first words', 'Koma rubutun farko')}</Btn>}</div>
}
