"""The walk through the door: a pool before the gate at night, and a pond in the yard at dawn. Blender 3.6, Eevee.
Blender -b -P tools/blender/door.py -- WIDTH HEIGHT FRAMES OUT      FRAMES is 0-199 or 0,2,4
TEX  folder with the Poly Haven textures, plants and sky.hdr (CC0)     FOLK  folder with the .pick files that people.py writes
MASK=1 draws only where the water is, and writes the camera of every frame, for the live ripples on the site.
DEPTH=1 draws how near everything is (.6 m over the distance), so the site can slide each part of a picture to its place in the next one.
MIRROR=1 draws what the water sees: the same frames from a camera as far under the water as the real one is above it.
pool.py then puts the three together."""
import bpy,math,random,sys
from mathutils import Vector
random.seed(4)
import os
T=os.environ["TEX"].rstrip("/")+"/";FOLK=os.environ["FOLK"];MASK=bool(os.environ.get("MASK"));MIRROR=bool(os.environ.get('MIRROR'));DEPTH=bool(os.environ.get('DEPTH'));WZ=-.2;import pickle
A=sys.argv[sys.argv.index('--')+1:]
W,H,frames,out=int(A[0]),int(A[1]),A[2],A[3]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def mat(name,c1,c2=None,scale=6,rough=.95,bump=.35,metal=0,emit=0,wave=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED');b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    b.inputs['Specular'].default_value=.25
    if c2:
        tc=n.new('ShaderNodeTexCoord');t=n.new('ShaderNodeTexWave' if wave else 'ShaderNodeTexNoise')
        mp=n.new('ShaderNodeMapping');l.new(tc.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],t.inputs['Vector'])
        t.inputs['Scale'].default_value=scale
        if wave: t.inputs['Distortion'].default_value=5;t.inputs['Detail'].default_value=3;t.inputs['Detail Scale'].default_value=1.6;mp.inputs['Scale'].default_value=(1,1,.16)
        else: t.inputs['Detail'].default_value=9;t.inputs['Roughness'].default_value=.62
        r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1)
        r.color_ramp.elements[0].position=.32;r.color_ramp.elements[1].position=.7
        l.new(t.outputs['Fac'],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color'])
        t2=n.new('ShaderNodeTexNoise');t2.inputs['Scale'].default_value=scale*7;t2.inputs['Detail'].default_value=6;l.new(mp.outputs[0],t2.inputs['Vector'])
        bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.05
        l.new(t2.outputs['Fac'],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
    else: b.inputs['Base Color'].default_value=(*c1,1)
    if emit: b.inputs['Emission'].default_value=(*c1,1);b.inputs['Emission Strength'].default_value=emit
    return m

def tex(name,f,size,tint=(1,1,1),sat=1,val=1,rough=0,bump=1,metal=0,vary=.0,rot=None,mixc=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED');b.inputs['Specular'].default_value=.3;b.inputs['Metallic'].default_value=metal
    g=n.new('ShaderNodeNewGeometry') if rot!='obj' else n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/size,)*3
    if isinstance(rot,tuple): mp.inputs['Rotation'].default_value=rot
    l.new(g.outputs['Position' if rot!='obj' else 'Object'],mp.inputs[0])
    def im(k,nc):
        t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(T+f+'_'+k+'.jpg',check_existing=True);t.projection='BOX';t.projection_blend=.3
        if nc:t.image.colorspace_settings.name='Non-Color'
        l.new(mp.outputs[0],t.inputs[0]);return t
    d=im('Diffuse',0);h=n.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=sat;h.inputs['Value'].default_value=val;l.new(d.outputs[0],h.inputs['Color'])
    mx=n.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.inputs[2].default_value=(*tint,1);l.new(h.outputs[0],mx.inputs[1]);out=mx.outputs[0]
    if vary:
        # broad stains and rain marks, so no two stretches of wall are alike
        g2=n.new('ShaderNodeNewGeometry');m2=n.new('ShaderNodeMapping');m2.inputs['Scale'].default_value=(.55,.55,.2);l.new(g2.outputs['Position'],m2.inputs[0]);no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.4;no.inputs['Detail'].default_value=7;l.new(m2.outputs[0],no.inputs['Vector']);r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.34;r.color_ramp.elements[0].color=(1-vary,)*3+(1,);r.color_ramp.elements[1].position=.66;r.color_ramp.elements[1].color=(1+vary*.35,)*3+(1,);l.new(no.outputs[0],r.inputs[0])
        m3=n.new('ShaderNodeMixRGB');m3.blend_type='MULTIPLY';m3.inputs[0].default_value=1;l.new(out,m3.inputs[1]);l.new(r.outputs[0],m3.inputs[2]);out=m3.outputs[0]
    l.new(out,b.inputs['Base Color'])
    if os.path.exists(T+f+'_Rough.jpg'):
        q=im('Rough',1);a=n.new('ShaderNodeMath');a.operation='ADD';a.inputs[1].default_value=rough;a.use_clamp=True;l.new(q.outputs[0],a.inputs[0]);l.new(a.outputs[0],b.inputs['Roughness'])
    # the normal picture is read as height, which works with box projection
    bw=n.new('ShaderNodeRGBToBW');l.new(d.outputs[0],bw.inputs[0]);bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=min(1,.55*bump);bp.inputs['Distance'].default_value=.03*size*bump;l.new(bw.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal']);return m
mud=tex('mud','dirt_floor',2.3,(1.0,.66,.49),.95,1.25,bump=1.5,vary=.45)
mud2=tex('mud2','dirt_floor',1.9,(1.0,.72,.56),.9,1.5,bump=1.5,vary=.32)
lime=tex('lime','clay_floor_001',1.4,(1,.97,.9),.35,2.5,bump=.7,vary=.22)
indigo=tex('indigo','clay_floor_001',1.2,(.09,.14,.42),.5,1.6,bump=.7,vary=.25)
green=tex('green','clay_floor_001',1.2,(.05,.42,.22),.5,1.5,bump=.7,vary=.25)
wood=tex('wood','weathered_brown_planks',1.15,(.82,.55,.38),1.15,.95,rough=-.1,bump=1.6,rot=(math.pi/2,0,math.pi/2))
wood=tex('wood','medieval_wood',1.5,(1.0,.66,.45),1.1,1.5,rough=-.12,bump=1.8,rot='obj')
iron=mat('iron',(.10,.085,.07),(.18,.12,.08),9,rough=.42,metal=1,bump=.3)
brass=mat('brass',(.55,.33,.10),(.80,.52,.18),12,rough=.3,metal=1,bump=.2)
sand=tex('sand','dirt_floor',4.6,(1.0,.86,.72),.85,1.15,bump=1.5,vary=.25)
rock=tex('rock','rock_face',9,(1.0,.72,.60),.9,.95,bump=1.5,vary=.3)
leaf=mat('leaf',(.02,.075,.025),(.075,.17,.04),4,rough=.6,bump=0)
bark=mat('bark',(.07,.04,.025),(.15,.09,.06),5)
lamp=mat('lamp',(1,.50,.16),None,emit=9)
glow=mat('glow',(1,.30,.07),None,emit=.75)
pot=tex('pot','clay_floor_001',.9,(.95,.42,.25),1.3,1.25,bump=.8,vary=.35)
def arch(w,h,s,n=14):
    # pointed arch, base at z=0, half-width w, spring height s, apex h
    P=[(-w,0),(-w,s)]
    for i in range(1,n+1):
        t=i/n; a=t*math.pi/2; x=-w+w*(1-math.cos(a))**.92; z=s+(h-s)*math.sin(a)**1.0*(.86+.14*t)
        P.append((x,z))
    P[-1]=(0,h)
    return P+[(-x,z) for x,z in reversed(P[:-1])]
def shape(name,polys,y,depth,m,bev=.03):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=depth/2;c.bevel_depth=bev;c.bevel_resolution=2
    for p in polys:
        s=c.splines.new('POLY');s.points.add(len(p)-1)
        for q,(x,z) in zip(s.points,p): q.co=(x,z,0,1)
        s.use_cyclic_u=True
    o=bpy.data.objects.new(name,c);S.collection.objects.link(o);o.rotation_euler=(math.pi/2,0,0);o.location=(0,y,0);c.materials.append(m);return o
def wob(P,a=.03): return [(x+random.uniform(-a,a),z+random.uniform(-a,a)) for x,z in P]
def sub(p,q,n): return [(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n) for i in range(n)]
def poly(pts,n=10,a=.02):
    r=[]
    for i in range(len(pts)): r+=sub(pts[i],pts[(i+1)%len(pts)],n)
    return wob(r,a)
w,h,s=1.32,3.55,2.05
hole=arch(w,h,s)
# long town wall
shape('wall',[poly([(-16,-.2),(16,-.2),(16,3.7),(-16,3.7)],24,.045),arch(w+.06,h+.05,s)],.35,1.1,mud,.07)
# gate tower
shape('tower',[poly([(-3.1,-.2),(3.1,-.2),(2.72,5.35),(-2.72,5.35)],12,.02),hole],-.35,.9,mud2,.07)
def ball(loc,r,m,sc=(1,1,1),seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=seg,ring_count=seg//2);o=bpy.context.object;o.scale=sc;o.data.materials.append(m);bpy.ops.object.shade_smooth();return o
def cone(loc,r1,r2,d,m):
    bpy.ops.mesh.primitive_cone_add(radius1=r1,radius2=r2,depth=d,location=loc,vertices=24);o=bpy.context.object;o.data.materials.append(m);bpy.ops.object.shade_smooth();o.data.use_auto_smooth=True;return o
# zankwaye pinnacles
for x in (-2.55,2.55): cone((x,-.35,5.75),.34,.10,1.15,mud2);ball((x,-.35,6.32),.115,mud2)
for x in (-1.3,0,1.3): cone((x,-.35,5.62),.22,.07,.7,mud2)
for x in range(-15,16,2):
    if abs(x)>3: cone((x,.35,3.9),.26,.09,.62,mud)
# relief band following the arch
def offset(P,d):
    r=[]
    for i,(x,z) in enumerate(P):
        a=P[max(0,i-1)];b=P[min(len(P)-1,i+1)];tx,tz=b[0]-a[0],b[1]-a[1];L=math.hypot(tx,tz) or 1;r.append((x-tz/L*d,z+tx/L*d))
    return r
o1=offset(hole,.12);o2=offset(hole,.52);o3=offset(hole,.60);o4=offset(hole,.68)
shape('band',[o2+list(reversed(o1))],-.84,.05,lime,.012)
shape('band2',[o4+list(reversed(o3))],-.84,.07,indigo,.012)
def walk(P,step):
    out=[];acc=0
    for a,b in zip(P,P[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1])
        while acc<L:
            t=acc/L;out.append(((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),((b[0]-a[0])/L,(b[1]-a[1])/L)));acc+=step
        acc-=L
    return out
mid1=offset(hole,.14);mid2=offset(hole,.50)
for k,(p,t) in enumerate(walk(mid1,.33)):
    n=(-t[1],t[0]);a=.145
    shape('t',[[(p[0]-t[0]*a,p[1]-t[1]*a),(p[0]+t[0]*a,p[1]+t[1]*a),(p[0]+n[0]*.30,p[1]+n[1]*.30)]],-.885,.05,[mud,indigo,mud,green][k%4],.008)
# chevron frieze + knot panel
z0=4.62
shape('fr',[[(-2.55,z0),(2.55,z0),(2.52,z0+.42),(-2.52,z0+.42)]],-.84,.05,lime,.012)
for i in range(15):
    x=-2.38+i*.34;shape('t',[[(x-.15,z0+.04),(x+.15,z0+.04),(x,z0+.37)]],-.885,.05,[indigo,mud,green,mud][i%4],.008)
# the book's looped knot, in lime relief, each side of the arch
def knot(cx,cz,r,m,y=-.86,b=.035):
    c=bpy.data.curves.new('k','CURVE');c.dimensions='3D';c.bevel_depth=b;c.bevel_resolution=3
    s=c.splines.new('POLY');N=160;s.points.add(N-1)
    # square with a loop at each corner
    pts=[];q=.36
    for k in range(4):
        a=k*math.pi/2
        L=[(q,-q)]
        for j in range(37):
            th=-math.pi/2+ (j/36)*math.pi*1.5
            L.append((q+.34+.34*math.cos(th)*1.0,q+.34*0+.34*math.sin(th)+.34 if False else q+.34*math.sin(th)+.0))
        pts+=[(x*math.cos(a)-z*math.sin(a),x*math.sin(a)+z*math.cos(a)) for x,z in L]
    s.points.add(len(pts)-N) if len(pts)>N else None
    for p,(x,z) in zip(s.points,pts): p.co=(cx+x*r,y,cz+z*r,1)
    s.use_cyclic_u=True
    o=bpy.data.objects.new('k',c);S.collection.objects.link(o);c.materials.append(m)
# doors
def leafdoor(side):
    P=arch(w-.02,h-.03,s);half=[p for p in P if p[0]*side>=-1e-6]
    if side<0: half=half+[(0,0)]
    else: half=[(0,0)]+half
    piv=bpy.data.objects.new('piv',None);S.collection.objects.link(piv);piv.location=(side*w,-.12,0)
    def add(o): 
        o.parent=piv;o.location=(o.location[0]-side*w,o.location[1]+.12,o.location[2])
    add(shape('leaf',[half],-.12,.09,wood,.012))
    for z in (.45,1.25,2.05,2.6):
        ww=w-.06 if z<2.1 else w*.80
        add(shape('b',[[(side*.05,z),(side*ww,z),(side*ww,z+.10),(side*.05,z+.10)]],-.19,.03,iron,.008))
        for i in range(6): add(ball((side*(.14+i*(ww-.2)/5),-.215,z+.05),.038,brass,seg=10))
    for z in (.85,1.65): 
        for i in range(5): add(ball((side*(.2+i*.22),-.18,z),.03,iron,seg=10))
    bpy.ops.mesh.primitive_torus_add(major_radius=.11,minor_radius=.018,location=(side*.24,-.23,1.5),rotation=(math.pi/2,0,0));t=bpy.context.object;t.data.materials.append(brass);bpy.ops.object.shade_smooth();add(t)
    return piv
D=[leafdoor(-1),leafdoor(1)]

# ground: trodden earth, higher toward the walls
def sm(t): t=max(0,min(1,t));return t*t*(3-2*t)
def edge(x): return -4.1+.5*math.sin(x*.7+1)+.28*math.sin(x*1.9)-1.0*math.exp(-(x*.45)**2)-.02*abs(x)
def pond(x,y): a=math.atan2(y-14.6,x+.9);return math.hypot((x+.9)/2.75,(y-14.6)/6.3)*(1+.07*math.sin(3*a+1)+.05*math.sin(7*a))
def dip(x,y): return -1.15*sm((edge(x)-y)/1.5+.12) if y<0 else -1.0*sm((1.14-pond(x,y))/.34)
bpy.ops.mesh.primitive_grid_add(size=120,x_subdivisions=520,y_subdivisions=520,location=(0,20,0));g=bpy.context.object;g.data.materials.append(sand)
for v in g.data.vertices: v.co.z+=dip(v.co.x,v.co.y+20)
# wet earth is darker and shinier toward the water
n=sand.node_tree.nodes;l=sand.node_tree.links;pb=next(x for x in n if x.type=='BSDF_PRINCIPLED');src=pb.inputs['Base Color'].links[0].from_socket;gp=n.new('ShaderNodeNewGeometry');sx=n.new('ShaderNodeSeparateXYZ');l.new(gp.outputs['Position'],sx.inputs[0]);mr=n.new('ShaderNodeMapRange');mr.inputs[1].default_value=-.24;mr.inputs[2].default_value=-.03;mr.inputs[3].default_value=.34;mr.inputs[4].default_value=1;l.new(sx.outputs[2],mr.inputs[0]);mm=n.new('ShaderNodeMixRGB');mm.blend_type='MULTIPLY';mm.inputs[0].default_value=1;l.new(src,mm.inputs[1]);l.new(mr.outputs[0],mm.inputs[2]);l.new(mm.outputs[0],pb.inputs['Base Color'])
rs=pb.inputs['Roughness'].links[0].from_socket;m9=n.new('ShaderNodeMath');m9.operation='MULTIPLY';l.new(rs,m9.inputs[0]);l.new(mr.outputs[0],m9.inputs[1]);l.new(m9.outputs[0],pb.inputs['Roughness'])
tx=bpy.data.textures.new('n','CLOUDS');tx.noise_scale=1.1;md=g.modifiers.new('d','DISPLACE');md.texture=tx;md.strength=.13;md.mid_level=.6
tx=bpy.data.textures.new('n2','CLOUDS');tx.noise_scale=.22;md=g.modifiers.new('e','DISPLACE');md.texture=tx;md.strength=.028;md.mid_level=.5
bpy.ops.object.shade_smooth()
def hill(x,y,r,ht,seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7,radius=1,location=(x,y,-.5));o=bpy.context.object;o.scale=(r,r*.55,ht);o.rotation_euler[2]=seed;bpy.ops.object.transform_apply(scale=True,rotation=True);o.data.materials.append(rock)
    for k,(ty,sc,st) in enumerate((('VORONOI',3.2,1.5),('CLOUDS',1.1,.55),('CLOUDS',.3,.16))):
        t=bpy.data.textures.new('h'+str(seed)+str(k),ty);t.noise_scale=sc;m=o.modifiers.new('d'+str(k),'DISPLACE');m.texture=t;m.strength=st;m.mid_level=.5;m.texture_coords='GLOBAL'
    bpy.ops.object.shade_smooth();return o
hill(-6,62,17,9.6,1);hill(15,70,20,7.2,2);hill(-31,74,22,6.6,3);hill(38,68,18,5.8,4);hill(3,92,40,7.5,5)
def block(x,y,sx,sy,sz,m=None,rot=0,bev=.14):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,sz/2));o=bpy.context.object;o.scale=(sx,sy,sz);bpy.ops.object.transform_apply(scale=True)
    b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4;s2=o.modifiers.new('s','SUBSURF');s2.subdivision_type='SIMPLE';s2.levels=s2.render_levels=4
    t=bpy.data.textures.new('w','CLOUDS');t.noise_scale=.9;dd=o.modifiers.new('d','DISPLACE');dd.texture=t;dd.strength=.14;dd.texture_coords='GLOBAL';dd.mid_level=.5;o.rotation_euler[2]=rot;o.data.materials.append(m or mud);bpy.ops.object.shade_smooth();return o
def house(x,y,sx,sy,sz,rot=0,lit=True,band=True):
    n0=set(S.objects);block(x,y,sx,sy,sz)
    for a in(-1,1):
        for c in(-1,1): cone((x+a*sx*.44,y+c*sy*.44,sz+.32),.24,.06,.95,mud)
    for a in (-.22,.0,.22): cone((x+a*sx,y-sy*.46,sz+.12),.15,.05,.45,mud)
    f=y-sy/2
    P=[(x+p,z) for p,z in arch(.46,1.95,1.35)];shape('dh',[P],f-.03,.06,glow if lit else wood,.004);Q=offset(P,.0)
    shape('df',[offset(P,.2)+list(reversed(offset(P,.03)))],f-.07,.07,lime,.012)
    if band:
        zb=sz-.62
        for i in range(int((sx-.5)/.3)): shape('t',[[(x-sx/2+.3+i*.3,zb),(x-sx/2+.56+i*.3,zb),(x-sx/2+.43+i*.3,zb+.3)]],f-.07,.04,[lime,indigo][i%2],.006)
    for a in(-1,1):
        if sx>3.6: shape('w',[[(x+a*sx*.32-.13,1.35),(x+a*sx*.32+.13,1.35),(x+a*sx*.32,1.72)]],f-.05,.05,glow if lit else iron,.004)
    for zz in (-.35,0,.35): # roof beams that stand out of the wall, as in real town houses
        bpy.ops.mesh.primitive_cylinder_add(radius=.05,depth=.5,location=(x+zz*sx*1.1,f-.15,sz-.12 if not band else sz-.95),rotation=(math.pi/2,0,0),vertices=10);bpy.context.object.data.materials.append(bark)
    if rot:
        e=bpy.data.objects.new('r',None);S.collection.objects.link(e);e.location=(x,y,0);bpy.context.view_layer.update()
        for o in set(S.objects)-n0-{e}:
            if o.parent is None: o.parent=e;o.matrix_parent_inverse=e.matrix_world.inverted()
        e.rotation_euler[2]=rot
house(-7.0,13.5,5,4,3.1,.28);house(-11.5,24,6,5,3.6,.18);house(7.9,16,5.2,4.2,3.3,-.26);house(12.5,26.5,6,5,3.8,-.2);house(4.4,31,4.6,4,2.9,-.05);house(-4.4,35,5,4,3.2,.05,True);house(-19,34,6,5,3.4,.1);house(20,37,6,5,3.5,-.1)
block(-9.6,7.2,6.5,.5,1.7);block(10.6,8.6,6.5,.5,1.7)
def lathe(x,y,prof,m,s=1):
    N=40;vs=[];fs=[]
    for r,z in prof:
        for i in range(N):
            a=i/N*2*math.pi;vs.append((x+math.cos(a)*r*s,y+math.sin(a)*r*s,z*s))
    for k in range(len(prof)-1):
        for i in range(N): fs.append((k*N+i,k*N+(i+1)%N,(k+1)*N+(i+1)%N,(k+1)*N+i))
    me=bpy.data.meshes.new('p');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('p',me);S.collection.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    o.modifiers.new('s','SUBSURF').render_levels=1;return o
TULU=[(.02,0),(.16,.02),(.29,.14),(.35,.32),(.33,.5),(.22,.64),(.12,.71),(.10,.78),(.15,.86),(.17,.88),(.13,.87),(.08,.78)]
RANDA=[(.02,0),(.22,.02),(.42,.2),(.5,.46),(.46,.7),(.34,.84),(.33,.9),(.39,.95),(.36,.95),(.29,.88)]
for x,y,p,sz in((-3.9,9.6,RANDA,1.05),(-3.1,9.9,TULU,.95),(-4.5,10.3,TULU,1.1),(-4.35,9.0,TULU,.7),(3.9,4.4,RANDA,.95),(4.6,4.9,TULU,1.0),(-3.3,-1.5,RANDA,.95),(3.35,-1.45,TULU,1.05),(3.85,-1.75,TULU,.75),(6.1,12.9,RANDA,1),(6.8,12.7,TULU,1)): lathe(x,y,p,pot,sz)
# scanned things
def bring(a,places,sc=1):
    n0=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=T+a+'/'+a+'.gltf');new=[o for o in bpy.data.objects if o not in n0];me=[o for o in new if o.type=='MESH']
    for o in me:
        for m in o.data.materials:
            if m and m.blend_method!='OPAQUE': m.blend_method='HASHED';m.shadow_method='HASHED'
    print(a,[(o.name,len(o.data.polygons),[round(v,2) for v in o.dimensions]) for o in me][:8],flush=True)
    out=[]
    for i,(x,y,z,s,r,*w) in enumerate(places):
        o=me[w[0]%len(me)] if w else None
        for src in ([o] if o else me):
            c=src.copy();S.collection.objects.link(c);c.parent=None;c.rotation_mode='XYZ';c.location=(x,y,z);c.scale=(s*sc,)*3;c.rotation_euler=(src.matrix_world.to_euler()[0] if False else 0,0,r);out.append(c)
    for o in new: o.hide_render=True;o.hide_viewport=True
    for c in out:c.hide_render=False;c.hide_viewport=False
    return out
bring('island_tree_01',[(3.9,13.2,-.15,1.25,.6),(-5.6,25,-.15,1.0,2.2),(-15,17,-.1,1.0,4),(17,20,-.1,1.05,1),(9,40,-.1,1.1,3)],float(os.environ.get('TREE','1')))
bring('wicker_basket_02',[(2.3,11.9,0.02,1.5,.4),(-3.2,9.0,0.02,1.4,2)])
bring('wooden_stool_01',[(4.6,9.2,0.05,1,.5)])
bring('searsia_lucida',[(-7.6,6.3,0,.9,0,2),(8.4,7.6,0,.9,1,1),(-9.9,-1.5,0,1.1,2,2),(8.3,-1.6,0,1.0,3,1),(-13,-2.5,0,1.2,1,0),(13,-2.2,0,1.2,5,2),(-5.4,-1.4,0,.45,0,0)])
gr=[]
for i in range(130):
    x=random.choice((-1,1))*random.uniform(2.9,17);y=random.uniform(-3.4,-.75) if random.random()<.55 else random.uniform(6,30);gr.append((x,y,-.02,random.uniform(.8,1.7),random.uniform(0,6.3),i))
for i in range(90):
    x=random.choice((-1,1))*random.uniform(1.9,15);gr.append((x,edge(x)+random.uniform(-.15,.55),-.12,random.uniform(1.0,2.3),random.uniform(0,6.3),i))
for i in range(60):
    a=random.uniform(0,6.28);r=random.uniform(1.02,1.16);x,y=-.9+math.cos(a)*2.75*r,14.6+math.sin(a)*6.3*r
    if y>9.5 or abs(x+.9)>1.4: gr.append((x,y,-.1,random.uniform(.9,1.9),random.uniform(0,6.3),i))
bring('grass_medium_01',gr)
# a mat under the tree
bpy.ops.mesh.primitive_grid_add(size=1,x_subdivisions=30,y_subdivisions=30,location=(3.0,10.2,.05));o=bpy.context.object;o.scale=(2.1,1.35,1);o.rotation_euler[2]=.35
mm=mat('mat',(.50,.33,.14),(.66,.47,.22),30,rough=.9,bump=.6,wave=True);o.data.materials.append(mm);t=bpy.data.textures.new('w','CLOUDS');t.noise_scale=.5;d=o.modifiers.new('d','DISPLACE');d.texture=t;d.strength=.03
PEOPLE=[('rider',5.2,-3.0,-.02,-.5,1,None),('man',-3.9,-2.9,0,.45,1,(.35,.5,.95)),('canoe',-5.4,-7.6,WZ,1.2,1,None),
('teacher',3.55,10.9,.07,-.5,1,None),('pupil',2.5,10.1,.07,2.2,1,None),('pupil',3.1,9.5,.07,2.9,1,(.6,.8,1)),('bearer',-3.9,12.6,0,.5,1,None),('bearer',-4.3,14.2,0,.3,1,(1,.75,.4)),('child',-3.55,13.4,0,.5,1,None),('man2',5.6,18.5,0,-.5,1,None),('woman',2.9,20.5,0,-.3,1,None),('cow',-5.2,20.5,0,1.9,1,None),('cow',-3.9,22.6,0,1.2,1,None)]

# ---- water ----
wm=bpy.data.materials.new('water');wm.use_nodes=True;n=wm.node_tree.nodes;l=wm.node_tree.links;pb=next(x for x in n if x.type=='BSDF_PRINCIPLED')
pb.inputs['Base Color'].default_value=(.006,.022,.03,1);pb.inputs['Roughness'].default_value=.035;pb.inputs['Specular'].default_value=.9;pb.inputs['IOR'].default_value=1.33
gp=n.new('ShaderNodeNewGeometry');hh=None
for sc,st,sy in((.9,.5,1.0),(4.2,.16,1.5)):
    mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(sc,sc*sy,sc);l.new(gp.outputs['Position'],mp.inputs[0]);no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1;no.inputs['Detail'].default_value=3;no.inputs['Distortion'].default_value=.6;l.new(mp.outputs[0],no.inputs['Vector']);ml=n.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=st;l.new(no.outputs[0],ml.inputs[0])
    if hh: ad=n.new('ShaderNodeMath');l.new(hh,ad.inputs[0]);l.new(ml.outputs[0],ad.inputs[1]);hh=ad.outputs[0]
    else: hh=ml.outputs[0]
bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.22;bp.inputs['Distance'].default_value=.05;l.new(hh,bp.inputs['Height']);l.new(bp.outputs[0],pb.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,-38,WZ));o=bpy.context.object;o.scale=(130,76,1);o.data.materials.append(wm);o.name='water1'
bpy.ops.mesh.primitive_plane_add(size=1,location=(-.9,14.6,WZ));o=bpy.context.object;o.scale=(8,16,1);o.data.materials.append(wm);o.name='water2'
# what the water gives back is a second picture, taken from under it (MIRROR=1) and laid in by pool.py
# stepping stones, each with a little clay lamp
stone=tex('stone','rock_face',2.2,(.82,.74,.68),.5,1.25,rough=-.15,bump=1.4,vary=.3)
fl0=mat('flame',(1,.46,.12),None,emit=16);FL=[]
def slab(x,y,r,sd):
    random.seed(sd);N=26;ph=[random.uniform(0,6.28) for _ in range(3)];vs=[];rr=lambda a:r*(1+.09*math.sin(2*a+ph[0])+.06*math.sin(3*a+ph[1])+.03*math.sin(7*a+ph[2]))
    for z,k in((-.9,.92),(-.1,1.03),(.02,1.02),(.06,.93)):
        for i in range(N): a=i/N*2*math.pi;vs.append((x+math.cos(a)*rr(a)*k,y+math.sin(a)*rr(a)*.8*k,WZ+.1+z))
    fs=[(k*N+i,k*N+(i+1)%N,(k+1)*N+(i+1)%N,(k+1)*N+i) for k in range(3) for i in range(N)]+[tuple(3*N+i for i in range(N))]
    me=bpy.data.meshes.new('slab');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('slab',me);S.collection.objects.link(o);me.materials.append(stone)
    for p in me.polygons:p.use_smooth=True
    me.use_auto_smooth=True;me.auto_smooth_angle=.7
