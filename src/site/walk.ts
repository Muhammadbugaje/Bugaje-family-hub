import { thin } from '../lib/look'
import { CAMS } from './walkcam'
/* The film of the door, and the water in it. The pictures come from Blender (tools/blender/door.py). Beside them lies one small picture that says where the water is in each of them, and a list of where the camera stood.
   From those the graphics card works out which spot of the pool every point on the screen is looking at, so ripples run over it, keep running when nobody scrolls, and spread from a finger.
   Pictures are fetched once and unpacked only near where the visitor is, so a phone never holds all of them open. */
export const FRAMES = 100, WALK = 'walk2'
const WZ = -0.2
const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }'
const FRAG = `precision highp float; varying vec2 v; uniform sampler2D a,b,mk; uniform float f,t,i,live,asp; uniform vec2 fit; uniform vec3 P,R,Q; uniform float W; uniform vec4 D[5];
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 q=floor(p),r=fract(p); r=r*r*(3.-2.*r); return mix(mix(h(q),h(q+vec2(1.,0.)),r.x),mix(h(q+vec2(0.,1.)),h(q+vec2(1.,1.)),r.x),r.y); }
float one(float k,vec2 u){ u=clamp(u,.004,.996); vec2 c=vec2(mod(k,10.),floor(k/10.)); return texture2D(mk,(c+vec2(u.x,1.-u.y))/10.).r; } float wet(vec2 u){ return mix(one(i,u),one(min(99.,i+1.),u),f); }
vec3 film(vec2 u){ u.y=1.-u.y; return mix(texture2D(a,u).rgb,texture2D(b,u).rgb,f); }
vec2 wave(vec2 p,vec2 k,float s,float g){ return k*g*cos(dot(p,k)+t*s); }
void main(){ vec2 u=(v-.5)*fit+.5; float m=live*wet(u); if(m<.03){ gl_FragColor=vec4(film(u),1.); return; }
  vec3 F=cross(Q,R), d=F+R*(u.x-.5)*W+Q*(u.y-.5)*W*asp; float s=(${WZ.toFixed(2)}-P.z)/min(d.z,-.004); vec2 w=P.xy+d.xy*s; float far=smoothstep(2.,26.,s);
  vec2 g=wave(w,vec2(1.3,2.1),1.3,.011)+wave(w,vec2(-2.3,1.7),1.7,.009)+wave(w,vec2(4.1,-3.2),2.6,.0045)+wave(w,vec2(-3.4,-6.3),3.3,.003); vec2 q=w*2.6+vec2(t*.35,-t*.22); float z=n(q); g+=(vec2(n(q+vec2(.2,0.))-z,n(q+vec2(0.,.2))-z))*.085*(1.-far*.7);
  float still=smoothstep(-1.,1.,w.y); g*=1.-still*.68; float ring=0.; for(int k=0;k<5;k++){ float e=t-D[k].z; if(e>0.&&e<4.5){ vec2 o=w-D[k].xy; float l=length(o)+1e-3, x=l-e*.85, c=exp(-x*x*9.)*exp(-e*1.05)*D[k].w; g+=o/l*cos(x*17.)*c*.16; ring+=max(0.,sin(x*17.))*c; } }
  vec2 off=vec2(g.x*.34,g.y*.62)*mix(1.,.45,far); off*=wet(u+off)*smoothstep(.03,.5,m); vec3 c=film(u+off); float l=dot(c,vec3(.3,.59,.11));
  float gl=pow(n(w*7.+vec2(t*1.1,t*.7))*n(w*9.-vec2(t*.9,-t*1.3)),3.)*9.; c+=c*(gl*smoothstep(.35,.95,l)*.75*(1.-still*.86)+ring*.5)*(1.-far*.5)*m; c*=1.+(g.y*1.6)*m; gl_FragColor=vec4(c,1.); }`
