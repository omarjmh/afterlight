import { createChart, Slider, text, truncate, widthOf } from 'tui'
import { blocksFor, calc, format, summarize } from '../core/index.mjs'
import { wildfireViewer } from './wildfire.mjs'
import { skyViewer } from './sky.mjs'

export function terminalScene(input) {
  if (input?.scene === 'wildfire') {
    const [{ wind, dir }] = blocksFor(input)
    return { type: 'wildfire', initial: { wind, dir }, summary: state => summarize({ scene: 'wildfire', ...state }) }
  }
  if (input?.scene !== 'sky') return mathScene(input)
  const [sky] = blocksFor(input)
  // The shared slider grid tolerates floating-point noise. Here we need whole minutes.
  if (!Number.isInteger(sky.minutes)) throw Error('Expected whole minutes')
  return { type: 'sky', initial: sky.minutes, summary: minutes => summarize({ scene: 'sky', minutes }) }
}

export function mathScene(input) {
  const [range, output] = blocksFor(input)
  if (range.type !== 'range' || output?.type !== 'value') throw Error('Expected a math scene')
  // Check the decoded fields. Some providers add a layer of JSON string quoting.
  for (const field of [range.label, range.unit, output.label, output.unit]) {
    if (/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(field)) throw Error('Invalid terminal text')
  }
  const { min, max, step, value } = range
  const y = x => calc(output.expr, { x })
  const inputAt = x => format(x, range.unit)
  const resultAt = x => format(y(x), output.unit, output.digits)
  const summary = x => range.label + ' ' + inputAt(x) + ' → ' + output.label + ' ' + resultAt(x)
  // Include every selectable value in the scale so the axes stay put when dragged.
  const curve = Array.from({ length: 129 }, (_, i) => y(min + (max - min) * i / 128))
  const start = Math.round(min * 1e6)
  const stride = Math.round(step * 1e6)
  const grid = Array.from({ length: Math.round((max - min) / step) + 1 },
    (_, i) => y((start + i * stride) / 1e6))
  const low = Math.min(0, ...curve, ...grid)
  const high = Math.max(0, ...curve, ...grid) || (low === 0 ? 1 : 0)
  if (!Number.isFinite(high - low)) throw Error('Unplottable scale')
  return { range, output, y, inputAt, resultAt, summary, curve, low, high, initial: value }
}

export function viewer(scene, quit) {
  if (scene.type === 'wildfire') return wildfireViewer(scene.initial, quit)
  if (scene.type === 'sky') return skyViewer(scene.initial, quit)
  const { range, output, y, inputAt, resultAt, curve, low, high, initial } = scene
  const { min, max, step } = range
  let value = initial
  const chart = createChart()
  const axis = v => String(v).length <= 8 ? String(v) : v.toPrecision(4)
  // createChart reserves the wider of the two ASCII labels, plus one axis cell.
  const gutter = Math.max(axis(low).length, axis(high).length) + 1

  function view(frame) {
    const { rows, columns } = frame.rect
    const { primary, muted, heading, warning } = frame.theme
    if (rows < 5 || columns < 26) {
      text(frame, 0, 0, truncate('Enlarge window · q exits', columns), muted)
      return
    }
    const wide = columns >= 56
    const tall = rows >= 14
    const width = Math.min(86, columns - (wide ? 6 : 2))
    const left = Math.floor((columns - width) / 2)
    const right = left + width
    const height = Math.min(rows, 25)
    const top = Math.floor((rows - height) / 2)
    const bottom = top + height - 1
    function line(row, title, number, color) {
      const amount = truncate(number, width - 5)
      const at = right - widthOf(amount)
      text(frame, left, row, truncate(title, at - left - 2), heading)
      text(frame, at, row, amount, color)
    }

    if (tall) text(frame, left, top, '✦  AFTERLIGHT', muted)
    const resultRow = top + (tall ? 2 : 0)
    const trackRow = bottom - (tall ? 3 : 2)
    line(resultRow, output.label, resultAt(value), warning)
    line(trackRow - 1, range.label, inputAt(value), primary)
    const graphY = resultRow + (tall ? 2 : 1)
    const graphRows = trackRow - graphY - (tall ? 2 : 1)
    const plot = graphRows > 1 && width > gutter + 8
    const x = left + (plot ? gutter : 0)
    const length = right - x
    if (plot) {
      chart.draw(frame, { x: left, y: graphY, columns: width, rows: graphRows },
        { min: low, max: high, format: axis, series: [{ values: curve, style: primary }] })
      const column = Math.round((value - min) / (max - min) * (length - 1))
      // A Braille cell is four pixels high.
      const row = Math.floor(Math.round((high - y(value)) / (high - low) * (graphRows * 4 - 1)) / 4)
      text(frame, x + column, graphY + row, '◆', warning)
    }
    Slider.Root(frame, {
      id: 'range', min, max, step, value, showValue: false,
      onValueChange: v => { value = v }
    }, root => Slider.Content(root, { x, y: trackRow, columns: length, rows: 1 }))
    if (String(min).length + String(max).length + 2 <= length) {
      text(frame, x, trackRow + 1, String(min), muted)
      text(frame, right - String(max).length, trackRow + 1, String(max), muted)
    }
    const help = wide ? '← → change   Home End jump   r reset   Esc exit' : '← → move   r reset   q exit'
    text(frame, left, bottom, width < 27 ? '← → move   q exit' : help, muted)
  }
  function keys(key) {
    if (key.name === 'escape' || key.text === 'q') quit()
    else if (key.text === 'r') value = initial
    else return false
    return true
  }
  return { view, keys, mouse: true }
}
