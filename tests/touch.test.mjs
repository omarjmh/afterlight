import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

test('dragging the sofa survives the browser touch threshold and arriving prose',
  { skip: !process.env.PLAYWRIGHT, timeout: 20000 }, async t => {
    const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT)
    const browser = await chromium.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, offline: true, isMobile: true, hasTouch: true
    })
    await page.goto(new URL('../Afterlight.html', import.meta.url).href)
    await page.evaluate(() => {
      examples[2].push({ type: 'text', text: 'The beam shifts with the sun.' })
      show(2, true)
    })
    const slider = page.getByRole('slider', { name: 'Sofa distance' })
    await slider.focus()
    const sofa = await page.locator('[data-sofa] .al-room-hit').boundingBox()
    const x = sofa.x + sofa.width / 2
    const y = sofa.y + sofa.height / 2
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, dx) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y, id: 1 }]
    })
    await touch('touchStart', 0)
    await touch('touchMove', -20)
    await page.getByText('The beam shifts with the sun.').waitFor()
    await touch('touchMove', -70)
    await touch('touchEnd', 0)
    assert.ok(Number(await slider.inputValue()) < 2)
    assert.equal(await slider.evaluate(el => el === document.activeElement), true)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  })

test('fire responds mid-stream and restores both controls in an offline export',
  { skip: !process.env.PLAYWRIGHT, timeout: 20000 }, async t => {
    const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT)
    const browser = await chromium.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      viewport: { width: 360, height: 780 }, offline: true, isMobile: true, hasTouch: true,
      reducedMotion: 'reduce'
    })
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', req => { if (req.url().startsWith('http')) errors.push('network request') })
    await page.goto(new URL('../Afterlight.html', import.meta.url).href)
    await page.evaluate(() => {
      examples[20].push({ type: 'text', text: 'Notice the embers.' })
      show(20, true)
    })
    const fire = page.locator('.fire-scene canvas')
    const image = () => fire.evaluate(c => c.toDataURL())
    const box = await fire.boundingBox()
    const start = await image()
    assert.equal(await page.innerText('.fire-info button'), 'Play')
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, f) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + box.width * f, y: box.y + box.height / 2, id: 1 }]
    })
    await touch('touchStart', .75)
    await touch('touchMove', .25)
    await page.getByText('Notice the embers.').waitFor()
    await touch('touchMove', .12)
    await touch('touchEnd')
    const dir = await page.inputValue('[data-dir]')
    assert.ok(Number(dir) < -60)
    assert.ok((await image()) !== start)
    await page.press('[data-wind]', 'End')
    const edited = await image()
    const download = page.waitForEvent('download')
    await page.click('#save')
    const saved = await download
    const file = (await saved.path()) + '.html'
    await saved.saveAs(file)
    await page.goto('file://' + file)
    assert.equal(await page.inputValue('[data-dir]'), dir)
    assert.equal(await page.inputValue('[data-wind]'), '60')
    assert.ok(edited === await image())
    await page.click('.fire-info button')
    await page.waitForFunction(before => document.querySelector('canvas').toDataURL() !== before, edited)
    await page.click('.fire-info button')
    const paused = await image()
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    assert.ok(paused === await image())
    assert.deepEqual(errors, [])
  })
