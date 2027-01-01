"""The buildings, trees and small things of the 3D town, modelled in Blender.
Run:  Blender -b -P tools/blender/models.py -- public/models/town.mdl town.blend   (writes story.mdl beside it)
Every model is one mesh with painted corners. Soft shadow is baked into the paint; the paint's alpha says how much a face shines at night (0 = lamp, 1 = wall)."""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
OUT, BLEND = (sys.argv[sys.argv.index('--') + 1:] + ['town.mdl', ''])[:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
def rgb(h, k=1.0): return tuple(min(1, int(h[i:i + 2], 16) / 255 * k) for i in (1, 3, 5))
MUD, MUD2, MUDL, WHITE, WOOD, THATCH, THATCH2 = '#b9794a', '#a0623a', '#d9a673', '#f1e3cb', '#4f2f1c', '#c79a55', '#96703a'
GLASS, STEEL, CONC, GOLD, BLUE, LEAF, LEAF2, BARK, LAMP = '#3f6f9d', '#8d99a8', '#d9dbe0', '#d9a441', '#26418f', '#4f8a3e', '#2f6d3b', '#6d4a30', '#ffc56b'

class M:
    """A small kit: add shapes, each with a colour and a glow."""
    def __init__(s): s.b = bmesh.new(); s.c = s.b.loops.layers.color.new('Col'); s.at = Matrix(); s.smooth = set()
    def paint(s, faces, col, glow=0, jitter=.05, smooth=False):
        base = rgb(col) if isinstance(col, str) else col
        for f in faces:
            k = 1 + random.uniform(-jitter, jitter); f.smooth = smooth
            for l in f.loops: l[s.c] = (*(min(1, x * k) for x in base), 1 - glow)
    def new(s, fn):
        old = set(s.b.faces); fn(); return [f for f in s.b.faces if f not in old]
    def box(s, x, y, z, w, d, h, col, glow=0, bevel=0, taper=1, rot=0, cuts=0, jitter=.05):
        def go():
            r = bmesh.ops.create_cube(s.b, size=1); v = r['verts']
            for p in v:
                k = taper if p.co.z > 0 else 1; p.co = Vector((p.co.x * w * k, p.co.y * d * k, (p.co.z + .5) * h))
            e = list({e for p in v for e in p.link_edges})
            if cuts: bmesh.ops.subdivide_edges(s.b, edges=[q for q in e], cuts=cuts, use_grid_fill=True)
            if bevel:
                e = [q for q in {e for f in s.b.faces if any(p in f.verts for p in v) for e in f.edges} if q.calc_face_angle(0) > 1]; bmesh.ops.bevel(s.b, geom=e, offset=bevel, segments=2, affect='EDGES', profile=.6)
        f = s.new(go); vs = {p for q in f for p in q.verts}; m = s.at @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z')
        for p in vs: p.co = m @ p.co
        s.paint(f, col, glow, jitter, bevel > 0); return f
    def ring(s, x, y, prof, col, n=20, glow=0, jitter=.05, smooth=True, wob=0, square=0):
        """A turned shape: prof is a list of (radius, height) from the bottom up, or (radius, height, colour)."""
        rows = []
        for i, q in enumerate(prof):
            r, z = q[0], q[1]; row = []
            for a in range(n):
                t = a / n * math.tau; k = 1
                if square: c, d = abs(math.cos(t)), abs(math.sin(t)); k = 1 / ((c ** square + d ** square) ** (1 / square))
                if wob: k *= 1 + wob * noise.noise(Vector((math.cos(t) * 2, math.sin(t) * 2, z * 1.6)))
                row.append(s.b.verts.new(s.at @ Vector((x + math.cos(t) * r * k, y + math.sin(t) * r * k, z))))
            rows.append(row)
        for i in range(len(rows) - 1):
            c = prof[i + 1][2] if len(prof[i + 1]) > 2 else col; f = [s.b.faces.new((rows[i][a], rows[i][(a + 1) % n], rows[i + 1][(a + 1) % n], rows[i + 1][a])) for a in range(n)]; s.paint(f, c, glow, jitter, smooth)
        if prof[-1][0] > .001: s.paint([s.b.faces.new(rows[-1])], prof[-1][2] if len(prof[-1]) > 2 else col, glow, 0)
    def horn(s, x, y, z, h, r, col): s.ring(x, y, [(r, z), (r * .95, z + h * .3), (r * .55, z + h * .75), (.012, z + h)], col, 7)
    def blob(s, x, y, z, r, col, sq=.8, wob=.35, sub=2, glow=0):
        def go(): bmesh.ops.create_icosphere(s.b, subdivisions=sub, radius=1)
        f = s.new(go); sd = random.random() * 50
        for p in {p for q in f for p in q.verts}:
            k = 1 + wob * noise.noise(p.co * 1.7 + Vector((sd, 0, 0))); p.co = s.at @ Vector((x + p.co.x * r * k, y + p.co.y * r * k, z + p.co.z * r * sq * k))
        top = rgb(col, 1.35); low = rgb(col, .62)
        for q in f:
            q.smooth = False
            for l in q.loops: k = max(0, min(1, (l.vert.co.z - z) / (r * sq) * .5 + .5)); l[s.c] = (*(low[i] + (top[i] - low[i]) * k for i in range(3)), 1 - glow)
    def limb(s, a, b, r0, r1, col, n=7, bend=0):
        a, b = Vector(a), Vector(b); d = (b - a); q = d.to_track_quat('Z', 'Y').to_matrix(); rows = []
        for i in range(4):
            t = i / 3; c = a.lerp(b, t) + Vector((0, 0, bend * math.sin(t * math.pi))); r = r0 + (r1 - r0) * t; rows.append([s.b.verts.new(s.at @ (c + q @ Vector((math.cos(j / n * math.tau) * r, math.sin(j / n * math.tau) * r, 0)))) for j in range(n)])
        for i in range(3): s.paint([s.b.faces.new((rows[i][j], rows[i][(j + 1) % n], rows[i + 1][(j + 1) % n], rows[i + 1][j])) for j in range(n)], col, 0, .1, True)
        s.paint([s.b.faces.new(rows[-1])], col)

def done(name, m, ao=.75, reach=2.2):
    """Bake soft shadow into the paint, then hand the shape over as an object."""
    b = m.b; b.normal_update(); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.normal_update(); tree = BVHTree.FromBMesh(b); rnd = random.Random(4); rays = []
    while len(rays) < 28:
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); rays.append(v)
    seen = {}
    for f in b.faces:
        n = f.normal
        for l in f.loops:
            k = (l.vert.index, tuple(round(x, 1) for x in n))
            if k not in seen:
                o = l.vert.co.lerp(f.calc_center_median(), .12) + n * .02; hit = tot = 0
                for r in rays:
                    d = r if r.dot(n) > 0 else -r; w = d.dot(n); tot += w
                    h = tree.ray_cast(o, d, reach)
                    if h[0]: hit += w * (1 - h[3] / reach * .7)
                    elif d.z < 0 and o.z + d.z * reach < 0: hit += w * .75 * (1 - o.z / reach if o.z < reach else 0)
                seen[k] = 1 - ao * hit / max(tot, .01)
            c = l[m.c]
            if c[3] > .5: l[m.c] = (c[0] * seen[k], c[1] * seen[k], c[2] * seen[k], c[3])
    me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    a = me.color_attributes.get('Col'); me.color_attributes.active_color = a; me.materials.append(MAT); print(f'{name:10} {sum(len(p.vertices) - 2 for p in me.polygons):6} tris  {o.dimensions.x:.1f} x {o.dimensions.y:.1f} x {o.dimensions.z:.1f}')