def fitila(x,y,z,s=1,light=True):
    lathe(x,y,[(.01,z/s),(.05,z/s+.005),(.085,z/s+.035),(.095,z/s+.055),(.08,z/s+.05),(.02,z/s+.03)],pot,s);f=ball((x+.05*s,y-.03,z+.085*s),.02*s,fl0,(1,1,2.3),10);FL.append(f)
    if light:
        L=bpy.data.lights.new('fl','POINT');L.energy=5;L.color=(1,.47,.15);L.shadow_soft_size=.05;L.use_shadow=False;o=bpy.data.objects.new('fl',L);o.location=(x,y,z+.28);S.collection.objects.link(o);FL.append(L)
ST=[(1.55,-17.2,.62),(1.95,-15.6,.55),(1.6,-14.0,.66),(1.95,-12.5,.56),(1.55,-11.1,.62),(1.75,-9.7,.58),(1.25,-8.5,.62),(1.15,-7.3,.57),(.6,-6.3,.66)]
for i,(x,y,r) in enumerate(ST): slab(x,y,r,i+3);fitila(x+(.3 if i%2 else -.26),y+.1,WZ+.16,1.15,i%2==0)
for i,(x,y,r) in enumerate(((-3.4,-6.6,.5),(-4.0,-6.0,.8),(4.6,-5.8,.7),(-.9,7.7,.5),(1.3,9.1,.45),(-3.2,10.6,.6),(-3.5,11.3,.4))): slab(x,y,r,i+30)
for x,y in((-1.75,-1.35),(1.75,-1.35),(-3.1,8.7),(1.65,10.0)): fitila(x,y,.03,1.2)
random.seed(9)
# lily pads and their flowers
pad=mat('pad',(.022,.10,.035),(.06,.19,.06),6,rough=.35,bump=.1);petal=mat('petal',(.85,.42,.52),None,rough=.5)
def lily(x,y,r):
    N=22;a0=random.uniform(0,6.28);vs=[(x,y,WZ+.012)]+[(x+math.cos(a0+.25+i/(N-1)*5.8)*r,y+math.sin(a0+.25+i/(N-1)*5.8)*r,WZ+.018+random.uniform(0,.012)) for i in range(N)];me=bpy.data.meshes.new('pad');me.from_pydata(vs,[],[(0,i,i+1) for i in range(1,N)]);o=bpy.data.objects.new('pad',me);S.collection.objects.link(o);me.materials.append(pad)
