import type { Lang, PublicFamily } from './store'
/* The story, the captions and the scenes were written with names and counts in them. The records are the truth:
   when a name or a number there is changed, the same words change wherever the site says them. */
/** How the texts of this site call some of the children. Only names of two words or more are followed, so that a cousin with the same first name is never renamed by mistake. */
const SAID: Record<number, string> = { 1: 'Hajiya Bilki', 10: 'Alhaji Mainasara', 13: 'Alhaji Muntari', 15: 'Malam Abba', 16: 'Dr. Usman', 17: 'Engr. Alhaji Bello', 18: 'Alhaji Namadi', 21: 'Prof. Idris', 22: 'Hajiya Zulai', 24: 'Alhaji Bashir', 25: 'Hajiya Mariya', 26: 'Alhaji Ibrahim', 27: 'Alhaji Ahmad', 29: 'Malam Abdulkarim', 32: 'Dr. Badiyya' }
const EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], ET = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const HA = ['sifili', 'ɗaya', 'biyu', 'uku', 'huɗu', 'biyar', 'shida', 'bakwai', 'takwas', 'tara', 'goma'], HT = ['', '', 'ashirin', 'talatin', 'arba’in', 'hamsin', 'sittin', 'saba’in', 'tamanin', 'casa’in']
export function inWords(n: number, l: Lang, cap = false) { const w = n < 0 || n > 99 ? String(n) : l === 'en' ? (n < 20 ? EN[n] : ET[Math.floor(n / 10)] + (n % 10 ? `-${EN[n % 10]}` : '')) : n <= 10 ? HA[n] : n < 20 ? `goma sha ${HA[n - 10]}` : HT[Math.floor(n / 10)] + (n % 10 ? ` da ${HA[n % 10]}` : ''); return cap ? w[0].toUpperCase() + w.slice(1) : w }
type Swap = (s: string) => string
let key = '', swap: Swap | null = null
/** What has to be said differently now, or nothing at all, which is the usual case and costs nothing. */
export function swapper(pub?: PublicFamily): Swap | null {
  if (!pub) return swap; const k = `${pub.children}|${pub.houses.map((h) => h.name ?? '').join('|')}`; if (k === key) return swap; key = k
  const rules: [RegExp, string | ((m: string) => string)][] = []
  for (const h of pub.houses) { const was = SAID[h.n]; if (was && h.name && h.name !== was) rules.push([new RegExp(`${was.replace(/\./g, '\\.')}(?![\\p{L}])`, 'gu'), h.name]) }
  if (pub.children !== 40 && pub.children > 0) { const c = (m: string, w: string) => (m[0] === m[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w); rules.push([/\bforty(?= (?:children|houses|names|doors|of them)\b)|(?<=\b(?:his|the) )forty(?=[.,;:!?]|$)/gi, (m) => c(m, inWords(pub.children, 'en'))], [/(?<=(?:['’]ya['’]yan?(?:sa|su)?|gidaje|ƙofofi|sunaye) )arba['’]in(?! da)/gi, (m) => c(m, inWords(pub.children, 'ha'))]) }
  swap = rules.length ? (s) => rules.reduce((a, [r, w]) => a.replace(r, w as string), s) : null; return swap
}
/** The same for a whole list or chapter, leaving addresses of pictures and pages alone. */
export function deep<T>(x: T, f: Swap, k = ''): T { return (typeof x === 'string' ? (/^(id|src|to|pic|photo|img|url|up|part|model|scene|chapter)$/.test(k) ? x : f(x)) : Array.isArray(x) ? x.map((y) => deep(y, f, k)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([a, b]) => [a, deep(b, f, a)])) : x) as T }
