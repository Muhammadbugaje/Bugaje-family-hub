"""Joins the modelled people, animals and boats into the small files the site loads.
Run:  python3 tools/blender/join.py FOLDER public/models
Each corner takes 18 bytes: place, direction, stuff, paint, kind of bone, weight, which joint and how shaded it is."""
import gzip, json, pickle, struct, sys, glob, os
src, out = sys.argv[1:3]; NAMES = 'man man2 woman bearer child pupil teacher horse cow camel rider canoe boat fisher'.split(); DAM = 'bank spill intake palm'.split()
def join(path, names, tail=''):
    head, blob = {}, bytearray()
    for n in names:
        q = pickle.load(open(f'{src}/{n}{tail}.pick', 'rb')); R, I = q['rows'], q['idx']; k = 32000 / max(abs(c) for r in R for c in r[:3]); at = len(blob); assert len(R) < 65536 and len(q['piv']) < 256
        for r in R: blob += struct.pack('<3h3bB3BBhBB', *(round(c * k) for c in r[:3]), *r[3:6], r[6], *r[7:10], r[10], r[11], r[12], r[13])
        blob += struct.pack(f'<{len(I)}H', *I); blob += b'\0' * (-len(blob) % 4); head[n] = [at, len(R), len(I), 1 / k, q['piv']]
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + bytes(blob), 9, mtime=0)); print(path, os.path.getsize(path) // 1024, 'KB', sum(v[2] // 3 for v in head.values()), 'faces')
join(f'{out}/people.mdl', NAMES); join(f'{out}/people-lite.mdl', NAMES, '.lite'); join(f'{out}/dam.mdl', DAM)
