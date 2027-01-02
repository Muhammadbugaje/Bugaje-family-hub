"""Writes public/narration/heads.bin: the sound shapes of how every chapter begins, used to find which chapter an uploaded recording is.
Run after tools/narrate.py. Needs Playwright and the site's own src/lib/align.ts.   python3 tools/heads.py [chromium]"""
import base64, http.server, os, subprocess, sys, tempfile, threading
from functools import partial
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
with tempfile.TemporaryDirectory() as d:
    src = os.path.join(d, 'in.ts'); out = os.path.join(d, 'out.js'); open(src, 'w').write("import { headOf } from '%s/src/lib/align'\nimport { SR } from '%s/src/lib/sound'\nObject.assign(window, { headOf, SR })" % (ROOT, ROOT))
    subprocess.run(['npx', 'esbuild', src, '--bundle', '--format=iife', '--define:import.meta.env={"VITE_SUPABASE_URL":"https://example.co","VITE_SUPABASE_KEY":"x"}', '--outfile=' + out, '--log-level=error'], cwd=ROOT, check=True)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=os.path.join(ROOT, 'public'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as s:
        b = s.chromium.launch(**({'executable_path': sys.argv[1]} if len(sys.argv) > 1 else {})); p = b.new_page(); p.goto('http://127.0.0.1:%d/manifest.webmanifest' % srv.server_port); p.add_script_tag(path=out)
        x = p.evaluate("""async () => { const list = [], parts = []; for (const [l, v] of [['ha', 'garba'], ['en', 'alan']]) for (const c of Object.keys(await (await fetch('/narration/' + v + '/marks.json')).json())) { const a = (await new OfflineAudioContext(1, 1, SR).decodeAudioData((await (await fetch('/narration/' + v + '/' + c + '.mp3')).arrayBuffer()).slice(0, 200000))).getChannelData(0), h = Int8Array.from(await headOf(a), (y) => Math.round(Math.max(-1, Math.min(1, y)) * 127)); list.push([l, c, h.length]); parts.push(h) }
          const head = new TextEncoder().encode(JSON.stringify(list)), k = new Uint8Array(4); new DataView(k.buffer).setUint32(0, head.length); const u = new Uint8Array(await new Blob([k, head, ...parts]).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return [list.length, btoa(t)] }""")
        b.close()
    f = os.path.join(ROOT, 'public/narration/heads.bin'); open(f, 'wb').write(base64.b64decode(x[1])); print(x[0], 'chapters', os.path.getsize(f) // 1024, 'kB')
