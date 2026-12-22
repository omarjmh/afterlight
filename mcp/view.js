// Bundled after the shared renderer by server.mjs. Register handlers before connecting.
import { App } from '@modelcontextprotocol/ext-apps'
import { blocksFor, calc, format } from '../core/index.mjs'

const app = new App({ name: 'Afterlight', version: '0.1.0' }, {})
const main = document.querySelector('main')
let displayed
function unavailable() {
  displayed = undefined
  main.textContent = 'This interaction is unavailable.'
}
function render(input) {
  try {
    const blocks = blocksFor(input)
    const key = JSON.stringify(blocks)
    if (key === displayed) return
    const root = document.createElement('div')
    root.className = 'afterlight'
    const append = answer(root)
    blocks.forEach(append)
    main.replaceChildren(root)
    displayed = key
  } catch {
    unavailable()
  }
}
app.addEventListener('toolinput', params => render(params.arguments))
app.addEventListener('toolresult', params => {
  if (params.isError) return unavailable()
  render(params.structuredContent?.input)
})
app.addEventListener('toolcancelled', unavailable)
app.connect().catch(unavailable)
