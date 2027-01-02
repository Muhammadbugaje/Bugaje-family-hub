import * as THREE from 'three'
import { POSE } from './figures'
/* What things are made of, and how light treats them: cloth, skin, hide and brass; cut stone and concrete; water that mirrors the far bank;
   and everything too small to be a thing, such as dust, smoke and spray. All of it is worked out on the graphics card from nothing but numbers. */
type Uni = Record<string, THREE.IUniform>
export const NOISE = 'float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); } float fb(vec2 p){ return vn(p)*.5+vn(p*2.07+3.1)*.28+vn(p*4.3+7.7)*.15+vn(p*8.9+1.3)*.07; }'

/* ---- People and animals ---- */
/** Cloth lets a little sun through, skin glows red at the edge of its shade, hide and brass shine each in their own way. */
export function flesh(U: Uni, fine: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.uT
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT; attribute vec3 dye; varying vec3 vO; varying float vC;\n${POSE}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal; vec3 posed=position; pose(posed,objectNormal,uT); vO=position; vC=cls;').replace('#include <begin_vertex>', 'vec3 transformed=posed;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nif((cls>.5&&cls<1.5||cls>7.5)&&dye.r>0.) vColor.rgb=dye*color.a; vColor.rgb=pow(vColor.rgb,vec3(2.2)); vColor.a=1.;')
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,vec3(0.),vec3(3.)); if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<9.5)) outgoingLight=vec3(.2);\n#include <opaque_fragment>').replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vC; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat stitch=0.; if(vViewPosition.z<3.&&h21(gl_FragCoord.xy*.37+2.)>smoothstep(1.6,3.,vViewPosition.z)) discard; bool tCloth=vC<2.5||vC>7.5, tSkin=vC>2.5&&vC<3.5, tGold=vC>4.5&&vC<5.5; float ang=atan(vO.x,vO.z); if(vC>7.5&&vC!=9.){ vec3 o=vO; o.y-=vC>10.5?-.8:vC>9.5?.62:0.; if(vC>9.5&&vC<10.5) o.z+=.06; float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 th=lum>.3?diffuseColor.rgb*vec3(.5,.4,.26):vec3(.72,.44,.11); float a=abs(o.x), top=1.45, w=.088-.03*(1.43-o.y)*2.2, soft=clamp(fwidth(o.x)*120.,0.,1.); if(o.z>.0&&o.y>1.06&&o.y<top&&a<w){ float e=w-a, r=length(vec2(a,(o.y-1.3)*.8)); stitch=max(step(e,.007),max(step(abs(e-.016),.0028),smoothstep(-.1,.5,sin(r*260.)*sin(atan(o.y-1.3,a)*14.))*.8)); stitch=mix(stitch,.55,soft); } float ne=length(vec2(o.x,o.z+.01)); if(o.y>1.4&&ne<.125) stitch=max(stitch,step(.5,sin(ne*420.)*.5+.5)*.85); diffuseColor.rgb=mix(diffuseColor.rgb,th,stitch); }
 else if(vC>8.5&&vC<9.5){ vec2 q=vec2(ang*3.2,vO.y*9.); q.x+=.5*floor(mod(q.y,2.)); vec2 f=fract(q)-.5; float d=abs(f.x)+abs(f.y), fl=.5+.5*cos(atan(f.y,f.x)*5.), r=length(f), w=fwidth(d)*1.4; vec3 b0=diffuseColor.rgb, lt=min(vec3(1.),b0*2.1+vec3(.16,.13,.06)); float k=smoothstep(w,-w,r-.16-.13*fl)*.85+smoothstep(w,-w,abs(d-.46)-.025)*.6; diffuseColor.rgb=mix(mix(b0,lt,clamp(k,0.,1.)),vec3(.75,.42,.08),smoothstep(w,-w,r-.06)); } ${fine ? 'if(tCloth){ float cr=fb(vec2(ang*5.,vO.y*3.5)); diffuseColor.rgb*=.86+.24*cr; } else if(vC>3.5&&vC<4.5) diffuseColor.rgb*=.8+.36*fb(vO.zy*vec2(7.,5.)+ang); else if(tSkin) diffuseColor.rgb*=.9+.2*vn(vO.xy*26.);' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=tCloth?.94:tSkin?.5:tGold?.3:vC>6.5?.12:vC>5.5?.66:.58;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=tGold?.75:0.;')
      .replace('#include <normal_fragment_maps>', fine ? `#include <normal_fragment_maps>\nfloat near=smoothstep(16.,3.,vViewPosition.z); if(tCloth&&near>.01){ vec2 q=vec2(ang*7.,vO.y*5.); float e=.07, n0=fb(q); vec2 g=vec2(fb(q+vec2(e,0.))-n0,fb(q+vec2(0.,e))-n0)/e; vec3 tx=normalize(cross(vec3(0.,1.,0.),normal)+1e-4), ty=cross(normal,tx); normal=normalize(normal-(tx*g.x+ty*g.y)*.34*near); }` : '#include <normal_fragment_maps>')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n { vec3 Ld=directionalLights[0].direction, V3=normalize(vViewPosition); float nl=dot(normal,Ld), nv=clamp(dot(normal,V3),0.,1.); vec3 sunC=directionalLights[0].color*RECIPROCAL_PI;
        if(tCloth){ reflectedLight.directDiffuse+=diffuseColor.rgb*sunC*(.34*smoothstep(.25,-.9,nl)*(.35+.65*pow(clamp(dot(-Ld,V3)*.5+.5,0.,1.),2.))); reflectedLight.indirectDiffuse+=diffuseColor.rgb*pow(1.-nv,3.)*.16; }
        else if(tSkin){ float wrap=smoothstep(-.35,.25,nl)*(1.-smoothstep(.0,.5,nl)); reflectedLight.directDiffuse+=vec3(.55,.16,.07)*sunC*wrap*.32*(.4+diffuseColor.rgb); } else reflectedLight.indirectDiffuse+=diffuseColor.rgb*pow(1.-nv,4.)*.12; }\n#endif`)
  }
  m.customProgramCacheKey = () => `flesh${fine}`; return m
}
/** The same movement for the shadow they throw. */
export function fleshShade(U: Uni): THREE.MeshDepthMaterial { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT;\n${POSE}`).replace('#include <begin_vertex>', 'vec3 transformed=position, nn=normal; pose(transformed,nn,uT);') }; return m }
/** How far each limb moved since the last picture, for the blur a real camera would give it. */
export function fleshMove(U: Uni, V: { now: THREE.IUniform<THREE.Matrix4>; was: THREE.IUniform<THREE.Matrix4>; dt: THREE.IUniform<number> }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: { uT: U.uT, ...V }, vertexShader: `uniform float uT,dt; uniform mat4 now,was; varying vec4 a,b; ${POSE} void main(){ vec3 p=position,q=position,n=normal; pose(p,n,uT); n=normal; pose(q,n,uT-dt); mat4 W=modelMatrix*instanceMatrix; a=now*W*vec4(p,1.); vec3 f=normalize(instanceMatrix[2].xyz)*(gait.z>0.&&gait.z<4.?gait.w:0.)*dt; vec4 w=W*vec4(q,1.); w.xyz-=f; b=was*w; gl_Position=projectionMatrix*viewMatrix*W*vec4(p,1.); }`, fragmentShader: 'varying vec4 a,b; void main(){ vec2 v=(a.xy/a.w-b.xy/b.w)*.5; gl_FragColor=vec4(v,a.w,1.); }' })
}

/* ---- Mud walls, timber and leaves ---- */
/** The buildings and trees: plaster with trowel marks and worn edges, and leaves that light up when the sun is behind them. */
export function walls(U: Uni): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uLit = U.uLit; s.uniforms.uT = U.uT
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vW,vWn;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float leafy=step(color.r*1.06,color.g)*step(color.b*1.1,color.g); vec4 wq=vec4(transformed,1.); vec3 wn3=objectNormal;\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq; wn3=mat3(instanceMatrix)*wn3;\n#endif\n wq=modelMatrix*wq; vW=wq.xyz; vWn=normalize(mat3(modelMatrix)*wn3);
      transformed+=vec3(sin(uT*1.3+wq.x*.7+wq.z*.5),sin(uT*1.9+wq.x*1.9)*.4,cos(uT*1.1+wq.z*.8))*.035*leafy*smoothstep(.6,3.,transformed.y);`)
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,vec3(0.),vec3(3.)); if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<9.5)) outgoingLight=vec3(.2);\n#include <opaque_fragment>').replace('#include <common>', `#include <common>\nuniform float uLit; varying vec3 vW,vWn; ${NOISE} vec2 face(){ vec3 a=abs(vWn); return a.y>a.x&&a.y>a.z?vW.xz:a.x>a.z?vW.zy:vW.xy; }`)
      .replace('#include <color_fragment>', 'vec3 paint=pow(vColor.rgb,vec3(2.2)); float glow=1.-vColor.a; bool leaf=vColor.g>vColor.r*1.04&&vColor.g>vColor.b*1.1; vec2 fp=face(); float near=smoothstep(34.,6.,vViewPosition.z); if(!leaf) paint*=mix(1.,(.72+.5*fb(fp*1.7))*(.86+.24*vn(fp*13.)),near*.85)*(1.-.3*smoothstep(.55,.0,vW.y)*step(abs(vWn.y),.6)); diffuseColor.rgb*=paint; diffuseColor.a=1.; totalEmissiveRadiance+=paint*glow*uLit;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=leaf?.62:.95;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(!leaf&&near>.02){ float e=.05, n0=fb(fp*3.4); vec2 g=vec2(fb((fp+vec2(e,0.))*3.4)-n0,fb((fp+vec2(0.,e))*3.4)-n0)/e; vec3 tx=normalize(cross(vec3(0.,1.,.01),normal)), ty=cross(normal,tx); normal=normalize(normal-(tx*g.x+ty*g.y)*.14*near); }')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n if(leaf){ vec3 Ld=directionalLights[0].direction, V3=normalize(vViewPosition); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.15,1.2,.5)*directionalLights[0].color*RECIPROCAL_PI*(.25*clamp(-dot(normal,Ld)+.3,0.,1.)+.7*pow(clamp(dot(-Ld,V3),0.,1.),4.)); }\n#endif')
  }; return m
}

