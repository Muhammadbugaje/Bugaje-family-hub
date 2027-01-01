/* Copies the words the app starts with out of the website's own source, so the two never say different things.
   Run from the repository root: node mobile/tool/content.mjs */
import { createServer } from 'vite'
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
const v = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const out = (n, x) => writeFileSync(`mobile/assets/data/${n}.json`, JSON.stringify(x))
mkdirSync('mobile/assets/data', { recursive: true }); mkdirSync('mobile/test/data', { recursive: true })
out('story', JSON.parse(readFileSync('src/content/story.json', 'utf8'))); out('parts', JSON.parse(readFileSync('src/content/parts.json', 'utf8')))
const L = await v.ssrLoadModule('/src/content/lists.ts'); out('lists', { line: L.LISTS.line, magajis: L.LISTS.magajis, sources: L.SOURCES })
const C = await v.ssrLoadModule('/src/content/catalog.ts'); out('catalog', Object.fromEntries(Object.entries(C).filter(([, x]) => Array.isArray(x))))
/* A made-up family, worked out by the website, for the app's tests to agree with. */
const F = await v.ssrLoadModule('/src/lib/family.ts'); const P = [F.MAGAJI]; const add = (id, name, parent, sex, o = {}) => { const up = P.find((p) => p.id === parent); P.push({ id, name, parent, sex, gen: up.gen + 1, house: up.house ?? +id.slice(1), page: 0, order: P.length, ...o }) }
add('h1', 'Sani', 'm', 'm', { mother: 'a', byname: 'Babba' }); add('h2', 'Hajiya Aisha', 'm', 'f', { mother: 'a' }); add('h3', 'Dr. Bello', 'm', 'm', { mother: 'b' })
add('h1-1', 'Kabir', 'h1', 'm'); add('h1-2', 'Zainab', 'h1', 'f'); add('h2-1', 'Umar', 'h2', 'm'); add('h2-2', 'Halima', 'h2', 'f'); add('h3-1', 'Musa Bello', 'h3', 'm'); add('h3-2', 'Rakiya', 'h3')
add('h1-1-1', 'Amina', 'h1-1', 'f'); add('h1-1-2', 'Idris', 'h1-1', 'm'); add('h2-1-1', 'Yusuf', 'h2-1', 'm'); add('h2-2-1', 'Maryam', 'h2-2', 'f', { surname: 'Lawal' }); add('h3-1-1', 'Sadiq', 'h3-1', 'm'); add('h1-1-1-1', 'Nura', 'h1-1-1', 'm'); add('h3-1-1-1', 'Hauwa', 'h3-1-1', 'f')
const wed = [{ id: 'w1', person: 'h2', spouse: 'Alhaji Garba Danja', status: 'married', ord: 0 }, { id: 'w2', person: 'h1-1-1', spouse: 'Tijjani Musa', status: 'married', ord: 0 }]
const N = F.withNames(P, wed), ix = F.indexPeople(N), rel = []
for (const a of N) for (const b of N) { const r = F.relation(ix, a.id, b.id); rel.push([a.id, b.id, r?.en, r?.ha, r?.plain.en, r?.plain.ha]); if (a.id !== b.id) { const q = F.relation(ix, a.id, b.id, F.OF(a)); rel[rel.length - 1].push(q?.en, q?.ha) } }
writeFileSync('mobile/test/data/family.json', JSON.stringify({ people: P, wed, names: N.map((p) => [p.id, p.name, F.brief(p), F.short(p.name), F.known(p), F.initials(p.name), F.gapped(p, ix.by.get(p.parent ?? ''))]), rel }))
await v.close()
