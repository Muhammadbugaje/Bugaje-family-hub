"""The people, animals and boats of the 3D story, modelled in Blender.
Run:  Blender -b -P tools/blender/people.py -- OUTDIR man,horse,...    (one .pick file each; `join` then packs them into people.mdl)
Bodies are sculpted from muscle shapes and fused; every gown, veil and sleeve is a real sheet of cloth let fall over them. Nobody is a portrait: the heads have no eyes and no mouth.
Places are written (right, up, forward) and turned to Blender's own axes only when something is made."""
import bpy, bmesh, math, random, sys, pickle, os, time
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
OUT, WANT = (sys.argv[sys.argv.index('--') + 1:] + ['/tmp/people', 'man'])[:2]
CLOTH, TRIM, SKIN, HIDE, GOLD, WOOD, EYE, SEWN, PRINT, SEWN_UP, SEWN_LOW = range(1, 12)   # sewn: needlework on the chest, standing, on a horse, sitting
BODY, LEG, ARM, HEAD, TAIL, SKIRT, RIDER = 0, 1, 2, 3, 4, 5, 6
WHITE, GILT, GREY, INDIGO, CLAY, GREEN = '#f4efe4', '#c9973a', '#bdb6ab', '#26407f', '#a8402c', '#2c6b4a'
DARK, DEEP = '#4a2c1d', '#3b2318'
def B(p): return Vector((p[0], -p[2], p[1]))
def F(v): return (v.x, v.z, -v.y)
def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)) if isinstance(h, str) else h
def lerp(a, b, k): return tuple(x + (y - x) * k for x, y in zip(a, b))
def ss(a, b, x): k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k)
def fbm(v, s=1.0): return noise.noise(Vector(v) * s) * .6 + noise.noise(Vector(v) * s * 2.1 + Vector((3, 1, 7))) * .3 + noise.noise(Vector(v) * s * 4.3) * .1
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(bm, name='o'):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def only(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def settle(o):
    """Keeps what the modifiers made."""
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old); return o

