import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { once } from 'node:events'

test('share a local formula, revisit it and recover from malformed links', async t => {
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright')
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const file = readFileSync(new URL('../docs/index.html', import.meta.url))
  const server = createServer((req, res) => res.writeHead(200, { 'Content-Type': 'text/html' }).end(file))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = process.env.AFTERLIGHT_SITE || 'http://127.0.0.1:' + server.address().port + '/'
  const page = await browser.newPage({ viewport: { width: 360, height: 780 }, permissions: ['clipboard-read', 'clipboard-write'] })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(base)
  assert.deepEqual(errors, [])
  assert.equal(await page.inputValue('.sky input'), '90')
  await page.click('#blaze')
  await page.locator('.fire-scene canvas').waitFor()
  assert.equal(new URL(page.url()).hash, '#wildfire')
  await page.reload()
  assert.equal(await page.inputValue('[data-wind]'), '25')
  await page.press('[data-dir]', 'Home')
  assert.equal(await page.inputValue('[data-dir]'), '-90')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto(base + '#pendulum')
  assert.match(await page.innerText('output'), /2.01/)
  await page.click('#edit')
  await page.fill('#formula', 'x^2')
  await page.press('#formula', 'Enter')
  await page.press('main input', 'End')
  assert.match(await page.innerText('output'), /100/)
  await page.click('#share')
  const shared = await page.evaluate(() => navigator.clipboard.readText())
  assert.equal(shared, page.url())
  await page.reload()
  assert.equal(await page.inputValue('main input'), '10')
  assert.equal(await page.inputValue('#formula'), 'x^2')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const download = page.waitForEvent('download')
  await page.click('#save')
  const saved = await download
  const path = (await saved.path()) + '.html'
  await saved.saveAs(path)
  await page.goto('file://' + path)
  assert.equal(await page.inputValue('main input'), '10')
  assert.equal(await page.locator('#share').count(), 0)
  const injected = {
    scene: 'math', label: '</title><b id=xss>HIT</b>', unit: '', min: 1, max: 10, step: 1, value: 1,
    result: 'y', resultUnit: '', digits: 1, formula: 'x'
  }
  await page.goto(base + '#spec=' + encodeURIComponent(JSON.stringify(injected)))
  const safeDownload = page.waitForEvent('download')
  await page.click('#save')
  const safeSaved = await safeDownload
  const safePath = (await safeSaved.path()) + '.html'
  await safeSaved.saveAs(safePath)
  const safeHtml = readFileSync(safePath, 'utf8')
  assert.match(safeHtml.slice(0, safeHtml.indexOf('<body>')), /<title>Afterlight<\/title>/)
  await page.goto('file://' + safePath)
  assert.equal(await page.locator('#xss').count(), 0)
  assert.equal(await page.innerText('main h1'), '</title><b id=xss>HIT</b> and y')
  await page.goto(shared)
  await page.click('#edit')
  await page.fill('#formula', '1/(x-2)')
  await page.press('#formula', 'Enter')
  assert.match(await page.innerText('#notice'), /finite/)
  assert.equal(await page.inputValue('main input'), '10')
  for (const hash of ['%', 'null', '%7B%7D', 'x'.repeat(8193)]) {
    await page.goto(base + '#spec=' + hash)
    await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('invalid'))
    assert.equal(await page.inputValue('.sky input'), '90')
  }
  await page.click('#next')
  assert.equal(new URL(page.url()).hash, '')
  assert.deepEqual(errors, [])
})
