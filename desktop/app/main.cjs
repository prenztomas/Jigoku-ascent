// The Windows app: a window around the finished game. Everything is read from inside the app, nothing from the internet.
const { app, BrowserWindow, Menu, ipcMain, protocol, session } = require('electron');
const path = require('path'), fs = require('fs/promises');
const GAME = path.join(__dirname, 'game'), HOME = 'app://jigoku/index.html';
const KIND = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', mp3: 'audio/mpeg', mp4: 'video/mp4', woff2: 'font/woff2', woff: 'font/woff', txt: 'text/plain; charset=utf-8' };
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu'); // laptops with two graphics chips use the strong one
app.commandLine.appendSwitch('disable-component-update'); app.commandLine.appendSwitch('disable-background-networking');
Menu.setApplicationMenu(null);
async function serve(req) {
  const file = path.normalize(path.join(GAME, decodeURIComponent(new URL(req.url).pathname)));
  if (!file.startsWith(GAME + path.sep)) return new Response('', { status: 403 });
  let body; try { body = await fs.readFile(file); } catch { return new Response('', { status: 404 }); }
  const head = { 'content-type': KIND[path.extname(file).slice(1)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' };
  const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') ?? ''); // films ask for pieces
  if (r) { const a = Number(r[1]), b = Math.min(r[2] ? Number(r[2]) : Infinity, body.length - 1); if (a > b) return new Response('', { status: 416, headers: { 'content-range': `bytes */${body.length}` } }); return new Response(body.subarray(a, b + 1), { status: 206, headers: { ...head, 'content-range': `bytes ${a}-${b}/${body.length}`, 'content-length': String(b - a + 1) } }); }
  return new Response(body, { headers: { ...head, 'content-length': String(body.length) } });
}
let win;
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', serve);
    session.defaultSession.setSpellCheckerEnabled(false); // it would fetch word lists
    session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: /^(https?|wss?|ftp):/.test(d.url) })); // stays offline
    session.defaultSession.setPermissionRequestHandler((_, what, ok) => ok(what === 'pointerLock' || what === 'fullscreen'));
    win = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 450, fullscreen: true, show: false, backgroundColor: '#04090a', title: 'Jigoku Ascent', icon: path.join(GAME, 'icon-512.png'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), spellcheck: false, devTools: false } });
    win.once('ready-to-show', () => win.show());
    const say = () => win.webContents.send('full', win.isFullScreen()); win.on('enter-full-screen', say); win.on('leave-full-screen', say);
    win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && !k.isAutoRepeat && (k.key === 'F11' || k.key === 'Enter' && k.alt)) { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://jigoku/')) e.preventDefault(); });
    ipcMain.on('full?', e => { e.returnValue = win.isFullScreen(); });
    ipcMain.on('full', (_, on) => win.setFullScreen(!!on));
    ipcMain.on('quit', () => win.close());
    void win.loadURL(HOME);
  });
  app.on('window-all-closed', () => app.quit());
}
