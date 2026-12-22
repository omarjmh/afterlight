import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const adapter = fileURLToPath(new URL('../pi.mjs', import.meta.url))

// File descriptors also work in sandboxes that deny child-process sockets.
function invoke(file, args, options, input = '') {
  const dir = mkdtempSync(join(tmpdir(), 'ui-io-'))
  const stdio = []
  try {
    writeFileSync(join(dir, 'in'), input)
    for (const name of ['in', 'out', 'err']) {
      stdio.push(openSync(join(dir, name), name === 'in' ? 'r' : 'w'))
    }
    const result = spawnSync(file, args, { ...options, stdio, timeout: 10000 })
    if (result.error) throw result.error
    return {
      status: result.status,
      stdout: readFileSync(join(dir, 'out'), 'utf8'),
      stderr: readFileSync(join(dir, 'err'), 'utf8')
    }
  } finally {
    stdio.forEach(fd => closeSync(fd))
    rmSync(dir, { recursive: true, force: true })
  }
}
const run = input => invoke(process.execPath, [adapter], {}, input)
const jsonl = (...events) => events.map(e => JSON.stringify(e) + '\n').join('')
const start = { type: 'message_start', message: { role: 'assistant' } }
const update = (type, delta) => ({ type: 'message_update', assistantMessageEvent: { type, delta } })
const end = { type: 'message_end', message: { role: 'assistant', stopReason: 'stop' } }
const settled = { type: 'agent_settled', aborted: false }

test('forwards only assistant text once and preserves answer framing', () => {
  const result = run(jsonl(
    { type: 'message_start', message: { role: 'user', content: 'hidden' } },
    update('text_delta', 'hidden'), start,
    update('thinking_delta', 'hidden'), update('toolcall_delta', 'hidden'),
    update('text_delta', '{"title":"'), update('text_delta', 'Café"}\n{}\n'),
    { type: 'tool_execution_update', partialResult: { text: 'hidden' } },
    { type: 'message_update', assistantMessageEvent: { type: 'text_end', content: 'hidden' } },
    end, settled
  ))
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, '{"title":"Café"}\n{}\n')
  assert.equal(result.stderr, '')
})

test('fails closed on malformed, truncated, empty and failed runs without quoting input', () => {
  const partial = jsonl(start, update('text_delta', '{}\n'))
  for (const input of [
    'hidden\n', partial, jsonl(start, end, settled),
    partial + jsonl({ type: 'error', error: 'hidden' }, end, settled),
    partial + jsonl({ type: 'message_end', message: { stopReason: 'error', errorMessage: 'hidden' } }, settled),
    partial + jsonl(update('text_delta', { data: 'hidden' }), end, settled),
    partial + jsonl({ type: 'auto_retry_start', errorMessage: 'hidden' }, end, settled),
    partial + jsonl(end, { ...settled, aborted: true })
  ]) {
    const result = run(input)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /failed Pi answer/)
    assert.doesNotMatch(result.stdout + result.stderr, /hidden/)
  }
})

// Opt in with PI_CLI="$(command -v pi)" node --test tests/pi.test.mjs
test('Pi JSON CLI with an offline synthetic provider', { skip: !process.env.PI_CLI }, t => {
  const cwd = mkdtempSync(join(tmpdir(), 'ui-pi-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const extension = join(cwd, 'fixture.ts')
  writeFileSync(extension, String.raw`
    import { createAssistantMessageEventStream } from '@earendil-works/pi-ai'
    const cost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
    export default pi => pi.registerProvider('fixture', {
      api: 'fixture-api', baseUrl: 'http://127.0.0.1:1', apiKey: 'unused',
      models: [{ id: 'demo', name: 'Demo', reasoning: false, input: ['text'],
        contextWindow: 32000, maxTokens: 1024, cost }],
      streamSimple(model) {
        const stream = createAssistantMessageEventStream()
        const partial = { role: 'assistant', model: model.id, provider: model.provider,
          api: model.api, timestamp: Date.now(), stopReason: 'pending', content: [],
          usage: { ...cost, totalTokens: 0, cost: { ...cost, total: 0 } } }
        stream.push({ type: 'start', partial })
        const block = { type: 'text', text: '' }
        partial.content.push(block)
        stream.push({ type: 'text_start', contentIndex: 0, partial })
        for (const delta of ['{"type":"question","text":"Status?"}\n{"type":"text",', '"text":"Offline"}\n']) {
          block.text += delta
          stream.push({ type: 'text_delta', contentIndex: 0, delta, partial })
        }
        stream.push({ type: 'text_end', contentIndex: 0, content: block.text, partial })
        partial.stopReason = 'stop'
        stream.push({ type: 'done', reason: 'stop', message: partial })
        stream.end()
        return stream
      }
    })
  `)
  const pi = invoke(process.env.PI_CLI, [
    '--offline', '--mode', 'json', '--agent-dir', join(cwd, 'agent'),
    '--no-session', '--no-tools', '--no-extensions', '-e', extension, '--no-mcp',
    '--no-context-files', '--no-skills', '--no-prompt-templates', '--no-themes',
    '--no-approve', '--provider', 'fixture', '--model', 'demo', 'Synthetic test'
  ], {
    cwd,
    env: { HOME: cwd, TMPDIR: cwd, PATH: dirname(process.execPath) + ':/usr/bin:/bin', PI_OFFLINE: '1' }
  })
  assert.equal(pi.status, 0, pi.stderr)
  const result = run(pi.stdout)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, '{"type":"question","text":"Status?"}\n{"type":"text","text":"Offline"}\n')
})