class Clay:
    """Shapes pressed together and smoothed into one skin."""
    unit = {}
    def __init__(s): s.v, s.f = [], []
    def put(s, sub, m):
        if sub not in s.unit: b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1); b.verts.index_update(); s.unit[sub] = ([v.co.copy() for v in b.verts], [[v.index for v in f.verts] for f in b.faces]); b.free()
        V, T = s.unit[sub]; k = len(s.v); s.v += [m @ v for v in V]; s.f += [[i + k for i in t] for t in T]
    def ball(s, p, r, rot=None, sub=3):
        r = (r, r, r) if isinstance(r, (int, float)) else r; m = Matrix.Translation(B(p)) @ (rot or Matrix()) @ Matrix.Diagonal((r[0], r[2], r[1], 1)); s.put(sub, m); return s
    def limb(s, pts, n=14):
        """pts: (place, radius) or (place, radius across, radius deep)"""
        for (a, *ra), (b, *rb) in zip(pts, pts[1:]):
            a, b = B(a), B(b); d = b - a
            if d.length < 1e-5: continue
            steps = max(2, int(d.length / (.6 * max(ra[0], .012))) + 1); steps = min(steps, 14)
            for i in range(steps + 1):
                k = i / steps; rx = ra[0] + (rb[0] - ra[0]) * k; ry = ra[-1] + (rb[-1] - ra[-1]) * k; q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4() if len(ra) == 1 else Matrix(); s.put(2, Matrix.Translation(a + d * k) @ q @ Matrix.Diagonal((rx, ry, rx if len(ra) == 1 else min(rx, ry), 1)))
        return s
    def body(s, pts, gap=.45):
        """pts: (place, half width, half depth) along a back or a neck, whichever way it runs."""
        for (a, ra, qa), (b, rb, qb) in zip(pts, pts[1:]):
            a, b = B(a), B(b); d = b - a; X = Vector((1, 0, 0)); D = d.normalized(); N = X.cross(D).normalized(); n = max(1, int(d.length / (gap * min(ra, rb, qa, qb) + .012)) + 1)
            for i in range(n + 1): k = i / n; w, q = ra + (rb - ra) * k, qa + (qb - qa) * k; m = Matrix((X, D, N)).transposed().to_4x4(); s.put(2, Matrix.Translation(a + d * k) @ m @ Matrix.Diagonal((w, min(w, q) * .85, q, 1)))
        return s
    def fuse(s, size, smooth=8, tris=None, factor=.5):
        me = bpy.data.meshes.new('clay'); me.from_pydata(s.v, [], s.f); o = bpy.data.objects.new('clay', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = size; m.adaptivity = 0
        if smooth: q = o.modifiers.new('s', 'SMOOTH'); q.factor = factor; q.iterations = smooth
        settle(o)
        if tris and len(o.data.polygons) * 2 > tris: thin(o, tris)
        return o
def thin(o, tris):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n; settle(o)
    return o
def solid(o, thick=.012):
    """What falling cloth rests on."""
    c = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.cloth_friction = 12; o.collision.damping = .6; return o
def fall(o, pins=None, frames=55, mass=.28, stiff=12, bend=.35, shrink=0.0, own=False, air=1.5, quality=6):
    """Lets a sheet hang until it has found its folds."""
    m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = quality; c.mass = mass; c.tension_stiffness = c.compression_stiffness = stiff; c.shear_stiffness = stiff * .4; c.bending_stiffness = bend; c.tension_damping = c.compression_damping = 8; c.air_damping = air; c.shrink_min = shrink
    if pins: g = o.vertex_groups.new(name='pin'); [g.add([i], w, 'REPLACE') for i, w in pins.items()]; c.vertex_group_mass = 'pin'; c.pin_stiffness = 1
    k = m.collision_settings; k.collision_quality = 3; k.distance_min = .006; k.use_self_collision = own; k.self_distance_min = .006
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; t = time.time()
    for f in range(1, frames + 1): sc.frame_set(f)
    print('fell in', round(time.time() - t, 1)); settle(o); sc.frame_set(1); q = o.modifiers.new('s', 'SMOOTH'); q.factor = .4; q.iterations = 2; settle(o); return o

class Figure:
    """Everything one model is made of, each corner with its paint, its stuff and the bone it follows. A lighter copy for small telephones is made at the same time."""
    def __init__(s, lite=.36): s.parts = [[], []]; s.shade = []; s.at = None; s.lite = lite
    def add(s, o, kind, col, rig, tris=None, sharp=False, two=False, crisp=False):
        """col, kind: fixed, or a function of (place, facing). rig: place -> (type, weight, pivot, l1, l2)"""
        if tris: thin(o, tris)
        if two: m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .008; m.offset = -1; m.use_rim = True; settle(o)
        s.take(o, kind, col, rig, sharp, crisp, 0); n = len(o.data.loop_triangles)
        if n > 60: thin(o, max(40, int(n * s.lite)))
        s.take(o, kind, col, rig, sharp, crisp, 1); return s
    def take(s, o, kind, col, rig, sharp, crisp, lv):
        me = o.data; me.validate()
        for p in me.polygons: p.use_smooth = not sharp
        me.calc_normals_split(); me.calc_loop_triangles(); at = s.at or (lambda p: p); raw = [F(v.co) for v in me.vertices]; V = [B(at(p)) for p in raw]; tri = []
        for t in me.loop_triangles: c = F(me.polygons[t.polygon_index].center) if crisp else None; tri.append([(me.loops[l].vertex_index, me.loops[l].normal.copy(), c) for l in t.loops])
        s.parts[lv].append((raw, V, tri, kind, col, rig))
        if not lv: s.shade.append((V, [[q[0] for q in t] for t in tri]))
    def done(s, name, ao=.55, reach=.45, scale=1.0):
        V, T = [], []
        for v, t in s.shade: k = len(V); V += v; T += [[i + k for i in q] for q in t]
        tree = BVHTree.FromPolygons(V, T); rays = []
        for i in range(22): z = 1 - (i + .5) / 22; a = i * 2.39996; r = math.sqrt(1 - z * z); rays.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))
        os.makedirs(OUT, exist_ok=True)
        for lv, parts in enumerate(s.parts):
            pv, seen, rows, idx = {}, {}, [], []
            for (raw, v, tri, kind, col, rig) in parts:
                nor = {}
                for t in tri:
                    for i, n, c in t: nor[i] = nor.get(i, Vector()) + n
                dark = {}
                for i, n in nor.items():
                    n = n.normalized() if n.length > 1e-6 else Vector((0, 0, 1)); m = n.to_track_quat('Z', 'Y').to_matrix(); hit = 0
                    for q in rays:
                        h = tree.ray_cast(v[i] + n * (.012 if lv else .006), m @ q, reach)
                        if h[0] is not None: hit += (1 - h[3] / reach) * (.4 + .6 * q.z)
                    dark[i] = 1 - ao * min(1, hit / 8)
                for t in tri:
                    for i, n, cc in t:
                        p = F(v[i]); nn = F(n); c = rgb(col(cc or raw[i], nn) if callable(col) else col); r = tuple(rig(p) if callable(rig) else rig); r = r + (0, 0, (0, 0, 0), 0, 0)[len(r):]
                        key = (tuple(round(x * scale, 4) for x in r[2]), round(r[3] * scale, 4), round(r[4] * scale, 4)); pi = pv.setdefault(key, len(pv)); a = dark[i]; row = (*(round(x * scale, 4) for x in p), *(round(x * 127) for x in nn), kind, *(max(0, min(255, round(x * a * 255))) for x in c), r[0], round(r[1] * 1000), pi, round(a * 255))
                        if row not in seen: seen[row] = len(rows); rows.append(row)
                        idx.append(seen[row])
            pickle.dump({'rows': rows, 'idx': idx, 'piv': [list(k[0]) + [k[1], k[2]] for k in pv]}, open(f"{OUT}/{name}{'.lite' if lv else ''}.pick", 'wb')); print(name, 'lite' if lv else 'full', len(rows), 'corners', len(idx) // 3, 'faces')
        return s
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

# ---------------------------------------------------------------- a body
HIP, L1, L2, SH, A1, A2 = .9, .42, .4, 1.415, .272, .18
STANDING = {'el': (.235, 1.15, -.01), 'wr': (.262, .905, .05), 'ha': (.266, .84, .07), 'hp': (.092, .9, 0), 'kn': (.1, .5, .008), 'an': (.1, .1, -.012)}
def side(p, l): return (p[0] * l, p[1], p[2])
def pose_of(d=None, both=None): q = {**STANDING, **(d or {})}; return [q, {**q, **(both or {})}]
def torso(c, lift=0):
    y = lift; c.ball((0, .95 + y, -.01), (.158, .12, .118)); c.ball((0, 1.07 + y, .005), (.145, .13, .11)); c.ball((0, 1.24 + y, .0), (.166, .165, .122)); c.ball((0, 1.4 + y, -.018), (.13, .055, .072))
    for l in (-1, 1): c.ball((l * .07, 1.285 + y, .062), (.075, .065, .05)); c.ball((l * .162, SH + y, -.008), .066)
    c.limb([((0, 1.4 + y, -.02), .066), ((0, 1.5 + y, -.01), .057), ((0, 1.57 + y, .008), .056)])
def arms(c, poses, lift=0, fat=1.0):
    for l, q in zip((-1, 1), poses): c.limb([(side((.172, SH + lift, -.006), l), .058 * fat), (side(q['el'], l), .043 * fat), (side(q['wr'], l), .029 * fat)])
def legs(c, poses, fat=1.0):
    for l, q in zip((-1, 1), poses):
        h, k, a = side(q['hp'], l), side(q['kn'], l), side(q['an'], l); m = lerp(k, a, .32); c.limb([(h, .088 * fat), (k, .058 * fat)]); c.limb([(k, .056 * fat), ((m[0], m[1], m[2] - .016), .056 * fat), (a, .034 * fat)])
def foot(a, l, yaw=.12, pitch=0):
    c = Clay(); M = lambda x, y, z: (a[0] + l * (x * math.cos(yaw) + z * math.sin(yaw)), a[1] + y + z * pitch, a[2] + z * math.cos(yaw) - x * math.sin(yaw)); c.limb([((a[0], a[1] + .2, a[2] - .004), .034), ((a[0], a[1] + .06, a[2]), .031), (M(0, 0, 0), .036)]); c.ball(M(0, -.045, -.03), (.033, .035, .036)); c.limb([(M(0, -.02, .01), .036), (M(.004, -.045, .07), .037, .028), (M(.01, -.062, .12), .042, .02)])
    for i in range(5): x = .034 - i * .0165; c.limb([(M(x, -.064, .125), .0115), (M(x * 1.05, -.069, .165 - abs(i - .6) * .009), .0105 if i else .0135)])
    return c.fuse(.0068, 5)
def sole(a, l, yaw=.12):
    b = bmesh.new(); out = [(.03, -.08), (.036, -.03), (.032, .03), (.05, .1), (.047, .15), (.02, .19), (-.022, .185), (-.045, .14), (-.046, .08), (-.033, .02), (-.034, -.04), (-.018, -.085)]; T = [(a[0] + l * (x * math.cos(yaw) + z * math.sin(yaw)), a[2] + z * math.cos(yaw) - x * math.sin(yaw)) for x, z in out]; f = b.faces.new([b.verts.new(B((x, a[1] - .1, z))) for x, z in T]); r = bmesh.ops.extrude_face_region(b, geom=[f]); [setattr(v, 'co', v.co + Vector((0, 0, .018))) for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(b, faces=b.faces)
    return obj(b, 'sole')
def hand(wr, ha, l, curl=.5, fwd=(0, 0, 1)):
    """A palm, four fingers and a thumb, a little closed as a resting hand is."""
    w, h = Vector(wr), Vector(ha); d = (h - w).normalized(); up = Vector(fwd); s = d.cross(up).normalized() * -l; n = s.cross(d).normalized() * l; c = Clay(); P = lambda a, b, e=0: tuple(w + d * a + s * b + n * e); c.limb([(P(-.07, 0), .027), (P(0, 0), .026), (P(.03, 0), .026)]); c.ball(P(.055, 0), .024)
    for i in range(4): y = (i - 1.5) * .0175; c.limb([(P(.03, y * .7), .0145), (P(.082, y), .0125)]); ln = [.07, .078, .074, .058][i]; a = curl; c.limb([(P(.082, y), .0108), (P(.082 + ln * .5 * math.cos(a), y * 1.05, ln * .5 * math.sin(a)), .0098), (P(.082 + ln * (.5 * math.cos(a) + .45 * math.cos(a * 2.1)), y * 1.05, ln * (.5 * math.sin(a) + .45 * math.sin(a * 2.1))), .0085)])
    c.limb([(P(.03, -.02, .004), .0145), (P(.058, -.037, .014), .012), (P(.088, -.04, .026), .0098)]); return c.fuse(.0062, 4)
def skull(y, z=0, beard=False):
    """The planes of a head: crown, brow, cheek, nose and jaw. No eyes, no mouth."""
    c = Clay(); P = lambda a, b, d: (a, y + b, z + d); c.ball(P(0, .175, -.014), (.078, .092, .097)).ball(P(0, .12, .02), (.063, .085, .074)).ball(P(0, .066, .034), (.045, .034, .046)).limb([(P(0, -.06, -.02), .057), (P(0, .05, -.018), .055)])
    for l in (-1, 1): c.ball(P(l * .036, .118, .062), (.03, .026, .026)).limb([(P(l * .07, .1, -.012), .016), (P(l * .05, .063, .022), .015), (P(l * .016, .05, .062), .016)]).ball(P(l * .083, .128, -.012), (.011, .03, .018)).limb([(P(l * .006, .168, .083), .016), (P(l * .05, .166, .062), .014)])
    c.limb([(P(0, .165, .09), .0095), (P(0, .134, .108), .0115), (P(0, .117, .112), .0145)]); c.ball(P(0, .078, .078), (.027, .016, .016)); o = c.fuse(.0068, 5); b = None
    if beard: q = Clay(); q.limb([(P(-.072, .1, .004), .012), (P(-.055, .056, .036), .02), (P(0, .035, .07), .03), (P(.055, .056, .036), .02), (P(.072, .1, .004), .012)]).ball(P(0, .012, .074), (.032, .04, .026)); b = q.fuse(.0075, 4)
    return o, b
def turban(y, z=0, chin=True):
    """A long cloth wound round and round, each turn lying a little across the last."""
    R = random.Random(8); c = Clay()
    for i in range(11):
        k = i / 10; h = .185 + .125 * k; r = .094 + .043 * math.sin(math.pi * (k * .86 + .1)); tilt = (.3 if i % 2 else -.26) * (1 - k * .4); ph = R.random() * 6; pts = []
        for j in range(29): a = j / 28 * math.tau; w = 1 + .02 * math.sin(a * 3 + ph); x = math.cos(a) * r * w; q = math.sin(a) * r * 1.09 * w; pts.append(((x, y + h + tilt * x + .008 * math.sin(a * 2 + ph), z - .012 + q), .019 + .004 * math.sin(a * 2 + ph), .026))
        c.limb(pts)
    c.ball((0, y + .27, z - .012), (.105, .07, .115)).ball((.01, y + .335, z - .016), (.05, .03, .052)); hat = c.fuse(.0085, 3); wrap = None
    if chin:
        c = Clay()
        for i in range(5): h = -.085 + i * .032; r = [.128, .135, .125, .108, .095][i]; pts = [((math.cos(a) * r, y + h + .012 * math.sin(a * 2 + i) + (.02 if i > 2 else 0) * -math.sin(a), z + .004 + math.sin(a) * r * .98), .02, .024) for a in [j / 26 * math.tau for j in range(27)]]; c.limb(pts)
        for l in (-1, 1): c.limb([((l * .094, y + .03, z + .01), .017, .03), ((l * .098, y + .13, z - .01), .015, .034), ((l * .1, y + .2, z - .012), .018, .034)])
        wrap = c.fuse(.0095, 3)
    return hat, wrap
def cap(y, z=0, n=30):
    b = bmesh.new(); rows = []
    for i, (h, r) in enumerate([(.19, .0925), (.205, .0965), (.225, .097), (.245, .0965), (.265, .0955), (.285, .094), (.305, .091), (.314, .084), (.313, .05), (.311, .002)]): rows.append([b.verts.new(B((math.cos(a) * r, y + h, z - .006 + math.sin(a) * r * 1.16))) for a in [j / n * math.tau for j in range(n)]])
    for p, q in zip(rows, rows[1:]): [b.faces.new((p[j], p[(j + 1) % n], q[(j + 1) % n], q[j])) for j in range(n)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return obj(b, 'cap')
# ---------------------------------------------------------------- clothes
def riga(width=1.42, top=1.5, hem=.3, nx=50, ny=42, open_to=.62, lift=0):
    """The great gown of Hausaland is one wide sheet with a hole for the head, sewn up the sides from the hem. It is cut here the same way."""
    b = bmesh.new(); H = top - hem; fr, bk = {}, {}
    def hole(x, v): return abs(x) < .095 and v < .035
    for s, tab in ((1, fr), (-1, bk)):
        for j in range(ny + 1):
            for i in range(nx + 1):
                x = (i / nx - .5) * width; v = j / ny
                if s < 0 and ((j == 0 and abs(x) >= .095) or ((i in (0, nx)) and v >= open_to)): tab[i, j] = fr[i, j]; continue
                drop = max(0, abs(x) - .2) * .5; y = top - v * H * (1 - .36 * ss(.26, .7, abs(x))) - drop + lift; depth = (.15 + .05 * v) * math.sqrt(max(0, 1 - (2 * abs(x) / width) ** 4)) + .012; z = s * (depth * min(1, v * 9 + (.38 if hole(x, v + .0) else .0)) + (.0)); tab[i, j] = b.verts.new(B((x, y, z + (.03 if s > 0 and abs(x) < .1 and v < .08 else 0))))
    for tab in (fr, bk):
        for j in range(ny):
            for i in range(nx):
                q = [tab[i, j], tab[i + 1, j], tab[i + 1, j + 1], tab[i, j + 1]]; q = list(dict.fromkeys(q))
                if len(q) > 2:
                    try: b.faces.new(q)
                    except ValueError: pass
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return obj(b, 'riga')
def tube(rings, n=40, close=False):
    b = bmesh.new(); rows = [[b.verts.new(B((p[0] + math.cos(a) * rx, p[1] + (math.sin(a) * q if (q := (r[0] if r else 0)) else 0), p[2] + math.sin(a) * rz))) for a in [j / n * math.tau for j in range(n)]] for p, rx, rz, *r in rings]
    for p, q in zip(rows, rows[1:]): [b.faces.new((p[j], p[(j + 1) % n], q[(j + 1) % n], q[j])) for j in range(n)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return obj(b, 'tube')
def sleeve(l, q, r0=.085, r1=.1, n=22, rows=16, sh=SH, upto=.93):
    """A tube of cloth along the arm."""
    a, e, w = Vector(side((.098, sh + .018, -.008), l)), Vector(side(q['el'], l)), Vector(side(q['wr'], l)); b = bmesh.new(); R = []
    for i in range(rows + 1):
        k = i / rows * upto; p = a.lerp(e, k * 2) if k < .5 else e.lerp(w, k * 2 - 1); d = (e - a if k < .47 else w - e if k > .53 else w - a).normalized(); s = Vector((0, 0, 1)).cross(d).normalized(); u = d.cross(s); r = (r0 + (r1 - r0) * k) * (.42 + .58 * ss(-.02, .2, k)); R.append([b.verts.new(B(tuple(p + (s * math.cos(t) + u * math.sin(t)) * r))) for t in [j / n * math.tau for j in range(n)]])
    for p, q2 in zip(R, R[1:]): [b.faces.new((p[j], p[(j + 1) % n], q2[(j + 1) % n], q2[j])) for j in range(n)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return obj(b, 'sleeve')
def ground(): b = bmesh.new(); bmesh.ops.create_grid(b, x_segments=8, y_segments=8, size=1.6); return solid(obj(b, 'ground'), .008)
# ---------------------------------------------------------------- what follows which bone
def r_leg(l, hip=HIP, l1=L1, l2=L2, x=.1): i = 4 if l < 0 else 5; return lambda p: (LEG, i + .499, (l * x, hip, 0), l1, l2)
def r_arm(l): return lambda p: (ARM, l * 2, (l * .172, SH, -.005), A1, A2)
def r_head(y=1.5, z=0): return lambda p: (HEAD, 1, (0, y - .05, z), 0, 0)
def r_gown(hem=.3, arm=True, sh=SH):
    def f(p):
        x, y, z = p; w = ss(.168, .25, abs(x)) * ss(.72, .95, y)
        if arm and w > .02: return (ARM, (1 + w) * (1 if x > 0 else -1), ((.172 if x > 0 else -.172), sh, -.005), A1, A2)
        return (SKIRT, ss(1.0, hem, y), (0, 0, 0), 0, 0)
    return f
STILL = lambda p: (BODY, 0, (0, 0, 0), 0, 0)
# ---------------------------------------------------------------- the people
def dressed(f, poses, hat, skin, beard=None, big=1.0, feet=True, hands=True, lift=0, rig_h=None, rig_a=None, trim=CLAY, curl=.5, n=None):
    n = n or dict(head=620, hat=900, wrap=420, hand=230, foot=260); y = 1.5 + lift; rh = rig_h or r_head(y); o, b = skull(y, 0, bool(beard)); grow = lambda q: [setattr(v, 'co', Vector((v.co.x * big, v.co.y * big, y + (v.co.z - y) * big))) for v in q.data.vertices]; grow(o); f.add(o, SKIN, lambda p, q: lerp(rgb(skin), rgb('#8a5640'), .16 * ss(.02, .11, p[2]) * ss(y, y + .15, p[1])), rh, n['head'])
    if beard: f.add(b, HIDE, beard, rh, 220)
    if hat == 'turban':
        h, w = turban(y); f.add(h, TRIM, WHITE, rh, n['hat']); f.add(w, TRIM, WHITE, rh, n['wrap'])
    if hat == 'cap': c = cap(y); grow(c); f.add(c, TRIM, lambda p, q: (lambda a, h: trim if (h < .2 or h > .303) else [WHITE, trim, GILT][int((math.floor(a / math.tau * 15 + .01) + math.floor(h * 50)) % 3)])(math.atan2(p[2], p[0]), p[1] - y), rh, crisp=True)
    for l, q in zip((-1, 1), poses):
        if hands: f.add(hand(side(q['wr'], l), side(q['ha'], l), l, q.get('curl', curl), q.get('fwd', (0, 0, 1))), SKIN, skin, (rig_a or r_arm)(l), n['hand'])
        if feet: a = side(q['an'], l); f.add(foot(a, l), SKIN, skin, r_leg(l), n['foot']); f.add(sole(a, l), WOOD, '#4b2c1a', r_leg(l))
def trousers(f, poses, col, trim=None, top=None):
    for l, q in zip((-1, 1), poses):
        h, k, a = side(q['hp'], l), side(q['kn'], l), side(q['an'], l); m = lerp(k, a, .8); o = tube([((h[0], top or h[1] - .05, h[2]), .1, .11), ((k[0], k[1] + .1, k[2]), .098, .102), ((k[0], k[1] - .06, k[2]), .088, .092), ((m[0], m[1] + .06, m[2]), .07, .074), ((m[0], m[1], m[2]), .064, .068)], 16); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; settle(o)
        for v in o.data.vertices: p = v.co; c = B(lerp(k, a, 0)); d = Vector((p.x - c.x, p.y - c.y, 0)); v.co = p + d * .16 * fbm((math.atan2(p.y, p.x - h[0]) * 1.3, p.z * 9, l)) * 2
        f.add(o, CLOTH, lambda p, n: trim if trim and p[1] < m[1] + .025 else col, r_leg(l), 260)
def collider(poses, lift=0, sit=False, fat=1.0, size=.024):
    c = Clay(); torso(c, lift); arms(c, poses, lift, fat); legs(c, poses, fat); c.ball((0, 1.66 + lift, 0), (.085, .1, .1))
    for l, q in zip((-1, 1), poses): c.ball(side(q['ha'], l), .034)
    return solid(c.fuse(size, 3))
def man():
    f = Figure(); P = pose_of(); collider(P); g = riga(); fall(g, frames=52); f.add(g, SEWN, WHITE, r_gown(), 3000); trousers(f, P, WHITE); dressed(f, P, 'turban', DARK, GREY); f.done('man')
def kaftan(P, hem=.34, w=1.0, n=40, rows=34, cols=None):
    """A straight gown, closer to the body, with its own sleeves."""
    c = collider(P); rings = [((0, 1.5, -.008), .078, .078), ((0, 1.465, -.012), .1, .09), ((0, 1.43, -.012), .15, .1), ((0, 1.37, -.006), .192, .118)]; y = 1.37
    for i in range(1, rows + 1): k = i / rows; rings.append(((0, y + (hem - y) * k, 0), (.198 + .05 * k + .012 * math.sin(k * 9)) * w, (.138 + .075 * k) * w))
    g = tube(rings, n); pins = {i: 1 for i in range(n * 3)}; fall(g, pins, 42, .24, 9, .25)
    sl = []
    for l, q in zip((-1, 1), P): s = sleeve(l, q, .078, .078); fall(s, {i: 1 for i in range(44)}, 30, .2, 9, .2); sl.append(s)
    return g, sl
def man2():
    f = Figure(); P = pose_of(); g, sl = kaftan(P); f.add(g, SEWN, INDIGO, lambda p: (SKIRT, ss(1.0, .34, p[1])), 1900)
    for l, s in zip((-1, 1), sl): f.add(s, CLOTH, INDIGO, r_arm(l), 420)
    trousers(f, P, INDIGO, None, .66); dressed(f, P, 'cap', DEEP); f.done('man2')
def hood(n=46, rows=34, long=.74):
    """A head cloth: its front edge runs up one cheek, over the brow and down the other. Everything behind that edge hangs free."""
    b = bmesh.new(); edge = [(-.2, 1.19, .1), (-.165, 1.36, .085), (-.108, 1.5, .055), (-.104, 1.62, .042), (-.09, 1.735, .034), (-.05, 1.795, .034), (0, 1.812, .036)]; edge += [(-x, y, z) for x, y, z in edge[-2::-1]]; L = [0]
    for p, q in zip(edge, edge[1:]): L.append(L[-1] + (Vector(q) - Vector(p)).length)
    def at(u):
        d = u * L[-1]
        for i in range(len(edge) - 1):
            if d <= L[i + 1] + 1e-9: return lerp(edge[i], edge[i + 1], (d - L[i]) / (L[i + 1] - L[i]))
    R = []
    for j in range(rows + 1):
        v = j / rows; row = []
        for i in range(n + 1): x, y, z = at(i / n); up = ss(1.35, 1.7, y); row.append(b.verts.new(B((x * (1 + .55 * v) + (.0 if abs(x) > .09 else 0), y + .03 * math.sin(min(1, v * 4) * math.pi) * up - .04 * v, z - v * long * (.45 + .55 * up)))))
        R.append(row)
    for p, q in zip(R, R[1:]): [b.faces.new((p[i], p[i + 1], q[i + 1], q[i])) for i in range(n)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return obj(b, 'hood'), {i: 1 for i in range((n + 1) * 2)}
def woman(name='woman', col=GREEN, head='#c77b2c', veil=True, load=False, skin=DARK):
    f = Figure(); up = {'el': (.3, 1.5, .03), 'wr': (.25, 1.74, .03), 'ha': (.19, 1.8, .02), 'curl': .9, 'fwd': (0, 0, 1)}; P = [pose_of()[0], {**STANDING, **up}] if load else pose_of(); g, sl = kaftan(P, .1, .97, 42, 38); f.add(g, PRINT, col, lambda p: (SKIRT, ss(1.0, .1, p[1]) * .8), 2100)
    for l, s in zip((-1, 1), sl): f.add(s, PRINT, col, STILL if load and l > 0 else r_arm(l), 420)
    if veil:
        solid(g, .008); [solid(s, .008) for s in sl]; c = Clay(); c.ball((0, 1.675, -.014), (.086, .104, .104)).ball((0, 1.6, .02), (.066, .09, .07)); solid(c.fuse(.02, 2), .01); v, pins = hood(); fall(v, pins, 48, .2, 9, .12); f.add(v, TRIM, head, lambda p: (HEAD, ss(1.3, 1.56, p[1]), (0, 1.45, 0)), 1700, two=True)
    else:
        h, _ = turban(1.485, -.008, False); f.add(h, TRIM, head, r_head(), 700)
    dressed(f, P, 'none', skin, n=dict(head=620, hat=0, wrap=0, hand=230, foot=240), rig_a=(lambda l: STILL if load and l > 0 else r_arm(l)))
    if load:
        o = tube([((0, 1.825, -.01), .09, .09), ((0, 1.845, -.01), .19, .19), ((0, 1.9, -.01), .25, .25), ((0, 1.965, -.01), .272, .272), ((0, 1.985, -.01), .262, .262), ((0, 1.97, -.01), .24, .24), ((0, 1.93, -.01), .2, .2), ((0, 1.925, -.01), .002, .002)], 30); f.add(o, WOOD, lambda p, n: '#a8783c' if math.sin(p[1] * 260) * math.sin(math.atan2(p[2], p[0]) * 15) > 0 else '#d3a964', r_head()); R = random.Random(2)
        for i in range(17): a = i * 2.4; r = .045 * math.sqrt(i + .4); c = Clay().ball((math.cos(a) * r, 1.985 + .035 * math.cos(r * 7), -.01 + math.sin(a) * r), .046, sub=2); f.add(c.fuse(.014, 1), TRIM, ['#d6782a', '#c9a02c', '#b8432b', '#e0932f'][i % 4], r_head(), 90)
    f.done(name)
def bearer(): woman('bearer', '#8a3f5c', '#d9a441', False, True, DEEP)
SIT = {'hp': (.1, .13, -.03), 'kn': (.33, .15, .24), 'an': (-.02, .07, .31), 'el': (.27, .5, .07), 'wr': (.17, .36, .27), 'ha': (.12, .35, .33), 'curl': .9, 'fwd': (0, 1, 0)}
def sitting(f, col, trim, hat, skin, beard=None, wide=1.1, tris=2300, curl=.9):
    lift = -.8; P = [dict(SIT), dict(SIT)]; collider(P, lift); ground(); g = riga(wide, 1.5, .62, 46, 38, .5, lift); fall(g, None, 62, .28, 11, .3); f.add(g, SEWN_LOW, col, STILL, tris); dressed(f, P, hat, skin, beard, feet=False, lift=lift, rig_h=r_head(1.5 + lift), rig_a=lambda l: STILL, n=dict(head=560, hat=760, wrap=360, hand=210, foot=0)); return P
def slab(pts, at, tilt, thick=.018, yaw=0):
    b = bmesh.new(); f = b.faces.new([b.verts.new((x, 0, y)) for x, y in pts]); r = bmesh.ops.extrude_face_region(b, geom=[f]); [setattr(v, 'co', v.co + Vector((0, thick, 0))) for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); m = Matrix.Translation(B(at)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X'); [setattr(v, 'co', m @ v.co) for v in b.verts]; return obj(b, 'slab')
def pupil():
    f = Figure(); sitting(f, WHITE, '#a8402c', 'cap', DEEP); f.add(slab([(-.11, 0), (.11, 0), (.135, .05), (.135, .28), (.1, .32), (.03, .33), (.03, .375), (.055, .41), (0, .435), (-.055, .41), (-.03, .375), (-.03, .33), (-.1, .32), (-.135, .28), (-.135, .05)], (0, .28, .31), .5), WOOD, '#d8b585', STILL, sharp=True)
    for i in range(6): w = .095 - (i % 3) * .014; f.add(slab([(-w, .062 + i * .037), (w, .062 + i * .037), (w, .073 + i * .037), (-w, .073 + i * .037)], (0, .282, .313), .5, .002), WOOD, '#20130c', STILL, sharp=True)
    f.done('pupil')
def teacher():
    f = Figure(); sitting(f, INDIGO, GILT, 'turban', DARK, '#e6e1d6', 1.34, 2900)
    for l in (-1, 1):
        f.add(slab([(0, -.15), (l * .225, -.15), (l * .225, .15), (0, .15)], (0, .36, .36), 1.05, .012), WOOD, '#5d2a1a', STILL, sharp=True); f.add(slab([(0, -.14), (l * .21, -.14), (l * .212, .14), (0, .14)], (0, .374, .352), 1.05, .016), TRIM, '#efe2c4', STILL, sharp=True)
        for i in range(8): f.add(slab([(l * .03, -.11 + i * .03), (l * .185, -.11 + i * .03), (l * .185, -.103 + i * .03), (l * .03, -.103 + i * .03)], (0, .3765, .3505), 1.05, .001), WOOD, '#3a2414', STILL, sharp=True)
    b = bmesh.new(); bmesh.ops.create_grid(b, x_segments=36, y_segments=28, size=1); [setattr(v, 'co', Vector((v.co.x * .78, v.co.y * .64 - .05, .004 + .004 * fbm((v.co.x * 3, v.co.y * 3, 0))))) for v in b.verts]
    def rug(p, n): x, z = abs(p[0]) / .78, abs(p[2] - .05) / .64; e = max(x, z); k = (abs((p[0] * 7) % 1 - .5) + abs((p[2] * 7) % 1 - .5)); return '#e9dcbd' if e > .965 else '#7d2b20' if e > .88 else GILT if e > .82 else '#26334f' if e > .7 else (GILT if k < .22 else '#8c3524' if k < .42 else '#73261c')
    f.add(obj(b, 'rug'), TRIM, rug, STILL); f.done('teacher')
def child():
    """The same kaftan at a child's size and a child's proportions: a larger head on a shorter body."""
    f = Figure(); P = pose_of(); g, sl = kaftan(P, .36, .96, 34, 28); f.add(g, CLOTH, '#d9e0ea', lambda p: (SKIRT, ss(1.0, .36, p[1])), 1300)
    for l, s in zip((-1, 1), sl): f.add(s, CLOTH, '#d9e0ea', r_arm(l), 300)
    trousers(f, P, '#d9e0ea', None, .66); dressed(f, P, 'cap', DARK, None, 1.3, n=dict(head=480, hat=0, wrap=0, hand=170, foot=180)); f.done('child', scale=.65)
# ---------------------------------------------------------------- four-footed animals
HORSE = dict(hide='#6d4127', low='#21140d', mane='#17100c', leg=.94, fore=.44, hind=-.56, x=.135, top=1.02, t=1.0, neck=[(.36, 1.24, .13, .25), (.56, 1.41, .1, .205), (.72, 1.6, .078, .15), (.83, 1.77, .066, .118), (.89, 1.88, .06, .1)],
    back=[(-.84, 1.2, .1, .13), (-.7, 1.21, .21, .24), (-.5, 1.2, .245, .27), (-.25, 1.155, .25, .27), (0, 1.13, .26, .285), (.24, 1.14, .245, .3), (.44, 1.17, .21, .29), (.6, 1.18, .15, .21)], face=[(.87, 1.875, .068, .1), (.94, 1.865, .07, .098), (1.04, 1.79, .055, .078), (1.16, 1.68, .043, .057), (1.26, 1.58, .045, .054), (1.31, 1.535, .04, .046)])
CAMEL = dict(hide='#c49a64', low='#a67c48', mane='#7c5832', leg=1.32, fore=.46, hind=-.56, x=.14, top=1.42, t=.86, neck=[(.46, 1.55, .12, .19), (.74, 1.45, .082, .13), (.97, 1.53, .066, .1), (1.11, 1.74, .058, .088), (1.17, 1.97, .053, .078), (1.2, 2.15, .05, .072)],
    back=[(-.78, 1.56, .1, .14), (-.62, 1.58, .18, .22), (-.38, 1.62, .235, .28), (-.14, 1.65, .262, .33), (.1, 1.65, .268, .34), (.34, 1.61, .25, .31), (.54, 1.58, .19, .24)], face=[(1.2, 2.2, .058, .072), (1.29, 2.205, .058, .07), (1.4, 2.16, .044, .052), (1.5, 2.115, .048, .047), (1.56, 2.095, .04, .037)])
COW = dict(hide='#e6dccb', low='#b9aa93', mane='#8f8068', leg=.74, fore=.44, hind=-.6, x=.15, top=.82, t=1.0, neck=[(.44, 1.08, .12, .2), (.62, 1.14, .095, .165), (.78, 1.21, .08, .135), (.86, 1.24, .074, .115)],
    back=[(-.8, 1.06, .12, .15), (-.66, 1.05, .215, .22), (-.44, 1.01, .25, .25), (-.16, .975, .282, .285), (.12, .98, .27, .29), (.34, 1.01, .235, .28), (.52, 1.04, .175, .225)], face=[(.9, 1.245, .085, .1), (.98, 1.21, .08, .094), (1.08, 1.13, .067, .078), (1.17, 1.055, .067, .066), (1.215, 1.02, .058, .052)])
def beast(f, b, kind, faces=2500):
    """Muscle over a skeleton: back, ribs, haunch, shoulder, neck and the planes of the head, all one skin."""
    P = lambda q: ((0, q[1], q[0]), q[2], q[3]); k = kind; c = Clay(); c.body([P(q) for q in b['back']]); c.body([P(q) for q in b['neck']], .35); c.body([P(q) for q in b['face']], .35); nk, fc = b['neck'], b['face']; y0, X = b['top'], b['x']; tx, tz, ty = nk[-1][2], nk[-1][0], nk[-1][1]; h = fc[0][1]
    for l in (-1, 1):
        c.ball((l * X * .84, y0 + .14, b['hind'] - .02), (.125, .2, .19)).ball((l * X * .9, y0 + .1, b['fore'] + .03), (.095, .2, .14)).ball((l * X * .55, y0 + .05, b['fore'] + .19), (.08, .11, .08)).ball((l * .1, b['back'][1][1] + b['back'][1][3] * .72, b['hind'] + .06), (.08, .07, .12))
        c.ball((l * fc[1][2] * .62, h - .025, fc[1][0] - .015), (.036, .07, .07)).ball((l * fc[1][2] * .78, h + .038, fc[1][0] + .012), (.02, .022, .03)).ball((l * .03, fc[-1][1] + .01, fc[-1][0] + .004), (.02, .024, .024))
        if k == 'cow': c.limb([((l * .065, h + .06, tz + .0), .024), ((l * .15, h + .035, tz - .015), .032), ((l * .25, h - .03, tz - .02), .012)])
        elif k == 'camel': c.limb([((l * .05, h + .055, tz - .02), .02), ((l * .08, h + .1, tz - .035), .021), ((l * .095, h + .14, tz - .04), .008)])
        else: c.limb([((l * .042, h + .075, tz + .005), .024), ((l * .055, h + .14, tz + .0), .024), ((l * .052, h + .205, tz + .018), .008)])
    if k == 'camel': c.body([((0, 1.84, .38), .16, .1), ((0, 1.97, .2), .19, .16), ((0, 2.08, .06), .15, .17), ((0, 2.0, -.16), .17, .15), ((0, 1.86, -.36), .17, .1)]).ball((0, 2.2, .05), (.075, .09, .12)).ball((0, 1.36, .36), (.1, .05, .1))
    if k == 'cow': c.ball((0, 1.32, .33), (.105, .15, .17)).ball((0, 1.43, .26), (.065, .08, .1)).ball((0, .78, -.3), (.1, .07, .13)); [c.ball((0, .9 + .2 * i / 11 - .035 * math.sin(i / 11 * math.pi), .5 + i * .033), (.026, .1, .035)) for i in range(12)]
    if k == 'horse': c.ball((0, 1.42, .33), (.07, .1, .15)).ball((0, .99, .62), (.11, .09, .07))
    o = c.fuse(.0165, 7)
    L = [(Vector((a[1], a[0])), Vector((q[1], q[0]))) for a, q in zip(nk, nk[1:])]; tot = sum((q - a).length for a, q in L)
    def along(p):
        v = Vector((p[1], p[2])); best, d0, run = 0, 9, 0
        for a, q in L:
            e = q - a; u = max(0, min(1, (v - a).dot(e) / e.length_squared)); d = (v - a - e * u).length
            if d < d0: d0, best = d, (run + u * e.length) / tot
            run += e.length
        return best
    piv = (0, nk[0][1], nk[0][0]); H = lambda p: (HEAD, 0 if p[2] < nk[0][0] - .05 else ss(0, 1, along(p)) if p[2] < fc[1][0] else 1, piv)
    hide, low = rgb(b['hide']), rgb(b['low'])
    def coat(p, n):
        q = lerp(hide, low, .5 * ss(.35, -.95, n[1]) * (1 if p[1] < y0 + .3 else .4)); q = lerp(q, low, ss(fc[-3][0], fc[-1][0] + .02, p[2]) * .85); w = 1 + .16 * fbm(p, 4); q = tuple(x * w for x in q)
        if k == 'horse' and p[2] > fc[1][0] and n[2] > .1 and abs(p[0]) < .017 + .01 * fbm(p, 9) and p[1] > fc[-2][1]: q = (.9, .87, .82)
        return q
    f.add(o, HIDE, coat, H, faces); head1 = (HEAD, 1, piv)
    for l in (-1, 1): f.add(Clay().ball((l * (fc[1][2] * .9), h + .03, fc[1][0] + .016), (.014, .018, .02), sub=2).fuse(.006, 1), EYE, '#0d0806', head1, 60); f.add(Clay().ball((l * .034, fc[-1][1] + .014, fc[-1][0] + .024), (.008, .011, .009), sub=2).fuse(.004, 0), HIDE, '#0b0605', head1, 30)
    # legs: thigh, knee or hock, cannon, fetlock, hoof
    for i, (l, z) in enumerate([(-1, b['hind']), (-1, b['fore']), (1, b['hind']), (1, b['fore'])]):
        back, x, G, t = i % 2 == 0, l * X, b['leg'], b['t']; l1 = G * (.5 if back else .53); q = Clay(); A = lambda u, dz=0, dx=0: (x + l * dx, y0 - G * u, z + dz)
        if back: q.body([(A(-.14, -.02), .1 * t, .165), (A(.06, .0), .1 * t, .155 * t), (A(.24, .005), .076 * t, .105 * t), (A(.38, -.008), .052 * t, .068 * t), (A(.47, -.018), .042 * t, .058 * t), (A(.53, -.016), .038 * t, .052 * t), (A(.62, .0), .0285 * t, .035 * t)], .4).ball(A(.475, -.052), (.02 * t, .035, .02))
        else: q.body([(A(-.14, .02), .078 * t, .125), (A(.08, .015), .075 * t, .1 * t), (A(.26, .01), .055 * t, .07 * t), (A(.42, .002), .04 * t, .048 * t), (A(.5, .008), .043 * t, .048 * t), (A(.56, .006), .038 * t, .042 * t), (A(.63, .0), .029 * t, .033 * t)], .4)
        q.body([(A(.62), .0285 * t, .034 * t), (A(.78), .027 * t, .032 * t), (A(.86, .002), .034 * t, .04 * t), (A(.93, .008), .033 * t, .038 * t), (A(.985, .016), .036 * t, .042 * t)], .4); o = q.fuse(.0115, 5); g = (LEG, i, (x, y0, z), l1, G - l1)
        f.add(o, HIDE, lambda p, n: lerp(tuple(a * (1 + .16 * fbm(p, 4)) for a in hide), low, ss(y0 - G * .42, y0 - G * .72, p[1]) * (.95 if k == 'horse' else .55)), g, 330)
        if k == 'camel': q = Clay(); [q.ball((x + s2 * .032, y0 - G - .052, z + .045), (.046, .036, .085)) for s2 in (-1, 1)]; q.ball((x, y0 - G - .03, z), (.06, .045, .07)); f.add(q.fuse(.012, 3), HIDE, '#8d6a40', g, 120)
        else:
            r = .9 if k == 'cow' else 1; o = tube([(A(.985, .014), .038 * r, .046 * r), (A(1.0, .018), .046 * r, .054 * r), ((x, y0 - G - .05, z + .026), .053 * r, .064 * r), ((x, y0 - G - .077, z + .032), .058 * r, .071 * r), ((x, y0 - G - .0775, z + .032), .002, .002)], 12); f.add(o, WOOD, '#1c1310', g)
    return o, coat
def strands(rows, size=.0095):
    c = Clay()
    for q in rows: c.limb(q)
    return c.fuse(size, 2)
def mane_tail(f, b, kind):
    nk, fc = b['neck'], b['face']; R = random.Random(5); piv = (0, nk[0][1], nk[0][0]); by, bz = b['back'][0][1], b['back'][0][0]; T = lambda p: (TAIL, max(0, min(1, (by + .1 - p[1]) / .85)), (0, by + .1, bz - .03)); rows = []
    if kind == 'horse':
        for i in range(34):
            k = i / 33 * (len(nk) - 1.01); j = int(k); u = k - j; z, y, w, r = (nk[j][e] + (nk[j + 1][e] - nk[j][e]) * u for e in range(4)); top = (0, y + .64 * r, z - .72 * r); ln = .2 + .1 * R.random(); s = .03 * R.random(); rows.append([(top, .017), ((.045, top[1] + .012, top[2] - .006), .019), ((w * 1.0 + .012, top[1] - ln * .45, top[2] + .03 + s), .016), ((w * 1.02 + .02, top[1] - ln, top[2] + .045 + s), .005)])
        for i in range(6): x = (i - 2.5) * .014; rows.append([((x, fc[0][1] + .115, fc[0][0] + .0), .014), ((x * 1.5, fc[0][1] + .085, fc[0][0] + .1), .013), ((x * 1.9, fc[0][1] - .04 - .03 * R.random(), fc[0][0] + .175), .004)])
        f.add(strands(rows, .0085), HIDE, b['mane'], lambda p: (HEAD, 1 if p[2] > fc[0][0] - .06 else ss(0, 1, max(0, min(1, (p[1] - 1.35) / .55))), piv), 1000); rows = []
        for i in range(20): a = i * 2.4; r = .01 * math.sqrt(i); x, z = math.cos(a) * r, math.sin(a) * r; e = .62 + .2 * R.random(); rows.append([((x * .6, by + .1, bz - .03 + z * .5), .02), ((x * 1.4, by + .05, bz - .12 + z), .021), ((x * 2.2, by - .2, bz - .185 + z * 1.7), .022), ((x * 2.2, by - .48, bz - .19 + z * 2), .019), ((x * 1.6, by - .62, bz - .185 + z * 1.4), .013), ((x * .9, by - e - .18, bz - .17 + z * .7), .006)])
        f.add(strands(rows, .0105), HIDE, b['mane'], T, 620)
    else:
        f.add(Clay().limb([((0, by + .1, bz - .02), .026), ((0, by - .08, bz - .1), .018), ((0, by - .42, bz - .105), .0135)]).fuse(.0085, 2), HIDE, b['hide'], T, 130)
        for i in range(8): a = i * 2.4; x, z = math.cos(a) * .014, math.sin(a) * .014; rows.append([((x * .4, by - .4, bz - .105 + z * .4), .013), ((x * 1.6, by - .52, bz - .105 + z * 1.6), .016), ((x * .8, by - .68, bz - .1 + z), .004)])
        f.add(strands(rows, .0085), HIDE, b['mane'], T, 220)
    if kind == 'camel': rows = [[((.0 + .02 * math.sin(i), y - r * .62, z + r * .55), .018), ((.02 * math.sin(i * 2), y - r - .09 - .04 * R.random(), z + r * .55 + .02), .005)] for i, (z, y, w, r) in enumerate([(nk[1][0] + (nk[3][0] - nk[1][0]) * k / 11, nk[1][1] + (nk[3][1] - nk[1][1]) * (k / 11) ** 1.6, .07, .11) for k in range(12)])]; f.add(strands(rows, .01), HIDE, b['mane'], (HEAD, .35, piv), 240)
def blanket(f, on, w, d, y, z, col, edge, frames=34, kind=TRIM, tris=1300):
    b = bmesh.new(); bmesh.ops.create_grid(b, x_segments=34, y_segments=26, size=.5); [setattr(v, 'co', Vector((v.co.x * w, v.co.y * d - z, y))) for v in b.verts]; o = obj(b, 'blanket'); border = {i for i, v in enumerate(o.data.vertices) if abs(v.co.x) > w * .5 - w * .075 or abs(v.co.y + z) > d * .5 - d * .1}; fall(o, None, frames, .35, 14, .5)
    vc = {tuple(round(x, 3) for x in F(o.data.vertices[i].co)): 1 for i in border}; f.add(o, kind, lambda p, n: edge if tuple(round(x, 3) for x in p) in vc else col, STILL); return o
def rest(f):
    """Turns what is already made into something cloth can lie on."""
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for v, t in f.shade[:]:
        if len(t) > 300: me = bpy.data.meshes.new('r'); me.from_pydata(v, [], t); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o); solid(o, .012)
def tack(f, seat=True):
    nk, fc = HORSE['neck'], HORSE['face']; piv = (0, nk[0][1], nk[0][0]); H = (HEAD, 1, piv); rest(f); blanket(f, None, 1.3, .8, 1.52, -.06, '#9c3524', GILT); band = lambda pts, r, kind, col, rig: f.add(Clay().limb([(q, r) for q in pts]).fuse(r * .55, 1), kind, col, rig, 200)
    for i, g in ((1, 1.1), (3, 1.16)): z, y, a, b = fc[i]; band([(math.cos(t) * a * g * 1.06, y + math.sin(t) * b * g * .96 - .002, z + math.sin(t) * b * .52) for t in [j / 18 * math.tau for j in range(19)]], .0085, WOOD, '#7c2a1b', H)
    for l in (-1, 1): band([(l * fc[1][2] * 1.14, fc[1][1] + .02, fc[1][0]), (l * fc[2][2] * 1.2, fc[2][1] + .0, fc[2][0]), (l * fc[3][2] * 1.24, fc[3][1], fc[3][0])], .008, WOOD, '#7c2a1b', H); f.add(Clay().ball((l * fc[3][2] * 1.3, fc[3][1], fc[3][0]), .017, sub=2).fuse(.007, 1), GOLD, GILT, H, 60)
    band([(math.cos(t) * .2, 1.25 + math.sin(t) * .2, .5 + .2 * max(0, -math.sin(t)) ** .8) for t in [math.pi + j / 14 * math.pi for j in range(15)]], .016, TRIM, '#9c3524', STILL)
    for i in range(-3, 4): t = -math.pi / 2 + i * .3; f.add(Clay().ball((math.cos(t) * .2, 1.22 + math.sin(t) * .2, .515 + .2 * max(0, -math.sin(t)) ** .8), (.018, .032, .014), sub=2).fuse(.009, 1), GOLD, GILT, STILL, 60)
    if seat: c = Clay(); c.body([((0, 1.44, .2), .1, .06), ((0, 1.425, .05), .15, .055), ((0, 1.43, -.14), .165, .06), ((0, 1.46, -.27), .14, .06)]).limb([((-.05, 1.49, .22), .03), ((0, 1.57, .23), .032), ((.05, 1.49, .22), .03)]).limb([((-.13, 1.49, -.29), .034), ((-.06, 1.57, -.305), .036), ((0, 1.59, -.31), .037), ((.06, 1.57, -.305), .036), ((.13, 1.49, -.29), .034)]); f.add(c.fuse(.014, 4), WOOD, '#4b2415', STILL, 420)
def horse():
    f = Figure(); beast(f, HORSE, 'horse'); mane_tail(f, HORSE, 'horse'); tack(f); f.done('horse')
def cow():
    f = Figure(); beast(f, COW, 'cow'); mane_tail(f, COW, 'cow'); piv = (0, COW['neck'][0][1], COW['neck'][0][0])
    for l in (-1, 1): f.add(Clay().limb([((l * .05, 1.33, .87), .036), ((l * .17, 1.385, .87), .034), ((l * .29, 1.48, .88), .031), ((l * .36, 1.64, .865), .026), ((l * .355, 1.82, .825), .018), ((l * .31, 1.98, .785), .006)]).fuse(.0105, 4), WOOD, lambda p, n: lerp(rgb('#b3a58c'), rgb('#1f1711'), ss(1.6, 1.9, p[1])), (HEAD, 1, piv), 240)
    f.done('cow')
def camel():
    f = Figure(); beast(f, CAMEL, 'camel', 2700); mane_tail(f, CAMEL, 'camel'); rest(f); blanket(f, None, 1.25, .86, 2.34, .02, '#9c3524', GILT, 40)
    for l in (-1, 1):
        for dz in (-.17, .22): c = Clay(); c.body([((l * .37, 1.9, .02 + dz), .07, .1), ((l * .43, 1.76, .02 + dz), .12, .155), ((l * .45, 1.56, .02 + dz), .135, .17), ((l * .43, 1.38, .02 + dz), .11, .14)]); o = c.fuse(.018, 3); [setattr(v, 'co', v.co * (1 + .0) + Vector((l * .03 * fbm(v.co, 5), 0, .0))) for v in o.data.vertices]; f.add(o, TRIM, '#8b5a34' if dz < 0 else '#a8793f', STILL, 300)
        f.add(Clay().limb([((l * .2, 2.02, .03), .014), ((l * .47, 1.84, .03), .014), ((l * .595, 1.58, .03), .014), ((l * .5, 1.34, .03), .014)]).fuse(.0085, 1), WOOD, '#3d2414', STILL, 140)
    f.done('camel')
ASTRIDE = {'hp': (.11, .84, .0), 'kn': (.335, .6, .24), 'an': (.375, .19, .13), 'el': (.27, 1.17, .05), 'wr': (.14, 1.03, .25), 'ha': (.1, 1.0, .31), 'curl': 1.1, 'fwd': (0, 1, .2)}
def rider():
    f = Figure(); beast(f, HORSE, 'horse', 2100); mane_tail(f, HORSE, 'horse'); tack(f); rest(f); up = lambda p: (p[0], p[1] + .62, p[2] - .06); K = {k: (up(v) if isinstance(v, tuple) and k not in ('fwd',) else v) for k, v in ASTRIDE.items()}; P = [K, K]; U = (RIDER, 0, (0, 1.5, -.06)); c = Clay(); q = Clay(); torso(q, .62); q.v = [v + Vector((0, .06, 0)) for v in q.v]; c.v, c.f = q.v, q.f
    for l, e in zip((-1, 1), P): c.limb([(side((.172, SH + .62, -.066), l), .058), (side(e['el'], l), .043), (side(e['wr'], l), .03)]).ball(side(e['ha'], l), .034)
    legs(c, P); solid(c.fuse(.024, 3)); g = riga(1.34, 1.5, .18, 52, 46, .5, .62)
    for v in g.data.vertices:
        x, y, z = F(v.co); w = ss(.16, .42, abs(x)); low = max(0, 1.64 + .05 * abs(x) - y); v.co = B((x * (1 + .3 * w * (low > 0)), max(y, 1.64) if low else y, z - .06 + (1 if z > 0 else -1) * low * .62))
    fall(g, None, 52, .28, 10, .3); f.add(g, SEWN_UP, INDIGO, U, 2700); hat = lambda o: o
    was = f.at; f.at = lambda p: (p[0], p[1], p[2] - .06); y = 1.5 + .62; o, b = skull(y, 0, True); f.add(o, SKIN, DARK, U, 560); f.add(b, HIDE, GREY, U, 200); h, w = turban(y); f.add(h, TRIM, WHITE, U, 820); f.add(w, TRIM, WHITE, U, 400); f.at = was
    for l, e in zip((-1, 1), P):
        f.add(hand(side(e['wr'], l), side(e['ha'], l), l, 1.1, (0, 1, .2)), SKIN, DARK, U, 210); a = side(e['an'], l); k = side(e['kn'], l); f.add(Clay().limb([(k, .07), (lerp(k, a, .4), .062), ((a[0], a[1] + .02, a[2]), .044), ((a[0], a[1] - .045, a[2] + .0), .045), ((a[0], a[1] - .055, a[2] + .09), .04), ((a[0], a[1] - .065, a[2] + .16), .026)]).fuse(.013, 4), WOOD, '#7a3a20', U, 260)
        f.add(Clay().limb([((a[0], a[1] + .1, a[2] + .05), .008), ((a[0] + .055, a[1] - .03, a[2] + .05), .009), ((a[0] + .05, a[1] - .1, a[2] + .05), .014), ((a[0] - .05, a[1] - .1, a[2] + .05), .014), ((a[0] - .055, a[1] - .03, a[2] + .05), .009), ((a[0], a[1] + .1, a[2] + .05), .008)]).fuse(.006, 1), GOLD, GILT, U, 130)
        f.add(Clay().limb([(side(e['ha'], l), .0065), ((l * .1, 1.56, .6), .0065), ((l * .06, 1.655, 1.16), .0065)]).fuse(.0042, 0), WOOD, '#5b1f14', STILL, 90)
    f.done('rider')
# ---------------------------------------------------------------- boats
def boat_hull(f):
    """Planks bent round ribs, sewn edge to edge, with a wale along the top."""
    L, n, rows = 1.78, 12, 44; rim = lambda k: .43 * (1 - abs(k) ** 2.5) + .02; sheer = lambda k: .3 + .27 * abs(k) ** 2.6; keel = lambda k: .02 + .2 * abs(k) ** 3.2; b = bmesh.new(); S = []
    def sec(k, grow=0):
        out = []
        for i in range(n + 1): t = i / n * math.pi; c0, s0 = math.cos(t), math.sin(t); r = rim(k); step = .008 * (((i * .999) * 7 / n) % 1); x = -r * math.copysign(abs(c0) ** .62, c0) * (1 + grow + step); y = sheer(k) - (sheer(k) - keel(k)) * s0 ** .55; out.append((x, y, k * L))
        return out
    for j in range(rows + 1): S.append([b.verts.new(B(p)) for p in sec(j / rows * 2 - 1)])
    for p, q in zip(S, S[1:]): [b.faces.new((p[i], p[i + 1], q[i + 1], q[i])) for i in range(n)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); o = obj(b, 'hull'); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .026; m.offset = 0; settle(o)
    def wood(p, n): plank = math.floor((p[1] - .2 * abs(p[2] / L) ** 3) * 17); v = .8 + .3 * ((plank * 37 % 7) / 7) + .3 * fbm((p[0] * 2, p[1] * 16, p[2] * 1.3), 1.6); return tuple(x * v * (.55 + .45 * ss(.0, .2, p[1])) for x in rgb('#7b5030'))
    f.add(o, WOOD, wood, STILL)
    for l in (-1, 1): f.add(Clay().limb([((l * (rim(k) + .012), sheer(k) + .012, k * L), .021, .03) for k in [j / 16 - 1 for j in range(33)]]).fuse(.013, 1), WOOD, lambda p, n: tuple(x * (1 + .3 * fbm((p[0], p[1], p[2] * 3), 3)) for x in rgb('#9a6a3c')), STILL, 340)
    for z in (-.95, .1, 1.0): b = bmesh.new(); bmesh.ops.create_cube(b, size=1, matrix=Matrix.Translation(B((0, .285, z))) @ Matrix.Diagonal((rim(z / L) * 2, .17, .03, 1))); bmesh.ops.bevel(b, geom=b.edges[:], offset=.008, segments=1, affect='EDGES'); f.add(obj(b, 'seat'), WOOD, '#8a5c34', STILL, sharp=True)
    for k in (-.62, -.3, .3, .62): f.add(Clay().limb([((x * .955, y + .012, z), .016) for x, y, z in sec(k)[1:-1]]).fuse(.0115, 1), WOOD, '#5c3a20', STILL, 130)
def canoe():
    f = Figure(.5); boat_hull(f); f.add(Clay().limb([((.16, .33, -1.0), .013), ((.1, .335, .2), .013), ((.06, .33, .55), .013)]).body([((.06, .33, .55), .02, .013), ((.04, .33, .7), .075, .012), ((.02, .325, .95), .07, .011)]).fuse(.0095, 1), WOOD, '#a77c4a', STILL, 200); c = Clay()
    for i in range(7): a = i / 7 * math.tau; c.ball((-.05 + .1 * math.cos(a), .2, -.5 + .12 * math.sin(a)), (.085, .05, .085), sub=2)
    o = c.fuse(.014, 1); f.add(o, TRIM, lambda p, n: '#cbbd96' if math.sin(p[0] * 210) * math.sin(p[2] * 210) > -.2 else '#8b7f5c', STILL, 420); f.done('canoe')
def worker(f, el, wr, ha, col, skin, hem=.5, place=None, k=1.0, tris=1300):
    P = [dict(STANDING, el=a, wr=b, ha=c, curl=1.3, fwd=(0, .2, 1)) for a, b, c in zip(el, wr, ha)]; g, sl = kaftan(P, hem, .96, 36, 28); f.at = place and (lambda p: (place[0] + p[0] * k, place[1] + p[1] * k, place[2] + p[2] * k)); f.add(g, CLOTH, col, STILL, tris); [f.add(s, CLOTH, col, STILL, 300) for s in sl]; trousers(f, P, col, None, .7); dressed(f, P, 'cap', skin, n=dict(head=460, hat=0, wrap=0, hand=190, foot=180), rig_h=lambda p: STILL(p), rig_a=lambda l: STILL); f.at = None; clear()
def rod(f, a, b, r0, r1, col): f.add(Clay().limb([(lerp(a, b, k / 6), r0 + (r1 - r0) * k / 6) for k in range(7)]).fuse(max(.0045, r0 * .5), 0), WOOD, col, STILL, 110)
def line(f, a, b): f.add(tube([(lerp(a, b, k), .0035, .0035) for k in (0, 1)], 3), TRIM, WHITE, STILL)
def boat():
    f = Figure(); boat_hull(f); clear(); worker(f, [(.26, 1.2, .14), (.3, 1.34, .12)], [(.02, 1.13, .29), (.24, 1.44, .28)], [(-.06, 1.12, .33), (.2, 1.49, .33)], '#e9e0cc', DARK, .55, (0, .27, -.85), .92); rod(f, (.16, 2.6, -.44), (.06, -.35, -.66), .018, .02, '#9a7143')
    f.at = lambda p: (p[0] * .92, .3 + p[1] * .92, .5 + p[2] * .92); sitting(f, '#a7552e', GILT, 'cap', DEEP, None, .96, 1500); f.at = None; clear(); rod(f, (.1, .62, .76), (.2, 1.6, 2.7), .012, .005, '#c9a96a'); line(f, (.2, 1.6, 2.7), (.21, 0, 2.8)); f.done('boat')
def fisher():
    f = Figure(); worker(f, [(.27, 1.16, .1), (.29, 1.18, .08)], [(.06, 1.08, .3), (.16, 1.14, .31)], [(0, 1.07, .345), (.1, 1.13, .36)], '#a7552e', DEEP, .6); rod(f, (.08, .96, .2), (.28, 2.3, 2.5), .014, .005, '#c9a96a'); line(f, (.28, 2.3, 2.5), (.3, 0, 2.8))
    o = tube([((-.55, 0, -.1), .002, .002), ((-.55, .002, -.1), .15, .15), ((-.55, .12, -.1), .205, .205), ((-.55, .22, -.1), .2, .2), ((-.55, .29, -.1), .17, .17), ((-.55, .3, -.1), .15, .15), ((-.55, .2, -.1), .16, .16), ((-.55, .19, -.1), .002, .002)], 26); f.add(o, WOOD, lambda p, n: '#b98f4e' if math.sin(p[1] * 200) * math.sin(math.atan2(p[2] + .1, p[0] + .55) * 13) > 0 else '#dcb673', STILL); f.done('fisher')
# ---------------------------------------------------------------- the dam
def rock(f, p, r, R, col):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); cuts = [Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))).normalized() for _ in range(9)]
    for v in b.verts:
        for n in cuts:
            d = v.co.dot(n) - R.uniform(.62, .66)
            if d > 0: v.co -= n * d
    e = Matrix.Translation(B(p)) @ Matrix.Rotation(R.random() * 6.3, 4, (R.random(), R.random(), R.random())) @ Matrix.Diagonal((r * R.uniform(.85, 1.3), r * R.uniform(.7, 1.1), r * R.uniform(.6, .9), 1)); [setattr(v, 'co', e @ v.co) for v in b.verts]; bmesh.ops.dissolve_limit(b, angle_limit=.2, verts=b.verts, edges=b.edges); f.add(obj(b, 'rock'), 1, col, STILL, 34, sharp=True)
def block(f, kind, col, at, size, bev=.03, sharp=False): b = bmesh.new(); bmesh.ops.create_cube(b, size=1, matrix=Matrix.Translation(B(at)) @ Matrix.Diagonal((size[0], size[2], size[1], 1))); bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bev, min(size) * .3), segments=1, affect='EDGES'); f.add(obj(b, 'block'), kind, col, STILL, sharp=True)
DH, DW, BAYS = 3.3, 15, 5
def bank():
    """One stretch of the rock face, 7.375 long, made so that it can stand beside itself."""
    W = 7.375; f = Figure(1); R = random.Random(12); b = bmesh.new(); pr = [(6.4, -.3), (1.15, DH - .06), (-1.15, DH - .06), (-6.4, -.3)]; A = [b.verts.new(B((-W / 2, y, z))) for z, y in pr]; C = [b.verts.new(B((W / 2, y, z))) for z, y in pr]; [b.faces.new((A[i], A[i + 1], C[i + 1], C[i])) for i in range(3)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); f.add(obj(b, 'core'), 1, '#54493b', STILL, sharp=True)
    for i in range(9):
        for j in range(13): k = (i + .5 + R.uniform(-.25, .25)) / 9; x = (j + .5 + (i % 2) * .5 + R.uniform(-.2, .2)) * W / 13; x = (x % W) - W / 2; y, z = DH - .1 - k * 3.45, 1.2 + k * 5.1; c = R.choice(['#9b8a72', '#867762', '#a99a83', '#7a6c5a', '#94826a']); rock(f, (x, y + .02, z + .04), R.uniform(.4, .54), R, (lambda g: tuple(a * g for a in rgb(c)))(R.uniform(.8, 1.12)))
    block(f, 2, '#b9b4a8', (0, DH, 0), (W, .14, 1.9), .02); [block(f, 2, '#c9c4b8', (0, DH + .12, s * .96), (W, .2, .14), .02) for s in (-1, 1)]; f.done('bank', .6, .8)
