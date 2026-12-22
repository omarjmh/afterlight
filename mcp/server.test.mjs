import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server'

const client = new Client({ name: 'afterlight-test', version: '1.0.0' })
const call = input => client.callTool({ name: 'afterlight', arguments: input })
const math = { scene: 'math', label: 'Length', unit: 'm', min: 0.1, max: 4, step: 0.1,
  value: 1, result: 'Period', resultUnit: 's', digits: 2, formula: '2*pi*sqrt(x/9.81)' }
let resource

before(async () => {
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [join(import.meta.dirname, 'server.mjs')], cwd: tmpdir()
  }))
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map(t => t.name), ['afterlight'])
  const uri = tools[0]._meta.ui.resourceUri
  assert.equal(uri, (await client.listResources()).resources[0].uri)
  const { contents } = await client.readResource({ uri })
  resource = contents[0]
})
after(() => client.close())

test('stdio advertises an offline HTML app and returns summaries plus data', async () => {
  assert.equal(resource.mimeType, RESOURCE_MIME_TYPE)
  assert.deepEqual(resource._meta.ui.csp, { connectDomains: [], resourceDomains: [] })
  assert.match(resource.text, /default-src 'none'/)
  assert.doesNotMatch(resource.text, /<script[^>]+src=/i)
  for (const [input, text] of [
    [math, '2.01 s'], [{ scene: 'sky', minutes: 120 }, '120 min'],
    [{ scene: 'room', angle: 28, distance: 3 }, '3 m']
  ]) {
    const result = await call(input)
    assert.deepEqual(result.structuredContent.input, input)
    assert.ok(result.content[0].text.includes(text))
    assert.equal(result.structuredContent.summary, result.content[0].text)
  }
})

test('invalid scenes never produce view data', async () => {
  for (const input of [{ scene: 'room' }, { ...math, formula: 'x+alert(1)' },
    { scene: 'sky', minutes: 0 }, { scene: 'sky', extra: true }]) {
    const result = await call(input)
    assert.equal(result.isError, true)
    assert.equal(result.structuredContent, undefined)
  }
})

test('sandboxed app handshake, replay, editing, cancellation and phone width',
  { skip: !process.env.PLAYWRIGHT, timeout: 25000 }, async t => {
    const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT)
    const browser = await chromium.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    page.on('request', req => errors.push(req.url()))
    const bridgeBundle = await build({
      tsconfigRaw: {}, // This browser bundle runs independently of the Pi Roam SDK.
      entryPoints: ['@modelcontextprotocol/ext-apps/app-bridge'],
      absWorkingDir: import.meta.dirname, bundle: true, write: false, platform: 'browser',
      globalName: 'hostSDK', format: 'iife', minify: true
    })
    await page.addScriptTag({ content: bridgeBundle.outputFiles[0].text })
    await page.evaluate(async html => {
      const frame = document.createElement('iframe')
      frame.sandbox = 'allow-scripts'
      frame.width = '360'
      frame.height = '700'
      document.body.append(frame)
      const { AppBridge, PostMessageTransport } = window.hostSDK
      const bridge = new AppBridge(null, { name: 'test', version: '1.0.0' }, {})
      bridge.addEventListener('initialized', () => { window.ready = true })
      bridge.addEventListener('sizechange', ({ height }) => { window.heightPx = height })
      await bridge.connect(new PostMessageTransport(frame.contentWindow, frame.contentWindow))
      window.bridge = bridge
      frame.srcdoc = html
    }, resource.text)
    await page.waitForFunction(() => window.ready)
    const send = (method, params) => page.evaluate(([m,p]) => window.bridge[m](p), [method,params])
    const frame = page.frameLocator('iframe')
    const slider = frame.getByRole('slider', { name: 'Length' })
    await send('sendToolInput', { arguments: math })
    await slider.press('End')
    assert.equal(await frame.locator('output').textContent(), '4.01 s')
    const result = await call(math)
    await send('sendToolResult', result)
    await send('sendToolResult', result)
    await page.waitForFunction(() => window.heightPx > 50)
    assert.equal(await slider.inputValue(), '4')
    assert.equal(await slider.evaluate(s => s === document.activeElement), true)
    for (const [input, label] of [
      [{ scene: 'wildfire', wind: 25 }, 'Direction'],
      [{ scene: 'sky' }, 'Exposure in minutes'], [{ scene: 'room', angle: 28, distance: 3 }, 'Sun angle']
    ]) {
      await send('sendToolResult', await call(input))
      await frame.getByRole('slider', { name: label }).press('ArrowRight')
      assert.equal(await frame.locator('body').evaluate(el => el.scrollWidth <= el.clientWidth), true)
    }
    await send('sendToolCancelled', {})
    await frame.getByText('This interaction is unavailable.').waitFor()
    assert.equal(await frame.getByRole('slider').count(), 0)
    assert.deepEqual(errors, [])
  })
