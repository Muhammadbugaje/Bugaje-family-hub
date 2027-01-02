import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Route, Routes, useLocation } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import './styles.css'
import './polish.css'
import { PREVIEW, useStore } from './lib/store'
import { Theme, Toasts, useStill } from './ui/kit'
import { NewVersion, startApp } from './ui/Install'
import { Pages } from './ui/Pages'
import { Guide, Safe, Wire } from './ui/Safe'
import { Player } from './ui/Player'
import { Site } from './site/Site'
import { MapPage, BookPage, CreditsPage, HistoryPage, HousesPage, Missing, PhotosPage, PrivacyPage, StoryChapter, StoryIndex, TownPage } from './site/Pages'
import { Forgot, Join, SignIn, Waiting, Welcome } from './site/Auth'
const Film = lazy(() => import('./site/Film'))
import { Check, Share } from './site/Check'
const Shell = lazy(() => import('./app/Shell'))
const L = (f: () => Promise<Record<string, React.ComponentType>>, n: string) => lazy(async () => ({ default: (await f())[n] }))
const family = () => import('./app/Family') as unknown as Promise<Record<string, React.ComponentType>>, learn = () => import('./app/Learn') as unknown as Promise<Record<string, React.ComponentType>>, care = () => import('./app/Care') as unknown as Promise<Record<string, React.ComponentType>>
const people = () => import('./app/People') as unknown as Promise<Record<string, React.ComponentType>>
const adm = () => import('./app/Admin') as unknown as Promise<Record<string, React.ComponentType>>
const FamilyMap = lazy(() => import('./app/FamilyMap')); const Home = lazy(() => import('./app/Home')), Settings = lazy(() => import('./app/Settings')), Tree = lazy(() => import('./app/Tree'))
const People = L(people, 'People'), Fill = L(people, 'Fill'), Meet = L(() => import('./app/Meet') as never, 'Meet'), Numbers = L(() => import('./app/Numbers') as never, 'Numbers'), Work = L(() => import('./app/Work') as never, 'Work'), Houses = L(family, 'Houses'), Related = L(family, 'Related'), Story = L(learn, 'StoryPage'), Learn = L(() => import('./app/Lessons') as never, 'Learn'), Photos = L(() => import('./app/Album') as never, 'Photos'), Gatherings = L(care, 'Gatherings'), Members = L(adm, 'Members'), Account = L(adm, 'Account'), House = L(() => import('./app/House') as never, 'HousePage'), Voice = L(() => import('./app/Voices') as never, 'VoicePage'), Honours = L(() => import('./app/Voices') as never, 'HonoursPage'), Twins = L(() => import('./app/Twins') as never, 'Twins'), Sounds = L(() => import('./app/Sounds') as never, 'Sounds'), Books = L(() => import('./app/Books') as never, 'Books'), Questions = L(care, 'Questions'), Data = L(care, 'Data')

function Root() {
  const { pathname } = useLocation(); const preview = PREVIEW; const live = useStore((s) => s.design), draft = useStore((s) => s.draft); const still = useStill(); const inApp = pathname.startsWith('/home'); useEffect(() => { const s = useStore.getState(); void s.loadPublic(); if (!preview) void s.enter() }, [])
  return <MotionConfig reducedMotion={still ? 'always' : 'user'}><Theme d={preview ? draft : live} preview={preview} />{!preview && <Guide />}<div className={inApp ? 'app-on' : ''}><Safe at={pathname}><Suspense fallback={<div data-wait style={{ minHeight: '100dvh' }} />}><Routes><Route path="/" element={<Site />} />
    <Route path="/home" element={<Shell />}><Route index element={<Home />} /><Route path="people" element={<People />} /><Route path="fill" element={<Fill />} /><Route path="meet" element={<Meet />} /><Route path="numbers" element={<Numbers />} /><Route path="work" element={<Work />} /><Route path="houses" element={<Houses />} /><Route path="tree" element={<Tree />} /><Route path="map" element={<FamilyMap />} /><Route path="related" element={<Related />} /><Route path="story" element={<Story />} /><Route path="learn" element={<Learn />} /><Route path="photos" element={<Photos />} /><Route path="gatherings" element={<Gatherings />} /><Route path="house" element={<House />} /><Route path="voice" element={<Voice />} /><Route path="honours" element={<Honours />} /><Route path="sounds" element={<Sounds />} /><Route path="twins" element={<Twins />} /><Route path="books" element={<Books />} /><Route path="questions" element={<Questions />} /><Route path="data" element={<Data />} /><Route path="members" element={<Members />} /><Route path="account" element={<Account />} /><Route path="settings" element={<Settings />} /></Route>
    <Route path="/story" element={<StoryIndex />} /><Route path="/story/:id" element={<StoryChapter />} /><Route path="/map" element={<MapPage />} /><Route path="/history" element={<HistoryPage />} /><Route path="/town" element={<TownPage />} /><Route path="/houses" element={<HousesPage />} /><Route path="/photos" element={<PhotosPage />} /><Route path="/book" element={<BookPage />} /><Route path="/privacy" element={<PrivacyPage />} /><Route path="/credits" element={<CreditsPage />} />
    <Route path="/film" element={<Suspense fallback={null}><Film /></Suspense>} /><Route path="/check" element={<Check />} /><Route path="/check/:code" element={<Check />} /><Route path="/share" element={<Share />} /><Route path="/sign-in" element={<SignIn />} /><Route path="/join" element={<Join />} /><Route path="/welcome" element={<Welcome />} /><Route path="/waiting" element={<Waiting />} /><Route path="/forgot" element={<Forgot />} /><Route path="*" element={<Missing />} /></Routes></Suspense></Safe>{!preview && <Player />}{!preview && <NewVersion />}</div><Toasts />{!preview && <Wire />}<i className="vt-rim" aria-hidden /></MotionConfig>
}
/* Phones only show the pressed look of a button when the page listens for touches. */
document.addEventListener('touchstart', () => {}, { passive: true })
startApp()
createRoot(document.getElementById('root')!).render(<StrictMode><Pages><Root /></Pages></StrictMode>)
