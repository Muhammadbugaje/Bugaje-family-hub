/* Everything on the public site that is a list. The admin can change each one in Settings; these are the starting versions. */
import { FILM } from './film'
export interface Moment { y: string; en: string; ha: string; pic?: string; big?: boolean }
export interface Office { name: string; from: number; to: number; us?: boolean; id?: string }
export interface Place { id: string; en: string; ha: string; lat?: number; lng?: number; q?: string; zoom: number; kind: 'family' | 'history'; more_en: string; more_ha: string; chapter?: string }
export interface Photo { src: string; en: string; ha: string; by?: string; c: number; h: number; url?: string }
export interface NavItem { to: string; en: string; ha: string; off?: boolean }
export interface Rel { id: string; up?: string; name: string; en?: string; ha?: string; years?: string; photo?: string; main?: boolean }
export interface Spot { en: string; ha: string; x: number; y: number; more_en: string; more_ha: string }
/** One stop on the long walk through the story: which scene stands there, the hour of the day, the words, and perhaps an old picture or map. */
export interface Stop { id: string; scene: string; light: string; year?: string; en: string; ha: string; more_en: string; more_ha: string; pic?: string; by?: string; url?: string; chapter?: string; off?: boolean }
export interface Lists { film: Stop[]; line: Moment[]; magajis: Office[]; sarkis: Office[]; places: Place[]; photos: Photo[]; nav: NavItem[]; kin: Rel[]; spots: Spot[] }

