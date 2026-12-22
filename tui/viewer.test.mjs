import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createTestApp } from 'tui'
import { mathScene, terminalScene, viewer } from './viewer.mjs'
import sky from './sky.json' with { type: 'json' }
import pendulum from './pendulum.json' with { type: 'json' }

const create = (scene = pendulum, quit = () => {}) => createTestApp({
  columns: 72, rows: 20, ...viewer(mathScene(scene), quit)
})

test('keyboard, drag target, and resizing keep chart and result together', () => {
  const app = create()
  assert.ok(app.find('2.01 s'))
  app.press('right')
  assert.ok(app.find('1.1 m'))
  assert.ok(app.find('2.10 s'))
  app.resize(34, 10)
  assert.ok(app.find('2.10 s'))
  const { x, y } = app.find('━')
  app.click(x, y)
  assert.ok(app.find('0.63 s'))
  assert.equal(app.find('◆').x, app.find('●').x)
  // SGR mouse reports use one-based screen coordinates.
  app.input('\x1b[<0;' + (x + 1) + ';' + (y + 1) + 'M')
  app.input('\x1b[<32;' + (x + 7) + ';' + (y + 1) + 'M')
  app.input('\x1b[<0;' + (x + 7) + ';' + (y + 1) + 'm')
  assert.equal(app.find('●').x, x + 6)
  app.press('end')
  assert.ok(app.find('4.01 s'))
  assert.equal(app.find('◆').x, app.find('●').x)
  app.resize(20, 4)
  assert.ok(app.find('Enlarge'))
  app.resize(28, 5)
  assert.ok(app.find('4.01 s'))
  app.press('r')
  assert.ok(app.find('2.01 s'))
})

test('both exit keys work even at a small size', () => {
  let exits = 0
  const app = create(pendulum, () => exits++)
  app.press('q')
  app.resize(18, 3)
  app.press('escape')
  assert.equal(exits, 2)
})

test('handles negative, zero and currency outputs', () => {
  const app = create({ ...pendulum, formula: '-x', resultUnit: '$' })
  assert.ok(app.find('-$1.00'))
  assert.ok(app.find('◆'))
  assert.ok(create({ ...pendulum, formula: 'x-x' }).find('0.00 s'))
})

test('guard terminal text after unquoting, plus unsupported scenes', () => {
  for (const text of ['\x1b]52;bad', '\u009b', '\r', '\u202e', '\u2028']) {
    assert.throws(() => mathScene({ ...pendulum, unit: JSON.stringify(text) }))
  }
  assert.throws(() => mathScene({ scene: 'sky' }))
})

