import * as THREE from 'three'
/* The people, animals and boats of the story. Their shapes, and the folds of everything they wear, are modelled in Blender (tools/blender/people.py).
   This file only reads them in and moves them: every foot is placed where it would stand, and the knee, hip and hock are worked out from that. */
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
type Kit = Record<string, THREE.BufferGeometry>
const kits: Record<string, Promise<Kit> | undefined> = {}
/** Reads a file written by tools/blender/join.py. */
export const cast = (set: 'people' | 'people-lite' | 'dam') => (kits[set] ??= fetch(`/models/${set}.mdl`).then(async (q) => {
  if (!q.ok) throw new Error('people'); const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js'); const b = gunzipSync(new Uint8Array(await q.arrayBuffer())).slice().buffer as ArrayBuffer, n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Record<string, [number, number, number, number, number[][]]>, o: Kit = {}
  for (const [k, [at, v, ix, s, piv]] of Object.entries(head)) {
    const from = 4 + n + at, d = new DataView(b, from, v * 18), P = new Float32Array(v * 3), N = new Int8Array(v * 3), C = new Uint8Array(v * 4).fill(255), G = new Float32Array(v * 4), V = new Float32Array(v * 3), K = new Uint8Array(v)
    for (let i = 0; i < v; i++) { const e = i * 18, p = piv[d.getUint8(e + 16)]; for (let j = 0; j < 3; j++) { P[i * 3 + j] = d.getInt16(e + j * 2, true) * s; N[i * 3 + j] = d.getInt8(e + 6 + j); C[i * 4 + j] = d.getUint8(e + 10 + j); V[i * 3 + j] = p[j] } if (set !== 'dam') C[i * 4 + 3] = d.getUint8(e + 17); K[i] = d.getUint8(e + 9); G.set([d.getUint8(e + 13), d.getInt16(e + 14, true) / 1000, p[3], p[4]], i * 4) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('rig', new THREE.BufferAttribute(G, 4)); g.setAttribute('piv', new THREE.BufferAttribute(V, 3)); g.setAttribute('cls', new THREE.BufferAttribute(K, 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, from + v * 18, ix), 1)); o[k] = g
  } return o
}).catch((e) => { kits[set] = undefined; throw e }))
export const LIVING = ['man', 'man2', 'woman', 'bearer', 'child', 'pupil', 'teacher', 'horse', 'cow', 'camel', 'rider', 'canoe', 'boat', 'fisher']

