"""The hill of the forefathers, and the island of the family tree. Blender 3.6.
Run:  Blender -b -P tools/blender/hill.py -- public/models/hill.mdl
Every step is a ring of weathered rock with trodden earth on top. Radii follow STEP and WIDE in src/three/kin.ts.
The file is packed the way models.py packs: 14 bytes a corner, with the soft shade baked into the paint."""
import bpy, bmesh, math, random, sys, struct, json, gzip
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
OUT = sys.argv[sys.argv.index('--') + 1]; STEP, WIDE = 1.75, 4.7
bpy.ops.wm.read_factory_settings(use_empty=True)
def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
def mix(a, b, k): k = max(0, min(1, k)); return tuple(x + (y - x) * k for x, y in zip(a, b))
def ss(a, b, x): k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k)
def n3(p, s, o=0): return noise.noise(Vector((p[0] * s + o, p[1] * s - o, p[2] * s + o * 2)))
def cell(p, s): d, _ = noise.voronoi(Vector(p) * s); return d[1] - d[0]
ROCK, ROCK2, PALE, EARTH, EARTH2, MOSS, SAND = map(rgb, ('#8d6247', '#5f4031', '#c29a73', '#b98a5c', '#96683f', '#5f7a38', '#cfae7e'))
DONE = {}
def finish(name, V, F, C, ao_from=()):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); N = [v.normal.copy() for v in me.vertices]; pts = [v.co.copy() for v in me.vertices]; tree = BVHTree.FromPolygons([tuple(p) for p in pts], F); R = random.Random(3); dirs = []
    while len(dirs) < 14:
        d = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))
        if .1 < d.length < 1: dirs.append(d.normalized())
    out = []
    for p, n, c in zip(pts, N, C):
        h = 0
        for d in dirs:
            if d.dot(n) < 0: d = -d
            q = tree.ray_cast(p + n * .05, d, 2.4)
            if q[0] is not None: h += 1 - q[3] / 2.4
        k = 1 - .78 * h / len(dirs); out.append(tuple(max(0, min(1, x * k)) for x in c))
    DONE[name] = (pts, N, F, out); print(name, len(pts), len(F), flush=True)
def step(name, r0, r1, h, seed, beach=False):
    """From the foot of the step above, over the level ground, over the worn lip and down the rock. z = 0 is where people stand."""
    n = max(72, int(r1 * 2 * math.pi / .3)); V, F, C = [], [], []
    top = max(3, int((r1 - r0) / .42)); prof = [(r0 + (r1 - r0 - .5) * i / top, 0, 0) for i in range(top + 1)]
    if beach: prof += [(r1 - .1, -.05, 0), (r1 + .5, -.16, 0), (r1 + 1.2, -.34, 0), (r1 + 2.0, -.56, 0), (r1 + 2.9, -.8, 0), (r1 + 4.2, -1.3, 0)]
    else: prof += [(r1 - .28, -.01, .1), (r1 - .1, -.07, .5), (r1, -.2, 1)] + [(r1 + .1 + .42 * (i / 9) ** 1.5, -.2 - (h + .35) * i / 9, 1) for i in range(1, 10)]
    for r, z, k in prof:
        for a in range(n):
            t = a / n * math.tau; c, s = math.cos(t), math.sin(t); p = (c * r, s * r, z); q = (p[0], p[1], z * 1.6)
            big = n3(q, .42, seed) * .5 + n3(q, 1.1, seed + 3) * .3; cr = cell((q[0], q[1], q[2] * .8 + seed), .95); ledge = math.sin((z + n3(q, .6, seed + 9) * .5) * 7.5) * .1
            d = k * (big * .85 + (cr - .25) * .62 + ledge) ; rr = r + d + (0 if k else (n3(p, .5, seed) * .9 * ss(r1 - 1.2, r1 + 1.5, r) if beach else 0)); zz = z + (1 - k) * (n3(p, .9, seed) * .05 + n3(p, 2.6, seed) * .018) * (1 if not beach or r < r1 else 1.6) + k * n3(q, 1.6, seed + 5) * .09
            V.append((c * rr, s * rr, zz)); tone = .5 + n3(p, .55, seed + 2) * .8 + n3(p, 2.1, seed) * .35
            if k < .3:
                col = mix(EARTH2, EARTH, tone); g = ss(.02, .3, n3(p, .38, seed + 20) + n3(p, 1.7, seed) * .35 - .03) * ss(r0 + .2, r0 + .9, r); col = mix(col, MOSS, g * .85); col = mix(col, SAND, ss(r1 - .2, r1 + .8, r) * .8) if beach else col
                if beach: col = mix(col, rgb('#5d4a35'), ss(-.34, -.75, z))
            else: band = .5 + .5 * math.sin((z + n3(q, .5, seed) * .8) * 5); col = mix(ROCK2, ROCK, .25 + cr * 1.5 + tone * .35); col = mix(col, PALE, band * .3 * tone + ss(-.35, 0, z) * .25); col = mix(col, MOSS, ss(.08, .4, n3(q, .8, seed + 31)) * ss(-1.2, -.1, z) * .5)
            C.append(col)
    for i in range(len(prof) - 1):
        for a in range(n): b = (a + 1) % n; F.append((i * n + a, (i + 1) * n + a, (i + 1) * n + b, i * n + b))
    if r0 < .01: pass
    finish(name, V, F, C)