MAT = bpy.data.materials.new('paint'); MAT.use_nodes = True; nt = MAT.node_tree; att = nt.nodes.new('ShaderNodeVertexColor'); att.layer_name = 'Col'; pb = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); nt.links.new(att.outputs['Color'], pb.inputs['Base Color']); pb.inputs['Roughness'].default_value = .9

def door(m, x, y, z, w=.62, h=1.25, rot=0):
    old = m.at; m.at = old @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z')
    m.box(0, 0, 0, w + .26, .1, h + .16, WHITE); m.box(0, -.04, 0, w, .1, h, WOOD)
    for i in (-1, 0, 1): m.box(i * w * .3, -.1, 0, w * .24, .03, h * .96, '#6b4022')
    for i in range(3): m.box(0, -.12, .22 + i * h * .33, w * .96, .025, .045, GOLD)
    m.box(0, -.09, h * .99, w * .8, .03, .1, LAMP, .9); m.at = old
def window(m, x, y, z, w=.34, h=.46, rot=0, col=LAMP):
    old = m.at; m.at = old @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z'); m.box(0, 0, -.05, w + .14, .07, h + .12, WHITE); m.box(0, -.035, 0, w, .05, h, col, .85, jitter=.15); m.box(0, -.065, 0, .035, .03, h, WOOD); m.box(0, -.065, h * .5, w, .03, .035, WOOD); m.at = old
def knot(m, x, y, z, r, rot=0, col=WHITE):
    """The Arewa knot, in relief, as on the fronts of Hausa houses."""
    old = m.at; m.at = old @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    for q in range(2):
        for i in range(4): a = i * math.pi / 2 + q * math.pi / 4; k = r * (.62 if q else .8); m.box(math.cos(a) * k, math.sin(a) * k, 0, r * .13, k * 1.95 * (1 if not q else 1.02), .06, col, rot=a)
    m.box(0, 0, 0, r * .4, r * .4, .09, GOLD, rot=math.pi / 4); m.at = old
def zigzag(m, x, y, z, w, n, h=.2, rot=0, col=WHITE):
    old = m.at; m.at = old @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    for i in range(n): s = w / n; m.box(-w / 2 + s * (i + .5), 0, 0, s * .22, h * 1.25, .05, col, rot=(.75 if i % 2 else -.75))
    m.box(0, h * .7, 0, w, .05, .05, col); m.box(0, -h * .7, 0, w, .05, .05, col); m.at = old

def thatched(m, x, y, r=1.0, h=1.15, roof=1.35):
    m.ring(x, y, [(r * 1.1, 0, MUD2), (r * 1.04, .16, MUD2), (r, .2), (r * .98, h * .5), (r * .97, h)], MUD, 20, wob=.05)
    m.ring(x, y, [(r * 1.015, h * .62), (r * 1.015, h * .72)], WHITE, 20)
    prof = [(r * 1.42, h - .14, THATCH2)]
    for i in range(6): k = 1 - i / 6; prof += [(r * 1.44 * k + .03, h - .1 + roof * i / 6, THATCH2), (r * 1.44 * (1 - (i + .72) / 6) + .07, h - .02 + roof * (i + .72) / 6, THATCH)]
    prof += [(.1, h + roof, THATCH), (.12, h + roof + .06, THATCH2), (.02, h + roof + .3, THATCH2)]; m.ring(x, y, prof, THATCH, 22, jitter=.13, wob=.05, smooth=False)
def hut():
    m = M(); thatched(m, 0, 0); door(m, 0, -1.0, 0, .5, .92)
    for i in range(9): a = -math.pi / 2 + (i - 4) * .66; m.box(math.cos(a) * 1.0, math.sin(a) * 1.0, .34, .1, .05, .1, WHITE, rot=a + math.pi / 2 + .78) if i != 4 else None
    done('hut', m)
def compound():
    """A walled family yard as it stood in the village: entrance room, huts, a granary, pots."""
    m = M(); R = 3.1
    for i in range(16):
        a = i / 16 * math.tau + math.pi / 16
        if abs(math.sin(a) + 1) < .12: continue
        m.box(math.cos(a) * R, math.sin(a) * R, 0, 1.28, .26, .95 + .08 * math.sin(i * 3), MUD, bevel=.07, rot=a + math.pi / 2, cuts=1)
    m.at = Matrix.Translation((0, -R, 0)); thatched(m, 0, 0, .8, 1.15, 1.0); door(m, 0, -.8, 0, .46, .9); m.at = Matrix()
    thatched(m, -1.35, .55, .85, 1.05, 1.15); thatched(m, 1.4, .7, .8, 1.0, 1.1); thatched(m, 0, 1.75, .68, .95, .95)
    m.ring(1.55, -1.15, [(.2, 0, WOOD), (.2, .22, WOOD), (.36, .3), (.46, .75), (.34, 1.1), (.5, 1.08, THATCH2), (.05, 1.6, THATCH)], MUDL, 14)
    for x, y in ((-1.7, -1.0), (-1.45, -1.2), (-1.8, -1.35)): m.ring(x, y, [(.08, 0), (.17, .1), (.18, .2), (.09, .32), (.12, .36)], '#8b4a2b', 10)
    m.ring(.1, -.4, [(1.1, .015), (1.0, .03)], '#d8b07a', 16, jitter=.02); done('compound', m)