/* ---- Water ---- */
/** Rock, trodden earth and short grass, for the models of hill.mdl. The paint says which of them a place is; the grain, the cracks, the pebbles and the wet edge are worked out here, so they stay sharp up close. */
export function crag(U: Uni, wet: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wq=vec4(transformed,1.); vec3 wn3=objectNormal;\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq; wn3=mat3(instanceMatrix)*wn3;\n#endif\n wq=modelMatrix*wq; vW=wq.xyz; vWn=normalize(mat3(modelMatrix)*wn3);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vWn; ${NOISE} vec2 face(){ vec3 a=abs(vWn); return a.y>.62?vW.xz:a.x>a.z?vW.zy:vW.xy; }
      float crack(vec2 p){ vec2 q=p+vec2(fb(p*1.9),fb(p*1.9+5.))*.55; float k=min(abs(vn(q*vec2(.9,1.5)+7.)-.5),abs(vn(q*vec2(2.1,1.1)+3.)-.5)+.012); return smoothstep(.03,.0,k)*smoothstep(.35,.6,fb(p*.7+2.)); } float high(vec2 p,float up,float gr){ float rock=fb(p*vec2(1.5,2.6))*.9+vn(p*9.)*.13-crack(p)*.5+.16*sin(p.y*9.+fb(p*1.1)*7.)*(1.-up); float soil=fb(p*2.6)*.35+smoothstep(.74,.84,vn(p*13.))*.12+vn(p*31.)*.07; float turf=vn(p*vec2(23.,17.))*.34+fb(p*3.)*.35; return mix(mix(rock,soil,up),turf,gr); }`)
      .replace('#include <color_fragment>', `vec3 paint=pow(vColor.rgb,vec3(2.2)); vec2 fp=face(); float near=smoothstep(52.,9.,vViewPosition.z), up=smoothstep(.55,.85,vWn.y), gr=smoothstep(.0,.1,vColor.g-vColor.r+.02+(vn(vW.xz*3.1)-.5)*.16)*smoothstep(.3,.7,vWn.y), ho=high(fp,up,gr);
        paint*=mix(1.,.45+1.15*ho,near*.9); paint*=1.-crack(fp)*.6*(1.-up)*near; paint=mix(paint,paint*vec3(1.35,1.25,1.1),smoothstep(.74,.84,vn(fp*13.))*up*(1.-gr)*near*.55); vec3 blade=mix(vec3(.075,.115,.022),vec3(.24,.27,.06),vn(vW.xz*vec2(31.,13.))*.65+vn(vW.xz*1.3)*.35); paint=mix(paint,blade,gr*.8);
        float damp=smoothstep(${(wet + 0.5).toFixed(2)},${(wet + 0.06).toFixed(2)},vW.y+(vn(vW.xz*1.7)-.5)*.3); paint*=mix(1.,.42,damp); diffuseColor.rgb*=paint; diffuseColor.a=1.;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.96,.34,damp);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(near>.02){ float e=.035; vec2 g=vec2(high(fp+vec2(e,0.),up,gr)-ho,high(fp+vec2(0.,e),up,gr)-ho)/e; vec3 tx=normalize(cross(vec3(0.,1.,.01),normal)), ty=cross(normal,tx); normal=normalize(normal-(tx*g.x+ty*g.y)*mix(.3,.17,up)*near); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,vec3(0.),vec3(3.)); if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<9.5)) outgoingLight=vec3(.2);\n#include <opaque_fragment>')
  }; return m
}
export interface Mirror { tex: THREE.IUniform; mat: THREE.IUniform; on: THREE.IUniform; draw: (G: THREE.WebGLRenderer, S: THREE.Scene, C: THREE.PerspectiveCamera, y: number, hide: THREE.Object3D[]) => void; size: (w: number, h: number) => void; free: () => void }
/** The world seen upside down in still water. Drawn small, because ripples hide the difference. */
export function mirror(): Mirror {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 0 }), D = new THREE.PerspectiveCamera(), dir = new THREE.Vector3(), at = new THREE.Vector3(), tex = { value: rt.texture as THREE.Texture }, mat = { value: new THREE.Matrix4() }, on = { value: 0 }, pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(), n = new THREE.Vector3(0, 1, 0), p0 = new THREE.Vector3()
  return { tex, mat, on, size: (w, h) => rt.setSize(Math.max(2, w | 0), Math.max(2, h | 0)), free: () => rt.dispose(),
    draw: (G, S, C, y, hide) => { C.getWorldDirection(dir); D.position.copy(C.position).setY(2 * y - C.position.y); at.copy(C.position).add(dir); at.y = 2 * y - at.y; D.up.set(0, -1, 0); D.lookAt(at); D.far = C.far; D.updateMatrixWorld(); D.projectionMatrix.copy(C.projectionMatrix); mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(D.projectionMatrix).multiply(D.matrixWorldInverse)
      /* Nothing below the surface is drawn. */
      pl.setFromNormalAndCoplanarPoint(n, p0.set(0, y, 0)).applyMatrix4(D.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = D.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; D.projectionMatrixInverse.copy(D.projectionMatrix).invert()
      const vis = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); G.setRenderTarget(rt); G.clear(); G.render(S, D); G.setRenderTarget(null); hide.forEach((o, i) => (o.visible = vis[i])) } }
}
/** Waves of several lengths crossing each other, the bank mirrored in them, the bed showing through at the edge, foam where they break and the sun in pieces on top. */
export const waterFrag = (fog: string, /** How far from the bank a place is, for water that is not a box. */ shore?: string, more = '') => `${more} uniform vec3 uLow,uTop,uSun; uniform float uGloss; uniform vec4 uBox; uniform float uDay,uT,uMir; uniform sampler2D tMir; uniform mat4 mMir; varying vec3 w; varying float d; varying vec2 v; ${NOISE} ${fog}
  vec2 wave(vec2 p,vec2 k,float s,float a){ float f=dot(p,k)+uT*s; return k*a*cos(f)*exp(sin(f)-1.); }
  void main(){ ${shore ? `float raw=${shore},` : 'vec2 e=uBox.zw*.5-abs(v); float raw=min(e.x,e.y)+(fb(w.xz*.3)-.5)*4.2,'} lap=.16*sin(uT*.8+w.x*.35+w.z*.2), edge=raw+lap; float a=smoothstep(.0,.35,edge); if(a<.01) discard;
    float far=smoothstep(8.,62.,d); vec2 warp=vec2(vn(w.xz*.6+uT*.1),vn(w.zx*.6-uT*.1))*1.6, p=w.xz+warp; vec2 g=wave(p,vec2(.9,.5),1.1,.05)+wave(p,vec2(-.7,1.3),1.4,.045)+wave(p,vec2(2.1,1.7),2.1,.022)+wave(p,vec2(-2.9,1.1),2.6,.016); { vec2 q=w.xz*3.1+vec2(uT*.7,-uT*.4); float n0=vn(q); g+=vec2(vn(q+vec2(.12,0.))-n0,vn(q+vec2(0.,.12))-n0)*.42*(1.-far); q=w.xz*8.3-vec2(uT*.9,uT*1.1); n0=vn(q); g+=vec2(vn(q+vec2(.15,0.))-n0,vn(q+vec2(0.,.15))-n0)*.24*(1.-smoothstep(4.,26.,d)); }
    vec3 N=normalize(vec3(-g.x,1.,-g.y)), E=normalize(cameraPosition-w); float F=.02+.98*pow(1.-clamp(dot(N,E),0.,1.),5.); F=mix(min(F,.8),min(F,.6),far);
    vec3 R=reflect(-E,N); R.y=abs(R.y); vec3 sky=mix(uLow,uTop,smoothstep(0.,.55,R.y)); if(uMir>.5){ vec4 c=mMir*vec4(w,1.); vec2 uv=c.xy/c.w+N.xz*vec2(.5,.9)*mix(.22,.07,far)*(1.-uGloss*1.1); vec3 m=texture2D(tMir,clamp(uv,vec2(.002),vec2(.998))).rgb; sky=mix(sky,m,.93); } sky*=min(1.,.8/max(.001,max(sky.r,max(sky.g,sky.b)))); sky*=1.+uGloss*.9;
    float deep=smoothstep(.1,5.5,raw); vec3 bed=mix(vec3(.62,.50,.33),vec3(.35,.37,.24),smoothstep(0.,2.2,raw))*(.8+.4*fb(w.xz*1.9+g*3.)); float ca=pow(vn(w.xz*2.4+g*6.+uT*.35)*vn(w.xz*2.9-uT*.3),1.)*2.; bed+=uSun*ca*.16*(1.-deep)*uDay; vec3 body=mix(bed,mix(vec3(.07,.21,.23),uTop*.32+vec3(.02,.1,.1),.45),deep)*mix(.14,1.,uDay);
    vec3 c=mix(body,sky,clamp(F*1.25+.1*far+uGloss,0.,1.)); vec3 L=normalize(vec3(-.55,.3,-.8)), H=normalize(L+E); float sp=pow(max(0.,dot(N,H)),260.)*2.2+pow(max(0.,dot(N,H)),40.)*.1; c+=uSun*sp*mix(.45,1.,uDay)*smoothstep(95.,12.,d);
    float fo=fb(w.xz*2.3+vec2(uT*.16,-uT*.1)+g*2.), line=smoothstep(1.0,.12,edge+fo*.7)+.55*smoothstep(.12,.0,abs(edge-1.25-.35*sin(uT*.6+w.x*.3))-fo*.12); c=mix(c,vec3(.93,.94,.9)*mix(.26,1.,uDay),clamp(line*smoothstep(.28,.62,fo),0.,1.)*.62*(1.-far)); gl_FragColor=vec4(dim(c,d),a*mix(.72,1.,smoothstep(.0,1.4,edge))); }`