export interface Roll { to: (p: number) => void; stop: () => void }
export function film(c: HTMLCanvasElement, still: boolean, own?: string): Roll {
  const dir = innerHeight > innerWidth * 1.1 ? 'p' : 'd', at = `/gate/${WALK}`; const raw: (Blob | undefined)[] = [], open = new Map<number, ImageBitmap>(), busy = new Set<number>(); let want = 0, last = 0, live = true, rest = 0, pic: HTMLImageElement | null = null, seen = true, raf = 0
  const gl = own ? null : c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }), water = gl ? pool(gl, c, dir, still) : null, g = gl ? null : c.getContext('2d', { alpha: false })
  const cover = (m: ImageBitmap | HTMLImageElement, w0: number, h0: number, a: number, z = 1) => { if (!g) return; const W = c.width, H = c.height, k = Math.max(W / w0, H / h0) * z, w = w0 * k, h = h0 * k; g.globalAlpha = a; g.drawImage(m, (W - w) / 2, (H - h) / 2, w, h) }
  const near = (i: number) => { for (let d = 0; d < FRAMES; d++) { if (open.has(i - d)) return i - d; if (open.has(i + d)) return i + d } return -1 }
  /* Two neighbouring pictures are mixed while moving. At rest only one is shown, so edges are sharp. */
  let calm = false; const draw = (settle = calm) => {
    calm = settle; if (!live) return; if (pic) { if (pic.naturalWidth) cover(pic, pic.naturalWidth, pic.naturalHeight, 1, 1 + (want / FRAMES) * 0.9); return }
    const w = settle ? Math.round(want) : want, i = Math.floor(w), f0 = Math.max(0, Math.min(1, (w - i - 0.34) / 0.32)), f = f0 * f0 * (3 - 2 * f0), a = open.has(i) ? i : near(Math.round(want)); if (a < 0) return; const m = open.get(a)!, n = a === i ? open.get(i + 1) : undefined, k = n && f > 0.03 ? f : 0
    if (water) return water.draw(a, m, k ? n : undefined, k); if (!g) return; cover(m, m.width, m.height, 1); if (k) cover(n!, n!.width, n!.height, k); g.globalAlpha = 1
  }
  const unpack = () => { const up = want >= last ? 1 : -1; last = want; const i = Math.round(want); const ask: number[] = []; for (let d = 0; d <= 14; d++) ask.push(i + d * up); for (let d = 1; d <= 5; d++) ask.push(i - d * up); for (const n of ask) if (raw[n] && !open.has(n) && !busy.has(n) && busy.size < 5) { busy.add(n); void createImageBitmap(raw[n]!).then((b) => { busy.delete(n); if (!live) return b.close(); open.set(n, b); if (Math.abs(n - want) < 2 || open.size < 3) draw(true); unpack() }, () => busy.delete(n)) } for (const [n, b] of open) if (Math.abs(n - i) > 22) { b.close(); open.delete(n) } }
  const load = async (i: number) => { try { const r = await fetch(`${at}/${dir}/${String(i).padStart(3, '0')}.webp`); if (r.ok) { raw[i] = await r.blob(); if (live) unpack() } } catch { /* the neighbours stand in for a missing one */ } }
  const size = () => { const r = Math.min(devicePixelRatio, 1.6); c.width = c.clientWidth * r; c.height = c.clientHeight * r; draw() }
  if (own) { pic = new Image(); pic.onload = () => draw(); pic.src = own } else void (async () => { if (still) { want = FRAMES - 1; await load(FRAMES - 1); return } await load(0); for (const step of thin() ? [16, 8, 4] : [16, 8, 4, 2, 1]) { const a: number[] = []; for (let i = 0; i < FRAMES; i += step) if (!raw[i]) a.push(i); for (let i = 0; i < a.length && live; i += 6) await Promise.all(a.slice(i, i + 6).map(load)) } })()
  size(); addEventListener('resize', size); const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting }); io.observe(c)
  /* The water never stands still, but it only runs while someone can see it. */
  let was = 0; const run = (now: number) => { if (!live) return; raf = requestAnimationFrame(run); if (!seen || document.hidden || now - was < 30) return; was = now; if (water!.wet(Math.round(want))) draw() }; if (water && !still) raf = requestAnimationFrame(run)
  /* A finger or the mouse moves the water. */
  let hit = [0, 0, 0]; const stir = (e: PointerEvent, k: number) => { hit = [e.clientX, e.clientY, e.timeStamp]; const r = c.getBoundingClientRect(); water!.touch((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, Math.round(want), k) }, down = (e: PointerEvent) => stir(e, 1.2), move = (e: PointerEvent) => { if (e.timeStamp - hit[2] > 160 && Math.hypot(e.clientX - hit[0], e.clientY - hit[1]) > 26) stir(e, 0.6) }, yard = water && !still ? c.closest<HTMLElement>('.pin') : null; yard?.addEventListener('pointerdown', down, { passive: true }); yard?.addEventListener('pointermove', move, { passive: true })
  return { to: (p) => { const next = Math.max(0, Math.min(1, p)) * (FRAMES - 1); if (Math.abs(next - want) < 0.004) { want = next; return } want = next; unpack(); draw(false); clearTimeout(rest); rest = window.setTimeout(() => draw(true), 110) }, stop: () => { live = false; yard?.removeEventListener('pointerdown', down); yard?.removeEventListener('pointermove', move); cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', size); open.forEach((b) => b.close()); open.clear(); water?.free() } }
}
function pool(G: WebGLRenderingContext, c: HTMLCanvasElement, dir: 'd' | 'p', still: boolean) {
  const sh = (k: number, s: string) => { const x = G.createShader(k)!; G.shaderSource(x, s); G.compileShader(x); return x }, pr = G.createProgram()!; G.attachShader(pr, sh(G.VERTEX_SHADER, VERT)); G.attachShader(pr, sh(G.FRAGMENT_SHADER, FRAG)); G.linkProgram(pr); G.useProgram(pr); if (!G.getProgramParameter(pr, G.LINK_STATUS)) console.warn(G.getProgramInfoLog(pr))
  G.bindBuffer(G.ARRAY_BUFFER, G.createBuffer()); G.bufferData(G.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), G.STATIC_DRAW); G.enableVertexAttribArray(0); G.bindAttribLocation(pr, 0, 'p'); G.vertexAttribPointer(G.getAttribLocation(pr, 'p'), 2, G.FLOAT, false, 0, 0)
  const u = (n: string) => G.getUniformLocation(pr, n), U = { f: u('f'), t: u('t'), i: u('i'), live: u('live'), asp: u('asp'), fit: u('fit'), P: u('P'), R: u('R'), Q: u('Q'), W: u('W'), D: u('D') }, tex = [0, 1, 2].map((k) => { const x = G.createTexture(); G.activeTexture(G.TEXTURE0 + k); G.bindTexture(G.TEXTURE_2D, x); for (const [a, b] of [[G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, a, b); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, 1, 1, 0, G.RGBA, G.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return x })
  G.uniform1i(u('a'), 0); G.uniform1i(u('b'), 1); G.uniform1i(u('mk'), 2); let ready = false, gone = false, fit: [number, number] = [1, 1], asp = 1; const on: (ImageBitmap | undefined)[] = []; const t0 = performance.now(), cams = CAMS[dir], drops = new Float32Array(20).fill(-99); let nextDrop = 0; const time = () => (performance.now() - t0) / 1000
  const put = (k: number, m: ImageBitmap | HTMLImageElement) => { G.activeTexture(G.TEXTURE0 + k); G.bindTexture(G.TEXTURE_2D, tex[k]); G.texImage2D(G.TEXTURE_2D, 0, G.RGB, G.RGB, G.UNSIGNED_BYTE, m) }
  const mask = new Image(); mask.onload = () => { if (gone) return; put(2, mask); ready = true }; if (cams.wet.length) mask.src = `/gate/${WALK}/${dir}-water.webp`
  const set = (k: number, m: ImageBitmap) => { if (on[k] !== m) { put(k, m); on[k] = m } }
  return {
    /** Whether any water can be seen from here. */ wet: (i: number) => ready && !!cams.wet[i],
    draw: (i: number, a: ImageBitmap, b: ImageBitmap | undefined, f: number) => { if (gone) return; set(0, a); if (b) set(1, b); const q = cams.at[i], w = c.width / c.height, m = a.width / a.height; fit = w > m ? [1, m / w] : [w / m, 1]; asp = a.height / a.width; G.viewport(0, 0, c.width, c.height); G.uniform1f(U.f, b ? f : 0); G.uniform1f(U.t, time()); G.uniform1f(U.i, i); G.uniform1f(U.live, ready && !still ? 1 : 0); G.uniform1f(U.asp, asp); G.uniform2f(U.fit, fit[0], fit[1]); G.uniform3f(U.P, q[0], q[1], q[2]); G.uniform3f(U.R, q[3], q[4], q[5]); G.uniform3f(U.Q, q[6], q[7], q[8]); G.uniform1f(U.W, 36 / q[9]); G.uniform4fv(U.D, drops); G.drawArrays(G.TRIANGLES, 0, 3) },
    /** A finger on the water. */ touch: (x: number, y: number, i: number, k: number) => { const q = cams.at[i], W = 36 / q[9], a = ((x - 0.5) * fit[0]) * W, b = ((y - 0.5) * fit[1]) * W * asp, R = q.slice(3, 6), Q = q.slice(6, 9), F = [Q[1] * R[2] - Q[2] * R[1], Q[2] * R[0] - Q[0] * R[2], Q[0] * R[1] - Q[1] * R[0]], d = [0, 1, 2].map((j) => F[j] + R[j] * a + Q[j] * b); if (d[2] > -0.01) return; const s = (WZ - q[2]) / d[2]; if (s > 30) return; drops.set([q[0] + d[0] * s, q[1] + d[1] * s, time(), k], nextDrop * 4); nextDrop = (nextDrop + 1) % 5 },
    free: () => { gone = true; tex.forEach((x) => G.deleteTexture(x)); G.deleteProgram(pr) }
  }
}
