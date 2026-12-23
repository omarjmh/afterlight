// Roam only bundles files inside a plugin repository. Package the same trusted
// renderer and validator as the offline viewer, with no dynamic script loading.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const dir = process.argv[2]
if (!dir) throw Error('Supply a new output folder')
const read = path => readFileSync(new URL(path, import.meta.url),'utf8')
mkdirSync(dir)
// The Git plugin lives at the repo root. Flatten just its local imports
// for the self-contained ZIP, where core and renderer files are siblings.
for (const name of ['plugin.json','plugin.ts','worker.ts','web.tsx']) {
  writeFileSync(join(dir,name),read('./'+name).replace(/from "\.\/(?:core|roam)\//g, 'from "./'))
}
for (const name of ['renderer.ts','offer.ts',
  'calc.d.ts','visual.d.ts','shared.d.ts','package.json','tsconfig.json','README.md']) {
  writeFileSync(join(dir,name),read('./roam/'+name))
}
writeFileSync(join(dir,'blocks.ts'),read('./core/blocks.ts')
  .replace('../src/calc.js','./calc.js').replace('../validate.mjs','./shared.js'))
writeFileSync(join(dir,'formula.ts'),read('./core/formula.ts'))
writeFileSync(join(dir,'prompts.mjs'),read('./core/prompts.mjs'))
writeFileSync(join(dir,'prompts.d.mts'),read('./core/prompts.d.mts'))
const css = read('./src/style.css')+read('./src/room.css')+read('./src/wildfire.css')+'\n'+read('./roam/inline.css')
const script = ['sky','room','wildfire','calc','runtime'].map(name=>read('./src/'+name+'.js').replace(/^export /gm, '')).join('\n')
writeFileSync(join(dir,'visual.js'),script+'\nexport {answer,restore}\nexport const styles='+JSON.stringify(css)+'\n')
writeFileSync(join(dir,'shared.js'),read('./validate.mjs'))
writeFileSync(join(dir,'calc.js'),read('./src/calc.js'))
