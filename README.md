# Bugaje Family Hub

The home of the Bugaje family: the story of Alhaji Muhammadu ɗan Giɗaɗo, Magajin Bugaje (1901–1978), and his forty houses, in English and Hausa.

Run it with `npm install`, then `npm run dev`. Build with `npm run build`.

## How it fits together
- **Website:** React and Vite. Every push to `main` is built and published by Cloudflare (`wrangler.jsonc`).
- **Records and sign-in:** Supabase. `supabase/migrations` holds the tables and the access rules, `supabase/functions/accounts` creates accounts and new passwords.
- **Photos and recordings:** all go through `src/lib/media.ts`, the one file to change when moving to Cloudinary.

## Privacy
This repository is public. Names of grandchildren and younger are never in it: they are in the database, and only approved family members can read them. The `data` folder is ignored by git; keep it that way.

## Who can do what
| | Reads the family records | Suggests changes | Approves | Settings and members |
|---|---|---|---|---|
| Visitor or waiting | no | no | no | no |
| Family member | yes | yes | no | no |
| House lead | yes | yes | own house, not their own suggestions | no |
| Super admin | yes | yes | all | yes |

## Pages
Public: `/`, `/story`, `/story/:chapter`, `/history`, `/map`, `/town`, `/houses`, `/photos`, `/book`, `/privacy`, `/credits`, `/sign-in`, `/join`, `/forgot`, `/waiting`.
Family, under `/home`: people, houses, tree, related, map, story, learn, photos, gatherings, questions, data, members, account, settings.

## Changing the site
Everything visitors see can be changed under Settings, without code: words, pictures, chapters, lists, wives, layout, colours, logo and numbers. The change is a draft until Publish is pressed, and older versions can be brought back.
- `src/content` holds the first story, places and lists. What is changed in Settings is laid over them.
- `vite.config.ts` collects every piece of wording from the source at build time, for the Words tab.
- `src/three` draws the 3D tree, village and houses.
- Pictures uploaded in Settings go to the public `site` bucket in Supabase, where only a super admin can add or remove them.

## Licences
The Hausa voice (Murya, ADAB-TECH) is CC BY-NC-SA 4.0: non-commercial use only, with credit. Katsina photographs are CC BY-SA 4.0. The drawing of Sokoto is in the public domain. Both are credited on `/credits`.
