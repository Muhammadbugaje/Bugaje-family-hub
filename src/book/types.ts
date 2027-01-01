import type { Canvas, FontId, Layer } from '../lib/canvas'
import type { Honour, Lang, Shot, Chapter, Part } from '../lib/store'
import type { Job, Marriage, Person, Study, Wife } from '../lib/family'
import type { Moment, Office, Rel } from '../content/lists'
/* A book is a list of sections, a look, and a few drawings: the covers and the page that stands behind every inside page. */
export type Kind = 'title' | 'contents' | 'text' | 'story' | 'before' | 'forty' | 'houses' | 'wives' | 'timeline' | 'titles' | 'numbers' | 'photos' | 'honours' | 'index' | 'credits' | 'part' | 'page' | 'blank'
export type Both = { en: string; ha: string }
export interface Sec { id: string; kind: Kind; en: string; ha: string; off?: boolean; /** Begin on a right-hand page. */ right?: boolean; cols?: 1 | 2 | 3
  body?: Both; chapters?: string[]; edits?: Record<string, { en: string; ha: string; p: Both[] }>; pics?: boolean; run?: boolean
  photos?: string[]; per?: 'rows' | 'one' | 'two'; houses?: number[]; depth?: 1 | 2 | 3 | 4; fresh?: boolean; facts?: Fact[]; canvas?: Canvas }
export type Fact = 'dates' | 'place' | 'work' | 'photo' | 'spouse' | 'note' | 'school'
export type Opening = 'plain' | 'band' | 'arch' | 'photo' | 'big' | 'side' | 'middle'
export interface Look { size: SizeId; margin: [number, number, number, number]; body: FontId; head: FontId; pt: number; line: number; paper: string; ink: string; accent: string; soft: string; open: Opening; para: 'indent' | 'space'; drop: boolean; just: boolean; rule: 'knot' | 'line' | 'dots' | 'none'; round: boolean; mono: boolean }
export interface Book { title: Both; line: Both; by: Both; lang: Lang | 'both'; look: Look; design: string; cover: Canvas; back: Canvas; page: Canvas; secs: Sec[]; /** Things placed on one page by hand: section and page within it. */ over: Record<string, Layer[]>; young: 'name' | 'full' | 'none'; edge: boolean }
export type SizeId = 'a4' | 'a5' | 'b5' | 'royal' | 'square' | 'wide'
export const SIZES: Record<SizeId, [string, string, number, number, string]> = { a4: ['A4, 21 by 29.7 cm', 'A4, 21 da 29.7 cm', 794, 1123, '210mm 297mm'], b5: ['B5, 17.6 by 25 cm', 'B5, 17.6 da 25 cm', 665, 945, '176mm 250mm'], royal: ['Royal, 15.6 by 23.4 cm', 'Royal, 15.6 da 23.4 cm', 590, 884, '156mm 234mm'], a5: ['A5, 14.8 by 21 cm', 'A5, 14.8 da 21 cm', 559, 794, '148mm 210mm'], square: ['Square, 21 by 21 cm', 'Murabba’i, 21 da 21 cm', 794, 794, '210mm 210mm'], wide: ['Lying, 29.7 by 21 cm', 'A kwance, 29.7 da 21 cm', 1123, 794, '297mm 210mm'] }
/** Everything a book is made from. An edition keeps its own copy. */
export interface Data { people: Person[]; marriages: Marriage[]; studies: Study[]; jobs: Job[]; wives: Wife[]; honours: Honour[]; photos: Pic[]; story: Chapter[]; parts: Part[]; line: Moment[]; kin: Rel[]; offices: Office[] }
export type Pic = Pick<Shot, 'id' | 'path' | 'caption' | 'event' | 'year' | 'w' | 'h'> & { ha?: string }
