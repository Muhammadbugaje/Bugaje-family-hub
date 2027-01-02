# Bugaje Family Hub

The home of the Bugaje family: the story of Alhaji Muhammadu ɗan Giɗaɗo, Magajin Bugaje (1901–1978), and his forty houses, in English and Hausa.

Run it with `npm install`, then `npm run dev`. Build with `npm run build`.

## How it fits together
- **Website:** React and Vite. Every push to `main` is built and published by Cloudflare (`wrangler.jsonc`).
- **Records and sign-in:** Supabase. `supabase/migrations` holds the tables and the access rules, `supabase/functions/accounts` creates accounts and new passwords.
- **Family photographs:** private. They are in the `family` bucket and open only through links that last six hours, for approved members. Each has a small copy for lists.
- **Photos and recordings:** all go through `src/lib/media.ts`, the one file to change when moving to Cloudinary.

## Privacy
This repository is public. Names of grandchildren and younger are never in it: they are in the database, and only approved family members can read them. The `data` folder is ignored by git; keep it that way.

## Who can do what
| | Reads the family records | Suggests changes | Approves | Settings and members |
|---|---|---|---|---|
| Visitor or waiting | no | no | no | no |
| Family member | yes | yes | no | no |
| Confirmed as a person in the tree | yes | yes | saves their own page directly | no |
| House lead | yes | yes | own house, not their own suggestions | no |
| Super admin | yes | yes | all | yes |

A parent saves the pages of children under eighteen; a grown child looks after their own. Five further things are off for every account, house leads included, until the super admin switches them on under Members: adding photographs, naming people in photographs, posting on the work board, adding gatherings, and writing down the elders' answers. The database enforces this (`private.may`, `supabase/migrations/20270101170000_permissions.sql`); the screens only follow it.

## Pages
Public: `/`, `/story`, `/story/:chapter`, `/history`, `/map`, `/town`, `/houses`, `/photos`, `/book`, `/privacy`, `/credits`, `/sign-in`, `/join`, `/forgot`, `/waiting`.
Family, under `/home`: people (find, filters, statistics), fill, houses, tree, related, meet, work, map, story, learn, photos, gatherings, questions, data, members, account, settings, books (Book studio), sounds, twins (people who may be written twice).

## Changing the site
Everything visitors see can be changed under Settings, without code: words, pictures, chapters, lists, wives, layout, colours, logo and numbers. The change is a draft until Publish is pressed, and older versions can be brought back.
- `src/content` holds the first story, places and lists. What is changed in Settings is laid over them.
- `vite.config.ts` collects every piece of wording from the source at build time, for the Words tab.
- `src/three` draws the 3D tree, village and houses.
- Pictures uploaded in Settings go to the public `site` bucket in Supabase, where only a super admin can add or remove them.

## How names, ages and matches work
- `src/lib/family.ts` builds full names. A son's children take his first name, a daughter's children take her husband's. A last name that is typed in always wins. It also passes a parent's town down to children who have none.
- `src/content/catalog.ts` holds the ready-made choices: courses, work, ranks, qualifications, interests, schools and towns. Add a line there to add a choice.
- `src/lib/match.ts` picks relatives for Get to know: same town, school, course, work, interests, age and closeness in the tree. People under eighteen are never shown there or under Work.
- `src/lib/course.ts` writes the lessons from the live records and the story. Super admins add their own questions, or switch a unit off, from Learn.

- `relation()` in `src/lib/family.ts` says how two people are related, with the names in between: a cousin's son is "the son of your cousin", never a cousin.

## Book studio, sounds, duplicates
- `src/book` lays out a book from the live records: `templates.ts` (designs), `compose.ts` (sections to blocks), `flow.ts` (pages and printing), `word.ts` (Word file). Any page can also be opened on a free canvas. PDF is made with the browser's own print window.
- `src/app/Sounds.tsx` collects recordings. Scripts are exported to Word with a code for each part; a file named after its code finds its own place when uploaded. Nothing is heard by others until a super admin puts it on.
- `src/lib/twins.ts` points out people who may be written twice. Only a super admin can join them, by hand, and it can be undone.

The whole story can be given out as one script (`src/app/Script.tsx`): Word, print or WhatsApp, in Hausa, English or both. When the reader sends back one long recording, the Sounds page cuts it into chapters, shows where each one begins, and puts them into use together once they are approved.