/** Open water of any shape. `shore` is GLSL for how far inside the bank a place is. */
export function lake(U: Uni, o: { r: number; shore: string; fog: string; glass: Mirror | null; more?: string; fade?: string; uniforms?: Uni }): THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial> {
  const g = new THREE.CircleGeometry(o.r, 128).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ uniforms: { ...U, ...o.uniforms, uBox: { value: new THREE.Vector4() }, tMir: o.glass?.tex ?? { value: null }, mMir: o.glass?.mat ?? { value: new THREE.Matrix4() }, uMir: o.glass?.on ?? { value: 0 } }, transparent: true, vertexShader: 'varying vec3 w; varying vec2 v; varying float d; void main(){ v=position.xz; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 m=viewMatrix*p; d=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: waterFrag(o.fog, o.shore, o.more).replace(/\}\s*$/, `${o.fade ? `gl_FragColor.a*=${o.fade};` : ''} }`) })
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = -4; return q
}

/* ---- Small things in the air ---- */
export interface Puff { /** Where it starts. */ x: number; y: number; z: number; /** Which way it is going, and how it runs there and back again. */ r?: number; sp?: number; len?: number; ph?: number; kind: 'dust' | 'smoke' | 'spray' | 'spark'; n: number; w?: number }
/** Each grain knows only its own birthday. Where it is now follows from that, so nothing has to be remembered from one picture to the next. */
export function air(U: Uni, list: Puff[], fog: string): THREE.Points | null {
  const N = list.reduce((a, p) => a + p.n, 0); if (!N) return null; const A = new Float32Array(N * 3), B = new Float32Array(N * 4), S = new Float32Array(N * 4); let i = 0, s = 9; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }; for (const p of list) for (let k = 0; k < p.n; k++, i++) { A.set([p.x, p.y, p.z], i * 3); B.set([p.r ?? 0, p.sp ?? 0, p.len ?? 40, p.ph ?? 0], i * 4); S.set([R(), R(), p.w ?? 1, { dust: 0, smoke: 1, spray: 2, spark: 3 }[p.kind]], i * 4) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('run', new THREE.BufferAttribute(B, 4)); g.setAttribute('s', new THREE.BufferAttribute(S, 4))
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 run,s; uniform float uT; varying float a,d,q,rr; float hh(float n){ return fract(sin(n*91.17)*43758.5); }
    void main(){ q=s.w; float life=q<.5?1.9:q<1.5?4.2:q<2.5?1.3:1.5, cyc=uT/life+s.x, n=floor(cyc), age=fract(cyc), t=age*life, e1=hh(n+s.y*77.), e2=hh(n*1.7+s.x*53.), e3=hh(n*2.3+s.y*31.); rr=e1*6.28; vec3 p=position; float show=1.;
      if(run.y>0.){ float z=mod((uT-t)*run.y+run.w,run.z), o=z-run.z*.5-.5; p+=vec3(sin(run.x),0.,cos(run.x))*o; show=smoothstep(.5,3.,min(z,run.z-z)); } float size;
      if(q<.5){ p+=vec3((e1-.5)*.55,.05+t*.34*(.5+e2),(e3-.5)*.55)+vec3(.16,0.,.05)*t; size=(.24+1.05*sqrt(age))*(.6+.6*e2); a=.3*(1.-age)*smoothstep(0.,.08,age); }
      else if(q<1.5){ p+=vec3((e1-.5)*.25+sin(t*1.3+e2*6.)*.14*t+.16*t*t*.3,t*.95,(e3-.5)*.25+cos(t*1.1+e1*6.)*.1*t); size=.28+.62*t*.55; a=.2*(1.-age)*smoothstep(0.,.14,age); }
      else if(q<2.5){ p+=vec3((e1-.5)*s.z,(1.1+1.3*e2)*t-2.9*t*t*.42,(.6+1.4*e3)*t); size=.16+.75*age*(.5+e2); a=.34*(1.-age)*smoothstep(0.,.06,age); }
      else { p+=vec3((e1-.5)*.4+sin(t*5.+e1*9.)*.16,t*(1.1+e2),(e3-.5)*.4+cos(t*4.+e2*9.)*.16); size=.035+.03*e3; a=(1.-age)*1.2; }
      vec4 mv=modelViewMatrix*vec4(p,1.); d=-mv.z; a*=show*smoothstep(.6,3.,d); gl_PointSize=clamp(size*projectionMatrix[1][1]*560./max(d,.1),0.,170.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uLow,uSun; uniform float uDay; varying float a,d,q,rr; ${NOISE} ${fog} void main(){ vec2 u=gl_PointCoord-.5; float r=length(u)*2.; if(r>1.) discard; float c0=cos(rr),s0=sin(rr); u=mat2(c0,s0,-s0,c0)*u; float n=fb(u*4.+rr*3.), k=smoothstep(1.,.15,r+(n-.5)*.9); vec3 c=q<.5?mix(vec3(.72,.53,.34),uSun,.22):q<1.5?vec3(.55,.52,.5):q<2.5?mix(vec3(.93,.96,.98),uSun,.15):vec3(1.9,.95,.35); if(q<2.5) c*=mix(.2,1.,uDay)*(.86+.3*n); else k=smoothstep(1.,.2,r); gl_FragColor=vec4(q<2.5?dim(c,d):c,k*a); }` })
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 3; return p
}

/* ---- The dam, modelled in Blender: rock, concrete, gates and tower. Only its water is worked out here. ---- */
/** 1 is rock, 2 is concrete, 3 is steel. */
function stone(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cls; varying float vC; varying vec3 vW,vWn;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=pow(vColor.rgb,vec3(2.2)); vColor.a=1.; vC=cls;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wq=vec4(transformed,1.); vec3 wn3=objectNormal;\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq; wn3=mat3(instanceMatrix)*wn3;\n#endif\n vW=(modelMatrix*wq).xyz; vWn=normalize(mat3(modelMatrix)*wn3);')
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,vec3(0.),vec3(3.)); if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<9.5)) outgoingLight=vec3(.2);\n#include <opaque_fragment>').replace('#include <common>', `#include <common>\nvarying float vC; varying vec3 vW,vWn; ${NOISE} vec2 fc(){ vec3 a=abs(vWn); return a.y>a.x&&a.y>a.z?vW.xz:a.x>a.z?vW.zy:vW.xy; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nbool steel=vC>2.5, cast1=vC>1.5&&vC<2.5; vec2 fp=fc(); if(cast1){ float st=fb(vec2(vW.x*2.6+vW.z*2.6,vW.y*.35)); diffuseColor.rgb*=(.74+.42*fb(fp*1.4))*(1.-.4*smoothstep(.45,.8,st)*smoothstep(3.9,.6,vW.y)*step(abs(vWn.y),.6)); diffuseColor.rgb*=1.-.3*smoothstep(.02,.0,abs(fract(vW.y*.8)-.5))*step(abs(vWn.y),.4); } else if(!steel) diffuseColor.rgb*=.72+.5*fb(fp*3.); float wetl=smoothstep(.7,.12,vW.y); diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.36),wetl);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(steel?.45:.92,.4,wetl);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=steel?.45:0.;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(!steel){ float e=.05, n0=fb(fp*5.); vec2 g=vec2(fb((fp+vec2(e,0.))*5.)-n0,fb((fp+vec2(0.,e))*5.)-n0)/e; vec3 tx=normalize(cross(vec3(0.,1.,.01),normal)), ty=cross(normal,tx); normal=normalize(normal-(tx*g.x+ty*g.y)*(cast1?.05:.14)*smoothstep(40.,8.,vViewPosition.z)); }') }; return m
}
export const SPILL: [number, number][] = [[-0.6, 1.9], [0.3, 2.02], [1.0, 1.84], [1.7, 1.3], [2.4, 0.66], [3.1, 0.26], [4.2, 0.12]]
export function dam(U: Uni, fog: string, kit: Record<string, THREE.BufferGeometry>, n = 8): { group: THREE.Group; puffs: Puff[]; free: () => void } {
  const g = new THREE.Group(), trash: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => (trash.push(x), x), W = 15, bays = 5, bw = W / bays, one = 7.375, m = keep(stone()), M = new THREE.Matrix4()
  const lit = <T extends THREE.Mesh>(q: T) => { q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); return q }; lit(new THREE.Mesh(kit.spill, m)); lit(new THREE.Mesh(kit.intake, m)).position.set(W / 2 + 6.5, 0, 7.2); const rocks = keep(new THREE.InstancedMesh(kit.bank, m, n)); for (let i = 0; i < n; i++) rocks.setMatrixAt(i, M.makeTranslation((i < n / 2 ? -1 : 1) * (W / 2 + 0.5 + one * ((i % (n / 2)) + 0.5)), 0, 0)); lit(rocks)
  const sheet = keep(new THREE.PlaneGeometry(1, 1, 1, SPILL.length - 1)), sp = sheet.attributes.position; for (let i = 0; i < sp.count; i++) { const k = Math.floor(i / 2); sp.setXYZ(i, i % 2 ? 0.5 : -0.5, SPILL[k][1], SPILL[k][0]) } sheet.computeVertexNormals()
  const flow = keep(new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, vertexShader: 'varying vec2 v; varying vec3 w; varying float d; void main(){ v=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 m=viewMatrix*p; d=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `uniform vec3 uLow,uTop,uSun; uniform float uT,uDay; varying vec2 v; varying vec3 w; varying float d; ${NOISE} ${fog} void main(){ float s=1.-v.y, run=s*s*3.+s*2.; float a=fb(vec2(w.x*5.,run*1.6-uT*2.1)), b=fb(vec2(w.x*13.+a,run*3.4-uT*3.7)); float white=smoothstep(.15,.9,s)*.75+.3; vec3 c=mix(vec3(.24,.42,.44)+uTop*.12,vec3(.95,.97,.97),smoothstep(.78-white*.6,1.02-white*.5,a*.62+b*.5)); c+=uSun*pow(b,5.)*.5; c*=mix(.2,1.,uDay); gl_FragColor=vec4(dim(c,d),mix(.94,smoothstep(.25,.6,b+a*.4),smoothstep(.86,1.,s))); }` })); const puffs: Puff[] = []
  for (let i = 0; i < bays; i++) { const x = -W / 2 + (i + 0.5) * bw, f = new THREE.Mesh(sheet, flow); f.scale.x = bw - 0.56; f.position.x = x; f.renderOrder = 2; g.add(f); puffs.push({ x, y: 0.15, z: 3.1, kind: 'spray', n: 26, w: bw - 0.4 }) }
  return { group: g, puffs, free: () => trash.forEach((x) => x.dispose()) }
}
