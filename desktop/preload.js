// The only door between the page and the computer. Nothing here takes or returns a file path.
const { contextBridge, ipcRenderer, webUtils } = require('electron');
const ask = name => (...a) => ipcRenderer.invoke(name, ...a);
contextBridge.exposeInMainWorld('grainsDesktop', {
  start:ask('start'), pickSave:ask('pick-save'), pickOpen:ask('pick-open'), film:ask('film'), title:ask('title'), zoom:ask('zoom'), askSave:ask('ask-save'), recent:ask('recent'), reveal:ask('reveal'),
  writeOpen:ask('write-open'), write:ask('write'), writeClose:ask('write-close'), writeDrop:ask('write-drop'),
  busy:ask('busy'), awake:ask('awake'), full:ask('full'), quit:ask('quit'), left:ask('left'),
  adopt:file => { const p = webUtils.getPathForFile(file); return p ? ipcRenderer.invoke('adopt', p) : Promise.resolve(null); },     // a film dropped on the window
  onOpen:f => { ipcRenderer.on('open-film', (e, x) => f(x)); }, onLeaving:f => { ipcRenderer.on('leaving', () => f()); },
});
