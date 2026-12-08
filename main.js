// Main process: creates the window and answers the renderer.
// The four IPC patterns from https://www.electronjs.org/docs/latest/tutorial/ipc
// are marked with "Pattern N" here, in preload.js and in renderer.js.
const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const PAGE = pathToFileURL(path.join(__dirname, 'index.html')).href
const DELAY_MS = 3000

let mainWindow = null

// Only answer messages from our own page, never from other content
// (an iframe or a page the window navigated to).
function fromOurPage (event) {
  return event.senderFrame?.url === PAGE
}

function createWindow () {
  mainWindow = new BrowserWindow({
    width: 760,
    height: 420,
    useContentSize: true,
    webPreferences: {
      // The renderer gets no Node.js; it only sees what preload.js exposes.
      // These three are the defaults since Electron 20, written out here so
      // the example says what it relies on.
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js')
    }
  })
  mainWindow.loadFile('index.html')
  mainWindow.on('closed', () => { mainWindow = null })
}

// Pattern 1: renderer to main, one way (ipcRenderer.send / ipcMain.on).
ipcMain.on('title:set', (event, title) => {
  if (!fromOurPage(event) || typeof title !== 'string') return
  BrowserWindow.fromWebContents(event.sender)?.setTitle(title.slice(0, 100))
})

// Pattern 2: renderer to main, two way (ipcRenderer.invoke / ipcMain.handle).
// GOOD: the renderer awaits a promise and stays responsive meanwhile.
ipcMain.handle('ping:async', async event => {
  if (!fromOurPage(event)) throw new Error('Unknown sender')
  await new Promise(resolve => setTimeout(resolve, DELAY_MS))
  return 'pong'
})

// Pattern 3: renderer to main, synchronous (ipcRenderer.sendSync).
// BAD: the renderer is frozen until event.returnValue is set.
ipcMain.on('ping:sync', event => {
  if (!fromOurPage(event)) {
    event.returnValue = null
    return
  }
  setTimeout(() => { event.returnValue = 'pong' }, DELAY_MS)
})

// Pattern 4: main to renderer (webContents.send / ipcRenderer.on).
let ticks = 0
setInterval(() => {
  ticks++
  mainWindow?.webContents.send('main:tick', ticks)
}, 1000)

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