def flower(x,y,s):
    vs=[];fs=[]
    for ring,(n0,up,out0) in enumerate(((8,.5,1),(7,.9,.72),(5,1.15,.4))):
        for i in range(n0):
            a=i/n0*6.28+ring*.4;c,q=math.cos(a),math.sin(a);b=len(vs);w0=.24*s
            vs+=[(x+c*.05*s,y+q*.05*s,WZ+.03),(x+c*out0*.55*s-q*w0,y+q*out0*.55*s+c*w0,WZ+.03+up*.3*s),(x+c*out0*s,y+q*out0*s,WZ+.03+up*.75*s),(x+c*out0*.55*s+q*w0,y+q*out0*.55*s-c*w0,WZ+.03+up*.3*s)];fs.append((b,b+1,b+2,b+3))
    me=bpy.data.meshes.new('fw');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('fw',me);S.collection.objects.link(o);me.materials.append(petal)
for cx,cy,n0,sp in((-4.4,-10.6,13,1.4),(5.0,-9.4,15,1.6),(-6.8,-14.2,12,1.8),(-2.5,12.6,8,.6),(.5,17.3,9,.8),(6.4,-13.6,9,1.4)):
    for i in range(n0): lily(cx+random.gauss(0,sp*.6),cy+random.gauss(0,sp*.5),random.uniform(.13,.3))
    for i in range(3): flower(cx+random.gauss(0,sp*.4),cy+random.gauss(0,sp*.35),random.uniform(.13,.19))
