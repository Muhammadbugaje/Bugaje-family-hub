import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
/* What every 3D view shares: a camera you can turn, names that stay readable, and a loop that sleeps when nothing moves. */
export interface Label { id: string; text: string; at: THREE.Vector3; big?: boolean; hot?: boolean }
export interface View { group: THREE.Object3D; labels: Label[]; pick: THREE.Object3D[]; home: { from: THREE.Vector3; to: THREE.Vector3 }; near: number; far: number; sky: string; floor?: number; grow?: (t: number) => void; spot?: (id: string) => { from: THREE.Vector3; to: THREE.Vector3 } | null; tick?: (t: number) => void; shadows?: boolean }
export interface Opts { still: boolean; dark: boolean; onPick?: (id: string) => void; onTip?: (t: { id: string; x: number; y: number } | null) => void; guided?: boolean; label: string }
export function openStage(host: HTMLElement, view: View, o: Opts) {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = o.dark ? 1.05 : 1.12
  const cv = R.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label); host.prepend(cv)
  const S = new THREE.Scene(); S.background = new THREE.Color(view.sky); S.fog = new THREE.Fog(view.sky, view.far * 0.75, view.far * 2.1); S.add(view.group)
  S.add(new THREE.HemisphereLight(o.dark ? '#8fa6ff' : '#ffffff', o.dark ? '#3a2413' : '#c79a66', o.dark ? 0.95 : 1.55)); const sun = new THREE.DirectionalLight(o.dark ? '#ffd9a0' : '#fff0d6', o.dark ? 1.5 : 2.5); sun.position.set(-14, 26, 18); S.add(sun)
  if (view.shadows) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; const s = sun.shadow, k = view.near * 1.6; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -k, right: k, top: k, bottom: -k, near: 1, far: 120 }); s.bias = -0.0006; s.normalBias = 0.04; sun.position.multiplyScalar(k / 22); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true }
  const C = new THREE.PerspectiveCamera(38, 1, 0.1, 400); const ctl = new OrbitControls(C, cv); Object.assign(ctl, { enableDamping: !o.still, dampingFactor: 0.07, minDistance: view.near * 0.16, maxDistance: view.far * 1.25, maxPolarAngle: Math.PI * 0.495, enabled: !o.guided, zoomSpeed: 0.8, rotateSpeed: 0.7 })
  /* On a phone, one finger turns the view. In a page that scrolls, the page keeps the wheel. */
  let dirty = true, live = true, seen = true, raf = 0, gone = false; ctl.addEventListener('change', () => { dirty = true })
  const fit = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; C.fov = w / h < 0.9 ? 56 : 38; C.updateProjectionMatrix(); dirty = true }
  const lay = document.createElement('div'); lay.className = 'l3'; host.append(lay)
  const tags = view.labels.filter((l) => l.text).map((l) => { const b = document.createElement(o.onPick ? 'button' : 'span'); b.className = `t3 ${l.big ? 'big' : ''} ${l.hot ? 'hot' : ''}`; b.textContent = l.text; if (o.onPick) { (b as HTMLButtonElement).type = 'button'; b.addEventListener('click', () => o.onPick!(l.id)) } lay.append(b); return { l, b, w: 0, h: 0 } })
  const v = new THREE.Vector3(); let showTags = !o.guided
  const place = () => {
    const W = host.clientWidth, H = host.clientHeight, used: number[][] = []; const list = tags.map((t) => { v.copy(t.l.at); view.group.localToWorld(v); const d = v.distanceTo(C.position); v.project(C); return { t, d: t.l.big || t.l.hot ? d - 1000 : d, x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, in: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 } }).sort((a, b) => a.d - b.d)
    for (const { t, x, y, in: ok } of list) { if (!t.w) { t.w = t.b.offsetWidth; t.h = t.b.offsetHeight } const r = [x - t.w / 2 - 3, y - t.h - 2, x + t.w / 2 + 3, y + 2]; const free = showTags && ok && !used.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]); if (free) used.push(r); t.b.style.transform = `translate(${(x - t.w / 2).toFixed(1)}px,${(y - t.h).toFixed(1)}px)`; t.b.classList.toggle('off', !free) }
  }
  const go = (a: { from: THREE.Vector3; to: THREE.Vector3 }, ms = 1100) => {
    if (o.still) ms = 0; const p0 = C.position.clone(), t0 = ctl.target.clone(), s0 = performance.now(); fly = (now) => { const k = ms ? Math.min(1, (now - s0) / ms) : 1, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; C.position.lerpVectors(p0, a.from, e); ctl.target.lerpVectors(t0, a.to, e); dirty = true; if (k === 1) fly = null }
  }
  let fly: ((now: number) => void) | null = null
  const far = () => { const k = C.aspect < 0.9 ? 1.5 : C.aspect < 1.2 ? 1.2 : 1; return { from: view.home.to.clone().add(view.home.from.clone().sub(view.home.to).multiplyScalar(k)), to: view.home.to } }
  let grown = o.still || !view.grow ? 1 : 0, born = 0; if (view.grow) view.grow(o.guided ? 0.0001 : grown || 0.0001)
  /* Nothing is redrawn behind an open sheet, and idle movement such as water runs at a third of the rate, to spare older phones. */
  const own = !!host.closest('.sheet'); let ticked = 0
  const loop = (now: number) => { if (gone) return; raf = requestAnimationFrame(loop); if (!live || !seen || (!own && document.querySelector('.sheet'))) return
    if (!o.guided && grown < 1) { born ||= now; grown = Math.min(1, (now - born) / 2600); view.grow!(1 - Math.pow(1 - grown, 2)); dirty = true }
    fly?.(now); if (ctl.enabled) ctl.update(); else C.lookAt(ctl.target); if (view.tick && !o.still && now - ticked > 48) { ticked = now; view.tick(now / 1000); dirty = true }
    if (dirty) { dirty = false; R.render(S, C); place() } }
  fit(); { const a = far(); C.position.copy(a.from); ctl.target.copy(a.to); ctl.update() } raf = requestAnimationFrame(loop)
  const ro = new ResizeObserver(fit); ro.observe(host); const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; dirty = true }); io.observe(host); const vis = () => { live = !document.hidden; dirty = true }; document.addEventListener('visibilitychange', vis)
  const ray = new THREE.Raycaster(), m = new THREE.Vector2(); let down = [0, 0]
  const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); m.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(m, C); const h = ray.intersectObjects(view.pick, false)[0]; if (!h) return null; const ids = h.object.userData.ids as string[] | undefined; return { id: (ids ? ids[h.instanceId!] : h.object.userData.id) as string, x: e.clientX - r.left, y: e.clientY - r.top } }
  const pd = (e: PointerEvent) => { down = [e.clientX, e.clientY]; fly = null; o.onTip?.(null) }, pu = (e: PointerEvent) => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const h = at(e); if (h?.id) o.onPick?.(h.id) }
  let tq = 0; const pm = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.buttons || tq) return; tq = requestAnimationFrame(() => { tq = 0; const h = at(e); cv.style.cursor = h?.id ? 'pointer' : 'grab'; o.onTip?.(h?.id ? h : null) }) }, pl = () => o.onTip?.(null)
  if (!o.guided) { cv.addEventListener('pointerdown', pd); cv.addEventListener('pointerup', pu); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerleave', pl) } else cv.style.touchAction = 'pan-y'
  return {
    home: () => go(far()), to: (id: string) => { const s = view.spot?.(id); if (s) go(s) },
    zoom: (f: number) => { const d = C.position.clone().sub(ctl.target).multiplyScalar(1 / f); d.setLength(Math.max(ctl.minDistance, Math.min(ctl.maxDistance, d.length()))); go({ from: ctl.target.clone().add(d), to: ctl.target.clone() }, 320) },
    turn: (a: number) => { const d = C.position.clone().sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); go({ from: ctl.target.clone().add(d), to: ctl.target.clone() }, 420) },
    /** For the opening scene: the page's own scroll grows the tree and walks the camera round it. */
    guide: (t: number, shift = 0) => { view.grow?.(Math.min(1, 0.26 + t * 0.92)); const a = far(), d = a.from.clone().sub(a.to), up = new THREE.Vector3(0, 1, 0); d.applyAxisAngle(up, -0.9 + t * 2.1).multiplyScalar(1.12 - 0.3 * Math.sin(t * Math.PI)); const side = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(shift); C.position.copy(a.to).add(d).add(side); ctl.target.copy(a.to).add(side); C.position.y = Math.max(1.5, a.from.y * (0.45 + t * 0.75)); showTags = t > 0.82; dirty = true },
    close: () => { gone = true; cancelAnimationFrame(raf); cancelAnimationFrame(tq); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); ctl.dispose(); S.traverse((x) => { const q = x as THREE.Mesh; q.geometry?.dispose(); for (const mt of [q.material ?? []].flat() as THREE.MeshStandardMaterial[]) { mt.map?.dispose(); mt.dispose() } if ((x as THREE.InstancedMesh).isInstancedMesh) (x as THREE.InstancedMesh).dispose() }); R.dispose(); R.forceContextLoss(); cv.remove(); lay.remove() },
  }
}
export type StageApi = ReturnType<typeof openStage>
