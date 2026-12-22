import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const length = { label: 'Length', unit: 'm', min: 0.1, max: 4, step: 0.1, value: 1 }
const math = {
  scene: 'math', ...length, result: 'Period', resultUnit: 's', digits: 2,
  formula: '2*pi*sqrt(x/9.81)'
}

describe('packaged Roam plugin', () => {
  let temp, blocksFor
  const file = name => join(temp, 'plugin', name)
  const read = name => readFileSync(file(name), 'utf8')

  before(async () => {
    temp = mkdtempSync(join(tmpdir(), 'afterlight-roam-'))
    const build = fileURLToPath(new URL('../prepare-roam.mjs', import.meta.url))
    execFileSync(process.execPath, [build, 'plugin'], {
      cwd: temp, env: { HOME: temp }, stdio: ['ignore', 'ignore', 'inherit']
    })
    blocksFor = (await import(pathToFileURL(file('blocks.ts')))).blocksFor
  })
  after(() => { if (temp) rmSync(temp, { recursive: true, force: true }) })

  test('ships both facets, the shared validator and the complete renderer', async () => {
    assert.match(source('README.md'), /^# Afterlight\n/)
    const manifest = JSON.parse(source('plugin.json'))
    assert.equal(manifest.name, 'afterlight.answers')
    assert.ok(manifest.title && manifest.description)
    assert.equal(read('plugin.json'), source('plugin.json'))
    assert.equal(read('plugin.ts'), source('plugin.ts'))
    assert.equal(read('renderer.ts'), source('roam/renderer.ts'))
    for (const name of ['worker.ts', 'web.tsx']) {
      assert.match(source(name), /export default defineFacet/)
      assert.match(read(name), /export default defineFacet/)
      for (const [, path] of read(name).matchAll(/from "(\.[^"]+)"/g)) {
        assert.match(path, /^\.\/[^/]+$/)
        assert.ok(read(path))
      }
    }
    assert.equal(read('prompts.mjs'), source('core/prompts.mjs'))
    assert.equal(read('shared.js'), source('validate.mjs'))
    assert.equal(source('roam/visual.js'), read('visual.js'), 'rebuild Git plugin with python3 package.py')
    const pkg = JSON.parse(source('package.json'))
    assert.equal(pkg.chord, undefined)
    assert.deepEqual(pkg.peerDependencies, JSON.parse(read('package.json')).peerDependencies)
    const visual = await import(pathToFileURL(file('visual.js')))
    assert.equal(typeof visual.answer, 'function')
    assert.equal(typeof visual.restore, 'function')
    for (const name of ['sky', 'room', 'wildfire', 'calc', 'runtime']) {
      assert.ok(read('visual.js').includes(source('src/' + name + '.js').replace(/^export /gm, '')), name)
    }
    for (const path of ['src/style.css', 'src/room.css', 'src/wildfire.css', 'roam/inline.css']) {
      assert.ok(visual.styles.includes(source(path)), path)
    }
  })

  test('blocksFor applies scene defaults and preserves explicit values', () => {
    assert.deepEqual(blocksFor({ scene: 'sky' }), [{ type: 'sky', minutes: 90 }])
    assert.deepEqual(blocksFor({ scene: 'sky', minutes: 360 }), [{ type: 'sky', minutes: 360 }])
    assert.deepEqual(blocksFor({ scene: 'wildfire', wind: 25 }),
      [{ type: 'wildfire', wind: 25, dir: 45 }])
    assert.deepEqual(blocksFor({ scene: 'wildfire', wind: 0, dir: -90 }),
      [{ type: 'wildfire', wind: 0, dir: -90 }])
    assert.throws(() => blocksFor({ scene: 'room' }))
    assert.throws(() => blocksFor({ scene: 'room', distance: 3 }))
    assert.throws(() => blocksFor({ scene: 'room', angle: 28 }))
    assert.deepEqual(blocksFor({ scene: 'room', angle: 40, distance: 1.7 }),
      [{ type: 'room', angle: 40, distance: 1.7 }])
  })

  test('one extra JSON string layer is decoded before validation', () => {
    const args = { ...math, step: 0.05 }
    for (const key of ['label', 'unit', 'result', 'resultUnit', 'formula']) {
      args[key] = JSON.stringify(args[key])
    }
    assert.deepEqual(blocksFor(args), blocksFor({ ...math, step: 0.05 }))
    assert.throws(() => blocksFor({ ...args, formula: JSON.stringify('Math.sqrt(x)') }))
    assert.throws(() => blocksFor({ ...args, formula: JSON.stringify(args.formula) }))
  })

  test('blocksFor compiles flat pendulum arguments into a slider, result and matching plot', () => {
    const blocks = blocksFor(math)
    const expr = ['*', ['*', 2, Math.PI], ['sqrt', ['/', 'x', 9.81]]]
    assert.equal(blocks.length, 3)
    assert.deepEqual(blocks[0], { type: 'range', id: 'x', ...length })
    assert.deepEqual(blocks[1], { type: 'value', label: 'Period', unit: 's', digits: 2, expr })
    assert.deepEqual(blocks[2], { type: 'plot', label: 'Period (s)', x: 'x', expr })
  })

  test('formulas support parentheses, powers and unary minus', async () => {
    const { calc } = await import(pathToFileURL(file('calc.js')))
    const [, value] = blocksFor({ ...math, formula: '(-x + 5)^2 - 1' })
    assert.equal(calc(value.expr, { x: 2 }), 8)
  })

  test('blocksFor rejects invalid syntax, excessive nesting and nonfinite results', () => {
    for (const formula of [
      '', 'x + y', '2x', 'x(x+1)', 'sqrt(x', 'x +', 'Math.sqrt(x)', 'x; alert(1)',
      'sqrt(-1)', 'sqrt(x-0.5)', '1/(x-x)', 'sqrt('.repeat(16) + 'x' + ')'.repeat(16)
    ]) assert.throws(() => blocksFor({ ...math, formula }), JSON.stringify(formula))
  })

  test('checks decimal slider positions independently from the chart samples', () => {
    for (const value of [0.3, 0.4]) {
      const decimal = { ...math, min: 0.1, max: 1, step: 0.1, value }
      assert.throws(() => blocksFor({ ...decimal, formula: '1/(x-0.3)' }), /Non-finite/)
      assert.doesNotThrow(() => blocksFor({ ...decimal, formula: '1/(x+0.3)' }))
    }
    assert.throws(() => blocksFor({ ...math, min: 0, max: 1e-6, step: 1e-7, value: 0 }), /precision/)
  })

  test('blocksFor rejects malformed or mixed scenes without relying on the host schema', () => {
    for (const input of [
      null, [], { scene: 'unknown' }, { scene: 'sky', minutes: '90' },
      { scene: 'sky', minutes: 0 }, { scene: 'room', distance: 1.05 },
      { scene: 'wildfire', dir: 91 }, { scene: 'wildfire', angle: 60 }, { scene: 'sky', wind: 5 },
      { scene: 'room', minutes: 60 }, { scene: 'sky', blocks: '[]' },
      { scene: 'math', blocks: '[]' }, { ...math, minutes: 30 }, { ...math, formula: ['x'] },
      { ...math, step: 0 }, { ...math, value: 1.05 }, { ...math, digits: 4 }
    ]) assert.throws(() => blocksFor(input), JSON.stringify(input))
  })
})

test('Roam offers one card across consecutive completion rounds and resets on a new prompt', async () => {
  const { afterlightOffer } = await import('../roam/offer.ts')
  const api = 'openai-completions'
  const tool = {type:'function',function:{name:'afterlight'}}
  const other = {type:'function',function:{name:'other'}}
  const input = {role:'user', content:'Question'}
  const history = [input, {role:'assistant', tool_calls:[tool]}, {role:'tool', content:'Shown'}]
  const body = {tools:[tool,other], messages:history}
  assert.deepEqual(afterlightOffer(api,body), {payload:{...body,tools:[other]}})
  assert.equal(body.tools.length, 2)
  assert.equal(afterlightOffer(api,{...body,tools:[tool]}).payload.tool_choice, 'none')
  assert.equal(afterlightOffer(api,{...body,messages:[...history,input]}),undefined)
  assert.equal(afterlightOffer(api,{...body,tool_choice:'required'}),undefined)
  assert.equal(afterlightOffer(api,{...body,tools:[other]}),undefined)
  assert.equal(afterlightOffer('other-api',body),undefined)
  assert.equal(afterlightOffer(api,{...body,messages:[input,{role:'assistant',tool_calls:[other]}]}),undefined)
})
