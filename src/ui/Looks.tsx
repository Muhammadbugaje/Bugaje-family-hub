import { useEffect, useState } from 'react'
import { best, choose, chosen, type Look } from '../lib/look'
import { useT } from '../lib/store'
import { Seg } from './kit'
const WORD: Record<Look, [string, string]> = { plain: ['Light', 'Sauƙi'], good: ['Good', 'Mai kyau'], fine: ['Film', 'Kamar fim'] }
/** Counts up each time another picture quality is chosen, so that a scene knows to build itself again. */
export function useLooked() { const [n, setN] = useState(0); useEffect(() => { const f = () => setN((x) => x + 1); addEventListener('bugaje-look', f); return () => removeEventListener('bugaje-look', f) }, []); return n }
/** How rich the 3D pictures are on this phone or computer. */
export function Looks() {
  const { t } = useT(); const [v, setV] = useState(chosen); useEffect(() => { const f = () => setV(chosen()); addEventListener('bugaje-look', f); return () => removeEventListener('bugaje-look', f) }, [])
  return <div className="fld"><span>{t('Picture quality', 'Ingancin hoto')}</span><Seg label={t('Picture quality', 'Ingancin hoto')} value={v} onChange={choose} items={[['auto', t('By itself', 'Da kansa')], ...(['plain', 'good', 'fine'] as Look[]).map((x) => [x, t(...WORD[x])] as [Look, string])]} /><small>{v === 'auto' ? t(`This device and its connection suit “${WORD[best()][0]}”.`, `Wannan na’ura da intanet ɗinta sun dace da “${WORD[best()][1]}”.`) : t('Only for this device. If the picture is slow, choose a lighter one.', 'Don wannan na’ura kaɗai. Idan hoton yana jinkiri, zaɓi mai sauƙi.')}</small></div>
}