def spill():
    """Five bays between piers, the curved face the water slides down, the bridge, and the gates with the machines that lift them."""
    f = Figure(1); PR = [(-1.4, -.3), (-1.4, 1.74), (-.6, 1.83), (.3, 1.95), (1.0, 1.77), (1.7, 1.23), (2.4, .59), (3.1, .19), (4.2, .05), (5.4, .05), (5.4, -.3)]; b = bmesh.new(); A = [[b.verts.new(B((x, y, z))) for z, y in PR] for x in (-DW / 2, DW / 2)]; [b.faces.new((A[0][i], A[0][i + 1], A[1][i + 1], A[1][i])) for i in range(len(PR) - 1)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); f.add(obj(b, 'face'), 2, '#a9a497', STILL); bw = DW / BAYS
    for i in range(BAYS + 1):
        x = -DW / 2 + i * bw; b = bmesh.new(); pts = [(x - .27, -2.6), (x - .27, 3.3), (x - .2, 3.62), (x, 3.78), (x + .2, 3.62), (x + .27, 3.3), (x + .27, -2.6), (x, -3.0)]; top = lambda z: DH + .32 if z < 1.25 else DH + .32 - (z - 1.25) * .86; lo = [b.verts.new(B((q[0], -.3, q[1]))) for q in pts]
        zs = [-3.0, 1.25]; o = [b.verts.new(B((q[0], max(.75, top(q[1])), q[1]))) for q in pts]; b.faces.new(o); [b.faces.new((lo[j], lo[(j + 1) % 8], o[(j + 1) % 8], o[j])) for j in range(8)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); f.add(obj(b, 'pier'), 2, '#bdb8ac', STILL, sharp=True); block(f, 2, '#bdb8ac', (x, 1.9, -.6), (.54, 3.5, 3.6)); block(f, 2, '#c6c1b5', (x, DH + .33, 0), (.74, .2, 2.5))
        if i < BAYS:
            c = x + bw / 2; block(f, 3, '#54707f', (c, 2.95, -.35), (bw - .5, 1.3, .12), .01); [block(f, 3, '#46606e', (c, y, -.25), (bw - .5, .08, .14), .01) for y in (2.42, 2.78, 3.14, 3.5)]; [block(f, 3, '#46606e', (c + d, 2.95, -.26), (.08, 1.26, .12), .01) for d in (-.85, 0, .85)]
            for d in (-.95, .95): block(f, 3, '#8c8f92', (c + d, DH + .9, -.55), (.07, 1.0, .07), .01); f.add(Clay().limb([((c + d * .7, DH + .9, -.45), .012), ((c + d * .7, 3.5, -.35), .012)]).fuse(.008, 0), 3, '#2c2f31', STILL, 24)
            block(f, 3, '#c2902f', (c, DH + 1.38, -.55), (2.1, .12, .2), .02); block(f, 3, '#5f6b71', (c, DH + 1.55, -.55), (.5, .3, .34), .04); o = tube([((c - .9, DH + 1.5, -.55), .06, .06), ((c + .9, DH + 1.5, -.55), .06, .06)], 8); bpy.data.objects.remove(o)
    block(f, 2, '#c6c1b5', (0, DH + .5, .1), (DW + .6, .2, 2.0), .03)
    for s in (-.86, 1.06):
        for y in (.95, 1.28): block(f, 3, '#9aa0a3', (0, DH + y, s), (DW + .6, .045, .045), .006)
        for i in range(21): block(f, 3, '#9aa0a3', (-DW / 2 + i * DW / 20, DH + .92, s), (.055, .78, .055), .006)
    for x in (-DW / 2 - .42, DW / 2 + .42): block(f, 2, '#b3aea2', (x, 1.7, .9), (.34, 4.0, 7.4))
    f.done('spill', .6, .9)
