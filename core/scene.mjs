import { blocksFor, summarize } from './index.mjs'

// Give a saved tool call the same framing as an offline answer. This text
// describes the starting state and leaves the current reading to the renderer.
export function sceneAnswer(input) {
  const blocks = blocksFor(input)
  const [first, result] = blocks
  let question, text
  if (first.type === 'range') {
    question = first.label + ' and ' + result.label.toLowerCase()
    text = 'Move the slider to follow the marked point on the curve.'
  } else if (first.type === 'sky') {
    question = 'Why do star trails curve?'
    text = 'As Earth turns, the stars appear to circle the celestial pole. Drag the pole or change the exposure to see the arcs change.'
  } else if (first.type === 'wildfire') {
    question = 'How does wind change a wildfire?'
    text = 'Turn the wind and change its speed. Watch how the flames lean and the embers travel. This illustration cannot predict a real fire.'
  } else {
    question = 'Will the sunlight reach the seat?'
    text = summarize(input)
  }
  return [{ type: 'question', text: question }, { type: 'text', text }, ...blocks]
}
