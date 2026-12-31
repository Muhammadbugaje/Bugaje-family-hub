export interface Q { en: string; ha: string; a: [string, string][]; ok: number; page: string }
const Y = (...x: number[]): [string, string][] => x.map((n) => [String(n), String(n)])
const S = (...x: string[]): [string, string][] => x.map((n) => [n, n])
export const QUIZ: Q[] = [
  { en: 'In which year did Alhaji Muhammadu become Magajin Bugaje?', ha: 'A wace shekara Alhaji Muhammadu ya zama Magajin Bugaje?', a: Y(1901, 1917, 1928, 1978), ok: 2, page: '20' },
  { en: 'Where was Malam Muhammadu Ara from?', ha: 'Daga ina Malam Muhammadu Ara ya fito?', a: S('Dange-Shuni', 'Kano', 'Batagarawa', 'Tandama'), ok: 0, page: '13' },
  { en: 'Whose place was the Magaji given a chance to take, and gave up?', ha: 'Mene ne Magaji ya haƙura da shi don sarautar Bugaje?', a: [['Study in England', 'Karatu a Ingila'], ['The throne of Katsina', 'Sarautar Katsina'], ['A post in Lagos', 'Aiki a Legas'], ['A farm in Tandama', 'Gona a Tandama']], ok: 0, page: '9' },
  { en: 'How many gates did the wall of old Bugaje have?', ha: 'Ƙofofi nawa ganuwar tsohon garin Bugaje ke da su?', a: Y(1, 2, 3, 7), ok: 2, page: '15' },
  { en: 'Which hill stands over Bugaje?', ha: 'Wane tsauni ne ke kallon Bugaje?', a: [['Doka Hill', 'Tsaunin Doka'], ['Dala Hill', 'Tsaunin Dala'], ['Kuka Hill', 'Tsaunin Kuka'], ['Zuma Rock', 'Dutsen Zuma']], ok: 0, page: '15' },
  { en: 'Who looked after the town when the Magaji was away?', ha: 'Wa ke kula da garin idan Magaji ba ya nan?', a: S('Baba Wakili', 'Malam Lali', 'Alƙali Dodo', 'Mamman Dogo'), ok: 0, page: '24' },
  { en: 'Who became Magaji straight after him?', ha: 'Wa ya zama Magaji nan da nan bayansa?', a: S('Alhaji Muntari', 'Alhaji Mainasara', 'Ali Kaita', 'Alhaji Mannir'), ok: 0, page: '20' },
  { en: 'Who is Magajin Bugaje today, according to the book?', ha: 'Wane ne Magajin Bugaje a yau, bisa littafin?', a: S('Alhaji Mannir Mainasara', 'Alhaji Muntari', 'Ali Kaita', 'Alhaji Bashir'), ok: 0, page: '20' },
  { en: 'In which year did the yearly family gathering begin?', ha: 'A wace shekara aka fara taron zumunci na shekara-shekara?', a: Y(1978, 1996, 2008, 2016), ok: 2, page: 'x' },
  { en: 'When was the new town of Bugaje founded?', ha: 'Yaushe aka kafa sabon garin Bugaje?', a: Y(1764, 1803, 1842, 1901), ok: 2, page: '15' },
  { en: 'Who gathered the information for the book?', ha: 'Wa ya tattara bayanan littafin?', a: S('Usman Kabir Bugaje', 'Usman Nagogo', 'Ibrahim Maude', 'Mamman Dogo'), ok: 0, page: 'iii' },
  { en: 'How many wives did he marry over his life?', ha: 'Mata nawa ya aura a rayuwarsa?', a: Y(4, 9, 16, 21), ok: 2, page: '21' },
]