def house():
    """The flat-roofed mud house of a Hausa town, with horned corners and a carved, whitewashed front."""
    m = M(); m.box(0, 0, 0, 4.0, 3.4, .22, MUD2, bevel=.06); m.box(0, 0, .2, 3.8, 3.2, 2.3, MUD, bevel=.16, taper=.95, cuts=4)
    m.box(0, 0, 2.46, 3.72, 3.12, .34, MUDL, bevel=.08, taper=.98, cuts=2); m.box(0, 0, 2.62, 3.3, 2.7, .2, MUD2)
    for x in (-1.72, 1.72):
        for y in (-1.42, 1.42): m.horn(x, y, 2.7, .95, .2, MUDL)
    for x in (-.86, 0, .86): m.horn(x, -1.46, 2.75, .52, .13, MUDL)
    for y in (-.5, .5):
        for x in (-1.72, 1.72): m.horn(x, y, 2.75, .46, .12, MUDL)
    door(m, 0, -1.62, .2, .72, 1.35); knot(m, -1.15, -1.6, 1.82, .36); knot(m, 1.15, -1.6, 1.82, .36); zigzag(m, 0, -1.56, 2.2, 1.5, 9, .15)
    for x in (-1.15, 1.15): window(m, x, -1.62, .72)
    for x, r in ((-1.86, -math.pi / 2), (1.86, math.pi / 2)):
        for y in (-.75, .75): window(m, x, y, 1.0, rot=r)
        zigzag(m, x * .985, 0, 2.05, 2.4, 13, .14, rot=r)
    for x in (-1.2, 0, 1.2): window(m, x, 1.62, 1.0, rot=math.pi); m.limb((x, 1.5, 2.55), (x, 2.05, 2.45), .05, .045, WOOD, 6)
    m.box(1.0, .6, 2.7, 1.1, 1.1, .85, MUD, bevel=.1, taper=.94, cuts=1); [m.horn(1 + a * .48, .6 + b * .48, 3.5, .34, .08, MUDL) for a in (-1, 1) for b in (-1, 1)]; done('house', m)
def merchant():
    """Two floors, a dome and a tall front: the house of a trader or title holder."""
    m = M(); m.box(0, 0, 0, 4.4, 3.6, .24, MUD2, bevel=.06); m.box(0, .1, .2, 4.2, 3.2, 2.3, MUDL, bevel=.14, taper=.97, cuts=3); m.box(0, .2, 2.45, 3.6, 2.8, 1.9, MUDL, bevel=.12, taper=.96, cuts=3)
    m.box(0, -1.55, .2, 2.0, .5, 4.4, MUD, bevel=.12, taper=.93, cuts=3); m.ring(0, .3, [(1.15, 4.3), (1.12, 4.5), (1.0, 4.85), (.72, 5.2), (.35, 5.42), (.08, 5.5), (.07, 5.7), (.015, 5.95, GOLD)], WHITE, 22)
    for x in (-.82, .82): m.horn(x, -1.55, 4.5, 1.0, .19, WHITE)
    m.horn(0, -1.55, 4.55, .7, .15, WHITE)
    for x in (-1.6, 1.6):
        for y in (-1.0, 1.4): m.horn(x, y, 4.3, .75, .16, WHITE)
        m.horn(x * 1.2, -1.3, 2.5, .7, .16, WHITE); m.horn(x * 1.2, 1.5, 2.5, .7, .16, WHITE)
    door(m, 0, -1.84, .2, .8, 1.5); knot(m, 0, -1.76, 2.75, .52); zigzag(m, 0, -1.72, 3.75, 1.6, 9, .18)
    for x in (-1.5, 1.5): window(m, x, -1.55, .9, .4, .6); window(m, x * .9, -1.22, 2.95, .36, .6); knot(m, x, -1.52, 2.0, .24)
    for x, r in ((-2.08, -math.pi / 2), (2.08, math.pi / 2)):
        for y in (-.7, .3, 1.2): window(m, x, y, 1.0, .34, .55, r); window(m, x * .85, y * .9 + .15, 2.95, .3, .5, r)
    for x in (-1.3, 0, 1.3): window(m, x, 1.72, 1.0, rot=math.pi); window(m, x * .85, 1.6, 2.95, rot=math.pi)
    done('merchant', m)
def villa():
    """A family house of today: white walls, wide glass, a terrace, sun panels, and the old horns kept on the corners."""
    m = M(); W = '#eef0f3'; m.box(0, 0, 0, 4.8, 4.0, .16, CONC); m.box(-.5, .2, .16, 3.4, 3.0, 1.55, W, bevel=.03, cuts=2); m.box(.35, .1, 1.78, 3.5, 2.8, 1.5, W, bevel=.03, cuts=2); m.box(-.5, .15, 1.68, 3.9, 3.4, .13, '#c9ced6'); m.box(.35, .1, 3.26, 3.9, 3.2, .14, '#c9ced6')
    for x in (-1.5, -.5, .5): m.box(x, -1.32, .4, .82, .06, 1.1, GLASS if x < 0 else LAMP, .55 if x < 0 else .9)
    m.box(1.25, -1.32, .16, .6, .07, 1.3, WOOD)
    for x in (-.75, .35, 1.45): m.box(x, -1.32, 2.0, .92, .06, 1.05, LAMP if x > 0 else GLASS, .8 if x > 0 else .5)
    for x in (-1.9, -1.3, -.7, -.1, .5): m.box(x, -1.52, 1.8, .03, .03, .42, STEEL)
    m.box(-.7, -1.52, 2.2, 2.5, .04, .04, STEEL)
    for y in (-.6, .5): m.box(2.11, y, 2.1, .06, .8, .9, LAMP, .8); m.box(-2.21, y, .5, .06, .8, .9, LAMP, .8)
    for x in (-.6, .5): m.box(x, 1.71, .5, .8, .06, .8, GLASS, .5); m.box(x + .5, 1.51, 2.1, .8, .06, .8, LAMP, .8)
    for x in (-.5, .5): m.box(x, .3, 3.45, .85, 1.5, .05, '#1c2f63', rot=.0)
    for x in (-1.45, 2.15):
        for y in (-1.35, 1.55): m.horn(x, y, 3.38, .5, .11, '#ffffff')
    knot(m, 1.72, -1.36, 1.05, .24, col=GOLD); m.box(1.85, -1.0, .16, 1.5, 1.8, .03, '#b9bfc8'); m.box(1.8, -.9, .28, .74, 1.4, .3, BLUE, bevel=.08); m.box(1.8, -.8, .56, .64, .75, .24, '#1a2440', bevel=.07)
    for x, y in ((-2.1, -1.6), (-1.4, -1.75), (-.6, -1.75)): m.blob(x, y, .34, .24, LEAF, sub=1)
    done('villa', m)
