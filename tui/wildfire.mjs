import { text, truncate } from 'tui'

const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
const fract = n => n - Math.floor(n)
const hash = n => fract(Math.sin(173.7 * n) * 8329)
const coal = '#0c0915'
const palette = [
  '#291936', '#441933', '#66152d', '#8a1427', '#a91423', '#c3141e',
  '#d61b19', '#ff3111', '#ff5608', '#ff8104', '#ffab0c', '#ffd22c',
  '#ffe567', '#fff6af'
]

// Make the stepped outline of each pine in square pixels (two per cell).
function forest(width, height) {
  const mask = new Uint8Array(width * height)
  for (let x = 0; x < width; x++) {
    const edge = Math.abs(2 * x / width - 1)
    const ridge = height * (.96 - .095 * edge ** 2) - hash(x) * 1.5
    mask.fill(1, x * height + Math.floor(ridge), (x + 1) * height)
  }
  for (const [position, size] of [[.13, .85], [.31, .36], [.71, .43], [.87, .75]]) {
    const trunk = Math.round(position * (width - 1))
    const h = Math.round(height * size)
    for (let j = 0; j < h; j++) {
      const k = trunk * height + height - h + j
      mask[k] = 1
      const tier = j / Math.round(h * .245)
      if (tier >= 3) continue
      const spread = Math.round((tier * .043 + .138 * fract(tier)) * Math.min(h, width * .5))
      for (let i = 1; i <= spread; i++) {
        if (trunk - i >= 0) mask[k - i * height] = 1
        if (trunk + i < width) mask[k + i * height] = 1
      }
    }
  }
  return mask
}

function paint(frame, box, mask, time, wind, dir) {
  const { left, top, width, height } = box
  const speed = wind / 60
  const lean = Math.sin(dir * Math.PI / 180) * 1.5 * speed ** .8
  const monochrome = !!process.env.NO_COLOR
  const pixels = new Array(width * height)
  for (let y = 0; y < height; y++) {
    const rise = 1 - y / height
    const flow = rise * 9 - time * 5
    for (let x = 0; x < width; x++) {
      const k = x * height + y
      if (mask[k]) {
        pixels[k] = coal
        continue
      }
      // Follow the hot air back to its source, then wrinkle each column
      // with waves that travel up the flame at different scales.
      const u = (x / height - lean * rise) * 23
      const a = u + .65 * Math.sin(u * .42 + flow * .23)
        + 1.08 * Math.sin(flow + u * .6) + .42 * Math.sin(2.3 * flow - u)
      const flame = .62 * Math.sin(a) + .38 * Math.sin(a * 1.7 + .5 * flow)
        + .24 * Math.sin(a * 3.1 - flow + time) + .15 * Math.sin(u * 5 + flow * 4)
      const heat = 15.3 - rise * (19.2 + 1.2 * Math.abs(lean)) + (2.5 + 4.5 * rise) * flame
      pixels[k] = palette[clamp(Math.floor(heat), 0, palette.length - 1)]
    }
  }
  // Sparks rise on the same wind as the fire, cooling as they climb.
  for (let i = 1; i <= width; i++) {
    const age = fract(hash(i) + time * (.27 + .25 * hash(i + 4)))
    const rise = .3 + .7 * age
    const drift = height * (lean * rise + .035 * Math.sin(12 * age + i))
    const x = Math.floor(fract(hash(i + 7) + drift / width) * width)
    const k = x * height + Math.floor((1 - rise) * height)
    if (!mask[k]) pixels[k] = palette[Math.floor(13.9 - 5.5 * age)]
  }
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y += 2) {
      const k = x * height + y
      const fg = pixels[k], bg = pixels[k + 1]
      // Without colors, identical half-blocks would obscure the animation.
      const glyph = monochrome ? '  ··::░░▒▒▓▓███'[1 + Math.max(palette.indexOf(fg), palette.indexOf(bg))] : '▀'
      text(frame, x + left, top + y / 2, glyph, { fg, bg })
    }
  }
}

