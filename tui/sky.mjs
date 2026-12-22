import { text, truncate } from 'tui'
import { skyDegrees } from '../core/index.mjs'

const clamp = (x, low, high) => Math.min(high, Math.max(low, x))
const blend = (a, b, fraction) => '#' + a.map((v, i) =>
  Math.round(v + (b[i] - v) * clamp(fraction, 0, 1)).toString(16).padStart(2, '0')).join('')

// Sample the same stars at every exposure, including some outside the frame.
let seed = 1291
function random() {
  seed = seed * 16807 % 2147483647
  return seed / 2147483647
}
const stars = Array.from({ length: 270 }, () => [random() * 1.42 - .21, random() * 1.34 - .2, random()])
const dots = [1, 8, 2, 16, 4, 32, 64, 128]
const starlight = ['', '#52779e', '#81afd0', '#b2e2fc', '#ffe6ca']

function trails(width, height, cx, cy, degrees) {
  const mask = new Uint8Array(width * height)
  const light = new Uint8Array(mask.length)
  const sweep = degrees * Math.PI / 180
  // Braille gives 2 × 4 dots per cell. Rotate in dots to keep the arcs circular.
  const count = Math.min(stars.length, Math.round(Math.sqrt(mask.length) * 3.3))
  for (let i = 0; i < count; i++) {
    const [u, v, magnitude] = stars[i]
    const dx = 2 * (u * width - cx)
    const dy = 4 * (v * height - cy)
    const samples = Math.max(1, Math.ceil(sweep * Math.hypot(dx, dy) * 1.5))
    const brightness = magnitude > .93 ? 4 : magnitude > .71 ? 3 : magnitude > .39 ? 2 : 1
    for (let j = 0; j <= samples; j++) {
      const a = j * sweep / samples
      const cos = Math.cos(a), sin = Math.sin(a)
      const x = Math.floor(2 * cx + dx * cos - dy * sin)
      const y = Math.floor(4 * cy + dx * sin + dy * cos)
      if (x < 0 || y < 0 || x >= width * 2 || y >= height * 4) continue
      const k = (y >> 2) * width + (x >> 1)
      mask[k] |= dots[2 * (y & 3) + (x & 1)]
      light[k] = Math.max(light[k], j < samples * .17 ? Math.max(1, brightness - 1) : brightness)
    }
  }
  return { mask, light }
}

function dusk(t) {
  if (t < .38) return blend([4, 10, 28], [20, 48, 90], t / .38)
  if (t < .58) return blend([20, 48, 90], [85, 86, 140], (t - .38) / .2)
  return blend([85, 86, 140], [255, 159, 115], (t - .58) / .17)
}

function noise(x, y) {
  const n = Math.sin(x * 213.74 + y * 71.92) * 3289
  return n - Math.floor(n)
}

// Two landscape samples per cell, one for each half of the block glyph.
function terrain(x, y, width, height) {
  const t = x / width, z = y / height
  const shore = Math.floor(height * .81)
  const cabin = Math.abs(Math.floor(width * .26) - x)
  if (y >= shore) {
    const depth = (y - shore) / (height - shore)
    if (cabin < 1 + depth * 3 && noise(x, y) > .5) {
      return blend([229, 154, 87], [32, 50, 78], depth)
    }
    const ripple = .55 + .45 * noise(Math.floor(x / 3), y)
    const reflection = .25 + .75 * Math.sin(Math.PI * t) ** 4
    return blend([9, 19, 39], [105, 125, 162], reflection * (1 - depth) * ripple)
  }
  if (height > 24 && cabin <= 2) {
    if (y === shore - 3 && cabin < 2) return '#361e2b'
    if (y >= shore - 2) return cabin === 1 && y === shore - 2 ? '#ffbe6b' : '#221e2c'
  }
  const roughness = noise(x, 7)
  const side = Math.abs(2 * t - 1)
  const front = .795 - .19 * side ** 1.7 - .042 * Math.sin(t * 15 + .6) ** 2 - .05 * roughness
  if (z >= front) return '#09152b'
  const ridge = .72 - .11 * side + .055 * Math.sin(t * 14) + .04 * Math.sin(t * 39) - .022 * roughness
  if (z >= ridge) return z - ridge < .026 && z < .62 ? '#8f96af' : '#293353'
  return null
}

