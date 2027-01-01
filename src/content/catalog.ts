/* Ready-made choices, so the same thing is always written the same way and people can be counted and matched.
   Anyone may still write something that is not here. */
export interface Item { id: string; en: string; ha: string; g?: string }
const row = (s: string): Item[] => s.trim().split('\n').map((l) => { const [id, en, ha, g] = l.split('|').map((x) => x.trim()); return { id, en, ha: ha || en, g } })
/** Schooling, lowest to highest. */
export const LEVELS = row(`
quran|Qur’anic school|Makarantar allo
islamiyya|Islamiyya|Islamiyya
primary|Primary school|Firamare
jss|Junior secondary|Ƙaramar sakandare
ssce|SSCE|SSCE
cert|Certificate|Satifiket
nd|National Diploma (ND)|Difloma (ND)
nce|NCE|NCE
nursing|Nursing or midwifery diploma|Difloma ta jinya ko ungozoma
hnd|HND|HND
ba|BA|BA
bsc|BSc|BSc
bed|BEd|BEd
beng|BEng|BEng
btech|BTech|BTech
llb|LLB|LLB
mbbs|MBBS|MBBS
bpharm|BPharm or PharmD|BPharm ko PharmD
bnsc|BNSc|BNSc
dvm|DVM|DVM
pgd|Postgraduate diploma|Difloma bayan digiri
prof-cert|Professional qualification|Takardar ƙwarewa
ma|MA|MA
msc|MSc|MSc
med|MEd|MEd
meng|MEng|MEng
mba|MBA|MBA
llm|LLM|LLM
mph|MPH|MPH
fellow|Medical fellowship|Ƙwarewar likita (Fellowship)
mphil|MPhil|MPhil
phd|PhD|PhD`)
/** What they count as, for "how many of us have a master's". */
export const TIER: Record<string, 'school' | 'diploma' | 'first' | 'master' | 'phd'> = { ...Object.fromEntries('quran islamiyya primary jss ssce'.split(' ').map((x) => [x, 'school'])), ...Object.fromEntries('cert nd nce nursing'.split(' ').map((x) => [x, 'diploma'])), ...Object.fromEntries('hnd ba bsc bed beng btech llb mbbs bpharm bnsc dvm'.split(' ').map((x) => [x, 'first'])), ...Object.fromEntries('pgd prof-cert ma msc med meng mba llm mph fellow mphil'.split(' ').map((x) => [x, 'master'])), phd: 'phd' } as never
export const GROUPS = row(`
eng|Engineering|Injiniyanci
med|Medicine and health|Likitanci da lafiya
sci|Sciences|Kimiyya
ict|Computing|Kwamfuta
edu|Education|Ilimi
bus|Business and finance|Kasuwanci da kuɗi
law|Law|Shari’a
soc|Government and society|Gwamnati da al’umma
isl|Islamic studies and languages|Ilimin addini da harsuna
agr|Agriculture|Noma da kiwo
env|Building and environment|Gine-gine da muhalli
art|Arts and media|Fasaha da yaɗa labarai
sec|Security services|Tsaro
trd|Trades and crafts|Sana’o’i`)
const F = (g: string, s: string): Item[] => s.split(',').map((x) => ({ id: x.trim().toLowerCase(), en: x.trim(), ha: x.trim(), g }))
/** Courses of study. */
export const FIELDS: Item[] = [
  ...F('eng', 'Civil Engineering,Electrical Engineering,Electronics Engineering,Mechanical Engineering,Chemical Engineering,Computer Engineering,Petroleum Engineering,Agricultural Engineering,Water Resources Engineering,Structural Engineering,Mechatronics Engineering,Telecommunications Engineering,Biomedical Engineering,Aerospace Engineering,Automotive Engineering,Industrial Engineering,Materials and Metallurgical Engineering,Mining Engineering,Marine Engineering,Renewable Energy Engineering,Environmental Engineering,Systems Engineering,Textile Engineering,Polymer Engineering'),
  ...F('med', 'Medicine and Surgery,Dentistry,Pharmacy,Nursing Science,Midwifery,Medical Laboratory Science,Radiography,Physiotherapy,Optometry,Public Health,Community Health,Anatomy,Physiology,Pharmacology,Health Information Management,Nutrition and Dietetics,Environmental Health,Dental Technology,Paediatrics,Surgery,Obstetrics and Gynaecology,Internal Medicine,Psychiatry'),
  ...F('sci', 'Biology,Biochemistry,Microbiology,Biotechnology,Botany,Zoology,Chemistry,Industrial Chemistry,Physics,Geology,Geophysics,Mathematics,Statistics,Science Laboratory Technology,Food Science and Technology'),
  ...F('ict', 'Computer Science,Software Engineering,Information Technology,Cyber Security,Data Science,Artificial Intelligence,Information Systems,Networking'),
  ...F('edu', 'Primary Education,Early Childhood Education,Education and Mathematics,Education and English,Education and Biology,Education and Chemistry,Education and Physics,Education and Islamic Studies,Education and Hausa,Educational Administration,Guidance and Counselling,Special Education,Adult Education,Technical Education,Library Science,Physical and Health Education,Curriculum Studies'),
  ...F('bus', 'Accounting,Banking and Finance,Business Administration,Economics,Marketing,Insurance,Procurement and Supply Chain,Entrepreneurship,Human Resource Management,Project Management,Actuarial Science,Taxation,Islamic Banking and Finance'),
  ...F('law', 'Law,Sharia Law,Common and Islamic Law,Public Law,International Law'),
  ...F('soc', 'Political Science,Public Administration,Sociology,International Relations,Criminology,Psychology,Social Work,History,Geography,Local Government Studies,Development Studies,Peace and Conflict Studies'),
  ...F('isl', 'Islamic Studies,Qur’anic Studies,Hadith,Arabic,Hausa,English,French,Linguistics'),
  ...F('agr', 'Agriculture,Agricultural Economics,Agronomy,Animal Science,Crop Science,Soil Science,Veterinary Medicine,Fisheries,Forestry,Horticulture'),
  ...F('env', 'Architecture,Quantity Surveying,Building Technology,Estate Management,Urban and Regional Planning,Surveying and Geoinformatics,Environmental Management'),
  ...F('art', 'Mass Communication,Journalism,Graphic Design,Fine Art,Film and Photography,Theatre Arts,Fashion Design'),
  ...F('sec', 'Military Science,Police Science,Defence Studies,Intelligence and Security'),
  ...F('trd', 'Tailoring,Carpentry,Electrical Installation,Plumbing,Welding,Automobile Mechanics,Catering,Solar Installation,Phone Repair'),
]
/** Work people do. */
export const WORK = row(`
civil-eng|Civil engineer|Injiniyan gine-gine|eng
elec-eng|Electrical engineer|Injiniyan lantarki|eng
mech-eng|Mechanical engineer|Injiniyan inji|eng
chem-eng|Chemical engineer|Injiniyan sinadarai|eng
comp-eng|Computer engineer|Injiniyan kwamfuta|eng
engineer|Engineer|Injiniya|eng
technician|Technician|Ma’aikacin fasaha|eng
doctor|Doctor|Likita|med
surgeon|Surgeon|Likitan tiyata|med
dentist|Dentist|Likitan haƙori|med
nurse|Nurse|Ma’aikaciyar jinya|med
midwife|Midwife|Ungozoma|med
pharmacist|Pharmacist|Mai haɗa magunguna|med
lab|Laboratory scientist|Masanin gwaje-gwaje|med
physio|Physiotherapist|Likitan gaɓɓai|med
health|Health worker|Ma’aikacin lafiya|med
scientist|Scientist|Masanin kimiyya|sci
statistician|Statistician|Masanin ƙididdiga|sci
software|Software developer|Mai ƙera manhaja|ict
data|Data analyst|Mai nazarin bayanai|ict
network|Network or systems engineer|Injiniyan sadarwa|ict
security-it|Cyber security specialist|Ƙwararren tsaron intanet|ict
ict|ICT officer|Jami’in ICT|ict
professor|Professor|Farfesa|edu
lecturer|Lecturer|Malamin jami’a|edu
teacher|Teacher|Malamin makaranta|edu
headteacher|Head teacher|Shugaban makaranta|edu
researcher|Researcher|Mai bincike|edu
librarian|Librarian|Mai kula da laburare|edu
accountant|Accountant|Akawu|bus
auditor|Auditor|Mai binciken kuɗi|bus
banker|Banker|Ma’aikacin banki|bus
trader|Trader|Ɗan kasuwa|bus
business|Business owner|Mai kamfani|bus
marketer|Marketing officer|Jami’in talla|bus
hr|Human resources officer|Jami’in ma’aikata|bus
pm|Project manager|Manajan ayyuka|bus
lawyer|Lawyer|Lauya|law
judge|Judge or kadi|Alƙali|law
civil-servant|Civil servant|Ma’aikacin gwamnati|soc
admin|Administrator|Mai gudanarwa|soc
politician|Politician|Ɗan siyasa|soc
diplomat|Diplomat|Jakada|soc
social|Social or community worker|Ma’aikacin jin daɗin al’umma|soc
title-holder|Traditional title holder|Mai riƙe da sarauta|soc
islamic-teacher|Islamic teacher|Malamin addini|isl
imam|Imam|Limami|isl
translator|Translator|Mai fassara|isl
farmer|Farmer|Manomi|agr
livestock|Livestock keeper|Makiyayi|agr
vet|Vet|Likitan dabbobi|agr
agric|Agriculture officer|Jami’in noma|agr
architect|Architect|Mai zanen gine-gine|env
qs|Quantity surveyor|Mai ƙiyasin gini|env
surveyor|Surveyor|Mai safiyo|env
builder|Builder|Magini|env
estate|Estate agent|Dillalin gidaje|env
planner|Town planner|Mai tsara birni|env
journalist|Journalist|Ɗan jarida|art
broadcaster|Broadcaster|Mai watsa labarai|art
designer|Designer|Mai zane|art
photographer|Photographer|Mai ɗaukar hoto|art
writer|Writer|Marubuci|art
soldier|Army officer|Jami’in soja|sec
police|Police officer|Jami’in ’yan sanda|sec
security|Security officer|Jami’in tsaro|sec
customs|Customs or immigration officer|Jami’in kwastam ko shige da fice|sec
pilot|Pilot|Direban jirgin sama|trd
driver|Driver|Direba|trd
tailor|Tailor or fashion designer|Tela|trd
caterer|Caterer|Mai dafa abinci|trd
mechanic|Mechanic|Makanike|trd
electrician|Electrician|Mai gyaran lantarki|trd
carpenter|Carpenter|Kafinta|trd
beautician|Beautician or barber|Mai kwalliya ko wanzami|trd
homemaker|Homemaker|Uwar gida|trd
student|Student|Ɗalibi|edu
retired|Retired|Mai ritaya|soc`)
/** Places in a service or on a ladder, highest first in each. */
export const RANKS = row(`
prof|Professor|Farfesa
aprof|Associate professor|Mataimakin farfesa
sl|Senior lecturer|Babban malami
l1|Lecturer|Malami
al|Assistant lecturer|Mataimakin malami
consultant|Consultant|Babban ƙwararre
registrar|Registrar|Rajistara
officer|Officer|Jami’i
senior|Senior officer|Babban jami’i
principal|Principal officer|Babban jami’i na farko
chief|Chief officer|Shugaban jami’ai
ad|Assistant director|Mataimakin darakta
dd|Deputy director|Mataimakin babban darakta
director|Director|Darakta
ps|Permanent secretary|Babban sakatare
ed|Executive director|Babban darakta
ceo|Chief executive|Shugaban kamfani
manager|Manager|Manaja
major|Major|Manjo
csp|Chief superintendent (CSP)|Babban sufuritanda (CSP)
partner|Partner|Abokin mallaka
trainee|Trainee or intern|Mai koyon aiki`)
export const INTERESTS = row(`
football|Football|Ƙwallon ƙafa
reading|Reading|Karatu
quran|Qur’an recitation|Karatun Alƙur’ani
teaching|Teaching others|Koyarwa
farming|Farming|Noma
gardening|Gardening|Lambu
animals|Keeping animals|Kiwon dabbobi
horses|Horse riding|Hawan doki
cooking|Cooking|Girki
baking|Baking|Yin kek da burodi
fashion|Fashion and sewing|Kwalliya da ɗinki
henna|Henna and beauty|Ƙunshi da ado
photography|Photography|Ɗaukar hoto
writing|Writing|Rubutu
poetry|Poetry and songs|Waƙa
history|Family history|Tarihin iyali
travel|Travel|Tafiye-tafiye
tech|Technology|Fasahar zamani
coding|Coding|Rubuta manhaja
ai|Artificial intelligence|Ƙirƙirarriyar basira
games|Video games|Wasannin bidiyo
chess|Chess and board games|Dara da wasannin allo
fitness|Fitness|Motsa jiki
running|Running|Gudu
swimming|Swimming|Iyo
cycling|Cycling|Hawan keke
basketball|Basketball|Ƙwallon kwando
cars|Cars|Motoci
diy|Making and repairing things|Ƙere-ƙere da gyara
art|Drawing and art|Zane
film|Films|Fina-finai
business|Business ideas|Dabarun kasuwanci
charity|Charity work|Ayyukan sadaka
debate|Debate and public speaking|Muhawara da jawabi
languages|Learning languages|Koyon harsuna
science|Science|Kimiyya
politics|Politics|Siyasa
nature|Nature|Yanayi`)
export const OPEN_TO = row(`
work|A new job|Sabon aiki
collab|Working together on something|Haɗin gwiwa
mentor|Guiding someone younger|Jagorantar wani
learn|Being guided|Neman jagora
intern|An internship or training|Horo kan aiki
speak|Speaking at schools or gatherings|Jawabi a makarantu ko taro`)
const maps = new WeakMap<Item[], Map<string, Item>>()
const mapOf = (l: Item[]) => { let m = maps.get(l); if (!m) { m = new Map(l.flatMap((x): [string, Item][] => [[x.id, x], [x.en.toLowerCase(), x]])); maps.set(l, m) } return m }
/** The choice a piece of writing stands for, or the writing itself. */
export const named = (l: Item[], v: string): Item => mapOf(l).get(v) ?? mapOf(l).get(v.toLowerCase()) ?? { id: v, en: v, ha: v }
/** Every state, and where our people have been known to live abroad is left to be typed. */
export const STATES = 'Abia,Adamawa,Akwa Ibom,Anambra,Bauchi,Bayelsa,Benue,Borno,Cross River,Delta,Ebonyi,Edo,Ekiti,Enugu,Abuja (FCT),Gombe,Imo,Jigawa,Kaduna,Kano,Katsina,Kebbi,Kogi,Kwara,Lagos,Nasarawa,Niger,Ogun,Ondo,Osun,Oyo,Plateau,Rivers,Sokoto,Taraba,Yobe,Zamfara'.split(',')
export const TOWNS = ['Bugaje, Jibia, Katsina', 'Jibia, Katsina', 'Katsina, Katsina', 'Batagarawa, Katsina', 'Daura, Katsina', 'Funtua, Katsina', 'Malumfashi, Katsina', 'Kaduna, Kaduna', 'Zaria, Kaduna', 'Kano, Kano', 'Abuja (FCT)', 'Lagos, Lagos', 'Sokoto, Sokoto', 'Gusau, Zamfara', 'Birnin Kebbi, Kebbi', 'Dutse, Jigawa', 'Bauchi, Bauchi', 'Gombe, Gombe', 'Maiduguri, Borno', 'Yola, Adamawa', 'Jos, Plateau', 'Minna, Niger', 'Ilorin, Kwara', 'London, United Kingdom', 'Dubai, United Arab Emirates', 'Riyadh, Saudi Arabia', 'Makkah, Saudi Arabia', 'Madinah, Saudi Arabia', 'Maradi, Niger Republic', 'Niamey, Niger Republic', 'Cairo, Egypt', 'Khartoum, Sudan', 'Kuala Lumpur, Malaysia', 'Toronto, Canada', 'Houston, United States']
export const SCHOOLS = ['Ahmadu Bello University, Zaria', 'Umaru Musa Yar’adua University, Katsina', 'Federal University Dutsin-Ma', 'Al-Qalam University Katsina', 'Hassan Usman Katsina Polytechnic', 'Federal College of Education, Katsina', 'Isa Kaita College of Education, Dutsin-Ma', 'Kaduna Polytechnic', 'Kaduna State University', 'Bayero University Kano', 'Aliko Dangote University, Wudil', 'Yusuf Maitama Sule University, Kano', 'Usmanu Danfodiyo University, Sokoto', 'University of Abuja', 'Nile University of Nigeria', 'Baze University', 'University of Maiduguri', 'University of Ilorin', 'University of Jos', 'University of Lagos', 'University of Ibadan', 'University of Nigeria, Nsukka', 'Obafemi Awolowo University', 'Federal University of Technology, Minna', 'Abubakar Tafawa Balewa University, Bauchi', 'Nigerian Defence Academy', 'Nigerian Law School', 'Barewa College, Zaria', 'Government College, Katsina', 'Islamic University of Madinah', 'International University of Africa, Khartoum']
