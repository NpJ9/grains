// The desktop app: a window round the same page the browser opens, plus the things a browser cannot do.
// The page itself never sees a file path or Node. It asks for things by name through preload.js, and files by a token it was given.
const { app, BrowserWindow, Menu, dialog, ipcMain, protocol, net, session, nativeTheme, powerSaveBlocker, screen, shell } = require('electron');
const path = require('path'), fs = require('fs'), fsp = fs.promises, { pathToFileURL } = require('url'), { randomUUID } = require('crypto');

const WEB = fs.existsSync(path.join(__dirname, 'web')) ? path.join(__dirname, 'web') : path.join(__dirname, '..');     // built, or run straight from the project
const HOME = 'app://grains/', stateFile = () => path.join(app.getPath('userData'), 'window.json');
const TYPES = { html:'text/html', js:'text/javascript', css:'text/css', woff2:'font/woff2', txt:'text/plain' };
const RULES = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src blob: mediastream:; connect-src 'self' blob:; worker-src 'self' blob:; base-uri 'none'; form-action 'none'";

const NAME = 'Heliochrome';                                             // what windows and messages say until the page gives the name chosen in the app
app.setAppUserModelId('com.npj9.grains');
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'Grains'));      // films and settings stay where they were under the first name
app.commandLine.appendSwitch('force_high_performance_gpu');           // laptops with two graphics cards: use the fast one
protocol.registerSchemesAsPrivileged([{ scheme:'app', privileges:{ standard:true, secure:true, supportFetchAPI:true, stream:true, codeCache:true } }]);
if (!app.requestSingleInstanceLock()) app.quit(); else main();

