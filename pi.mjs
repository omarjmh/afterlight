// pi --mode json … | node pi.mjs | node build.mjs
// Keep Pi's JSONL framing separate from the answer's own line breaks.
import { pipeline } from 'node:stream/promises'

async function* assistantText(input) {
  let pending = ''
  let assistant = false
  let settled = false
  let emitted = false
  input.setEncoding('utf8')

  for await (const chunk of input) {
    // Pi splits on LF only. A bare CR can occur inside a JSON record.
    const lines = (pending + chunk).split('\n')
    pending = lines.pop()
    for (const line of lines) {
      const event = JSON.parse(line)
      if (typeof event?.type !== 'string') throw Error()
      switch (event.type) {
        case 'message_start':
          assistant = event.message?.role === 'assistant'
          break
        case 'message_update': {
          const update = event.assistantMessageEvent
          if (update?.type === 'error') throw Error()
          if (assistant && update?.type === 'text_delta') {
            if (typeof update.delta !== 'string') throw Error()
            if (update.delta) {
              emitted = true
              yield update.delta
            }
          }
          break
        }
        case 'message_end':
          if (['error', 'aborted', 'length'].includes(event.message?.stopReason)) throw Error()
          assistant = false
          break
        case 'agent_settled':
          if (event.aborted || assistant) throw Error()
          settled = true
          break
        case 'error':
        case 'extension_error':
        case 'auto_retry_start': // Already streamed text cannot be rolled back.
          throw Error()
      }
    }
  }
  if (pending || !settled || !emitted || assistant) throw Error()
}

try {
  await pipeline(process.stdin, assistantText, process.stdout)
} catch {
  // Parse exceptions and provider diagnostics may quote private payloads.
  console.error('Invalid, incomplete or failed Pi answer. Discard any partial output.')
  process.exitCode = 1
}
