import { blocksFor } from './blocks.ts'
import { calc, format } from '../src/calc.js'
export { blocksFor, calc, format }
export { description, instructions } from './prompts.mjs'

// A flat schema keeps tool calls portable across providers. blocksFor checks
// the scene-specific requirements independently, including the whole range.
export const inputSchema = {
  type: 'object',
  properties: {
    scene: { type: 'string', enum: ['sky', 'room', 'wildfire', 'math'] },
    minutes: { type: 'integer', minimum: 1, maximum: 360 },
    angle: { type: 'integer', minimum: 4, maximum: 70 },
    distance: { type: 'number', minimum: 1, maximum: 4 },
    wind: { type: 'integer', minimum: 0, maximum: 60 },
    dir: { type: 'integer', minimum: -90, maximum: 90 },
    label: { type: 'string', minLength: 1, maxLength: 60 },
    unit: { type: 'string', maxLength: 24 },
    min: { type: 'number' }, max: { type: 'number' },
    step: { type: 'number', exclusiveMinimum: 0 }, value: { type: 'number' },
    result: { type: 'string', minLength: 1, maxLength: 60 },
    resultUnit: { type: 'string', maxLength: 24 },
    digits: { type: 'integer', minimum: 0, maximum: 3 },
    formula: { type: 'string', minLength: 1, maxLength: 200 }
  },
  required: ['scene'],
  additionalProperties: false
}

export function skyDegrees(minutes) { return minutes * 360 / 1436.07 }

export function summarize(input) {
  const [scene, result] = blocksFor(input)
  if (scene.type === 'sky') {
    const angle = skyDegrees(scene.minutes).toFixed(1)
    return `In ${scene.minutes} min the sky appears to turn ${angle}° around the celestial pole. Double the exposure to double the angle.`
  }
  if (scene.type === 'room') {
    const slope = Math.tan(scene.angle * Math.PI / 180)
    const lit = Math.max(0, Math.min(1, 1.95 / slope - scene.distance) - Math.max(0, 0.4 / slope - scene.distance))
    const pct = Math.round(lit * 100)
    const amount = pct === 0 && lit > 0 ? '<1' : pct === 100 && lit < 1 ? '>99' : pct
    return `At ${scene.angle}° and ${scene.distance} m, ${amount}% of the one-metre seat receives direct light. Assumes perpendicular sunlight, a clear window 0.85–2.4 m above the floor and a 0.45 m seat.`
  }
  if (scene.type === 'wildfire') {
    const direction = scene.dir === 0 ? 'straight up' :
      `${Math.abs(scene.dir)}° ${scene.dir < 0 ? 'left' : 'right'} of vertical`
    const motion = scene.wind === 0 ? 'At 0 km/h the flames rise upright.' :
      `Wind at ${scene.wind} km/h blows ${direction} and carries embers with it.`
    return `${motion} This illustration cannot predict a real fire.`
  }
  const points = [...new Set([scene.min, scene.value, scene.max])]
  return `${scene.label} → ${result.label}\n` + points.map(x =>
    format(x, scene.unit) + ' → ' + format(calc(result.expr, {x}), result.unit, result.digits)
  ).join('\n')
}
