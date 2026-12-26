const { _electron } = require('playwright-core'), fs = require('fs'), path = require('path');
(async () => { const r = path.join(__dirname, '..'), svg = fs.readFileSync(r + '/src/ortak.js', 'utf8').match(/const ARI = `(.*?)`/)[1].replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"');
  const a = await _electron.launch({ args: [r, '--user-data-dir=' + path.join(require('os').tmpdir(), 'kfl-ikon')] }), w = await a.firstWindow();
  const u = await w.evaluate(s => new Promise(c => { const i = new Image(); i.onload = () => { const k = document.createElement('canvas'); k.width = k.height = 512; k.getContext('2d').drawImage(i, 0, 0, 512, 512); c(k.toDataURL()); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(s); }), svg);
  const b = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(r + '/build/icon.png', b); fs.writeFileSync(r + '/src/ikon.png', b); await a.close(); console.log('ikon', b.length); })();