function main() {
  let win = null, name = NAME, state = {}, busy = false, leaving = false, awake = null;
  try { state = JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch {}
  const keep = () => { try { fs.writeFileSync(stateFile(), JSON.stringify(state)); } catch {} };

  // ---- files, known to the page only by a token and a name
  const tokens = new Map(), writing = new Map();
  const grant = p => { p = path.resolve(p); for (const [t, q] of tokens) if (q === p) return { token:t, name:path.basename(p) }; const token = randomUUID(); tokens.set(token, p); return { token, name:path.basename(p) }; };
  const isFilm = p => typeof p === 'string' && /\.grains$/i.test(p) && fs.existsSync(p);
  const fromArgs = list => list.slice(1).find(isFilm);
  let waiting = fromArgs(process.argv);

  const ours = e => e.senderFrame && e.senderFrame.url.startsWith(HOME) && e.senderFrame === win?.webContents.mainFrame;
  const on = (name, f) => ipcMain.handle(name, (e, ...a) => { if (!ours(e)) throw new Error('Not allowed'); return f(...a); });
  const folder = ext => state.folders?.[ext] && fs.existsSync(state.folders[ext]) ? state.folders[ext] : app.getPath(ext === 'mp4' ? 'videos' : 'documents');
  const remember = (ext, p) => { state.folders = { ...state.folders, [ext]:path.dirname(p) }; keep(); };

  on('pick-save', async (name, what, ext) => {
    ext = ext === 'mp4' ? 'mp4' : 'grains';
    const r = await dialog.showSaveDialog(win, { defaultPath:path.join(folder(ext), path.basename(String(name))), filters:[{ name:String(what).slice(0, 40), extensions:[ext] }] });
    if (r.canceled || !r.filePath) return null; const p = r.filePath.toLowerCase().endsWith('.' + ext) ? r.filePath : r.filePath + '.' + ext; remember(ext, p); return grant(p);
  });
  on('pick-open', async () => {
    const r = await dialog.showOpenDialog(win, { defaultPath:folder('grains'), properties:['openFile'], filters:[{ name:'Film', extensions:['grains', 'json'] }] });
    if (r.canceled || !r.filePaths[0]) return null; remember('grains', r.filePaths[0]); return grant(r.filePaths[0]);
  });
  on('adopt', p => typeof p === 'string' && /\.(grains|json)$/i.test(p) && fs.existsSync(p) ? grant(p) : null);

  // Writing goes to a file beside the real one, which it replaces only when complete. Stopping half way leaves the old file as it was.
  const part = p => p + '.part';
  on('write-open', async token => { const p = tokens.get(token); if (!p) throw new Error('Unknown file');
    try { await (await fsp.open(p, 'r+')).close(); } catch (e) { if (e.code !== 'ENOENT') throw e; }      // better to hear now than after an hour that another program is holding it
    const id = randomUUID(); writing.set(id, { p, h:await fsp.open(part(p), 'w'), end:0 }); return id; });
  on('write', async (id, data, at) => { const w = writing.get(id); if (!w) throw new Error('Not open'); const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength); let done = 0; at = at ?? w.end;
    while (done < b.length) done += (await w.h.write(b, done, b.length - done, at + done)).bytesWritten; w.end = Math.max(w.end, at + b.length); });
  on('write-close', async id => { const w = writing.get(id); if (!w) throw new Error('Not open'); writing.delete(id); await w.h.sync(); await w.h.close();
    for (let i = 0; ; i++) try { await fsp.rename(part(w.p), w.p); return { ...grant(w.p), size:w.end }; } catch (e) { if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; if (i > 20) break; await new Promise(r => setTimeout(r, 100)); }     // a sync program may be holding it for a moment
    const at = path.parse(w.p); let q; for (let n = 2; fs.existsSync(q = path.join(at.dir, `${at.name} ${n}${at.ext}`)); n++); await fsp.rename(part(w.p), q); return { ...grant(q), size:w.end }; });     // still held, so it goes beside it
  const dropWrite = async id => { const w = writing.get(id); if (!w) return; writing.delete(id); await w.h.close().catch(() => {}); await fsp.rm(part(w.p), { force:true }).catch(() => {}); };
  on('write-drop', dropWrite);
  on('reveal', token => { const p = tokens.get(token); if (p) shell.showItemInFolder(p); });

  // ---- the film that is open
  on('start', () => { const p = waiting; waiting = null; const last = isFilm(state.film) ? grant(state.film) : null; return { open:p ? grant(p) : null, last }; });
  on('film', token => { const p = token && tokens.get(token); state.film = p || null; if (p) { state.lately = [p, ...(state.lately || []).filter(q => q !== p)].slice(0, 12); app.addRecentDocument(p); } keep(); });
  on('recent', async () => (await Promise.all([...new Set([state.film, ...(state.lately || [])])].filter(p => typeof p === 'string').map(p => fsp.stat(p).then(s => ({ ...grant(p), when:s.mtimeMs }), () => null)))).filter(Boolean).slice(0, 8));
  on('title', (film, dirty, own) => { name = String(own || NAME).slice(0, 40); win.setTitle(film ? `${String(film).slice(0, 120)}${dirty ? ' (not saved)' : ''} - ${name}` : name); });
  on('ask-save', async film => { const r = await dialog.showMessageBox(win, { type:'question', title:name, message:`Save the changes to ${String(film).slice(0, 80)}?`, detail:'If you do not save, the changes since the last save are lost.', buttons:['Save', 'Do not save', 'Cancel'], defaultId:0, cancelId:2, noLink:true }); return ['save', 'no', 'cancel'][r.response]; });
  on('busy', v => { busy = !!v; win.webContents.setBackgroundThrottling(!busy); });          // an export carries on while the window is hidden
  on('awake', v => { if (v && awake === null) awake = powerSaveBlocker.start('prevent-display-sleep'); else if (!v && awake !== null) { powerSaveBlocker.stop(awake); awake = null; } });
  const size = z => { state.zoom = Math.max(-3, Math.min(4, Math.round(z || 0))); win.webContents.setZoomLevel(state.zoom / 2); };
  on('zoom', d => { size(d === 1 || d === -1 ? (state.zoom || 0) + d : 0); keep(); });
  on('full', () => win.setFullScreen(!win.isFullScreen()));
  on('quit', () => win.close());
  on('left', async () => { await Promise.all([...writing.keys()].map(dropWrite)); leaving = true; win.close(); });

  // ---- the window
  function open() {
    nativeTheme.themeSource = 'dark'; Menu.setApplicationMenu(null);
    let box = state.box; if (box && !screen.getAllDisplays().some(d => box.x < d.workArea.x + d.workArea.width - 80 && box.x + box.width > d.workArea.x + 80 && box.y >= d.workArea.y - 20 && box.y < d.workArea.y + d.workArea.height - 60)) box = null;
    win = new BrowserWindow({ width:1440, height:900, ...box, minWidth:760, minHeight:520, show:false, backgroundColor:'#000000', title:name, icon:path.join(__dirname, 'icon.ico'),
      webPreferences:{ preload:path.join(__dirname, 'preload.js'), contextIsolation:true, sandbox:true, nodeIntegration:false, spellcheck:false, autoplayPolicy:'no-user-gesture-required' } });
    if (state.wide !== false && !state.box || state.wide) win.maximize();
    win.once('ready-to-show', () => win.show()); win.webContents.on('did-finish-load', () => size(state.zoom));
    const place = () => { if (win.isMinimized() || win.isFullScreen()) return; state.wide = win.isMaximized(); state.box = win.getNormalBounds(); }; win.on('resized', place); win.on('moved', place); win.on('maximize', place); win.on('unmaximize', place);
    win.on('page-title-updated', e => e.preventDefault());
    win.on('close', e => { place(); keep(); if (leaving) return; e.preventDefault();
      if (busy && dialog.showMessageBoxSync(win, { type:'warning', title:name, message:'A file is still being written', detail:'If you close now it will not be finished.', buttons:['Keep going', 'Stop and close'], defaultId:0, cancelId:0, noLink:true }) === 0) return;
      win.webContents.send('leaving'); setTimeout(() => { if (win && !win.isDestroyed()) { leaving = true; win.close(); } }, 3000).unref(); });     // the page puts the film away first
    win.on('closed', () => { win = null; });
    win.webContents.setWindowOpenHandler(() => ({ action:'deny' })); win.webContents.on('will-navigate', e => { if (e.url !== HOME + 'index.html') e.preventDefault(); });
    win.webContents.on('before-input-event', (e, k) => { if (!app.isPackaged && k.type === 'keyDown' && k.key === 'F12') win.webContents.toggleDevTools(); });
    win.webContents.on('render-process-gone', async (e, d) => { if (leaving || d.reason === 'clean-exit') return; for (const id of [...writing.keys()]) await dropWrite(id); busy = false; await dialog.showMessageBox(win, { type:'error', title:name, message:'The app stopped and has to start again', detail:'Your film is kept as you work, so it will come back.' }); win.loadURL(HOME + 'index.html'); });
    win.loadURL(HOME + 'index.html');
  }
  app.on('second-instance', (e, argv) => { if (!win) return; if (win.isMinimized()) win.restore(); win.focus(); const p = fromArgs(argv); if (p) win.webContents.send('open-film', grant(p)); });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => { for (const w of writing.values()) try { fs.rmSync(part(w.p), { force:true }); } catch {} });

  // A virus scanner or a folder being synced can hold a file for a moment. Without one of its scripts the app would not start, so ask again before giving up.
  const readSure = async (p, n = 0) => { try { return await fsp.readFile(p); } catch (e) { if (n > 7 || ['ENOENT', 'EISDIR', 'ENOTDIR'].includes(e.code)) throw e; await new Promise(r => setTimeout(r, 40 * (n + 1))); return readSure(p, n + 1); } };
  app.whenReady().then(() => {
    protocol.handle('app', async req => {
      const u = new URL(req.url), no = () => new Response('Not found', { status:404 }); if (u.host !== 'grains' || req.method !== 'GET') return no();
      const film = /^\/__file\/([\w-]+)$/.exec(u.pathname); if (film) { const p = tokens.get(film[1]); return p ? net.fetch(pathToFileURL(p).toString()) : no(); }
      const p = path.normalize(path.join(WEB, decodeURIComponent(u.pathname))); if (!p.startsWith(WEB + path.sep)) return no();
      try { return new Response(await readSure(p), { headers:{ 'content-type':TYPES[path.extname(p).slice(1)] || 'application/octet-stream', 'content-security-policy':RULES, 'x-content-type-options':'nosniff', ...(app.isPackaged ? {} : { 'cache-control':'no-store' }) } }); } catch { return no(); }
    });
    // midiSysex: Electron asks for this name whenever a page wants MIDI, also when it wants no system messages, as here.
    const s = session.defaultSession, OK = ['media', 'display-capture', 'fullscreen', 'screen-wake-lock', 'clipboard-sanitized-write', 'midi', 'midiSysex'], mine = u => typeof u === 'string' && (u + '/').startsWith(HOME);
    s.setPermissionRequestHandler((wc, what, go, d) => go(OK.includes(what) && mine(d.requestingUrl || wc?.getURL()) && !(what === 'media' && d.mediaTypes?.includes('video'))));
    s.setPermissionCheckHandler((wc, what, origin) => OK.includes(what) && mine(origin));
    // This computer: the sound Windows is playing, with no window to choose from. A picture has to come with it, so it gets this window's own, which nothing looks at.
    s.setDisplayMediaRequestHandler((req, go) => { try { if (!req.frame?.url.startsWith(HOME)) return go({}); go({ video:req.frame, audio:'loopback' }); } catch { go({}); } });
    open();
  });
}