# ---- people, modelled by people.py ----
fm=bpy.data.materials.new('folk');fm.use_nodes=True;n=fm.node_tree.nodes;l=fm.node_tree.links;pb=next(x for x in n if x.type=='BSDF_PRINCIPLED');va=n.new('ShaderNodeVertexColor');va.layer_name='Col';l.new(va.outputs[0],pb.inputs[0]);pb.inputs['Roughness'].default_value=.82;pb.inputs['Specular'].default_value=.2
tc=n.new('ShaderNodeTexCoord');no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=130;l.new(tc.outputs['Object'],no.inputs['Vector']);bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.25;bp.inputs['Distance'].default_value=.006;l.new(no.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],pb.inputs['Normal'])
KIT={}
def folk(k,x,y,z,rot,s=1,tint=None):
    q=KIT.get(k) or KIT.setdefault(k,pickle.load(open(f'{FOLK}/{k}.pick','rb')));R=q['rows'];I=q['idx'];me=bpy.data.meshes.new(k);me.from_pydata([(r[0],-r[2],r[1]) for r in R],[],[I[i:i+3] for i in range(0,len(I),3)]);c=me.color_attributes.new('Col','BYTE_COLOR','POINT')
    def dye(r):
        v=[r[7]/255,r[8]/255,r[9]/255]
        if tint and min(v)>.62: v=[a*b for a,b in zip(v,tint)]
        return v+[1]
    c.data.foreach_set('color_srgb',[v for r in R for v in dye(r)]);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.use_auto_smooth=True;me.normals_split_custom_set_from_vertices([Vector((r[3],-r[5],r[4])).normalized() for r in R]);o=bpy.data.objects.new(k,me);me.materials.append(fm);S.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler[2]=rot;o.scale=(s,)*3;return o
