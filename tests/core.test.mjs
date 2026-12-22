import test from 'node:test'
import assert from 'node:assert/strict'
import { blocksFor, summarize } from '../core/index.mjs'
import { sceneAnswer } from '../core/scene.mjs'
import { validator } from '../validate.mjs'
import pendulum from '../tui/pendulum.json' with { type: 'json' }

test('one tool payload yields equivalent text, HTML blocks and chart data', () => {
  for (const [input, reading] of [
    [pendulum, '1 m → 2.01 s'],
    [{scene:'sky', minutes:120}, '30.1°'],
    [{scene:'room', angle:28, distance:3}, '67%'],
    [{scene:'wildfire'}, '25 km/h'],
    [{scene:'wildfire', wind:60, dir:-90}, '90° left'],
    [{scene:'wildfire', wind:0, dir:0}, '0 km/h']
  ]) {
    const answer = sceneAnswer(input)
    const validate = validator()
    assert.deepEqual(answer.map(b => validate(JSON.stringify(b))), answer)
    assert.deepEqual(answer.slice(2), blocksFor(input))
    assert.ok(summarize(input).includes(reading))
  }
})

test('wildfire tool calls and streamed blocks share defaults and integer bounds', () => {
  const tool = args => blocksFor({ scene: 'wildfire', ...args })[0]
  const stream = args => validator({ embedded: true })(JSON.stringify({ type: 'wildfire', ...args }))
  for (const check of [tool, stream]) {
    const defaults = { type: 'wildfire', wind: 25, dir: 45 }
    assert.deepEqual(check({}), defaults)
    assert.deepEqual(check({ wind: 0 }), { ...defaults, wind: 0 })
    assert.deepEqual(check({ dir: 0 }), { ...defaults, dir: 0 })
    assert.deepEqual(check({ wind: 60, dir: 90 }), { type: 'wildfire', wind: 60, dir: 90 })
    for (const args of [
      { wind: -1 }, { wind: 61 }, { wind: 25.0000001 }, { wind: null }, { wind: '25' },
      { dir: -91 }, { dir: 91 }, { dir: 0.5 }, { dir: false }, { dir: '45' }, { minutes: 90 }
    ]) assert.throws(() => check(args), JSON.stringify(args))
  }
  const validate = validator({ embedded: true })
  validate('{"type":"wildfire"}')
  assert.throws(() => validate('{"type":"sky","minutes":90}'))
  assert.throws(() => validate('{"type":"wildfire"}'))
  assert.match(summarize({ scene: 'wildfire' }), /illustration cannot predict/)
})

test('MCP text and native controls reject decoded control characters', () => {
  for (const key of ['label','unit','result','resultUnit']) {
    for (const value of ['a\u001b[2J', 'a\n', 'b\u202e', JSON.stringify('\u009b')]) {
      assert.throws(() => summarize({...pendulum,[key]:value}))
    }
  }
  assert.match(summarize({...pendulum, formula:'-x', resultUnit:'$'}), /-\$1\.00/)
})

test('decimal ties use the same rounding as browser controls and allow one step', () => {
  const tie = { ...pendulum, min:0, max:1, step:0.05, value:0.15, formula:'x', digits:1 }
  assert.match(summarize(tie), /0\.15 m → 0\.2 s/)
  assert.doesNotThrow(() => blocksFor({ ...tie, min:0.2, max:0.3, value:0.2, step:0.1 }))
})
