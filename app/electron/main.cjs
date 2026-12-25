// Desktop shell: shows dist/ in a window. The page gets no access to Node or the file system.
const { app, BrowserWindow, Menu, net, protocol, session } = require('electron');
const path = require('node:path'), { pathToFileURL } = require('node:url');
const root = path.join(__dirname, 'dist');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(() => {
  protocol.handle('app', req => {
    const file = path.join(root, decodeURIComponent(new URL(req.url).pathname).replace(/^\/$/, '/index.html'));
    return file.startsWith(root + path.sep) ? net.fetch(pathToFileURL(file).toString()) : new Response('', { status: 404 });
  });
  session.defaultSession.setPermissionRequestHandler((_w, what, done) => done(what === 'fullscreen'));
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
  const open = () => {
    const w = new BrowserWindow({ width: 1080, height: 800, minWidth: 360, minHeight: 280, backgroundColor: '#0a100d', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://game/')) e.preventDefault(); });
    void w.loadURL('app://game/');
  };
  open(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) open(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