def boulder(name, seed, sq=(1, 1, .72)):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=1); V, C = [], []
    for v in b.verts:
        p = v.co.normalized(); cr = cell(tuple(x + seed for x in p), 1.15); k = .78 + n3(p, .9, seed) * .42 + cr * .3 + n3(p, 3.2, seed) * .07; V.append((p.x * k * sq[0], p.y * k * sq[1], p.z * k * sq[2])); c = mix(ROCK2, ROCK, .2 + cr * 1.4 + n3(p, 1.3, seed) * .5); c = mix(c, PALE, ss(.2, .9, p.z) * .5); C.append(mix(c, MOSS, ss(.1, .5, n3(p, 1.5, seed + 4)) * ss(0, .6, p.z) * .55))
    F = [tuple(v.index for v in f.verts) for f in b.faces]; finish(name, V, F, C)
def range_(name, seed, w, d, h):
    """Far rock hills, like Doka hill: bare domes with gullies and scrub at their feet."""
    nx, ny = 92, 40; V, F, C = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / ny * 2 - 1; x, y = u * w, v * d; e = max(0, 1 - (u * u) ** 1.3) * max(0, 1 - v * v); q = (x, y, 0)
            dome = max(0, .45 + n3(q, .055, seed) * 1.3) + max(0, n3(q, .13, seed + 4)) * .8; z = h * e ** .75 * dome; z -= cell((x, y * .8, seed), .22) * .0 + (1 - min(1, cell((x, y, seed), .16) * 2.4)) * .5 * min(1, z); z += n3(q, .6, seed) * .28 * min(1, z); V.append((x, y, z - .4)); k = z / h
            c = mix(ROCK2, ROCK, .35 + n3(q, .3, seed) + cell((x, y, seed), .4) * .6); c = mix(c, PALE, ss(.3, .9, k) * .45); C.append(mix(c, MOSS, ss(.5, .05, k) * (.35 + ss(-.1, .3, n3(q, .5, seed + 7)) * .55)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    finish(name, V, F, C)
r = lambda d: d * WIDE + 2.9
for d in range(5): step(f'step{d}', 0.02 if d == 0 else r(d - 1) - .7, r(d), STEP, d * 7 + 2)
for d in range(2, 6): step(f'shore{d}', r(d - 1) - .7, r(d), .6, d * 11 + 5, True)
step('isle', .02, 3.4, .5, 91, True)
boulder('rock1', 3); boulder('rock2', 17, (1.3, .85, .6)); boulder('rock3', 41, (.8, .9, 1.1)); range_('range1', 5, 46, 15, 11); range_('range2', 23, 38, 13, 8)
head, blob = {}, bytearray()
for name, (P, N, F, C) in DONE.items():
    assert len(P) < 65536; k = 32000 / max(abs(c) for p in P for c in p); at = len(blob)
    for p, n, c in zip(P, N, C): blob += struct.pack('<3h4b4B', round(p.x * k), round(p.z * k), round(-p.y * k), round(n.x * 127), round(n.z * 127), round(-n.y * 127), 0, *(round(x * 255) for x in c), 255)
    blob += b'\0' * (-(len(blob) - at) % 4); I = [v for f in F for t in ((f,) if len(f) == 3 else ((f[0], f[1], f[2]), (f[0], f[2], f[3]))) for v in t]; blob += struct.pack(f'<{len(I)}H', *I); blob += b'\0' * (-len(blob) % 4); head[name] = [at, len(P), len(I), 1 / k]
h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); z = gzip.compress(struct.pack('<I', len(h)) + h + bytes(blob), 9, mtime=0); open(OUT, 'wb').write(z); print('packed', len(z) // 1024, 'KB', sum(v[2] // 3 for v in head.values()), 'faces')
