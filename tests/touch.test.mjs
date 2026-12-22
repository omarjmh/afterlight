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
