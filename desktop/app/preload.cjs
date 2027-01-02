const { contextBridge, ipcRenderer } = require('electron');
let full = ipcRenderer.sendSync('full?'); const ears = []; ipcRenderer.on('full', (_, on) => { full = on; ears.forEach(f => f(on)); });
contextBridge.exposeInMainWorld('desktop', { full: () => full, setFull: on => ipcRenderer.send('full', on), onFull: f => { ears.push(f); }, quit: () => ipcRenderer.send('quit') });