for a in PEOPLE: folk(*a)
L0=[]
for x in(-2.15,2.15):
    ball((x,-1.02,2.35),.075,lamp,(1,1,1.5));cone((x,-1.02,2.56),.13,.02,.12,iron);cone((x,-1.02,2.17),.09,.11,.05,iron)
    bpy.ops.mesh.primitive_cylinder_add(radius=.015,depth=.35,location=(x,-.9,2.66),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(iron)
    L=bpy.data.lights.new('l','POINT');L.energy=85;L.color=(1,.50,.19);L.shadow_soft_size=.12;o=bpy.data.objects.new('l',L);o.location=(x,-1.35,2.4);S.collection.objects.link(o);L0.append(L)
for x,y in((-6.6,11.0),(7.4,13.3),(4.3,28.6)):
    L=bpy.data.lights.new('h','POINT');L.energy=70;L.color=(1,.40,.12);o=bpy.data.objects.new('h',L);o.location=(x,y,1.1);S.collection.objects.link(o)
def sun(e,c,rot,ang=.02):
    L=bpy.data.lights.new('s','SUN');L.energy=e;L.color=c;L.angle=ang;o=bpy.data.objects.new('s',L);o.rotation_euler=rot;S.collection.objects.link(o);return L
moon=sun(.5,(.42,.56,1),(math.radians(48),0,math.radians(-28)),.1)
SD=Vector((-.34,1,.235)).normalized() # toward the sun
L=sun(5.2,(1,.58,.27),(0,0,0),.012);so=[o for o in S.objects if o.data is L][0];so.rotation_mode='QUATERNION';so.rotation_quaternion=SD.to_track_quat('Z','Y');dawn=L
f=bpy.data.lights.new('f','AREA');f.energy=120;f.color=(1,.66,.36);f.size=5;o=bpy.data.objects.new('f',f);o.location=(0,3.2,4.4);o.rotation_euler=(math.radians(-25),0,0);S.collection.objects.link(o)
# a photographed dawn sky, turned so that its sun stands behind the hill
import numpy as np
wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;n=wd.node_tree.nodes;l=wd.node_tree.links;bg=next(x for x in n if x.type=='BACKGROUND')
im=bpy.data.images.load(T+'sky.hdr');W0,H0=im.size;px=np.empty(W0*H0*4,np.float32);im.pixels.foreach_get(px);lum=px.reshape(H0,W0,4)[:,:,:3].sum(2);col=lum[H0//2:H0//2+H0//8].mean(0);k=np.ones(61)/61;u=int(np.argmax(np.convolve(np.r_[col,col],k,'same')[W0//2:W0//2+W0])+W0//2)%W0/W0
ph=(u-.5)*2*math.pi;sa=math.atan2(math.sin(ph),-math.cos(ph));print('SKY',im.size[:],round(u,3),float(lum.max()))
tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,sa-math.atan2(SD.y,SD.x));e=n.new('ShaderNodeTexEnvironment');e.image=im;l.new(tc.outputs['Generated'],mp.inputs[0]);l.new(mp.outputs[0],e.inputs[0])
warm=n.new('ShaderNodeMixRGB');warm.blend_type='MULTIPLY';warm.inputs[0].default_value=1;l.new(e.outputs[0],warm.inputs[1]);l.new(warm.outputs[0],bg.inputs[0])
# morning haze that the sun shines through
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,40,9));hz=bpy.context.object;hz.scale=(150,130,20);vm=bpy.data.materials.new('haze');vm.use_nodes=True;nn=vm.node_tree.nodes;nn.clear();o1=nn.new('ShaderNodeOutputMaterial');vs=nn.new('ShaderNodeVolumeScatter');vs.inputs['Density'].default_value=.0040;vs.inputs['Anisotropy'].default_value=.62;vs.inputs['Color'].default_value=(1,.86,.74,1);vm.node_tree.links.new(vs.outputs[0],o1.inputs['Volume']);hz.data.materials.append(vm)

cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.sensor_width=36
port=H>W
F=200
def ease(t): t=max(0,min(1,t));return t*t*t*(t*(6*t-15)+10)
def mixv(a,b,t): return a+(b-a)*t
def pose(f):
    t=f/(F-1)
    y=mixv(-19.5,-6.6,ease(t/.42))+mixv(0,11.4,ease((t-.34)/.66))
    x=-.9*(1-ease(t/.4))-.55*ease((t-.62)/.38);z=mixv(1.05,1.72,ease(t/.45))+.55*ease((t-.68)/.32)
    co.location=(x,y,z);tgt=Vector((mixv(0,-.3,ease((t-.55)/.45)),mixv(0,26,ease((t-.3)/.4)),mixv(3.0,2.35,ease(t/.4))+1.5*ease((t-.55)/.45)));co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
    cam.lens=mixv(33,27,ease((t-.4)/.5))*(.86 if port else 1)
    if port: cam.sensor_fit='HORIZONTAL'
    d=ease((t-.08)/.72);bg.inputs[1].default_value=mixv(.16,.47,d);warm.inputs[2].default_value=(mixv(.50,1.22,d),mixv(.58,.88,d),mixv(1.2,.74,d),1)
    dawn.energy=mixv(1.3,6.4,d);moon.energy=mixv(.6,.1,d);S.view_settings.exposure=mixv(.45,.3,d)
    for j,q in enumerate(FL):
        if hasattr(q,'energy'): q.energy=mixv(7,2.2,d)*(1+.12*math.sin(f*1.3+j*2))
    for q in L0:q.energy=mixv(105,45,d)*(1+.05*math.sin(f*1.9)+.04*math.sin(f*.83))
    a=ease((t-.17)/.33)*math.radians(106);D[0].rotation_euler[2]=ease((t-.185)/.33)*math.radians(106);D[1].rotation_euler[2]=-a
