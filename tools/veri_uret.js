// kelimeler.txt -> src/kelimeler.js
const fs = require('fs'), p = require('path');
const tur = { i: 'isim', f: 'fiil', s: 'sıfat', z: 'zarf' }, sev = { kolay: 1, orta: 2, zor: 3, uzman: 4 };
let d = 0; const out = [];
for (const l of fs.readFileSync(p.join(__dirname, 'kelimeler.txt'), 'utf8').split(/\r?\n/)) {
  if (l.startsWith('#')) { d = sev[l.slice(1).trim()]; continue; }
  if (!l) continue; const [w, t, a, c] = l.split('|'); out.push([w, d, tur[t], a, c]);
}
fs.writeFileSync(p.join(__dirname, '../src/kelimeler.js'), 'window.KELIMELER=' + JSON.stringify(out).replace(/\],\[/g, '],\n[') + ';\n');
console.log(out.length);
