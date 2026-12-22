import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Reuse the pinned MCP build tool. Offline answers and the skill stay dependency-free.
const { buildSync } = createRequire(new URL('../mcp/package.json', import.meta.url))('esbuild')
const gallery = execFileSync(process.execPath, [fileURLToPath(new URL('../build.mjs', import.meta.url)), '--gallery'], { encoding: 'utf8' })
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const bundle = buildSync({
  tsconfigRaw: {}, // This browser bundle runs independently of the Pi Roam SDK.
  absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
  entryPoints: ['share.js'], bundle: true, format: 'iife', write: false,
  target: 'es2022', legalComments: 'none'
}).outputFiles[0].text
const page = gallery.replace('<main>', () => read('controls.html') + '<main>')
  .replace(/<\/body>(?=<\/html>\s*$)/, () => '<script>' + bundle + '</script></body>')
writeFileSync(new URL('../docs/index.html', import.meta.url), page)