S.render.engine='BLENDER_EEVEE';ev=S.eevee;ev.taa_render_samples=int(os.environ.get('SMP','12'));ev.use_bloom=True;ev.bloom_threshold=.95;ev.bloom_intensity=.05;ev.bloom_radius=6.5;ev.use_gtao=True;ev.gtao_distance=1.2;ev.gtao_factor=1.25;ev.use_soft_shadows=True;ev.shadow_cascade_size='2048';ev.use_ssr=False
ev.volumetric_start=.5;ev.volumetric_end=110;ev.volumetric_tile_size='8';ev.volumetric_samples=48;ev.use_volumetric_shadows=True;ev.volumetric_shadow_samples=8
S.render.use_motion_blur=False
S.view_settings.view_transform='Filmic';S.view_settings.look='High Contrast'
S.render.resolution_x=W;S.render.resolution_y=H;S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=93
import time
# shapes drawn flat and stood up keep the wall's texture running the right way
for o in list(bpy.data.objects):
    if o.type=='CURVE' and abs(o.rotation_euler[0]-math.pi/2)<.01 and o.parent is None and any(m and m.name.split('.')[0] in('mud','mud2','lime') for m in o.data.materials):
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
if MASK:
    for m in bpy.data.materials: m.diffuse_color=(0,0,0,1)
    wm.diffuse_color=(1,1,1,1);hz.hide_render=True;S.render.engine='BLENDER_WORKBENCH';sh=S.display.shading;sh.light='FLAT';sh.color_type='MATERIAL';sh.show_cavity=False;sh.show_shadows=False;S.view_settings.view_transform='Standard';S.view_settings.look='None';S.display.render_aa='8';S.world.use_nodes=False;S.world.color=(0,0,0);S.render.film_transparent=False
