const { contextBridge, ipcRenderer: r } = require('electron');
const api = {};
for (const k of ['yukle', 'kaydet', 'surum', 'klasor', 'excelAc', 'excelKaydet', 'yedekAl', 'yedekAc', 'seyirciAc', 'sonVeri']) api[k] = v => r.invoke(k, v);
api.seyirciVeri = v => r.send('seyirciVeri', v);
api.veriGelince = f => r.on('veri', (_, v) => f(v));
api.seyirciKapaninca = f => r.on('seyirciKapandi', () => f());
contextBridge.exposeInMainWorld('api', api);