/* ---- How they move. ---- */
export const STAND = 0, WALK = 1, CANTER = 2, PACE = 3, GRAZE = 4, CHEER = 5
const STRIDE: Record<number, number> = { [WALK]: 1.28 * 0.82, [CANTER]: 2.5 * 0.94, [PACE]: 1.16 * 1.32 }
/** What one figure does, for the graphics card: how many steps a second, where in the step, which gait, and how strong. */
export function gait(m: string, act: string | undefined, speed: number, k: number, ph: number, cheer = false): [number, number, number, number] {
  const four = m === 'horse' || m === 'camel' || m === 'cow' || m === 'rider', mode = act === 'walk' ? (four ? PACE : WALK) : act === 'ride' ? CANTER : act === 'graze' ? (m === 'rider' ? STAND : GRAZE) : /* A man in the great gown greets standing still. */ cheer && m !== 'man' ? CHEER : STAND; const size = (mode === PACE && m !== 'camel' ? (m === 'cow' ? 0.74 : 0.94) / 1.32 : 1) * (m === 'child' ? 0.65 : 1); return [STRIDE[mode] ? speed / (STRIDE[mode] * size * k) : 0.2 + (ph % 1) * 0.1, ph % 7, mode, STRIDE[mode] ? speed : 0]
}
export const DYES: Record<string, string[]> = { man: ['#f4efe4', '#f4efe4', '#e9dfc8', '#cfdcea', '#e3d3ae', '#dfe6e0', '#8fa8c4'], man2: ['#26407f', '#3c5f8f', '#5c6b3e', '#6e3b2c', '#3b3f52', '#8a6a3e', '#2d5a57', '#c8bfa8'], woman: ['#2c6b4a', '#8a3f5c', '#b4612a', '#2b5d86', '#6a3c7c', '#a33b34', '#c38a2b', '#1f6f72'], bearer: ['#8a3f5c', '#2c6b4a', '#b4612a', '#2b5d86', '#a33b34'], child: ['#d9e0ea', '#f0e6cf', '#5f86b5', '#c0793f', '#7a9a5d', '#b6495a'], pupil: ['#f4efe4', '#e6ddc6', '#cfdcea', '#dcd2b6'], rider: ['#26407f', '#7d2a24', '#2c6b4a', '#f1ead9', '#8a5a1f', '#4c2f63', '#1f5f6b', '#26407f'] }
/** Gives every figure of a group its own step and its own dye. */
export function dress(mesh: THREE.InstancedMesh, m: string, its: { a?: string; sp: number; k: number; ph: number; cheer?: boolean }[]) {
  const g = mesh.geometry.clone(), A = new Float32Array(its.length * 4), D = new Float32Array(its.length * 3), list = DYES[m]; its.forEach((q, i) => { A.set(gait(m, q.a, q.sp, q.k, q.ph, q.cheer), i * 4); if (list) D.set(rgb(list[Math.floor(Math.abs(q.ph * 7.31)) % list.length]).map((x) => Math.max(0.01, (x / 255) * (0.94 + (q.ph % 1) * 0.08))), i * 3) }); g.setAttribute('gait', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('dye', new THREE.InstancedBufferAttribute(D, 3)); mesh.geometry = g; return () => g.dispose()
}
/** The solving of every limb, in the card's own language. `pose` moves a place and the way it faces. */
export const POSE = `attribute vec4 rig,gait; attribute vec3 piv; attribute float cls;
vec3 rx(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(v.x,v.z*s+v.y*c,v.z*c-v.y*s); } vec3 ry(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s); }
/* Where a foot is, along and up, for a point in the step. It is still on the ground while it carries weight. */
vec2 foot(float u,float duty,float reach,float lift){ u=fract(u); float S=reach*duty; if(u<duty) return vec2(S*(.5-u/duty),0.); float k=(u-duty)/(1.-duty), e=k*k*(3.-2.*k); return vec2(S*(e-.5),lift*sin(3.14159*pow(k,.82))); }
float when(float i,float m){ if(i>3.5) return i>4.5?.5:0.; if(m==2.) return i<.5?0.:i<1.5?.2:i<2.5?.16:.42; return i<.5?0.:i<1.5?.1:i<2.5?.5:.6; }
vec2 step2(float i,float m,float u,float L){ float q=u+when(i,m); vec2 f=m==1.?foot(q,.62,1.28,.085):m==2.?foot(q,.36,2.5,.26):m==3.?foot(q,.62,1.16,.14):vec2(0.); if(m>0.&&m<4.){ float r=m==2.?.45:m==1.?.397:.36; f.y+=(m==2.?.12:.075)*pow(min(1.,abs(f.x)/r),2.); } return f*L; }
void pose(inout vec3 p,inout vec3 n,float time){ if(cls<.5) return; float T=rig.x,m=gait.z,u=time*gait.x+gait.y,w6=6.28318*u,bob=0.,tip=0.,ph=gait.y*5.; bool four=false;
  if(m==1.) bob=.016*cos(w6*2.+.9)-.022; else if(m==2.){ bob=.05*sin(w6+.6)-.035; tip=.055*sin(w6-.5); } else if(m==3.) bob=.018*cos(w6*2.)-.03;
  if(T==1.){ float L=rig.z+rig.w, b=bob-tip*piv.z; vec2 f=step2(rig.y,m,u,L); vec2 t=vec2(f.x,-L*.9965+f.y-b); if(m==0.||m>3.) t.x=0.; float D=clamp(length(t),abs(rig.z-rig.w)+.01,L*.9985); t*=D/max(length(t),1e-4); float s=rig.y<3.5&&mod(rig.y,2.)<.5?-1.:1.; float a1=atan(t.x,-t.y)+s*acos(clamp((rig.z*rig.z+D*D-rig.w*rig.w)/(2.*rig.z*D),-1.,1.)); vec2 K=rig.z*vec2(sin(a1),-cos(a1)), d=t-K; float a2=atan(d.x,-d.y), a3=a2*(f.y>.02*L?.75:.0);
    vec3 v=p-piv; float k=smoothstep(-rig.z+.07,-rig.z-.07,v.y), h=smoothstep(-L+.03,-L-.02,v.y); vec3 A=rx(v,a1), B=rx(v+vec3(0.,rig.z,0.),a2)+vec3(0.,K.y,K.x), C=rx(v+vec3(0.,L,0.),a3)+vec3(0.,t.y,t.x); p=piv+vec3(0.,b,0.)+mix(mix(A,B,k),C,h); n=normalize(mix(mix(rx(n,a1),rx(n,a2),k),rx(n,a3),h)); return; }
  if(T==5.&&rig.y>0.){ float L=.82; vec2 a=step2(4.,m,u,L), b=step2(5.,m,u,L); float fr=max(a.x,b.x), bk=min(a.x,b.x), e=smoothstep(-.16,.16,p.z), side=smoothstep(-.2,.2,p.x), g=rig.y*rig.y; p.z+=g*(mix(bk,fr,e)*.62+mix(a.x,b.x,side)*.2); p.y+=g*.05*abs(mix(bk,fr,e)); p.x+=g*.018*sin(w6+1.5); float an=atan(p.z,p.x); p.xz*=1.+g*.03*sin(time*2.3+an*3.+p.y*7.+ph); n=normalize(n+vec3(0.,0.,-.25*g*mix(bk,fr,e))); }
  if(T==2.){ vec3 v=p-piv, p0=p, n0=n; float held=clamp(abs(rig.y)-1.,0.,1.); float s=rig.y, sw=m==1.?.42*sin(w6+(s<0.?3.9:.76)):.03*sin(time*.9+ph+s), e=.16+(m==1.?.2*max(0.,sin(w6+(s<0.?3.9:.76))):0.); if(m==5.){ float up=smoothstep(-.3,.5,sin(time*.45+ph*3.+s*.6)); sw=mix(sw,2.55+.2*sin(time*5.2+ph*2.+s),up); e=mix(e,.35+.2*sin(time*5.2+ph*2.),up); v.x+=s*.05*up; } float k=smoothstep(-rig.z+.07,-rig.z-.07,v.y); vec3 A=rx(v,sw), B=rx(v+vec3(0.,rig.z,0.),sw+e)+vec3(0.,-cos(sw),sin(sw))*rig.z; p=piv+mix(A,B,k); n=normalize(mix(rx(n,sw),rx(n,sw+e),k)); p=mix(p0,p,held); n=normalize(mix(n0,n,held)); }
  if(T==3.){ vec3 v=p-piv; float w=rig.y; if(piv.z>.2){ float a=m==4.?-1.02*smoothstep(-.1,.45,sin(time*.16+ph))-.05*sin(time*1.7+ph):m==2.?-.10*sin(w6+.9):m==3.?-.05*sin(w6*2.):-.04*sin(time*.8+ph); a*=w; float y=.16*w*sin(time*.37+ph); p=piv+ry(rx(v,a),y); n=ry(rx(n,a),y); } else { float a=.42*sin(time*.31+ph)*sin(time*.17+ph*2.)*w, b=.05*w*sin(time*.5+ph); p=piv+ry(rx(v,b),a); n=ry(rx(n,b),a); } }
  if(T==4.){ vec3 v=p-piv; float a=(m==2.?.42+.12*sin(w6):.06*sin(time*1.1+ph))*rig.y; p=piv+rx(v,-a); p.x+=rig.y*rig.y*.13*sin(time*(m==2.?4.:1.6)+ph+rig.y*2.); n=rx(n,-a); }
  if(T==6.){ vec3 v=p-piv; float a=m==2.?-.07+.05*sin(w6-1.2):.015*sin(time*.7+ph); p=piv+rx(v,a); p.y+=m==2.?.022*sin(w6-.4):0.; n=rx(n,a); }
  if(m==0.||m==5.){ float q=min(p.y,2.); if(T!=4.) p.x+=.009*q*sin(time*.55+ph); p.z*=1.+.008*smoothstep(.9,1.3,p.y)*sin(time*1.5+ph); }
  p.y+=bob-tip*p.z; p.z+=tip*(p.y-1.); }
`
