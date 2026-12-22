import { readFileSync } from 'node:fs'
import { McpServer } from '@modelcontextprotocol/server'
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio'
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server'
import { build } from 'esbuild'
import { z } from 'zod'
import { description, inputSchema, instructions, summarize } from '../core/index.mjs'

const resourceUri = 'ui://afterlight/answer-v1.html'
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')

// Bundle only trusted source files. All tool data arrives separately over MCP Apps.
async function view() {
  const css = ['../src/style.css', '../src/room.css', '../src/wildfire.css', '../roam/inline.css', './view.css'].map(read).join('\n')
  const contents = ['../src/sky.js', '../src/room.js', '../src/wildfire.js', '../src/runtime.js', './view.js'].map(read).join('\n')
  const result = await build({
    tsconfigRaw: {}, // This browser bundle runs independently of the Pi Roam SDK.
    stdin: { contents, resolveDir: import.meta.dirname, sourcefile: 'afterlight.js' },
    bundle: true, platform: 'browser', write: false, minify: true, logLevel: 'silent'
  })
  const script = result.outputFiles[0].text
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>Afterlight</title><style>${css}</style></head><body>
<main></main><script>${script}</script></body></html>`
}

const server = new McpServer({ name: 'afterlight', version: '0.3.0' }, { instructions })
const ui = { prefersBorder: false, csp: { connectDomains: [], resourceDomains: [] } }
let html
registerAppResource(server, 'Interactive answer', resourceUri, { _meta: { ui } }, async () => ({
  contents: [{ uri: resourceUri, mimeType: RESOURCE_MIME_TYPE, text: html ??= await view(), _meta: { ui } }]
}))

registerAppTool(server, 'afterlight', {
  title: 'Explore a relationship',
  description,
  inputSchema: z.fromJSONSchema(inputSchema),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  _meta: { ui: { resourceUri } }
}, async input => {
  try {
    // summarize validates the entire scene through blocksFor. Some hosts forward
    // only structuredContent to the model, so include the same fallback in both.
    const summary = summarize(input)
    return {
      content: [{ type: 'text', text: summary }],
      structuredContent: { input, summary }
    }
  } catch {
    return {
      isError: true,
      content: [{ type: 'text', text: 'No interaction available. Answer in plain text without retrying.' }]
    }
  }
})

await server.connect(new StdioServerTransport())
