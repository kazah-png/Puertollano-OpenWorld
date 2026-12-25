// The only bridge between the game and the computer: saves, window options and quitting.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  info: ipcRenderer.sendSync('info'),
  load: k => ipcRenderer.sendSync('load', String(k)),
  save: (k, v) => ipcRenderer.sendSync('save', String(k), v),
  window: o => ipcRenderer.send('window', { mode: String(o.mode), size: String(o.size || '') }),
  prefer: o => ipcRenderer.send('prefer', { ...o }),
  ready: () => ipcRenderer.send('ready'),
  update: c => ipcRenderer.invoke('update', String(c)),
  onUpdate: f => ipcRenderer.on('update', (e, s) => f(s)),
  openSaves: () => ipcRenderer.send('openSaves'),
  quit: () => ipcRenderer.send('quit'),
  smoke: r => ipcRenderer.send('smoke', r)
});
addEventListener('error', e => ipcRenderer.send('log', `page error: ${e.message} at ${e.filename}:${e.lineno}`));
addEventListener('unhandledrejection', e => ipcRenderer.send('log', `unhandled rejection: ${e.reason?.stack || e.reason}`));