def intake():
    """The tower where water is let into the pipes, with its footbridge."""
    f = Figure(1); q = lambda r, n=28: tube([((0, y, 0), a, a) for y, a in r], n); f.add(q([(-.5, 1.4), (.2, 1.32), (5.5, 1.14), (5.5, 1.44), (5.72, 1.46), (5.74, 1.38), (5.75, .002)]), 2, '#bdb8ac', STILL); f.add(q([(5.74, .98), (7.1, .96), (7.12, 1.28), (7.2, 1.3)]), 2, '#d0cbbf', STILL); f.add(q([(7.16, 1.34), (7.2, 1.42), (7.36, 1.42), (7.38, 1.34), (7.36, .002)]), 2, '#b9b4a8', STILL)
    for i in range(8): a = i / 8 * math.tau; block(f, 3, '#232b30', (math.sin(a) * .95, 6.45, math.cos(a) * .95), (.34, .7, .34), .02)
    for i in range(18): a = i / 18 * math.tau; block(f, 3, '#9aa0a3', (math.sin(a) * 1.38, 6.1, math.cos(a) * 1.38), (.035, .72, .035), .004)
    f.add(Clay().limb([((math.sin(a) * 1.38, 6.46, math.cos(a) * 1.38), .024) for a in [j / 36 * math.tau for j in range(37)]]).fuse(.016, 0), 3, '#9aa0a3', STILL, 260)
    for y in (1.2, 2.9, 4.4): block(f, 3, '#39444a', (0, y, 1.2), (.7, .8, .3), .03)
    for y in [k * .32 + .2 for k in range(17)]: block(f, 3, '#9aa0a3', (1.27 - y * .03, y, 0), (.05, .035, .42), .004)
    block(f, 2, '#c6c1b5', (0, 5.3, -4.1), (.95, .16, 6.2), .02); [block(f, 3, '#9aa0a3', (s * .44, 5.85, -4.1), (.04, .04, 6.2), .004) for s in (-1, 1)]; [block(f, 3, '#9aa0a3', (s * .44, 5.6, -1.4 - i * .88), (.04, .55, .04), .004) for s in (-1, 1) for i in range(7)]; block(f, 2, '#bdb8ac', (0, 4.2, -6.6), (.8, 2.1, .6)); f.done('intake', .6, .9)