def tower(name, fl, w, twist=0, crown='horn'):
    m = M(); m.box(0, 0, 0, w * 1.35, w * 1.35, .5, CONC, bevel=.05); m.box(0, -w * .68, .05, w * .5, .08, .42, LAMP, .9); H = .5; k = .42; rnd = random.Random(name)
    for i in range(fl):
        a = twist * i / fl; s = w * (1 - .16 * (i / fl) ** 2); old = m.at; m.at = Matrix.Rotation(a, 4, 'Z')
        m.box(0, 0, H, s, s, k * .8, GLASS, 0, jitter=.12); m.box(0, 0, H + k * .8, s * 1.05, s * 1.05, k * .2, '#e6e8ee' if i % 6 else GOLD, 0)
        for sd in range(4):
            m.at = Matrix.Rotation(a + sd * math.pi / 2, 4, 'Z')
            for j in range(4):
                if rnd.random() < .62: m.box((-.375 + j * .25) * s, -s * .505, H + .05, s * .19, .02, k * .62, rnd.choice([LAMP, LAMP, '#ffe2ad', '#9fd0ff']), .92)
            for j in range(5): m.box((-.5 + j * .25) * s, -s * .51, H, .035, .05, k, '#e6e8ee')
        m.at = old; H += k
    m.at = Matrix.Rotation(twist, 4, 'Z'); s = w * .84
    if crown == 'horn':
        m.box(0, 0, H, s * .8, s * .8, .5, '#e6e8ee', taper=.9)
        for x in (-1, 1):
            for y in (-1, 1): m.horn(x * s * .42, y * s * .42, H, 1.3, .15, WHITE)
        m.horn(0, 0, H + .5, 1.9, .16, GOLD)
    else: m.ring(0, 0, [(s * .4, H), (s * .4, H + .35), (s * .36, H + .7), (s * .2, H + 1.05), (.05, H + 1.2), (.04, H + 2.1), (.01, H + 2.3, GOLD)], WHITE, 18)
    for i in range(4): m.at = Matrix.Rotation(i * math.pi / 2, 4, 'Z'); knot(m, 0, -w * .69, 1.6, w * .2, col=GOLD)
    done(name, m, .55)
def mosque():
    m = M(); m.box(0, 0, 0, 7.6, 7.0, .35, CONC, bevel=.05); m.box(0, .4, .35, 5.6, 5.0, 2.4, '#f6f1e6', bevel=.06, cuts=3); m.box(0, .4, 2.75, 5.9, 5.3, .22, GOLD); m.ring(0, .4, [(1.75, 2.9), (1.75, 3.5)], '#f6f1e6', 28)
    for i in range(12): a = i / 12 * math.tau; m.box(math.cos(a) * 1.74, .4 + math.sin(a) * 1.74, 3.02, .3, .06, .38, LAMP, .9, rot=a + math.pi / 2)
    G = '#1f7a5a'; m.ring(0, .4, [(1.85, 3.5, GOLD), (1.95, 3.75, G), (1.98, 4.15, G), (1.8, 4.7, G), (1.4, 5.25, G), (.8, 5.7, G), (.22, 6.0, G), (.07, 6.1, GOLD), (.06, 6.5, GOLD), (.13, 6.62, GOLD), (.02, 7.0, GOLD)], G, 30, jitter=.02)
    for x in (-3.2, 3.2):
        for y in (-2.9, 2.9):
            m.ring(x, y, [(.5, .3), (.46, .8), (.4, 5.4), (.62, 5.6, GOLD), (.62, 5.85, WHITE), (.34, 5.9), (.32, 6.9), (.46, 7.0, GOLD), (.42, 7.2, G), (.3, 7.5, G), (.1, 7.75, G), (.04, 7.85, GOLD), (.015, 8.4, GOLD)], '#f6f1e6', 16)
            for i in range(6): a = i / 6 * math.tau; m.box(x + math.cos(a) * .34, y + math.sin(a) * .34, 6.1, .14, .05, .55, LAMP, .95, rot=a + math.pi / 2)
    for i in range(5):
        x = -2.2 + i * 1.1; m.box(x, -2.12, .35, .72, .08, 1.7, LAMP, .8); m.ring(x, -2.6, [(.13, .35), (.11, 2.2), (.2, 2.35)], WHITE, 10)
    m.box(0, -2.4, 2.4, 5.6, .9, .2, WHITE, bevel=.03); zigzag(m, 0, -2.86, 2.5, 5.4, 26, .12, col=G)
    for sx in (-1, 1):
        for y in (-1.2, 0, 1.2, 2.2): window(m, sx * 2.84, y, 1.1, .5, .9, sx * math.pi / 2)
    for x in (-1.6, 0, 1.6): window(m, x, 2.94, 1.1, .5, .9, math.pi)
    done('mosque', m)
def gobarau():
    """After the Gobarau minaret in Katsina: a stepped mud tower with a stair winding round it."""
    m = M(); m.box(0, 0, 0, 4.4, 4.4, 1.5, MUD, bevel=.2, taper=.93, cuts=3); m.box(0, 0, 1.45, 3.4, 3.4, 2.0, MUD, bevel=.18, taper=.9, cuts=3); m.box(0, 0, 3.4, 2.5, 2.5, 1.9, MUDL, bevel=.15, taper=.88, cuts=3); m.box(0, 0, 5.25, 1.7, 1.7, 1.6, MUDL, bevel=.12, taper=.86, cuts=2); m.box(0, 0, 6.8, 1.1, 1.1, .5, MUDL, bevel=.08)
    for i in range(4):
        a = i * math.pi / 2; m.at = Matrix.Rotation(a, 4, 'Z')
        for j in range(9): m.box(-1.7 + j * .4, -1.95 + j * .02, 1.4, .42, .42, .06 + j * .1, MUD2, bevel=.02)
        for z, y, w in ((.35, -2.13, .5), (2.1, -1.6, .42), (3.9, -1.17, .36), (5.6, -.8, .3)): window(m, 0, y, z, w, w * 1.3)
        for z, w in ((1.5, 2.1), (3.45, 1.55), (5.3, 1.05), (7.25, .48)): m.horn(w, w, z, .55, .13, WHITE)
        m.at = Matrix()
    done('gobarau', m)