test('redirected CLI returns plain text and never echoes malformed input', t => {
  const dir = mkdtempSync(join(tmpdir(), 'afterlight-tui-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'scene.json')
  const run = data => {
    writeFileSync(file, data)
    const out = join(dir, 'out')
    const err = join(dir, 'err')
    const stdout = openSync(out, 'w')
    const stderr = openSync(err, 'w')
    try {
      const child = spawnSync(process.execPath, [join(import.meta.dirname, 'cli.mjs'), file], {
        cwd: dir, stdio: ['ignore', stdout, stderr], timeout: 5000
      })
      assert.ifError(child.error)
      return { status: child.status, stdout: readFileSync(out, 'utf8'), stderr: readFileSync(err, 'utf8') }
    } finally {
      closeSync(stdout)
      closeSync(stderr)
    }
  }
  const valid = run(JSON.stringify(pendulum))
  assert.equal(valid.status, 0)
  assert.equal(valid.stdout, 'Pendulum length 1 m → Period 2.01 s\n')
  const night = run(JSON.stringify(sky))
  assert.equal(night.status, 0)
  assert.match(night.stdout, /^In 90 min the sky appears to turn 22\.6° [^\n\x1b]+\n$/)
  for (const input of [
    JSON.stringify({ ...sky, minutes: 361 }), JSON.stringify({ ...sky, label: 'private' }),
    'private', ' '.repeat(17000) + JSON.stringify(pendulum),
    JSON.stringify({ ...pendulum, result: '\x1b[2Jprivate' })
  ]) {
    const invalid = run(input)
    assert.equal(invalid.status, 1)
    assert.equal(invalid.stdout, '')
    assert.doesNotMatch(invalid.stderr, /private|\x1b/)
  }
})

test('numbers at decimal ties match the browser and MCP message', () => {
  const tie = { ...pendulum, min:0, max:1, step:0.05, value:0.15, formula:'x', digits:1 }
  assert.ok(create(tie).find('0.2 s'))
})

const night = (minutes = sky.minutes, quit = () => {}) => createTestApp({
  columns: 55, rows: 24, ...viewer(terminalScene({ ...sky, minutes }), quit)
})

test('sky renders the requested exposure immediately and stays still', () => {
  assert.deepEqual(sky, { scene: 'sky', minutes: 90 })
  assert.equal(terminalScene({ scene: 'sky' }).initial, 90)
  for (const minutes of [0, 1.5, 90.0000001, '90', null, 361]) {
    assert.throws(() => terminalScene({ ...sky, minutes }))
  }
  assert.throws(() => terminalScene({ scene: 'room', angle: 14, distance: 2 }))
  let previous = 0
  for (const [minutes, degrees] of [[15, '3.8'], [90, '22.6'], [240, '60.2']]) {
    const app = night(minutes)
    assert.ok(app.find(minutes + ' min'))
    assert.ok(app.find(degrees + '° rotation'))
    assert.ok(app.find('WASD'))
    const start = app.screen()
    const stars = start.join('').match(/[\u2801-\u28ff]/g).length
    assert.ok(stars > previous)
    previous = stars
    assert.notEqual(app.cell(3, 2).bg, app.cell(3, 7).bg)
    app.advance(10000)
    assert.deepEqual(app.screen(), start)
  }
})

test('sky scrubs in both directions and preserves the initial state for reset', () => {
  const app = night(15)
  const start = app.screen()
  for (let i = 0; i < 5; i++) app.press('right')
  assert.deepEqual(app.screen(), night(90).screen())
  for (let i = 0; i < 10; i++) app.press('right')
  assert.deepEqual(app.screen(), night(240).screen())
  app.press('left')
  app.press('shift+right')
  assert.ok(app.find('226 min'))
  app.press('home')
  app.press('left')
  assert.ok(app.find('0.3°'))
  app.press('end')
  app.press('right')
  assert.ok(app.find('90.2°'))
  app.press('r')
  assert.deepEqual(app.screen(), start)
})

test('mouse drags stay on their target and keyboard pole movement leaves exposure fixed', () => {
  const app = night()
  const start = app.screen()
  const { x, y } = app.find('━')
  app.click(x, y)
  assert.ok(app.find('0.3°'))
  function pointer(code, x, y, release = false) {
    app.input('\x1b[<' + code + ';' + (x + 1) + ';' + (y + 1) + (release ? 'm' : 'M'))
  }
  pointer(0, x, y)
  pointer(32, 54, 3)
  pointer(0, 54, 3, true)
  assert.ok(app.find('90.2°'))
  app.press('r')
  assert.deepEqual(app.screen(), start)
  app.click(12, 5)
  assert.equal(app.cell(12, 5).text, '✦')
  pointer(0, 12, 5)
  pointer(32, 22, 6)
  pointer(0, 22, 6, true)
  assert.equal(app.cell(22, 6).text, '✦')
  app.press('w')
  app.press('a')
  assert.equal(app.cell(19, 5).text, '✦')
  app.press('s')
  app.press('d')
  assert.equal(app.cell(22, 6).text, '✦')
  assert.ok(app.find('90 min'))
  assert.notDeepEqual(app.screen(), start)
  app.press('r')
  assert.deepEqual(app.screen(), start)
})

test('sky supports resizing and exit in a tiny pane', () => {
  let exits = 0
  const app = night(240, () => exits++)
  app.resize(32, 15)
  assert.ok(app.find('240 min'))
  assert.ok(app.find('60.2°'))
  app.resize(24, 5)
  assert.ok(app.find('Enlarge'))
  app.press('escape')
  app.resize(150, 80)
  assert.ok(app.find('60.2° rotation'))
  app.press('q')
  assert.equal(exits, 2)
})
