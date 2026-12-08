// Starts the real app with Playwright and checks the four IPC patterns.
// On Linux without a display, run it under xvfb-run.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { _electron: electron } = require('playwright')

let app
let page

before(async () => {
  app = await electron.launch({
    args: [path.join(__dirname, '..'), ...(process.env.CI ? ['--no-sandbox'] : [])]
  })
  page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
})

after(async () => {
  await app?.close()
})

test('the page has no Node.js and only the bridge', async () => {
  const globals = await page.evaluate(() => ({
    require: typeof require,
    process: typeof process,
    bridge: Object.keys(window.ipcExample).sort()
  }))
  assert.deepEqual(globals, {
    require: 'undefined',
    process: 'undefined',
    bridge: ['onTick', 'pingAsync', 'pingSync', 'setTitle']
  })
})

test('pattern 1: the page sets the window title', async () => {
  await page.fill('#title', 'Hello from the renderer')
  // The message is one way, so poll the main process until it arrives.
  const windowTitle = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getTitle())
  for (let i = 0; i < 20 && await windowTitle() !== 'Hello from the renderer'; i++) {
    await page.waitForTimeout(100)
  }
  assert.equal(await windowTitle(), 'Hello from the renderer')
})

test('pattern 2: invoke answers without freezing the page', async () => {
  await page.click('#ping-good')
  const clock = await page.textContent('#heartbeat')
  await page.waitForTimeout(1000)
  assert.notEqual(await page.textContent('#heartbeat'), clock, 'the page clock kept running')
  await page.waitForFunction(() => document.querySelector('#ping-good-response').textContent.startsWith('pong'), null, { timeout: 10000 })
})

test('pattern 3: sendSync answers but freezes the page', async () => {
  const blocked = await page.evaluate(() => {
    const started = performance.now()
    const reply = window.ipcExample.pingSync()
    return { reply, seconds: (performance.now() - started) / 1000 }
  })
  assert.equal(blocked.reply, 'pong')
  assert.ok(blocked.seconds >= 2.9, `blocked for ${blocked.seconds} s`)
})

test('pattern 4: main sends messages to the page', async () => {
  const first = Number(await page.textContent('#ticks'))
  await page.waitForFunction(count => Number(document.querySelector('#ticks').textContent) > count, first, { timeout: 5000 })
})