export function wildfireViewer(initial, quit) {
  let { wind, dir } = initial
  let time = 0, paused = false, box, mask, tracks, dragging

  function view(frame) {
    const { rows, columns } = frame.rect
    if (columns < 32 || rows < 15) {
      tracks = dragging = null
      text(frame, 0, 0, truncate('Enlarge window · q exits', columns), frame.theme.muted)
      return
    }
    const width = Math.min(120, columns - 2)
    const tall = rows >= 21
    const margin = tall ? 7 : 4
    const height = Math.min(rows - margin, Math.round(width * .42)) * 2
    const left = Math.floor((columns - width) / 2)
    const start = Math.floor((rows - height / 2 - margin) / 2)
    const top = start + (tall ? 2 : 1)
    if (box?.width !== width || box.height !== height) mask = forest(width, height)
    box = { width, height, left, top }
    if (!paused) time += frame.delta / 1000 * (.8 + wind / 90)
    paint(frame, box, mask, time, wind, dir)

    const write = (x, y, line, fg, bold = false) => text(frame, x, y, line, { fg, bold })
    const muted = '#a9a4bb', gold = '#ffd278', orange = '#ff8653'
    write(left, start, '✦  AFTERLIGHT', gold, true)
    write(left + width - 8, start, 'WILDFIRE', orange, true)
    const row = top + height / 2 + (tall ? 1 : 0)
    const length = Math.floor((width - 3) / 2)
    const right = left + width - length
    tracks = { left, right, length, row }
    function track(x, label, value, fraction, color) {
      write(x, row, label, '#ffe8cb', true)
      write(x + length - value.length, row, value, color, true)
      const pos = Math.round(fraction * (length - 1))
      write(x, row + 1, '━'.repeat(pos) + '●', color)
      write(x + pos + 1, row + 1, '─'.repeat(length - 1 - pos), '#534d6c')
    }
    track(left, length >= 18 ? '↑ ↓ Wind' : '↑ ↓', wind + ' km/h', wind / 60, gold)
    const arrow = ['←', '↖', '↑', '↗', '→'][Math.round(dir / 45) + 2]
    track(right, length >= 18 ? '← → Tilt' : '← →', arrow + ' ' + (dir > 0 ? '+' : '') + dir + '°', (dir + 90) / 180, orange)
    const footer = row + (tall ? 3 : 2)
    write(left, footer, paused ? 'Space play' : 'Space pause', muted)
    write(left + width - 17, footer, 'r reset    q exit', muted)
  }

  function keys(key) {
    const letter = key.text?.toLowerCase()
    if (key.name === 'escape' || letter === 'q') quit()
    else if (letter === 'r') {
      wind = initial.wind
      dir = initial.dir
      paused = false
      time = 0
      dragging = null
    } else if (key.base === 'space') paused = !paused
    else if (key.name === 'home') wind = 0
    else if (key.name === 'end') wind = 60
    else if (key.name === 'up' || key.name === 'down') {
      wind = clamp(wind + (key.name === 'up' ? 1 : -1) * (key.shift ? 1 : 5), 0, 60)
    } else if (key.name === 'left' || key.name === 'right') {
      dir = clamp(dir + (key.name === 'right' ? 1 : -1) * (key.shift ? 1 : 15), -90, 90)
    } else if (key.mouse && tracks) {
      const { action, button, x, y } = key.mouse
      const { left, right, length, row } = tracks
      if (action === 'release') {
        dragging = null
        return true
      }
      if (button !== 'left' || !['press', 'drag'].includes(action)) return false
      if (action === 'press') {
        dragging = null
        if (y < row || y > row + 1) return false
        if (x >= left && x < left + length) dragging = 'wind'
        if (x >= right && x < right + length) dragging = 'dir'
      }
      if (dragging === 'wind') wind = Math.round(60 * clamp((x - left) / (length - 1), 0, 1))
      else if (dragging === 'dir') dir = Math.round(180 * clamp((x - right) / (length - 1), 0, 1)) - 90
      else return false
    } else return false
    return true
  }
  return { view, keys, mouse: true, fps: 24 }
}