def gate():
    """The town gate, with walls running off on either side."""
    m = M()
    for s in (-1, 1):
        m.box(s * 2.3, 0, 0, 1.9, 1.9, 4.4, MUD, bevel=.18, taper=.86, cuts=4); [m.horn(s * 2.3 + a * .66, b * .66, 4.35, 1.0, .19, WHITE) for a in (-1, 1) for b in (-1, 1)]; knot(m, s * 2.3, -.88, 2.9, .5); zigzag(m, s * 2.3, -.92, 1.75, 1.5, 9, .2); m.box(s * 5.4, .2, 0, 4.6, .8, 2.0, MUD2, bevel=.12, taper=.9, cuts=4); [m.horn(s * (3.7 + i * .85), .2, 1.95, .42, .14, MUDL) for i in range(5)]; m.box(s * 1.3, -.98, 2.2, .16, .16, .34, LAMP, .95)
    m.box(0, 0, 3.1, 3.4, 1.5, 1.0, MUDL, bevel=.14, cuts=2); zigzag(m, 0, -.78, 3.6, 2.5, 13, .22); [m.horn(x, 0, 4.05, .6 if x else .95, .16, WHITE) for x in (-1, 0, 1)]
    done('gate', m)
def trees():
    m = M(); m.ring(0, 0, [(1.0, 0), (.78, .25), (.68, 1.0), (.7, 2.0), (.55, 2.7), (.3, 3.0)], BARK, 14, wob=.2)
    for i in range(9):
        a = i * 2.4; r = 1.5 + .5 * (i % 3); z = 3.6 + .5 * (i % 2); p = (math.cos(a) * r, math.sin(a) * r, z); m.limb((math.cos(a) * .3, math.sin(a) * .3, 2.6), p, .2, .07, BARK, bend=.2); m.blob(p[0], p[1], p[2] + .25, .72 + .15 * (i % 2), LEAF, .55, sub=2)
    done('baobab', m)
    m = M(); m.limb((0, 0, 0), (.1, 0, 1.7), .2, .13, BARK)
    for i, (x, y, z, r) in enumerate(((0, 0, 2.7, 1.05), (.75, .2, 2.3, .75), (-.7, .3, 2.35, .8), (.1, -.75, 2.3, .78), (-.1, .8, 2.45, .7), (.2, .1, 3.35, .75))): m.limb((.1, 0, 1.5), (x * .7, y * .7, z - .2), .1, .05, BARK); m.blob(x, y, z, r, LEAF if i % 2 else LEAF2, .85, sub=2)
    done('neem', m)
    m = M(); p = Vector((0, 0, 0))
    for i in range(6): q = p + Vector((.09 + i * .015, 0, .62)); m.limb(p, q, .17 - i * .012, .15 - i * .012, BARK if i % 2 else '#7d5a3c', 9); p = q
    for i in range(11):
        a = i / 11 * math.tau; L = 1.75 + .25 * (i % 2); prev = p; pv = None
        for j in range(1, 6):
            t = j / 5; c = p + Vector((math.cos(a) * L * t, math.sin(a) * L * t, .62 * math.sin(t * 2.5) - .85 * t * t)); wd = .3 * math.sin(math.pi * min(1, t * .85 + .15)) + .02; sd = Vector((-math.sin(a), math.cos(a), 0)) * wd; d = Vector((0, 0, -.12 * t)); row = [m.b.verts.new(c - sd + d), m.b.verts.new(c), m.b.verts.new(c + sd + d)]
            if pv: f = [m.b.faces.new((pv[0], row[0], row[1], pv[1])), m.b.faces.new((pv[1], row[1], row[2], pv[2]))]; m.paint(f, LEAF if i % 2 else LEAF2, jitter=.15)
            pv = row
    for i in range(6): a = i * 1.05; m.blob(p.x + math.cos(a) * .2, p.y + math.sin(a) * .2, p.z - .14, .11, '#c1762c', 1, 0, 1)
    done('palm', m, .3)
