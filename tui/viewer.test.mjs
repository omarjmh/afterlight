import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createTestApp } from 'tui'
import { mathScene, viewer } from './viewer.mjs'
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
  for (const input of [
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
