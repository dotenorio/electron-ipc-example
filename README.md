[![CI](https://github.com/dotenorio/electron-ipc-example/actions/workflows/ci.yml/badge.svg)](https://github.com/dotenorio/electron-ipc-example/actions/workflows/ci.yml)

# Electron IPC example

**Clone and run to see the four ways the main process and a window talk to each other in [Electron](https://www.electronjs.org), written the secure way: `contextIsolation`, `sandbox`, a preload script and `contextBridge`.**

![Screenshot](docs/screenshot-light.png)

| # | Pattern | Renderer (through the preload) | Main process |
| --- | --- | --- | --- |
| 1 | Renderer → main, one way | `ipcRenderer.send` | `ipcMain.on` |
| 2 | Renderer → main, two way (**use this**) | `ipcRenderer.invoke` | `ipcMain.handle` |
| 3 | Renderer → main, synchronous (**avoid**) | `ipcRenderer.sendSync` | `ipcMain.on` + `event.returnValue` |
| 4 | Main → renderer | `ipcRenderer.on` | `webContents.send` |

The "page clock" in the corner runs in the window. Click both **Ping** buttons: main waits 3 seconds before answering each. With `invoke` the clock keeps running; with `sendSync` the whole window freezes until the answer arrives.

## How it fits together

- [`main.js`](main.js): creates the window and answers each message. It only answers messages coming from its own page (`event.senderFrame.url`).
- [`preload.js`](preload.js): the only bridge. It exposes four small functions as `window.ipcExample` with `contextBridge`, never `ipcRenderer` itself, so the page can send only these messages.
- [`renderer.js`](renderer.js): plain browser code. No `require`, no Node.js.
- [`index.html`](index.html): a Content Security Policy blocks inline scripts and anything from the network.

If you got here because of **`Uncaught ReferenceError: require is not defined`**: since Electron 12 a window has no Node.js by default (`contextIsolation`), and since Electron 20 it is also sandboxed. Turning `nodeIntegration` back on makes that error go away, but any script in the page could then run commands on the user's computer. Use a preload script instead, as here. See Electron's [IPC tutorial](https://www.electronjs.org/docs/latest/tutorial/ipc) and [security checklist](https://www.electronjs.org/docs/latest/tutorial/security).

## To use

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/dotenorio/electron-ipc-example
cd electron-ipc-example
npm install
npm start
```

## Tests

```bash
npm test      # starts the app with Playwright and checks the four patterns
npm run lint
```

On Linux without a display, run the tests with `xvfb-run -a npm test`.

## License

[CC0 1.0 (Public Domain)](LICENSE.md)