def small():
    m = M(); m.ring(0, 0, [(.12, 0), (.1, .1), (.045, .2), (.035, 2.3)], '#3a4152', 8); m.limb((0, 0, 2.3), (0, -.5, 2.45), .03, .03, '#3a4152', 6); m.box(0, -.52, 2.36, .16, .34, .07, '#3a4152'); m.box(0, -.52, 2.32, .13, .28, .05, LAMP, 1); done('lamp', m, .2)
    m = M(); m.box(0, 0, .1, .82, 1.75, .34, BLUE, bevel=.09); m.box(0, .08, .42, .7, .95, .3, '#141b30', bevel=.09); [m.box(x, -.89, .24, .16, .03, .1, '#fff3d0', 1) for x in (-.26, .26)]; [m.box(x, .89, .24, .16, .03, .1, '#ff4433', 1) for x in (-.26, .26)]; [m.box(x * .4, y * .55, 0, .12, .32, .3, '#10131c', bevel=.05) for x in (-1, 1) for y in (-1, 1)]; done('car', m, .4)
    m = M(); cols = ['#c0392b', '#f1e3cb'];
    for x in (-.85, .85):
        for y in (-.6, .6): m.limb((x, y, 0), (x, y, 1.45 + (.2 if y > 0 else 0)), .035, .035, WOOD, 5)
    for i in range(6): m.box(-.8 + i * .32, 0, 1.47, .32, 1.5, .05, cols[i % 2])
    m.box(0, -.1, .5, 1.6, .9, .07, WOOD)
    for i in range(9): m.blob(-.65 + (i % 5) * .32, -.3 + (i // 5) * .4, .66, .13, ['#d4552a', '#7da23a', '#e3a52c'][i % 3], .9, .1, 1)
    done('stall', m, .5)
    m = M(); m.ring(0, 0, [(.62, 0), (.6, .55), (.66, .62), (.5, .62, MUD2), (.48, .2, '#1b3b5c')], MUDL, 18, wob=.03); [m.limb((x, 0, .5), (x * .8, 0, 1.6), .05, .04, WOOD, 6) for x in (-.6, .6)]; m.limb((-.6, 0, 1.55), (.6, 0, 1.55), .05, .05, WOOD, 6); m.ring(0, 0, [(.1, .95), (.12, 1.15)], '#5b6472', 8); done('well', m, .5)
random.seed(7)
for f in (hut, compound, house, merchant, villa, mosque, gobarau, gate, trees, small): f()
tower('tower', 11, 2.5); tower('spire', 17, 2.4, .9, 'dome')

# ---- People, animals and things for the story. Nobody here is a portrait: figures have no faces. ----
INDIGO, CREAM, SKIN, RED, GREEN, HAY = '#26407f', '#f3ead8', '#6b432c', '#a8402c', '#2c6b4a', '#d2b167'
def robe(m, x, y, h=1.0, col=WHITE, head='turban', lean=0, trim=GOLD):
    """A standing figure in a wide gown."""
    m.ring(x, y, [(.34 * h, 0), (.33 * h, .12 * h), (.27 * h, .7 * h), (.25 * h, 1.05 * h), (.3 * h, 1.28 * h), (.16 * h, 1.45 * h), (.07 * h, 1.5 * h)], col, 12, jitter=.03, wob=.06)
    for a in (-1, 1): m.limb((x + a * .24 * h, y, 1.32 * h), (x + a * .36 * h, y - .12 * h - lean, .86 * h), .11 * h, .15 * h, col, 7); m.blob(x + a * .37 * h, y - .15 * h - lean, .82 * h, .06 * h, SKIN, 1, 0, 1)
    m.ring(x, y - .2 * h, [(.06 * h, .95 * h), (.09 * h, 1.2 * h)], trim, 6); m.blob(x, y, 1.62 * h, .135 * h, SKIN, 1.1, 0, 2)
    if head == 'turban': m.ring(x, y, [(.15 * h, 1.63 * h), (.2 * h, 1.7 * h), (.18 * h, 1.8 * h), (.09 * h, 1.87 * h), (.01, 1.89 * h)], CREAM, 12); m.ring(x, y, [(.15 * h, 1.46 * h), (.15 * h, 1.56 * h)], CREAM, 10)
    elif head == 'cap': m.ring(x, y, [(.14 * h, 1.66 * h), (.145 * h, 1.84 * h), (.12 * h, 1.86 * h)], trim, 12)
    elif head == 'veil': m.ring(x, y + .02, [(.3 * h, 1.05 * h), (.26 * h, 1.3 * h), (.18 * h, 1.55 * h), (.17 * h, 1.72 * h), (.06 * h, 1.8 * h)], trim, 12)
def seated(m, x, y, col=WHITE, head='cap', slate=True, rot=0, k=1):
    old = m.at; m.at = old @ Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(k, 4); m.ring(0, 0, [(.42, 0), (.44, .1), (.3, .26), (.22, .5), (.24, .68), (.13, .82), (.06, .86)], col, 12, jitter=.03, wob=.08); m.blob(0, 0, .98, .13, SKIN, 1.1, 0, 2)
    m.ring(0, 0, [(.14, 1.02), (.145, 1.16), (.1, 1.18)] if head == 'cap' else [(.15, 1.0), (.2, 1.07), (.17, 1.17), (.02, 1.25)], RED if head == 'cap' else CREAM, 12)
    for a in (-1, 1): m.limb((a * .2, 0, .66), (a * .16, -.3, .42), .08, .07, col, 6)
    if slate: m.at = m.at @ Matrix.Translation((0, -.38, .36)) @ Matrix.Rotation(-.5, 4, 'X'); m.box(0, 0, 0, .34, .035, .42, '#8a5a33', bevel=.01); m.ring(0, 0, [(.05, .42), (.07, .5), (.02, .55)], '#8a5a33', 7); [m.box(0, -.022, .08 + i * .07, .24, .01, .018, '#2a1a10') for i in range(4)]
    m.at = old
def beast(m, kind, rider=False):
    """Horse, camel or cow, standing in a walking step and looking along -Y."""
    hide = {'horse': '#7a4a2a', 'camel': '#c79d66', 'cow': '#e9dfcf'}[kind]; L = {'horse': 1.0, 'camel': 1.45, 'cow': .78}[kind]; n = 9
    m.limb((0, .72, L + .06), (0, -.1, L + .02), .25, .31, hide, n); m.limb((0, -.1, L + .02), (0, -.72, L + .1), .31, .24, hide, n); m.blob(0, .72, L + .06, .27, hide, 1, .05); m.blob(0, -.7, L + .08, .26, hide, 1, .05)
    for a, b, sw in ((-1, .68, .18), (1, .68, -.14), (-1, -.62, -.2), (1, -.62, .16)): kn = (a * .15, b + sw * .5, L * .48); m.limb((a * .13, b, L), kn, .13, .075, hide, 7); m.limb(kn, (a * .15, b + sw, .05), .07, .05, hide, 7); m.ring(a * .15, b + sw, [(.07, 0), (.06, .1)], '#2c1c12', 7)
    if kind == 'horse':
        m.limb((0, -.74, L + .16), (0, -1.14, L + .68), .2, .12, hide, n); m.limb((0, -1.08, L + .72), (0, -1.5, L + .48), .135, .075, hide, n); [m.ring(a * .07, -1.06, [(.035, L + .78), (.005, L + .96)], hide, 5) for a in (-1, 1)]
        for i in range(7): t = i / 6; m.blob(0, -.72 - t * .36, L + .36 + t * .48, .085, '#2b1a12', 1.3, .2, 1)
        m.limb((0, .96, L + .18), (0, 1.16, L - .5), .07, .03, '#2b1a12', 6, .1)
        m.box(0, .02, L + .24, .62, .72, .1, RED, bevel=.03); m.box(0, .02, L + .31, .4, .5, .12, GOLD, bevel=.04); [m.box(a * .33, .02, L - .22, .03, .66, .5, RED) for a in (-1, 1)]; [m.box(a * .345, .02, L - .22, .02, .6, .05, GOLD) for a in (-1, 1)]; m.ring(0, -1.3, [(.118, L + .55), (.12, L + .6)], RED, 8)
    elif kind == 'camel':
        m.ring(0, .05, [(.34, L + .18), (.27, L + .42), (.12, L + .6), (.02, L + .66)], hide, 10); m.limb((0, -.74, L + .06), (0, -1.15, L + .02), .17, .13, hide, n); m.limb((0, -1.12, L), (0, -1.38, L + .68), .13, .09, hide, n); m.limb((0, -1.34, L + .7), (0, -1.72, L + .62), .11, .07, hide, n); [m.ring(a * .07, -1.34, [(.03, L + .76), (.005, L + .87)], hide, 5) for a in (-1, 1)]; m.limb((0, .94, L + .1), (0, 1.04, L - .45), .04, .02, hide, 5)
        for a in (-1, 1): m.box(a * .38, .05, L - .22, .2, .7, .5, '#8b5a34', bevel=.07); m.box(a * .485, .05, L - .1, .02, .5, .1, RED)
    else:
        m.limb((0, -.74, L + .12), (0, -1.08, L + .26), .18, .13, hide, n); m.limb((0, -1.04, L + .3), (0, -1.34, L + .12), .13, .09, hide, n); m.blob(0, -.52, L + .38, .17, hide, .9, .05); m.limb((0, .94, L + .16), (0, 1.02, L - .5), .035, .025, hide, 5)
        for a in (-1, 1): m.limb((a * .09, -1.06, L + .38), (a * .42, -1.1, L + .66), .045, .032, '#4a3a2c', 6); m.limb((a * .42, -1.1, L + .66), (a * .3, -1.16, L + 1.02), .032, .008, '#4a3a2c', 6); m.limb((a * .1, -1.03, L + .28), (a * .28, -1.0, L + .2), .05, .02, hide, 5)
        for x, y, z, r in ((.2, .3, L + .12, .15), (-.21, -.2, L + .06, .17), (.18, -.5, L, .12)): m.blob(x, y, z, r, '#7a4a2f', 1, .1, 1)
    if rider:
        z = L + .36; m.ring(0, .02, [(.33, z - .1), (.3, z + .1), (.22, z + .4), (.25, z + .62), (.13, z + .78), (.06, z + .82)], INDIGO, 12, jitter=.03, wob=.06); m.blob(0, .02, z + .94, .13, SKIN, 1.1, 0, 2); m.ring(0, .02, [(.15, z + .95), (.2, z + 1.02), (.18, z + 1.12), (.02, z + 1.2)], CREAM, 12); m.ring(0, .02, [(.145, z + .78), (.15, z + .88)], CREAM, 10)
        for a in (-1, 1): m.limb((a * .22, .02, z + .62), (a * .13, -.42, z + .22), .09, .07, INDIGO, 7); m.limb((a * .2, -.02, z + .05), (a * .36, -.16, z - .52), .12, .07, CREAM, 7); m.blob(a * .37, -.22, z - .58, .07, '#6b3a1e', .7, 0, 1)
        m.limb((0, -.45, z + .2), (0, -1.28, L + .6), .012, .012, '#2b1a12', 4)
def canoe(m):
    """A dug-out boat as used on the lakes of the north."""
    pts = [(-1.9, .04, .42), (-1.5, .3, .26), (-.8, .42, .2), (0, .45, .18), (.8, .42, .2), (1.5, .3, .26), (1.9, .04, .42)]; rows = []
    for y, w, lo in pts: rows.append([m.b.verts.new(m.at @ Vector(p)) for p in ((-w, y, .46 if abs(y) < 1.6 else .56), (-w * .75, y, lo), (0, y, lo - .12), (w * .75, y, lo), (w, y, .46 if abs(y) < 1.6 else .56), (w * .86, y, .46 if abs(y) < 1.6 else .56), (0, y, lo + .04), (-w * .86, y, .46 if abs(y) < 1.6 else .56))])
    for i in range(len(rows) - 1): m.paint([m.b.faces.new((rows[i][j], rows[i][(j + 1) % 8], rows[i + 1][(j + 1) % 8], rows[i + 1][j])) for j in range(8)], '#5b3820', 0, .1)
    for y in (-.9, .2): m.box(0, y, .36, .72, .14, .04, '#8a5a33')
def figures():
    m = M(); robe(m, 0, 0, 1, CREAM); done('man', m, .5); m = M(); robe(m, 0, 0, .98, INDIGO, 'cap', trim=RED); done('man2', m, .5); m = M(); robe(m, 0, 0, .94, GREEN, 'veil', trim='#c77b2c'); m.ring(0, 0, [(.1, 1.72), (.24, 1.82), (.27, 1.95), (.25, 1.96), (.2, 1.86)], HAY, 12); done('woman', m, .5)
    m = M(); robe(m, 0, 0, .68, '#d9e0ea', 'cap', trim=RED); done('child', m, .5); m = M(); seated(m, 0, 0); done('pupil', m, .5); m = M(); seated(m, 0, 0, INDIGO, 'turban', False, k=1.2); m.box(0, .1, 0, 1.5, 1.2, .03, RED); m.box(0, .1, .005, 1.3, 1.0, .03, '#d8a24a'); done('teacher', m, .5)
    for k in ('horse', 'camel', 'cow'): m = M(); beast(m, k); done(k, m, .55)
    m = M(); beast(m, 'horse', True); done('rider', m, .5)
    m = M(); canoe(m); done('canoe', m, .5)
    m = M(); canoe(m); m.at = Matrix.Translation((0, 1.0, .22)); robe(m, 0, 0, .9, CREAM, 'cap', trim=INDIGO); m.at = Matrix(); m.limb((.33, .86, 2.5), (.42, .5, -.1), .025, .025, '#8a5a33', 5); m.at = Matrix.Translation((0, -.75, .22)); seated(m, 0, 0, '#a7552e', 'cap', False); m.at = Matrix(); m.limb((.16, -1.05, .66), (.1, -2.7, 1.55), .022, .008, HAY, 5); m.limb((.1, -2.7, 1.55), (.1, -2.75, .05), .005, .005, WHITE, 3); [m.blob(.02 + i * .1, .2, .38, .06, '#aebcc8', .6, .2, 1) for i in range(3)]; done('boat', m, .5)
    m = M(); robe(m, 0, 0, .95, '#a7552e', 'cap', lean=.1, trim=CREAM); m.limb((.36, -.26, .82), (.3, -2.2, 2.1), .025, .008, HAY, 5); m.limb((.3, -2.2, 2.1), (.3, -2.5, 0), .005, .005, WHITE, 3); m.ring(-.55, .1, [(.16, 0), (.22, .18), (.19, .3)], HAY, 10); done('fisher', m, .5)
def things():
    m = M(); m.box(0, 0, 0, 7.4, 10, .12, '#12183d', bevel=.04); m.box(.06, 0, .12, 7.1, 9.6, .8, '#efe3c8', bevel=.03, jitter=.02); [m.box(.06, 0, .18 + i * .12, 7.14, 9.64, .02, '#cdbb94', jitter=.02) for i in range(6)]; m.ring(-3.72, 0, [(.01, 0)], GOLD, 3); m.box(-3.68, 0, 0, .3, 10, 1.04, '#12183d', bevel=.08); done('book', m, .4)
    m = M(); m.box(3.7, 0, 0, 7.4, 10, .12, '#12183d', bevel=.04, cuts=3); [m.box(3.7, y, .1, 6.6, .07, .04, GOLD) for y in (-4.55, 4.55)]; [m.box(x, 0, .1, .07, 9.1, .04, GOLD) for x in (.42, 6.98)]; old = m.at; m.at = Matrix.Translation((3.7, .8, .14)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'); knot(m, 0, 0, 0, 1.5, col=GOLD); m.at = old; [m.box(3.7, -2.5 - i * .5, .11, 3.6 - i * 1.1, .14, .03, GOLD) for i in range(2)]; done('cover', m, .3)
    m = M(); [m.box(x, 0, 0, .62, .7, 4.3, MUD, bevel=.1, taper=.94, cuts=2) for x in (-1.75, 1.75)]; m.box(0, 0, 3.55, 4.2, .74, 1.0, MUDL, bevel=.12, cuts=2); zigzag(m, 0, -.42, 4.0, 3.2, 15, .2); [knot(m, x, -.4, 2.3, .24) for x in (-1.75, 1.75)]; [m.horn(x, 0, 4.5, .9 if x else 1.2, .17, WHITE) for x in (-1.75, 0, 1.75)]; [m.box(x, -.42, 2.85, .14, .14, .3, LAMP, .95) for x in (-1.5, 1.5)]; done('doorway', m, .6)
    m = M(); m.box(.7, 0, 0, 1.4, .12, 3.5, WOOD, jitter=.1); [m.box(.18 + i * .26, -.07, .03, .22, .03, 3.44, '#6b4022', jitter=.12) for i in range(5)]; [m.box(.7, -.1, .4 + i * .85, 1.34, .04, .11, GOLD) for i in range(4)]; [m.blob(.16 + i * .27, -.14, .455 + j * .85, .04, GOLD, 1, 0, 1) for i in range(5) for j in range(4)]; m.ring(1.2, -.18, [(.1, 1.6), (.1, 1.66)], GOLD, 10); done('leaf', m, .5)
    m = M(); [m.limb((math.cos(a) * .5, math.sin(a) * .5, .06), (math.cos(a + 2.6) * .2, math.sin(a + 2.6) * .2, .26), .06, .05, '#3a2417', 6) for a in (0, 1.25, 2.5, 3.75, 5)]; [m.ring(math.cos(i * 2.1) * .1, math.sin(i * 2.1) * .1, [(.16, .12), (.2, .3), (.1, .62), (.01, .95 - i * .1)], ['#ffb347', '#ff8a3c', '#ffd98a'][i], 7, glow=1, wob=.2) for i in range(3)]; done('fire', m, .2)
    m = M(); rnd = random.Random(3)
    for i in range(22): a = rnd.random() * math.tau; r = rnd.random() * .5; h = .7 + rnd.random() * .7; m.limb((math.cos(a) * r, math.sin(a) * r, 0), (math.cos(a) * r * 1.5, math.sin(a) * r * 1.5, h), .022, .008, LEAF if i % 2 else HAY, 4)
    done('reeds', m, .5)
    m = M()
    for i in range(3):
        for j in range(4): x, y = -1.2 + i * 1.2, -1.35 + j * .9; m.limb((x, y, 0), (x + .04, y, 1.5), .035, .02, LEAF2, 5); [m.limb((x, y, .5 + k * .28), (x + math.cos(k * 2.3 + i) * .46, y + math.sin(k * 2.3 + i) * .46, .62 + k * .25), .035, .006, LEAF, 4, .16) for k in range(4)]; m.ring(x + .04, y, [(.05, 1.45), (.07, 1.7), (.02, 1.95)], '#b8742f', 6)
    done('crop', m, .5)
    m = M(); m.box(0, 0, 0, 15, 1.7, 1.5, '#a39784', bevel=.2, taper=.94, cuts=5); m.box(0, 0, 1.45, 14.3, 1.1, .16, CONC)
    for i in range(15): m.box(-6.9 + i * .985, -.5, 1.58, .06, .06, .36, STEEL); m.box(-6.9 + i * .985, .5, 1.58, .06, .06, .36, STEEL)
    for y in (-.5, .5): m.box(0, y, 1.9, 13.9, .05, .05, STEEL)
    for i in range(4): m.box(-1.35 + i * .9, -.1, 0, .18, 2.3, 1.85, CONC, bevel=.04)
    for i in range(3): m.box(-.9 + i * .9, .45, .2, .7, .1, 1.1, '#54687a'); m.box(-.9 + i * .9, .98, .02, .66, .3, .9, '#cfe4ee', .12, taper=.8)
    done('dam', m, .5)
    m = M(); m.ring(0, 0, [(9, 0, '#7c6a45'), (7.6, 1.2, '#86714a'), (5.6, 2.9, '#927a52'), (3.2, 4.4, '#8a734d'), (1.2, 5.0, '#a08a60'), (.01, 5.2, '#a08a60')], '#8a734d', 18, wob=.5, smooth=False, jitter=.1); [m.blob(math.cos(i * 1.9) * (4 + i % 3), math.sin(i * 1.9) * (4 + i % 3), 2.4 - (i % 3) * .5, .6 + .2 * (i % 2), '#8f8474', .8, .4, 1) for i in range(9)]; done('hill', m, .5)
figures(); things()
TOWN = ('boat', 'rider', 'fisher', 'dam', 'reeds', 'cow'); STORY = ('man', 'man2', 'woman', 'child', 'pupil', 'teacher', 'horse', 'camel', 'canoe', 'book', 'cover', 'doorway', 'leaf', 'fire', 'crop', 'hill')
for i, o in enumerate(bpy.data.objects): o.location = (0, 0, 0)
def pack(path, pick):
    """One small file for the web: a line of JSON saying where each model is, then corners of 14 bytes (place, direction, paint)."""
    import struct, json, gzip
    head, blob = {}, bytearray()
    for o in bpy.data.objects:
        if not pick(o.name): continue
        me = o.data; me.calc_normals_split(); me.calc_loop_triangles(); col = me.color_attributes['Col'].data; k = 32000 / max(abs(c) for v in me.vertices for c in v.co); seen, verts, idx = {}, bytearray(), []
        for tri in me.loop_triangles:
            for l in tri.loops:
                p, n, c = me.vertices[me.loops[l].vertex_index].co, me.loops[l].normal, col[l].color_srgb
                b = struct.pack('<3h4b4B', round(p.x * k), round(p.z * k), round(-p.y * k), round(n.x * 127), round(n.z * 127), round(-n.y * 127), 0, *(max(0, min(255, round(x * 255))) for x in c))
                if b not in seen: seen[b] = len(seen); verts += b
                idx.append(seen[b])
        head[o.name] = [len(blob), len(seen), len(idx), 1 / k]; blob += verts + b'\0' * (-len(verts) % 4) + struct.pack(f'<{len(idx)}H', *idx); blob += b'\0' * (-len(blob) % 4)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + bytes(blob), 9, mtime=0)); print('packed', len(blob) // 1024, 'KB')
pack(OUT, lambda n: n not in STORY)
pack(OUT.replace('town', 'story'), lambda n: n in STORY)
if BLEND:
    x = 0
    for o in bpy.data.objects: o.location.x = x + o.dimensions.x / 2; x += o.dimensions.x + 1.5
    bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