function landscape(frame, { left, top, width, height }, pole, degrees) {
  const cx = pole.x * width, cy = pole.y * height
  const { mask, light } = trails(width, height, cx, cy, degrees)
  for (let y = 0; y < height; y++) {
    const bg = dusk(y / height)
    for (let x = 0; x < width; x++) {
      const k = y * width + x
      const upper = terrain(x, 2 * y, width, 2 * height)
      const lower = terrain(x, 2 * y + 1, width, 2 * height)
      if (x === Math.floor(cx) && y === Math.floor(cy)) {
        text(frame, left + x, top + y, '✦', { fg: '#ffcf84', bg, bold: true })
      } else if (upper || lower) {
        text(frame, left + x, top + y, '▀', { fg: upper || bg, bg: lower || bg })
      } else {
        const glyph = mask[k] ? String.fromCharCode(0x2800 + mask[k]) : ' '
        text(frame, left + x, top + y, glyph, { fg: starlight[light[k]] || bg, bg })
      }
    }
  }
}

export function skyViewer(initial, quit) {
  const center = { x: .55, y: .35 }
  let pole = center, minutes = initial, bounds, dragging
  function move(x, y) {
    pole = { x: clamp(x, .07, .93), y: clamp(y, .08, .47) }
  }

  function view(frame) {
    const { columns, rows } = frame.rect
    if (columns < 32 || rows < 15) {
      bounds = dragging = null
      text(frame, 0, 0, truncate('Enlarge window · q exits', columns), frame.theme.muted)
      return
    }
    const width = Math.min(122, columns - 4)
    const height = Math.min(rows - 9, Math.round(width * .54))
    const left = Math.floor((columns - width) / 2)
    const top = Math.floor((rows - height - 9) / 2) + 2
    bounds = { width, height, left, top }
    const degrees = skyDegrees(minutes)
    landscape(frame, bounds, pole, degrees)

    const write = (x, y, line, fg = '#a0b2cb', bold = false) => text(frame, x, y, line, { fg, bold })
    const question = 'Why do star trails curve?'
    if (width >= 42) write(left, top - 2, '✦  AFTERLIGHT', '#ffc880', true)
    write(left + (width >= 42 ? width - question.length : 0), top - 2, question, '#dce8ff', true)
    const row = top + height + 1
    const angle = degrees.toFixed(1) + '°' + (width >= 36 ? ' rotation' : '')
    write(left, row, 'Exposure   ' + minutes + ' min', '#ffe1aa', true)
    write(left + width - angle.length, row, angle, '#a7dfff')
    const pos = Math.round((width - 1) * (minutes - 1) / 359)
    write(left, row + 1, '━'.repeat(pos) + '●', '#ffbd79')
    write(left + pos + 1, row + 1, '─'.repeat(width - 1 - pos), '#475576')
    write(left, row + 2, '1 min')
    write(left + width - 3, row + 2, '6 h')
    write(left, row + 4, width >= 46 ? '← →  exposure     WASD or drag  move pole' : '← →  time    WASD  pole', '#d0dcf1')
    write(left, row + 5, width >= 46 ? 'Shift + ← →  1 min     r  reset     Esc  exit' : 'r  reset     Esc  exit')
  }

  function keys(key) {
    const letter = key.text?.toLowerCase()
    if (key.name === 'escape' || letter === 'q') quit()
    else if (letter === 'r') {
      minutes = initial
      pole = center
      dragging = null
    } else if (key.name === 'home') minutes = 1
    else if (key.name === 'end') minutes = 360
    else if (key.name === 'left' || key.name === 'right') {
      minutes = clamp(minutes + (key.name === 'left' ? -1 : 1) * (key.shift ? 1 : 15), 1, 360)
    } else if (letter === 'a' || letter === 'd') move(pole.x + (letter === 'a' ? -.05 : .05), pole.y)
    else if (letter === 'w' || letter === 's') move(pole.x, pole.y + (letter === 'w' ? -.08 : .08))
    else if (key.mouse && bounds) {
      const { action, button, x, y } = key.mouse
      const { left, top, width, height } = bounds
      const dx = x - left, dy = y - top
      if (action === 'release') {
        dragging = null
        return true
      }
      if (button !== 'left' || !['press', 'drag'].includes(action)) return false
      if (action === 'press') {
        dragging = null
        if (dx < 0 || dx >= width) return false
        if (dy >= height + 1 && dy <= height + 3) dragging = 'track'
        if (dy >= 0 && dy < height) dragging = 'pole'
      }
      if (dragging === 'track') minutes = 1 + Math.round(359 * clamp(dx / (width - 1), 0, 1))
      else if (dragging === 'pole') move((dx + .5) / width, (dy + .5) / height)
      else return false
    } else return false
    return true
  }
  return { view, keys, mouse: true }
}