fl=[int(x) for x in frames.split(',')] if ',' in frames or '-' not in frames else range(int(frames.split('-')[0]),int(frames.split('-')[1])+1)
from bpy_extras.object_utils import world_to_camera_view as wv
LP=[o for o in bpy.data.objects if o.type=='LIGHT' and o.data.type=='POINT' and o.location.y<0.6];print('PTS',[tuple(round(v,2) for v in o.location) for o in LP])
for q in range(0,90,8):
    pose(q);bpy.context.view_layer.update();print('LAMP',q,[tuple(round(v,3) for v in wv(S,co,o.location)) for o in LP][:4])
if MASK:
    import json;rows=[]
    for f in range(0,F,2):
        pose(f);S.view_settings.exposure=0;bpy.context.view_layer.update();q=co.matrix_world;rows.append([round(v,4) for v in (*q.translation,*(q.to_3x3().col[0]),*(q.to_3x3().col[1]),cam.lens)])
        S.render.filepath=f'{out}/{f:03}.jpg';bpy.ops.render.render(write_still=True)
    json.dump(rows,open(f'{out}/cams.json','w'),separators=(',',':'));raise SystemExit
if DEPTH:
    hz.hide_render=True;S.world.use_nodes=False;ev.taa_render_samples=1;ev.use_bloom=ev.use_gtao=ev.use_volumetric_shadows=ev.use_soft_shadows=False;bpy.context.view_layer.use_pass_z=True
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.hide_render=True
    S.use_nodes=True;nt=S.node_tree;nt.nodes.clear();a=nt.nodes.new('CompositorNodeRLayers');b=nt.nodes.new('CompositorNodeMath');b.operation='DIVIDE';b.inputs[0].default_value=.6;c=nt.nodes.new('CompositorNodeComposite');nt.links.new(a.outputs['Depth'],b.inputs[1]);nt.links.new(b.outputs[0],c.inputs[0])
    S.view_settings.view_transform='Raw';S.view_settings.look='None';S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='BW';S.render.image_settings.color_depth='16'
    for f in fl:
        t0=time.time();pose(f);S.view_settings.exposure=0;S.view_settings.gamma=1;S.render.filepath=f'{out}/{f:03}.png';bpy.ops.render.render(write_still=True);print('FRAME',f,round(time.time()-t0,1),flush=True)
    raise SystemExit
if MIRROR:
    ev.use_gtao=False;ev.volumetric_samples=32;ev.use_volumetric_shadows=False;bpy.context.view_layer.update();low=[]
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE') and max((o.matrix_world@Vector(c)).z for c in o.bound_box)<.16: o.hide_render=True;low.append(o.name.split('.')[0])
    print('UNDER',sorted(set(low)))
def under():
    bpy.context.view_layer.update();q=co.matrix_world;m=[Vector(v) for v in(q.to_3x3().col[0],q.to_3x3().col[1],q.to_3x3().col[2],q.translation)]
    for v in m[:3]: v.z=-v.z
    r,u,b,p=m;u=-u;from mathutils import Matrix;co.matrix_world=Matrix(((r.x,u.x,b.x,p.x),(r.y,u.y,b.y,p.y),(r.z,u.z,b.z,2*WZ-p.z),(0,0,0,1)))
for f in fl:
    if os.path.exists(f'{out}/{f:03}.jpg') or os.path.exists(f'{out}/stop'): continue
    t0=time.time();pose(f);under() if MIRROR else None;S.render.filepath=f'{out}/{f:03}.jpg';bpy.ops.render.render(write_still=True);print('FRAME',f,round(time.time()-t0,1),flush=True)