## On a phone
The site can be installed (`public/manifest.webmanifest`, `public/sw.js`, `src/ui/Install.tsx`). Family records and private pictures are never kept by the service worker.

The app for Android and iPhone is in [`mobile`](mobile/README.md). It opens a few of the site's pages inside itself; `public/app.html` and the `.inapp` styles are for that.

## The 3D world
`src/three/world.ts` moves from the circle to the living web, the tree, the village and the city. Its buildings and trees are made in Blender by `tools/blender/models.py`, which writes `public/models/town.mdl`:
`/Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/models.py -- $PWD/public/models/town.mdl`

The story page `/film` is one long scroll through 3D scenes (`src/three/film.ts`). `src/site/road.ts` measures the road: each chapter is told in full on the picture itself while the camera nearly stands still, and a voice can move the page. Its stops are edited in Settings, Lists, The story in motion. The forefathers stand on a hill in `src/three/kin.ts`, and the dam is part of the village in `world.ts`. The models come from `tools/blender/models.py`. Every 3D view can fill the screen through `src/ui/Full.tsx`.

## Voices, recordings and the walk
`tools/narrate.py` makes every voice in `public/narration`, with the moment each sentence begins in `marks.json`. Run `tools/heads.py` after it: that file is how the site finds which chapter an uploaded recording is. `src/lib/align.ts` lays a person's recording beside the computer's reading, in the browser, and the sentence times go in `sounds.marks`.

The walk through the door is `public/gate/walk2/d` (wide) and `p` (phone), with `d-water.webp` and `p-water.webp` saying where the water is in each picture. `d-near.webp` and `p-near.webp` say how near everything is, so between two pictures each part slides to its true place. The address is kept for a year by browsers, so a new walk needs a new folder name, in `src/site/walk.ts` and `public/_headers`. `src/site/walk.ts` plays it and keeps the water moving.

It is made in Blender in three passes, then put together. Each frame is drawn as it is, then once more from under the water, and that second picture becomes the reflection:
```
export TEX=<Poly Haven textures> FOLK=<OUTDIR of people.py>
Blender -b -P tools/blender/door.py -- 1280 800 0,2,4,...,198 FRAMES
MIRROR=1 Blender -b -P tools/blender/door.py -- 640 400 0,2,4,...,198 MIRRORS
MASK=1   Blender -b -P tools/blender/door.py -- 1280 800 0 MASKS
CAM=1 python3 tools/blender/pool.py d FRAMES MIRRORS MASKS public/gate/walk2/d
DEPTH=1 blender -b -P tools/blender/door.py -- 384 240 FRAMES DEPTHS   # 224 398 for the phone
python3 tools/blender/near.py d DEPTHS public/gate/walk2/d-near.webp
```
The phone walk is the same with 640 1136 and `p`. The cameras go into `src/site/walkcam.ts`.

`tools/blender/hill.py` makes `public/models/hill.mdl`: the rock ledges of "before him", the island of the family tree, and the far hills.

`src/lib/look.ts` decides how rich the 3D is on a device. `/api/front` in the Worker answers every visitor from Cloudflare's memory, so a crowd costs the database one question a minute.

## Licences
The Hausa voices (Murya, ADAB-TECH) are CC BY-NC-SA 4.0: non-commercial use only, with credit. George and Emma are Kokoro (Apache 2.0); the other English voices are Piper, from public domain LibriVox recordings, and Rowan from OpenSLR 83 (CC BY-SA 4.0). The textures, sky and plants in the walk through the door are from Poly Haven (CC0). Katsina photographs are CC BY-SA 4.0. The drawing of Sokoto is in the public domain. Both are credited on `/credits`.

The book typefaces in `public/fonts/book` come from Google Fonts under the SIL Open Font License. Word files are made with `docx` (MIT) and MP3 files with `lamejs` (LGPL-3.0).

## The people, animals and dam

They are modelled in Blender by script. Cloth is simulated, so gowns and veils hang in real folds.

```
Blender -b -P tools/blender/people.py -- OUTDIR man,horse,bank     # one file per model
python3 tools/blender/join.py OUTDIR public/models                  # people.mdl, people-lite.mdl, dam.mdl
```

`src/three/figures.ts` only loads and moves them. `src/three/real.ts` holds the materials, water, dust and spray, and `src/three/lens.ts` the camera and colour grading.
