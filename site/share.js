import { sceneAnswer } from '../core/scene.mjs'
import pendulum from '../tui/pendulum.json'
import wildfire from '../tui/wildfire.json'
import sky from '../tui/sky.json'

// The gallery owns selection, replay and offline export. Reuse one additional
// slot for incoming links so browsing never appends a history of custom data.
const slot = examples.length
const edit = document.querySelector('#edit')
const form = document.querySelector('#formula-form')
const field = document.querySelector('#formula')
const share = document.querySelector('#share')
const notice = document.querySelector('#notice')
let custom
function selected() {
  if (index === slot) return custom
  if (index === 16) return pendulum
  return null
}
function sync() {
  const spec = selected()
  field.value = spec?.formula || pendulum.formula
  share.hidden = !spec
  notice.textContent = ''
}
function display(spec) {
  if (spec?.scene !== 'math') throw Error()
  const blocks = sceneAnswer(spec)
  if (!custom) {
    titles.push('Shared formula')
    el('option', '', pick, titles[slot]).value = slot
  }
  custom = spec
  examples[slot] = blocks
  show(slot)
  sync()
}
function toggle(open) {
  edit.setAttribute('aria-expanded', String(open))
  form.hidden = !open
  if (open) field.focus()
}
function loadLink() {
  toggle(false)
  show(0)
  sync()
  const hash = location.hash
  try {
    if (hash === '#pendulum') display(pendulum)
    else if (hash === '#wildfire') show(20)
    else if (hash.startsWith('#spec=')) {
      if (hash.length > 8192) throw Error()
      const spec = JSON.parse(decodeURIComponent(hash.slice(6)))
      if (link(spec).length > 8100) throw Error() // Reserve space for a different slider value.
      display(spec)
    }
  } catch {
    notice.textContent = 'This formula link is invalid. Try a new formula.'
  }
}
function link(spec) {
  const hash = '#spec=' + encodeURIComponent(JSON.stringify(spec))
  if (hash.length > 8192) throw Error()
  return hash
}
edit.onclick = () => toggle(form.hidden)
form.onsubmit = event => {
  event.preventDefault()
  const formula = field.value.trim()
  const spec = formula === pendulum.formula ? pendulum : {
    scene: 'math', label: 'x', unit: '', min: 0.1, max: 10, step: 0.1, value: 1,
    result: 'f(x)', resultUnit: '', digits: 2, formula
  }
  try {
    display(spec)
    history.pushState(null, '', link(spec))
  } catch {
    notice.textContent = 'Check the expression. It must give finite results across the slider.'
  }
}
share.onclick = async () => {
  finish()
  const value = Number(host.querySelector('input[type=range]').value)
  const hash = link({ ...selected(), value })
  history.replaceState(null, '', hash)
  try {
    await navigator.clipboard.writeText(location.href)
    notice.textContent = 'Link copied with the current slider value.'
  } catch {
    notice.textContent = 'Copy the link from the address bar.'
  }
}
function browse() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  sync()
}
document.querySelector("#blaze").onclick = () => {
  if (location.hash === "#wildfire") loadLink()
  else location.hash = "wildfire"
}
pick.addEventListener('change', browse)
for (const id of ['prev', 'next']) document.getElementById(id).addEventListener('click', browse)
window.addEventListener('hashchange', loadLink)
examples[0] = sceneAnswer(sky)
examples[20] = sceneAnswer(wildfire)
examples[16] = sceneAnswer(pendulum)
loadLink()
