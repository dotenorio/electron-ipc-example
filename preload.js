// Preload: the only bridge between the page and the main process.
// It exposes small functions, never ipcRenderer itself, so the page can
// only send the messages listed here.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('ipcExample', {
  // Pattern 1: one way, renderer to main
  setTitle: title => ipcRenderer.send('title:set', title),

  // Pattern 2: two way, returns a promise (GOOD)
  pingAsync: () => ipcRenderer.invoke('ping:async'),

  // Pattern 3: synchronous, blocks the page until main answers (BAD)
  pingSync: () => ipcRenderer.sendSync('ping:sync'),

  // Pattern 4: main to renderer; returns a function that stops listening
  onTick: callback => {
    const listener = (_event, count) => callback(count)
    ipcRenderer.on('main:tick', listener)
    return () => ipcRenderer.removeListener('main:tick', listener)
  }
})