const NAV: NavItem[] = [{ to: '/story', en: 'Story', ha: 'Tarihi' }, { to: '/history', en: 'History', ha: 'Sarauta' }, { to: '/map', en: 'Places', ha: 'Wurare' }, { to: '/town', en: 'Town', ha: 'Gari' }, { to: '/houses', en: 'Houses', ha: 'Gidaje' }, { to: '/photos', en: 'Photos', ha: 'Hotuna' }, { to: '/book', en: 'The book', ha: 'Littafi' }]
const LINE: Moment[] = [
  { y: '1493', en: 'The jurist Muhammad al-Maghili visits Katsina, already a city of learning.', ha: 'Babban malami Muhammad al-Maghili ya ziyarci Katsina, birnin ilimi tun a lokacin.', pic: '/img/gobarau.jpg' },
  { y: '1754', en: 'Usman dan Fodio is born at Maratta, in Gobir.', ha: 'An haifi Shehu Usman ɗan Fodiyo a Maratta, ƙasar Gobir.', pic: '/img/gobarau-tower.jpg', big: true },
  { y: '1764', en: 'Malam Muhammadu Ara, the scholar this family descends from, is born in Dange-Shuni.', ha: 'An haifi Malam Muhammadu Ara, malamin da wannan zuri’a ta fito daga gare shi, a Dange-Shuni.', pic: '/img/vault.jpg', big: true },
  { y: '1804', en: 'The Shehu leaves Degel for Gudu. His people give him their promise there.', ha: 'Shehu ya yi hijira daga Degel zuwa Gudu. A can mutane suka yi masa mubaya’a.', pic: '/gate/court.jpg', big: true },
  { y: '1809', en: 'Muhammad Bello builds Sokoto on a hill above the river.', ha: 'Muhammadu Bello ya gina Sakkwato a kan tudu, a bakin kogi.', pic: '/img/sokoto1890.jpg', big: true },
  { y: '1817', en: 'Usman dan Fodio dies in Sokoto.', ha: 'Allah ya yi wa Shehu Usman ɗan Fodiyo rasuwa a Sakkwato.' },
  { y: '1842', en: 'The new town of Bugaje is founded and walled.', ha: 'An kafa sabon garin Bugaje, an yi masa ganuwa.', pic: '/img/kofar-uku.jpg', big: true },
  { y: '1901', en: 'Muhammadu ɗan Giɗaɗo is born in the town of Ƙusa.', ha: 'An haifi Muhammadu ɗan Giɗaɗo a garin Ƙusa.', pic: '/img/gobarau.jpg', big: true },
  { y: '1903', en: 'The British army comes to the gates of Katsina.', ha: 'Sojojin Ingila suka iso ƙofofin Katsina.' },
  { y: '1917', en: 'His father, Magaji Giɗe, leaves the title of Ƙusa and moves to Tandama.', ha: 'Mahaifinsa, Magaji Giɗe, ya bar sarautar Ƙusa ya koma Tandama.' },
  { y: '1921', en: 'Katsina College is founded.', ha: 'An kafa Kwalejin Katsina.' },
  { y: '1928', en: 'Sarkin Katsina Muhammadu Dikko names him Magajin Bugaje. He gives up his place to study in England.', ha: 'Sarkin Katsina Muhammadu Dikko ya naɗa shi Magajin Bugaje. Ya haƙura da tafiya karatu Ingila.', pic: '/img/palace.jpg', big: true },
  { y: '1970', en: 'The family sits for a photograph on the day of Eid.', ha: 'Iyali sun zauna aka ɗauki hoto a ranar sallar Idi.', pic: '/img/eid1970.jpg', big: true },
  { y: '1978', en: 'He dies after fifty years as Magaji. His son Alhaji Muntari follows him.', ha: 'Allah ya yi masa rasuwa bayan shekara hamsin yana Magaji. Ɗansa Alhaji Muntari ya gaje shi.', pic: '/img/dam.jpg', big: true },
  { y: '2000', en: 'Another son, Alhaji Mainasara, becomes Magaji.', ha: 'Wani ɗansa, Alhaji Mainasara, ya zama Magaji.' },
  { y: '2008', en: 'The yearly family gathering begins, so that the children know one another.', ha: 'An fara taron zumunci na shekara-shekara, domin ’ya’ya su san juna.', pic: '/img/kofar-sauri.jpg', big: true },
  { y: '2016', en: 'His grandson, Alhaji Mannir Mainasara, becomes the eighth Magajin Bugaje.', ha: 'Jikansa, Alhaji Mannir Mainasara, ya zama Magajin Bugaje na takwas.' },
  { y: '2026', en: 'The family publishes his life in a book.', ha: 'Iyali sun wallafa tarihin rayuwarsa a littafi.', pic: '/img/book-cover.jpg' },
]
/* Coordinates come from OpenStreetMap and GeoNames. Where a place could not be found on a map, only a search is given. */
const PLACES: Place[] = [
  { id: 'bugaje', en: 'Bugaje', ha: 'Bugaje', lat: 12.98828, lng: 7.37422, zoom: 14, kind: 'family', chapter: 'town', more_en: 'The town he led for fifty years. The Tukuɗu stream runs by it and Doka Hill stands over it.', more_ha: 'Garin da ya yi wa sarauta shekara hamsin. Ƙoramar Tukuɗu tana gefensa, Tsaunin Doka yana kallonsa.' },
  { id: 'kusa', en: 'Ƙusa', ha: 'Ƙusa', lat: 13.07278, lng: 7.48631, zoom: 13, kind: 'family', chapter: 'kusa', more_en: 'The camp Muhammadu Ara chose, which his children made into a town. The Magaji was born here in 1901.', more_ha: 'Sansanin da Muhammadu Ara ya zaɓa, wanda ’ya’yansa suka mayar da shi gari. A nan aka haifi Magaji a 1901.' },
  { id: 'dange', en: 'Dange-Shuni', ha: 'Dange-Shuni', lat: 12.85224, lng: 5.34578, zoom: 12, kind: 'family', chapter: 'roots', more_en: 'Where Malam Muhammadu Ara came from. He set out from the Shehu’s side for Katsina with his brother Yusufa and their families.', more_ha: 'Garin da Malam Muhammadu Ara ya fito. Ya tashi daga wajen Shehu zuwa Katsina tare da ƙanensa Yusufa da iyalansu.' },
  { id: 'zandam', en: 'Zandam', ha: 'Zandam', lat: 12.97496, lng: 7.42366, zoom: 12, kind: 'family', chapter: 'flags', more_en: 'The home of Ummarun Dunyawa, who was Muhammadu Ara’s host. The map point is the Zandam stream.', more_ha: 'Garin Ummarun Dunyawa, mai masaukin Muhammadu Ara. Wurin da aka nuna a taswira ƙoramar Zandam ce.' },
  { id: 'tandama', en: 'Tandama', ha: 'Tandama', lat: 11.46782, lng: 7.47394, zoom: 12, kind: 'family', chapter: 'kusa', more_en: 'The Magaji’s father moved here in 1917 when he put down the title of Ƙusa.', more_ha: 'Mahaifin Magaji ya koma nan a 1917 da ya ajiye sarautar Ƙusa.' },
  { id: 'katsina', en: 'Katsina', ha: 'Katsina', lat: 12.98889, lng: 7.60083, zoom: 13, kind: 'history', chapter: 'oldkatsina', more_en: 'The old city, its palace and its gates. The Magaji grew up and studied here.', more_ha: 'Tsohon birni, da fadarsa da ƙofofinsa. A nan Magaji ya girma ya yi karatu.' },
  { id: 'gobarau', en: 'The Gobarau Minaret', ha: 'Hasumiyar Gobarau', q: 'Gobarau Minaret, Katsina', zoom: 17, kind: 'history', chapter: 'oldkatsina', more_en: 'The tower of the old mosque of Katsina, where people came to study.', more_ha: 'Hasumiyar tsohon masallacin Katsina, inda mutane suke zuwa neman ilimi.' },
  { id: 'palace', en: 'The Emir’s palace', ha: 'Gidan Korau', q: 'Emir Palace, Katsina', zoom: 17, kind: 'history', chapter: 'times', more_en: 'The palace of the Emirs of Katsina.', more_ha: 'Fadar Sarakunan Katsina.' },
  { id: 'degel', en: 'Degel', ha: 'Degel', lat: 12.86308, lng: 5.04846, zoom: 12, kind: 'history', chapter: 'shehu', more_en: 'The Shehu grew up here and opened his school here. Maps show more than one Degel; this is the one in Sokoto State.', more_ha: 'A nan Shehu ya girma ya kuma buɗe makarantarsa. Akwai Degel fiye da ɗaya a taswira; wannan na jihar Sakkwato ne.' },
  { id: 'gudu', en: 'Gudu', ha: 'Gudu', lat: 13.45961, lng: 4.45126, zoom: 11, kind: 'history', chapter: 'hijra', more_en: 'Where the Shehu and his people came in February 1804, and where they gave him their promise.', more_ha: 'Inda Shehu da jama’arsa suka je a watan Fabrairu 1804, a can suka yi masa mubaya’a.' },
  { id: 'gwandu', en: 'Gwandu', ha: 'Gwandu', lat: 12.48938, lng: 4.62779, zoom: 12, kind: 'history', chapter: 'war', more_en: 'The first settled base of the community, from 1805.', more_ha: 'Wurin zama na farko na jama’ar, daga 1805.' },
  { id: 'rabah', en: 'Rabah', ha: 'Rabah', lat: 13.00196, lng: 5.79453, zoom: 12, kind: 'history', chapter: 'flags', more_en: 'The three scholars of Katsina waited here for Muhammad Bello, and one of them received the flag.', more_ha: 'A nan malaman Katsina uku suka jira Muhammadu Bello, ɗaya daga cikinsu ya karɓi tuta.' },
  { id: 'sokoto', en: 'Sokoto', ha: 'Sakkwato', lat: 13.06688, lng: 5.2488, zoom: 14, kind: 'history', chapter: 'sokoto', more_en: 'Built by Muhammad Bello in 1809. The Shehu lived his last two years here and is buried here.', more_ha: 'Muhammadu Bello ne ya gina shi a 1809. Shehu ya yi shekaru biyunsa na ƙarshe a nan, a nan kuma aka binne shi.' },
  { id: 'dallaje', en: 'Dallaje', ha: 'Dallaje', lat: 12.69561, lng: 7.91743, zoom: 12, kind: 'history', chapter: 'change', more_en: 'The home of Ummarun Dallaje, who carried the flag back to Katsina.', more_ha: 'Garin Ummarun Dallaje, wanda ya kawo tuta Katsina.' },
  { id: 'dutsinma', en: 'Dutsin-Ma', ha: 'Dutsin-Ma', lat: 12.40675, lng: 7.52729, zoom: 12, kind: 'history', chapter: 'flags', more_en: 'The home of Malam Na-Alhaji, the eldest of the three.', more_ha: 'Garin Malam Na-Alhaji, babba a cikin su ukun.' },
]
const SPOTS: Spot[] = [
  { en: 'The dam', ha: 'Dam', x: 86, y: 74, more_en: 'The north gate of the old town looked towards the dam. Muhammadu ɗan Giɗaɗo used to cross it by boat, people came to fish in it, and the gardens beside it were known far around.', more_ha: 'Ƙofar arewa ta tsohon garin tana kallon dam. Muhammadu ɗan Giɗaɗo yakan hau jirgin ruwa a cikinsa, mutane suna zuwa su kama kifi, kuma lambunan da ke gefensa sun shahara.' },
  { en: 'Doka Hill', ha: 'Tsaunin Doka', x: 72, y: 57, more_en: 'It stands over the town. People say Buga, who founded Bugaje, is buried below it to the west, in a long grave ringed with stones that people still visit.', more_ha: 'Yana kallon garin. Ana cewa kabarin Buga, wanda ya kafa Bugaje, yana ƙasan tsaunin daga yamma, an kewaye shi da duwatsu, kuma har yanzu mutane na ziyara.' },
  { en: 'The compounds', ha: 'Gidaje', x: 17, y: 76, more_en: 'Everyone knew everyone. In whatever house you entered, you would eat until you were full.', more_ha: 'Kowa ya san kowa, kuma duk inda ka shiga za ka ci ka ƙoshi.' },
  { en: 'The yearly games', ha: 'Wasannin shekara', x: 48, y: 88, more_en: 'Sharo and kalankuwa were held every year, and people came from the villages around and from as far as Niger.', more_ha: 'Ana yin sharo da kalankuwa duk shekara, mutane na zuwa daga ƙauyuka maƙwabta har ma da ƙasar Nijar.' },
]
const PHOTOS: Photo[] = [
  { src: '/img/eid1970.jpg', c: 7, h: 470, en: 'Eid, around 1970. Standing, from the right as the book names them: Prof. Idris, Engr. Alhaji Bello, Alhaji Namadi, Dr. Usman, with Alhaji Bashir at the side. Seated: Alhaji Muntari holding Alhaji Dikko, the Magaji holding Dr. Badiyya, Hajiya Babba, Hajiya Zulai and Malam Abba. In front: Hajiya Mariya, Alhaji Ahmad (Durbi), Alhaji Ibrahim (Baba Iro) and Hajiya Binta (Yaya Atta).', ha: 'Ranar sallar Idi, wuraren 1970. A tsaye a hannun dama akwai Prof. Idris da Engr. Alhaji Bello da Alhaji Namadi da Dr. Usman da kuma Alhaji Bashir a gefensa. A zaune, Alhaji Muntari ne riƙe da Alhaji Dikko, sai Magaji yana ɗauke da Dr. Badiyya, sai Hajiya Babba, Hajiya Zulai, sai Malam Abba. A gabansa Hajiya Mariya, Alhaji Ahmad (Durbi), Alhaji Ibrahim (Baba Iro) sai Hajiya Binta (Yaya Atta).', by: 'Magajin Bugaje, p. 22' },
  { src: '/img/dam.jpg', c: 5, h: 470, en: 'Sarkin Katsina Usman Nagogo, Sarkin Sulluɓawa Alhaji Husaini Usman Nagogo, Magajin Bugaje Alhaji Muhammadu and others, looking at the damage to the farms after the dam broke.', ha: 'Sarkin Katsina Usman Nagogo da Sarkin Sulluɓawa Alhaji Husaini Usman Nagogo da Magajin Bugaje Alhaji Muhammadu da sauran tawagar Sarki, yayin da suke duba ɓarnar da dam ya yi a gonaki sakamakon fashewa da ya yi.', by: 'Magajin Bugaje, p. 19' },
  { src: '/img/wakili.jpg', c: 4, h: 420, en: 'Alhaji Ibrahim, son of Sarkin Sulluɓawa Shehu, known as Baba Wakili (1917–1977).', ha: 'Alhaji Ibrahim ɗan Sarkin Sulluɓawa Shehu, Wakilin Bugaje (1917–1977).', by: 'Magajin Bugaje, p. 25' },
  { src: '/img/abdu.jpg', c: 4, h: 420, en: 'ACP Abdu Bugaje, police officer (1940–1987). He grew up in the Magaji’s house.', ha: 'Marigayi ACP Abdu Bugaje (1940–1987). Ya tashi a gidan Magaji.', by: 'Magajin Bugaje, p. 25' },
  { src: '/img/gobarau.jpg', c: 4, h: 420, en: 'The Gobarau Minaret in Katsina.', ha: 'Hasumiyar Gobarau a Katsina.', by: 'Musa Vacho77, Wikimedia Commons, CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Gobarau_01.jpg' },
]
/* Page 20: everyone who held the title of Magajin Bugaje. */
const MAGAJIS: Office[] = [
  { name: 'Mallam Lali', from: 1909, to: 1913 }, { name: 'Mallam Abe', from: 1913, to: 1916 },
  { name: 'Muhamman Naganga', from: 1916, to: 1928 }, { name: 'Muhammadu ɗan Giɗaɗo', from: 1928, to: 1978, us: true, id: 'm' },
  { name: 'Muntari ɗan Muhammadu', from: 1978, to: 1982, us: true, id: 'h13' }, { name: 'Ali Kaita ɗan Sarkin Kaita Haruna', from: 1982, to: 2000 },
  { name: 'Mainasara ɗan Muhammadu', from: 2000, to: 2016, us: true, id: 'h10' }, { name: 'Mannir ɗan Mainasara', from: 2016, to: 0, us: true, id: 'h10-6' },
]
const SARKIS: Office[] = [
  { name: 'Mal. Ummarun Dunyawa', from: 1803, to: 1842 }, { name: 'Abubakar ɗan Ummarun Dunyawa', from: 1842, to: 1889 },
  { name: 'Ibrahim, jikan Ummarun Dunyawa', from: 1889, to: 1897 }, { name: 'Sada, jikan Ummarun Dunyawa', from: 1897, to: 1909 },
  { name: 'Shehu ɗan Abdulkarim ɗan Muhammadu Ara', from: 1909, to: 1926 },
]
/* Page 13 and Appendix II: the generations before and beside the Magaji. */
const KIN: Rel[] = [
  { id: 'ara', name: 'Malam Muhammadu Ara', en: 'Scholar, founder of Ƙusa', ha: 'Malami, wanda ya kafa Ƙusa', years: '1764' },
  { id: 'abdulkarim', up: 'ara', name: 'Abdulkarim ɗan Muhammadu Ara', en: '1st Magajin Ƙusa', ha: 'Magajin Ƙusa na 1' },
  { id: 'lado', up: 'abdulkarim', name: 'Lado ɗan Abdulkarim', en: '3rd Magajin Ƙusa', ha: 'Magajin Ƙusa na 3', years: '1917–1922' },
  { id: 'gide', up: 'abdulkarim', name: 'Muhammadu Giɗaɗo (Magaji Giɗe)', en: '2nd Magajin Ƙusa', ha: 'Magajin Ƙusa na 2' },
  { id: 'alu', up: 'gide', name: 'Mande ɗan Giɗaɗo (Alu)', en: '4th Magajin Ƙusa', ha: 'Magajin Ƙusa na 4', years: '1922–1932' },
  { id: 'aliyu', up: 'gide', name: 'Aliyu ɗan Giɗaɗo', en: '6th Magajin Ƙusa', ha: 'Magajin Ƙusa na 6', years: '1935–1936' },
  { id: 'm', up: 'gide', name: 'Alhaji Muhammadu ɗan Giɗaɗo', en: '4th Magajin Bugaje', ha: 'Magajin Bugaje na 4', years: '1901–1978', photo: '/img/portrait.jpg', main: true },
  { id: 'banakowa', up: 'gide', name: 'Hajiya Hasana Banakowa' },
  { id: 'gambo', up: 'gide', name: 'Hajiya Gambo Tandama' },
  { id: 'kabel', up: 'gide', name: 'Malama Kabel ’yar Giɗaɗo' },
  { id: 'shehu', up: 'abdulkarim', name: 'Shehu ɗan Abdulkarim', en: '5th Sarkin Sulluɓawa', ha: 'Sarkin Sulluɓawa na 5', years: '1909–1926' },
  { id: 'wakili', up: 'shehu', name: 'Alhaji Ibrahim ɗan Shehu (Baba Wakili)', en: 'Wakilin Bugaje', ha: 'Wakilin Bugaje', years: '1917–1977', photo: '/img/wakili.jpg' },
  { id: 'shatambaya', up: 'shehu', name: 'Hajiya Binta ’yar Shehu (Shatambaya)' },
  { id: 'hassu', up: 'shehu', name: 'Hajiya Hassu ’yar Shehu' },
  { id: 'kainta', up: 'shehu', name: 'Malam Tukur Kainta' },
  { id: 'nakarkara', up: 'shehu', name: 'Malam Abdullahi Nakarkara' },
  { id: 'tayidadi', up: 'shehu', name: 'Malam Abdulkarim ɗan Shehu (Tayi-daɗi)' },
  { id: 'fari', up: 'shehu', name: 'Alhaji Muhammadu Fari' },
  { id: 'mau', up: 'shehu', name: 'Hajiya Ma’u ’yar Shehu' },
]
export const LISTS: Lists = { film: FILM, line: LINE, magajis: MAGAJIS, sarkis: SARKIS, places: PLACES, photos: PHOTOS, nav: NAV, kin: KIN, spots: SPOTS }

