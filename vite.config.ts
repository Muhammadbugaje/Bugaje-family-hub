import { readdirSync, readFileSync } from 'node:fs'
import ts from 'typescript'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
/* Collects every pair of words the site shows, by reading its own source, so Settings can offer all of them for editing and none is forgotten. */
function words(): Plugin {
  const id = 'virtual:words'
  const collect = () => {
    const out = new Map<string, [string, string, string]>()
    for (const dir of ['site', 'app', 'ui', 'three']) for (const f of readdirSync(`src/${dir}`)) {
      if (!/\.tsx?$/.test(f) || /^(Settings|Editors)\./.test(f)) continue
      const s = ts.createSourceFile(f, readFileSync(`src/${dir}/${f}`, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX); const add = (a?: ts.Node, b?: ts.Node) => { if (a && b && ts.isStringLiteral(a) && ts.isStringLiteral(b) && a.text.trim() && !out.has(a.text)) out.set(a.text, [a.text, b.text, dir === 'site' ? 'site' : dir === 'app' ? 'home' : 'both']) }
      const walk = (n: ts.Node) => {
        if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 't') { add(n.arguments[0], n.arguments[1]); const [a, b] = n.arguments; if (a && b && ts.isConditionalExpression(a) && ts.isConditionalExpression(b)) { add(a.whenTrue, b.whenTrue); add(a.whenFalse, b.whenFalse) } }
        if (ts.isObjectLiteralExpression(n)) { const p = (k: string) => n.properties.find((x): x is ts.PropertyAssignment => ts.isPropertyAssignment(x) && x.name.getText() === k)?.initializer; add(p('en'), p('ha')) }
        ts.forEachChild(n, walk)
      }; walk(s)
    }
    return [...out.values()]
  }
  return { name: 'words', resolveId: (x) => (x === id ? '\0' + id : null), load: (x) => (x === '\0' + id ? `export default ${JSON.stringify(collect())}` : null) }
}
export default defineConfig({ plugins: [react(), words()], build: { target: 'es2022', chunkSizeWarningLimit: 900 } })
