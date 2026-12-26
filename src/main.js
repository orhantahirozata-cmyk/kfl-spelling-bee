const { app, BrowserWindow, ipcMain, dialog, screen, Menu, shell } = require('electron');
const fs = require('fs'), path = require('path');
let XLSX; const xlsx = () => (XLSX ??= require('xlsx'));
let ana = null, seyirci = null, sonVeri = null;
app.setName('KFL Spelling Bee');
const dosya = () => path.join(app.getPath('userData'), 'veri.json');

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (ana) { if (ana.isMinimized()) ana.restore(); ana.focus(); } });

function pencere(html, ek) {
  const w = new BrowserWindow({
    backgroundColor: '#FFC21A', autoHideMenuBar: true, show: false, icon: path.join(__dirname, 'ikon.png'), ...ek,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', e => e.preventDefault());
  w.webContents.session.setPermissionRequestHandler((_, izin, cb) => cb(izin === 'fullscreen'));
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
  w.loadFile(path.join(__dirname, html));
  return w;
}
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  ana = pencere('index.html', { width: 1360, height: 820, minWidth: 960, minHeight: 600, title: 'KFL Spelling Bee' });
  ana.once('ready-to-show', () => { ana.maximize(); ana.show(); });
  ana.on('closed', () => { ana = null; app.quit(); });
});
app.on('window-all-closed', () => app.quit());

function yaz(p, s) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + '.tmp', s); fs.renameSync(p + '.tmp', p); }
ipcMain.handle('yukle', () => {
  if (!fs.existsSync(dosya())) return { veri: null };
  try { return { veri: JSON.parse(fs.readFileSync(dosya(), 'utf8')) }; }
  catch { const y = dosya().replace('.json', `-bozuk-${Date.now()}.json`); fs.copyFileSync(dosya(), y); return { veri: null, bozuk: y }; }
});
ipcMain.handle('kaydet', (_, v) => { yaz(dosya(), JSON.stringify(v)); return true; });
ipcMain.handle('surum', () => app.getVersion());
ipcMain.handle('klasor', () => shell.showItemInFolder(dosya()));

ipcMain.handle('excelAc', async () => {
  const r = await dialog.showOpenDialog(ana, { title: 'Excel dosyası seç', properties: ['openFile'], filters: [{ name: 'Excel ve CSV', extensions: ['xlsx', 'xls', 'xlsm', 'ods', 'csv'] }] });
  if (r.canceled) return null;
  const f = r.filePaths[0], X = xlsx();
  if (fs.statSync(f).size > 20e6) throw new Error('Dosya çok büyük (en fazla 20 MB)');
  const buf = fs.readFileSync(f); let wb;
  if (/\.csv$/i.test(f)) {
    let s = new TextDecoder('utf-8').decode(buf); if (s.includes('\uFFFD')) s = new TextDecoder('windows-1254').decode(buf);
    wb = X.read(s, { type: 'string', raw: true });
  } else wb = X.read(buf, { type: 'buffer' });
  return { ad: path.basename(f), sayfalar: wb.SheetNames.map(n => X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '', blankrows: false }).slice(0, 5000)) };
});
ipcMain.handle('excelKaydet', async (_, { ad, sayfalar }) => {
  const r = await dialog.showSaveDialog(ana, { defaultPath: path.join(app.getPath('documents'), ad), filters: [{ name: 'Excel', extensions: ['xlsx'] }] });
  if (r.canceled) return null;
  const X = xlsx(), wb = X.utils.book_new();
  for (const s of sayfalar) {
    const ws = X.utils.aoa_to_sheet(s.satirlar);
    ws['!cols'] = s.satirlar[0].map((_, i) => ({ wch: Math.min(50, Math.max(...s.satirlar.map(q => String(q[i] ?? '').length)) + 3) }));
    X.utils.book_append_sheet(wb, ws, s.ad);
  }
  fs.writeFileSync(r.filePath, X.write(wb, { type: 'buffer', bookType: 'xlsx' })); return r.filePath;
});
ipcMain.handle('yedekAl', async (_, v) => {
  const r = await dialog.showSaveDialog(ana, { defaultPath: path.join(app.getPath('documents'), 'spelling-bee-yedek.json'), filters: [{ name: 'Yedek', extensions: ['json'] }] });
  if (r.canceled) return null; yaz(r.filePath, JSON.stringify(v)); return r.filePath;
});
ipcMain.handle('yedekAc', async () => {
  const r = await dialog.showOpenDialog(ana, { properties: ['openFile'], filters: [{ name: 'Yedek', extensions: ['json'] }] });
  return r.canceled ? null : JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
});

ipcMain.handle('seyirciAc', () => {
  if (seyirci) { seyirci.close(); return false; }
  const bu = screen.getDisplayMatching(ana.getBounds()), diger = screen.getAllDisplays().find(d => d.id !== bu.id);
  const b = (diger || bu).workArea;
  seyirci = pencere('seyirci.html', { x: b.x + 40, y: b.y + 40, width: Math.min(1280, b.width - 80), height: Math.min(720, b.height - 80), title: 'Spelling Bee — Yansıtma' });
  seyirci.once('ready-to-show', () => { seyirci.show(); if (diger) seyirci.setFullScreen(true); else ana.focus(); });
  seyirci.on('closed', () => { seyirci = null; ana?.webContents.send('seyirciKapandi'); });
  return true;
});
ipcMain.on('seyirciVeri', (_, v) => { sonVeri = v; seyirci?.webContents.send('veri', v); });
ipcMain.handle('sonVeri', () => sonVeri);