/* Where the chapters that go beyond the book come from. */
export const SOURCES: Record<string, [string, string]> = {
  torodbe: ['Torodbe', 'https://en.wikipedia.org/wiki/Torodbe'], fodio: ['Usman dan Fodio', 'https://en.wikipedia.org/wiki/Usman_dan_Fodio'], bello: ['Muhammed Bello', 'https://en.wikipedia.org/wiki/Muhammed_Bello'],
  kingdom: ['Kingdom of Katsina', 'https://en.wikipedia.org/wiki/Kingdom_of_Katsina'], city: ['Katsina', 'https://en.wikipedia.org/wiki/Katsina_(city)'], gobarau: ['Gobarau Minaret', 'https://en.wikipedia.org/wiki/Gobarau_Minaret'],
  jihad: ['Jihad of Usman dan Fodio', 'https://en.wikipedia.org/wiki/Jihad_of_Usman_dan_Fodio'], tsuntua: ['Battle of Tsuntua', 'https://en.wikipedia.org/wiki/Battle_of_Tsuntua'], caliphate: ['Sokoto Caliphate', 'https://en.wikipedia.org/wiki/Sokoto_Caliphate'],
  asmau: ['Nana Asma’u', 'https://en.wikipedia.org/wiki/Nana_Asma%27u'], taru: ['Yan Taru', 'https://en.wikipedia.org/wiki/Yan_Taru'], barth: ['Heinrich Barth, Travels and Discoveries, volume 2, 1857', 'https://www.gutenberg.org/ebooks/76317'], allo: ['Allo, a Qur’an board, Oberlin College', 'https://emuseumapp.ad.oberlin.edu/objects/11448/allo-quran-board'], tsangaya: ['The Allo and the exercise book, Blueprint', 'https://blueprint.ng/?p=848935'], sallah: ['Spectacular colours of Hawan Sallah, Daily Trust', 'https://dailytrust.com/spectacular-colours-of-hawan-sallah/'], sallah2: ['Durbar returns to Katsina, Daily Trust', 'https://dailytrust.com/euphoria-as-durbar-returns-to-katsina-3-years-after'], katsinastate: ['Katsina State', 'https://en.wikipedia.org/wiki/Katsina_State'], nigeria: ['History of Nigeria', 'https://en.wikipedia.org/wiki/History_of_Nigeria'],
  dallaje: ['Ummarun Dallaje', 'https://en.wikipedia.org/wiki/Ummarun_Dallaje'],
  sullubawa: ['Sullubawa', 'https://en.wikipedia.org/wiki/Sullubawa'], dikko: ['Muhammadu Dikko', 'https://en.wikipedia.org/wiki/Muhammadu_Dikko'], barewa: ['Barewa College', 'https://en.wikipedia.org/wiki/Barewa_College'], nagogo: ['Usman Nagogo', 'https://en.wikipedia.org/wiki/Usman_Nagogo'],
}
/* Every picture that ships with the site. Settings shows this list, and any of them can be replaced. */
export const PICS: [string, string, string][] = [
  ['/img/magaji.webp', 'The Magaji, cut out', 'Magaji, babu bango'], ['/img/portrait.jpg', 'Portrait of the Magaji', 'Hoton Magaji'], ['/img/wakili.jpg', 'Baba Wakili', 'Baba Wakili'], ['/img/abdu.jpg', 'ACP Abdu Bugaje', 'ACP Abdu Bugaje'],
  ['/img/eid1970.jpg', 'Eid, around 1970', 'Sallar Idi, wuraren 1970'], ['/img/dam.jpg', 'At the broken dam', 'Wajen dam da ya fashe'], ['/img/book-cover.jpg', 'Cover of the book', 'Bangon littafin'],
  ['/gate/still.jpg', 'A photograph in place of the moving door', 'Hoto a madadin ƙofa mai motsi'], ['/gate/night.jpg', 'The gate at night', 'Ƙofa da dare'], ['/gate/court.jpg', 'The courtyard at dawn', 'Tsakar gida da asuba'],
  ['/img/gobarau.jpg', 'The Gobarau Minaret', 'Hasumiyar Gobarau'], ['/img/gobarau-tower.jpg', 'Gobarau, the tower', 'Gobarau, hasumiya'], ['/img/kofar-sauri.jpg', 'Kofar Sauri', 'Kofar Sauri'], ['/img/kofar-uku.jpg', 'Kofar Uku', 'Kofar Uku'],
  ['/img/old/bello-map.webp', 'Sultan Bello’s map of Hausaland', 'Taswirar Sarki Bello ta ƙasar Hausa'], ['/img/old/katsina-map.webp', 'Katsina and Dankama, 1892', 'Katsina da Dankama, 1892'], ['/img/old/bello-letter.webp', 'Sultan Bello’s letter, 1824', 'Wasiƙar Sarki Bello, 1824'], ['/img/old/khalil.webp', 'A law book copied in Kano', 'Littafin fiƙihu da aka kwafa a Kano'], ['/img/old/abdullahi.webp', 'A page by Abdullahi Fodio', 'Shafi na Abdullahi Fodiyo'], ['/img/old/emirs.webp', 'The Emirs of Katsina and Kano, 1930–31', 'Sarakunan Katsina da Kano, 1930–31'],
  ['/img/palace.jpg', 'The Emir’s palace', 'Fadar Sarki'], ['/img/vault.jpg', 'A Hausa vaulted roof', 'Rufin ginin Hausa'], ['/img/sokoto1890.jpg', 'Sokoto in 1890', 'Sakkwato a 1890'],
]
