const el = document.getElementById('ana');
function ciz(v) {
  if (!v) { el.innerHTML = `<div class="karsilama">${ARI}<h1>Spelling Bee</h1><p>Kocaeli Fen Lisesi</p></div>`; return; }
  if (v.ekran === 'tablo') { el.innerHTML = `<div class="sTablo"><header>${ARI}<div><h1>${esc(v.T.ad)}</h1><p>Kocaeli Fen Lisesi Spelling Bee</p></div></header>${kursuHTML(v.T)}${tabloHTML(v.T, false)}</div>`; return; }
  const yan = y => { const p = v[y]; return `<section class="yan ${y}${v.d.sira === y && !v.d.galip ? ' sirada' : ''}${v.d.galip && v.d.galip !== y ? ' sonuk' : ''}"><h2>${esc(p.ad)}</h2><p>${esc(p.sinif)}</p><div class="puan">${v.d[y].puan}</div>${gostergeHTML(v.d[y], v.k)}</section>`; };
  const g = v.d.galip, s = v.son;
  const isaret = s && (s.s ? { a: `${v.a.ad} bildi`, b: `${v.b.ad} bildi`, iki: 'İkisi de bildi', hic: 'Bilen olmadı' }[s.s] : `${v[s.y].ad} ${s.d ? 'doğru söyledi' : 'yanlış söyledi'}`);
  el.innerHTML = `<div class="arena sArena">${yan('a')}${yan('b')}<div class="ustSerit"><b>${esc(v.tur)}</b><span>${esc(v.ad)}</span></div>
  <div class="orta">${g ? `<small>Kazanan</small><strong class="galipAd">${esc(v[g].ad)}</strong>` : v.k.sure ? `<div class="sure${v.sure <= 5 ? ' az' : ''}">${v.sure}</div>` : ARI}${v.d.uzatma ? '<em>Uzatma</em>' : ''}</div>
  ${s ? `<div class="sonKelime">${petek(s.k)}<span>${esc(s.a)}</span><small>${esc(isaret)}</small></div>` : ''}</div>`;
}
let son = ''; const gel = v => { const j = JSON.stringify(v); if (j !== son) { son = j; ciz(v); } };
api.veriGelince(gel); api.sonVeri().then(gel); ciz(null);