def palm():
    """A date palm: a ringed trunk, and fronds whose every leaflet is its own blade."""
    f = Figure(1); R = random.Random(7); bend = lambda k: (.34 * k * k, 3.15 * k, .1 * math.sin(k * 3)); rings = []
    for i in range(27): k = i / 26; rings.append((bend(k), *(((.17 - .055 * k) * (1.1 if i % 2 else .93),) * 2))); rings[-1] = (rings[-1][0], rings[-1][1] + (.1 * (1 - k * 7) if k < .14 else 0), rings[-1][2] + (.1 * (1 - k * 7) if k < .14 else 0))
    f.add(tube(rings, 11), 1, lambda p, n: lerp(rgb('#5d4430'), rgb('#9b7a58'), .5 + .5 * math.sin(p[1] * 51.8) * .7 + .25 * fbm(p, 6)), STILL); top = bend(1); b = bmesh.new(); cols = {}
    for i in range(23):
        a = i * 2.39996; up = 1 - i / 22; e = 1.15 * up - .28; L = 1.75 + .3 * R.random() - .35 * up; d = Vector((math.cos(a), 0, math.sin(a))); side_ = Vector((-math.sin(a), 0, math.cos(a))); pts = []; p = Vector(top); ang = e
        for j in range(15): pts.append(p.copy()); p += (d * math.cos(ang) + Vector((0, 1, 0)) * math.sin(ang)) * (L / 14); ang -= .105 + .03 * (1 - up)
        old = up < .16
        for j, q in enumerate(pts[1:], 1):
            s = j / 14; dr = (pts[j] - pts[j - 1]).normalized(); w = .46 * math.sin(math.pi * min(1, .16 + s * .86)) ** .7 + .06
            for l in (-1, 1):
                for h in (0, .5):
                    o = pts[j - 1].lerp(q, h); t = o + side_ * l * w * .86 + dr * w * .62 + Vector((0, -.16 * w - .1 * R.random() * w, 0)); m = o.lerp(t, .45) + Vector((0, .03, 0)); z = dr * .021; v = [b.verts.new(B(tuple(x))) for x in (o - z, o + z, m + z * .9, t, m - z * .9)]; F2 = b.faces.new(v); cols[len(cols)] = lerp(rgb('#8d7a3a') if old else rgb('#3f7a33'), rgb('#9ab04c'), .1 + .4 * s + .25 * R.random())
            nv = [b.verts.new(B(tuple(x))) for x in (pts[j - 1] + side_ * .014, pts[j - 1] - side_ * .014, q - side_ * .01, q + side_ * .01)]; b.faces.new(nv); cols[len(cols)] = rgb('#a8a052')
    o = obj(b, 'fronds'); cen = {tuple(round(x, 4) for x in F(p.center)): cols[i] for i, p in enumerate(o.data.polygons)}; f.add(o, 1, lambda p, n: cen.get(tuple(round(x, 4) for x in p), (.3, .5, .22)), STILL, crisp=True)
    for i in range(3): a = i * 2.1 + .5; c = Clay(); base = (top[0] + math.cos(a) * .12, top[1] - .1, top[2] + math.sin(a) * .12); [c.ball((base[0] + math.cos(a) * .14 + R.uniform(-.07, .07), base[1] - .2 + R.uniform(-.14, .1), base[2] + math.sin(a) * .14 + R.uniform(-.07, .07)), .045, sub=2) for _ in range(11)]; f.add(c.fuse(.02, 1), 1, '#a5602a', STILL, 130)
    f.done('palm', .45, .7)
ALL = {k.__name__: k for k in (palm, man, man2, woman, bearer, child, pupil, teacher, horse, cow, camel, rider, canoe, boat, fisher, bank, spill, intake)}
if __name__ == '__main__' and WANT != 'join':
    for k in WANT.split(','): t = time.time(); fresh(); ALL[k](); print(k, 'took', round(time.time() - t))
