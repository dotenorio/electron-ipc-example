// Renderer: plain browser code. No require(), no Node.js: it talks to the
// main process only through window.ipcExample, defined in preload.js.
// (A top-level "const ipcExample" would clash with that global.)
const api = window.ipcExample
const $ = id => document.getElementById(id)

// A clock that runs in the page. It keeps moving while the async ping
// waits, and freezes during the sync ping: that is the whole point.
function animate (start) {
  $('heartbeat').textContent = ((performance.now() - start) / 1000).toFixed(1) + ' s'
  requestAnimationFrame(() => animate(start))
}
animate(performance.now())

// Pattern 1
$('title').addEventListener('input', event => api.setTitle(event.target.value))

// Pattern 2 (GOOD)
$('ping-good').addEventListener('click', async () => {
  const output = $('ping-good-response')
  output.textContent = 'Waiting… (the clock keeps running)'
  const started = performance.now()
  const reply = await api.pingAsync()
  output.textContent = `${reply} after ${((performance.now() - started) / 1000).toFixed(1)} s`
})

// Pattern 3 (BAD)
$('ping-bad').addEventListener('click', () => {
  const output = $('ping-bad-response')
  const started = performance.now()
  // The page cannot even paint "Waiting…" before this line returns.
  const reply = api.pingSync()
  output.textContent = `${reply} after ${((performance.now() - started) / 1000).toFixed(1)} s (the clock froze)`
})

// Pattern 4
api.onTick(count => { $('ticks').textContent = count })
