import type { Design, Lang } from './store'
/* The message that goes out with a new account. The admin may rewrite every one of them in Settings.
   Words in curly brackets are filled in for each person. */
export interface Letter { chat: string; subject: string; mail: string }
export type Letters = Record<'new' | 'again', Record<Lang, Letter>>
export const FILL: [string, string, string][] = [['{name}', 'The name they are called', 'Sunan da ake kiransa'], ['{full}', 'Full name', 'Cikakken suna'], ['{house}', 'Their house', 'Gidansa'], ['{email}', 'The email they sign in with', 'Imel ɗin shiga'], ['{code}', 'The one-time code', 'Lambar shiga ta farko'], ['{link}', 'The page to open', 'Shafin da zai buɗe'], ['{days}', 'Days before the code stops', 'Kwanakin lambar'], ['{from}', 'Your name', 'Sunanka']]
export const LETTERS: Letters = {
  new: {
    en: { chat: `Assalamu alaikum {name},

*Your place in the Bugaje family home is ready.*
It holds our family tree, the story of Magajin Bugaje, our photographs and our people.

*1.* Open {link}
*2.* Your email: {email}
*3.* Your one-time code:

\`\`\`{code}\`\`\`

You will choose your own password straight away. The code works once, for {days} days. Please keep it to yourself.

{from}`, subject: 'Your key to the Bugaje family home', mail: `Assalamu alaikum {name},

Your place in the Bugaje family home is ready. It holds our family tree, the story of Magajin Bugaje, our photographs and our people.

Open this page:
{link}

Your email:
{email}

Your one-time code:
{code}

You will choose your own password straight away. The code works once, for {days} days. Please keep it to yourself.

{from}` },
    ha: { chat: `Assalamu alaikum {name},

*An shirya maka wurinka a gidan iyalan Bugaje.*
A ciki akwai bishiyar iyali, tarihin Magajin Bugaje, hotunanmu da mutanenmu.

*1.* Buɗe {link}
*2.* Imel ɗinka: {email}
*3.* Lambar shiga ta farko:

\`\`\`{code}\`\`\`

Nan take za ka zaɓi kalmar sirrinka. Lambar tana aiki sau ɗaya, cikin kwana {days}. Kada ka ba kowa.

{from}`, subject: 'Mabuɗinka na gidan iyalan Bugaje', mail: `Assalamu alaikum {name},

An shirya maka wurinka a gidan iyalan Bugaje. A ciki akwai bishiyar iyali, tarihin Magajin Bugaje, hotunanmu da mutanenmu.

Buɗe wannan shafin:
{link}

Imel ɗinka:
{email}

Lambar shiga ta farko:
{code}

Nan take za ka zaɓi kalmar sirrinka. Lambar tana aiki sau ɗaya, cikin kwana {days}. Kada ka ba kowa.

{from}` },
  },
  again: {
    en: { chat: `Assalamu alaikum {name},

Here is a *new code* for the Bugaje family home. Your old password no longer works.

Open {link}
Your email: {email}
Your one-time code:

\`\`\`{code}\`\`\`

You will choose a new password straight away. The code works once, for {days} days.

{from}`, subject: 'A new code for the Bugaje family home', mail: `Assalamu alaikum {name},

Here is a new code for the Bugaje family home. Your old password no longer works.

Open this page:
{link}

Your email:
{email}

Your one-time code:
{code}

You will choose a new password straight away. The code works once, for {days} days.

{from}` },
    ha: { chat: `Assalamu alaikum {name},

Ga *sabuwar lamba* ta gidan iyalan Bugaje. Tsohuwar kalmar sirri ta daina aiki.

Buɗe {link}
Imel ɗinka: {email}
Lambar shiga:

\`\`\`{code}\`\`\`

Nan take za ka zaɓi sabuwar kalmar sirri. Lambar tana aiki sau ɗaya, cikin kwana {days}.

{from}`, subject: 'Sabuwar lambar gidan iyalan Bugaje', mail: `Assalamu alaikum {name},

Ga sabuwar lamba ta gidan iyalan Bugaje. Tsohuwar kalmar sirri ta daina aiki.

Buɗe wannan shafin:
{link}

Imel ɗinka:
{email}

Lambar shiga:
{code}

Nan take za ka zaɓi sabuwar kalmar sirri. Lambar tana aiki sau ɗaya, cikin kwana {days}.

{from}` },
  },
}
export type Facts = { name: string; full: string; house: string; email: string; code: string; link: string; days: string; from: string }
export const letterOf = (d: Design, k: keyof Letters, l: Lang): Letter => ({ ...LETTERS[k][l], ...d.letters?.[k]?.[l] })
export const fill = (text: string, f: Facts) => text.replace(/\{(\w+)\}/g, (a, k: string) => (k in f ? f[k as keyof Facts] : a)).replace(/\n{3,}/g, '\n\n').trim()
/** Everything needed to sign in must be in the letter, or the person is left standing outside. */
export const lacking = (x: string) => ['{code}', '{link}', '{email}'].filter((k) => !x.includes(k))
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
/** The same letter laid out for an email: a card with the code in large letters and one button. Pasted into Gmail or Outlook it keeps its look. */
export function pretty(mail: string, f: Facts, open: string) {
  const C = `<div style="margin:6px 0 4px;padding:18px 20px;border-radius:14px;background:#eef1f9;text-align:center"><span style="font:700 30px/1.2 Menlo,Consolas,monospace;letter-spacing:4px;color:#12183d">${esc(f.code)}</span></div>`
  const body = fill(mail, { ...f, code: '\u0001', link: '\u0002' }).split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px">${esc(p).replace(/\n/g, '<br>').replace(/(<br>)?\u0001/, `</p>${C}<p style="margin:0">`).replace(/(<br>)?\u0002/, `</p><p style="margin:10px 0 18px"><a href="${esc(f.link)}" style="display:inline-block;padding:13px 26px;border-radius:99px;background:#1d3579;color:#ffffff;text-decoration:none;font-weight:600">${esc(open)}</a><br><span style="font-size:13px;color:#676d86">${esc(f.link.split('#')[0])}</span>`)}</p>`).join('')
  return `<div style="background:#e8ebf3;padding:28px 12px;font:400 16px/1.55 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#11162c"><div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:22px;overflow:hidden"><div style="background:#12183d;padding:22px 28px;color:#ffffff;font-size:20px;font-weight:700">Bugaje</div><div style="padding:28px 28px 18px">${body}</div></div></div>`
}
/** A Nigerian number as people write it, in the form WhatsApp wants. */
export const waNumber = (p?: string) => { const d = (p ?? '').replace(/[^\d+]/g, ''); if (!d) return ''; const n = d.startsWith('+') ? d.slice(1) : d.startsWith('00') ? d.slice(2) : d.startsWith('0') ? '234' + d.slice(1) : d; return n.length >= 10 && n.length <= 15 ? n : '' }
