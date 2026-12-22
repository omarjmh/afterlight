import { readFileSync, statSync } from 'node:fs'
import { validator } from './validate.mjs'
const read = path=>readFileSync(new URL(path,import.meta.url),'utf8')
const write = chunk=>process.stdout.write(chunk+'\n')
const gallery = process.argv[2]==='--gallery'
let scene
if(process.argv[2]==='--scene') {
  const { sceneAnswer } = await import('./core/scene.mjs')
  try {
    const file = process.argv[3]
    const info = statSync(file)
    if (!info.isFile() || info.size > 16384) throw Error()
    scene = sceneAnswer(JSON.parse(readFileSync(file, 'utf8')))
  } catch {
    console.error('Expected a valid scene file up to 16 KiB. Try node build.mjs --scene tui/pendulum.json')
    process.exit(1)
  }
}
const script = ['sky','room','wildfire','calc','runtime'].map(name=>read('./src/'+name+'.js').replace(/^export /gm, '')).join('\n')
const encode = data => JSON.stringify(data).replaceAll('<','\\u003c')
const brand = `<div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#183663"/><path fill="#ffdda6" d="M16 3 Q16 16 29 16 Q16 16 16 29 Q16 16 3 16 Q16 16 16 3"/></svg>Afterlight</div>`
const nav = `<nav><button id="prev" aria-label="Previous answer">←</button><select aria-label="Example answer" id="picker"></select><button id="next" aria-label="Next answer">→</button></nav>`
write(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Afterlight</title><style>${read('./src/style.css')}${read('./src/room.css')}${read('./src/wildfire.css')}</style></head>
<body><header>${brand}${gallery?nav:''}</header><main></main>
<script>${script}
const host = document.querySelector('main')
const accept = answer(host)</script>`)
if(gallery) {
  const data = Array.from({length:21},(_,i)=>{
    const validate=validator()
    return read('./examples/'+String(i+1).padStart(2,'0')+'.jsonl').trim().split('\n').map(validate)
  })
  write(`<footer><span id="count"></span><button id="replay">Replay stream</button><button id="save">Save answer ↓</button></footer>
  <script>const examples=${encode(data)};\n${read('./src/gallery.js')}</script>`)
} else if(scene) {
  for(const block of scene) write('<script>accept('+encode(block)+')</script>')
} else {
  const validate=validator()
  let pending='',count=0,failed=false
  function push(line) {
    if(!line.trim()) return
    try {
      const block=validate(line)
      write('<script>accept('+encode(block)+')</script>')
      count++
    } catch { failed=true }
  }
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) {
    const lines=(pending+chunk).split('\n')
    pending=lines.pop()
    lines.forEach(push)
    if(pending.length>4096){failed=true;break}
  }
  if(!failed) push(pending)
  if(count<2||failed) {
    console.error('Invalid or incomplete answer stream. Discard partial output.')
    write('<p role="status">This answer is incomplete.</p>')
    process.exitCode=1
  }
}
write('</body></html>')
