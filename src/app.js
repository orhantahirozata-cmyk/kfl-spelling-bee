const $ = (s, k = document) => k.querySelector(s), ana = $('#ana'), ust = $('#ust'), pen = $('#pencere');
const SEV = { 1: 'Kolay', 2: 'Orta', 3: 'Zor', 4: 'Uzman' };
const yeniId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const BOS = () => ({ ogrenciler: [], turnuvalar: [], ozel: [], kapali: [], ayar: { kural: {}, gizli: false, sesHizi: 1 } });
let DB = BOS(), S = { sayfa: 'yarismalar' }, surum = '', seyirciAcik = false;
const say = { sn: 0, calisiyor: false, h: null };

const kaydet = () => api.kaydet(DB).catch(e => bildir('Kaydedilemedi: ' + e.message, true));
let bT; function bildir(m, hata) { const b = $('#bildirim'); b.textContent = m; b.className = 'acik' + (hata ? ' hata' : ''); clearTimeout(bT); bT = setTimeout(() => b.className = '', hata ? 6000 : 2800); }
const hataMetni = e => String(e.message || e).replace(/^Error invoking remote method '\w+': (Error: )?/, '');
const T = () => DB.turnuvalar.find(t => t.id === S.tid);
const macBul = y => y === 'u' ? T().ucuncu : T().turlar[+y.split('-')[0]][+y.split('-')[1]];
const macYolu = m => m.ucuncu ? 'u' : m.tur + '-' + m.no;
function kelimeler() {
  const k = new Set(DB.kapali), o = new Set(DB.ozel.map(x => x.k));
  return [...KELIMELER.filter(x => !o.has(x[0])).map(([k, z, t, a, c]) => ({ k, z, t, a, c, hazir: true })), ...DB.ozel].map(x => ({ ...x, acik: !k.has(x.k) }));
}

/* ---------- Ses ---------- */
let calan = null;
function oku(w, cumle) {
  if (!w) return; if (calan) calan.pause(); speechSynthesis.cancel();
  if (KELIMELER.some(x => x[0] === w.k) && !DB.ozel.some(x => x.k === w.k)) {
    calan = new Audio('ses/' + encodeURIComponent(w.k) + (cumle ? '_c' : '') + '.ogg'); calan.playbackRate = DB.ayar.sesHizi;
    calan.play().catch(e => { if (e.name !== 'AbortError') bildir('Ses çalınamadı', true); });
  } else {
    const ses = speechSynthesis.getVoices().find(v => v.lang.startsWith('en'));
    if (!ses) return bildir('Bu kelime sizin eklediğiniz bir kelime ve bilgisayarda İngilizce ses yok. Kelimeyi öğretmen okumalı.', true);
    const u = new SpeechSynthesisUtterance(cumle ? w.c : w.k); u.voice = ses; u.lang = ses.lang; u.rate = .85 * DB.ayar.sesHizi; speechSynthesis.speak(u);
  }
}
function zil() { const c = new AudioContext(), t = c.currentTime; [0, .22].forEach(d => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 520; g.gain.setValueAtTime(.25, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .2); o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + .2); }); setTimeout(() => c.close(), 900); }

/* ---------- Çerçeve ---------- */
function git(sayfa, ek = {}) { sureDur(); S = { sayfa, ...ek }; ciz(); window.scrollTo(0, 0); }
function ciz() {
  document.body.classList.toggle('macta', S.sayfa === 'mac');
  const grup = { yarismalar: 'yarismalar', yeni: 'yarismalar', turnuva: 'yarismalar' }[S.sayfa] || S.sayfa;
  ust.innerHTML = S.sayfa === 'mac' ? '' : `<div class="marka">${ARI}<div><strong>Spelling Bee</strong><span>Kocaeli Fen Lisesi</span></div></div><nav>${[['yarismalar', 'Yarışmalar'], ['ogrenciler', 'Öğrenciler'], ['kelimeler', 'Kelimeler'], ['ayarlar', 'Ayarlar']].map(([k, a]) => `<button data-is="git" data-v="${k}" ${grup === k ? 'aria-current="page"' : ''}>${a}</button>`).join('')}</nav>`;
  ana.className = 's-' + S.sayfa; ana.innerHTML = SAYFA[S.sayfa](); yansit();
}
function yansit() {
  if (S.sayfa === 'mac') {
    const t = T(), m = macBul(S.mac), k = Core.macKurali(t, m), o = m.olaylar.at(-1);
    api.seyirciVeri({ ekran: 'mac', ad: t.ad, tur: m.ucuncu ? 'Üçüncülük maçı' : Core.turAdi(t, m.tur), a: kisi(t, m.a), b: kisi(t, m.b), d: Core.durum(m, k), k, sure: say.sn, son: o ? { k: o.w.k, a: o.w.a, s: o.s, y: o.y, d: o.d } : null });
  } else if (S.sayfa === 'turnuva') api.seyirciVeri({ ekran: 'tablo', T: { ...T(), kullanilan: [], turlar: T().turlar.map(r => r.map(m => ({ ...m, olaylar: [], simdi: null }))), ucuncu: T().ucuncu && { ...T().ucuncu, olaylar: [], simdi: null } } });
  else api.seyirciVeri(null);
}
const bosDurum = (b, m, d) => `<div class="bosluk">${ARI}<h2>${b}</h2><p>${m}</p>${d || ''}</div>`;

/* ---------- Sayfalar ---------- */
const SAYFA = {
  yarismalar() {
    const L = DB.turnuvalar.slice().reverse();
    return `<div class="baslik"><h1>Yarışmalar</h1><button class="bas" data-is="yeni">Yarışma oluştur</button></div>` + (L.length ? `<div class="kartlar">${L.map(t => {
      const s = Core.siralama(t), M = Core.tumMaclar(t).filter(m => !m.bay), b = M.filter(m => m.kazanan).length;
      return `<article class="kart"><button class="kartAc" data-is="turnuvaAc" data-v="${t.id}"><h2>${esc(t.ad)}</h2><p>${new Date(t.tarih).toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' })} · ${Object.keys(t.isimler).length} öğrenci</p><div class="ilerleme"><i style="width:${100 * b / M.length}%"></i></div><p class="alt">${s ? `Şampiyon: <b>${esc(kisi(t, s.bir).ad)}</b>` : `${M.length} maçın ${b} tanesi oynandı`}</p></button><button class="sil" data-is="turnuvaSil" data-v="${t.id}" aria-label="${esc(t.ad)} yarışmasını sil">Sil</button></article>`;
    }).join('')}</div>` : bosDurum('Henüz yarışma yok', DB.ogrenciler.length ? 'Katılacak öğrencileri seçin, eşleşmeler kendiliğinden hazırlansın.' : 'Önce öğrencileri ekleyin, sonra yarışmayı oluşturun.', DB.ogrenciler.length ? '' : '<button class="bas" data-is="git" data-v="ogrenciler">Öğrenci ekle</button>'));
  },
  ogrenciler() {
    return `<div class="baslik"><h1>Öğrenciler <span class="adet">${DB.ogrenciler.length}</span></h1><div class="sira"><button data-is="sablon">Örnek Excel indir</button><button class="bas" data-is="excelOgr">Excel'den aktar</button></div></div>
    <form class="ekle" data-form="ogr"><label>Ad soyad<input name="ad" required maxlength="60" autocomplete="off"></label><label class="dar">Sınıf<input name="sinif" maxlength="12" placeholder="9/A" autocomplete="off"></label><label class="dar">Numara<input name="no" maxlength="10" autocomplete="off"></label><button class="bas">Öğrenciyi ekle</button></form>
    ${DB.ogrenciler.length ? `<div class="arac"><input type="search" data-ara="ogr" placeholder="İsim, sınıf ya da numara ara" aria-label="Öğrenci ara"><button class="sil" data-is="ogrHepsiSil">Tümünü sil</button></div><div class="liste" id="ogrListe">${ogrSatir('')}</div>` : bosDurum('Kayıtlı öğrenci yok', "Yukarıdan tek tek ekleyin ya da sınıf listesini Excel'den aktarın. e-Okul sınıf listeleri de okunur.")}`;
  },
  yeni() {
    const y = S.y, sinif = [...new Set(DB.ogrenciler.map(o => o.sinif))].sort((a, b) => a.localeCompare(b, 'tr', { numeric: true })), n = y.sec.size;
    return `<div class="baslik"><h1>Yarışma oluştur</h1></div><div class="ikili"><section class="panel"><h2>Katılacak öğrenciler</h2>
    <div class="arac"><input type="search" data-ara="sec" value="${esc(y.ara)}" placeholder="Öğrenci ara" aria-label="Öğrenci ara"></div>
    <div class="cipler"><button data-is="secHepsi">Tümünü seç</button><button data-is="secHic">Seçimi temizle</button>${sinif.filter(Boolean).map(s => `<button data-is="secSinif" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <div class="secliste" id="secListe">${secSatir()}</div></section>
    <section class="panel kuralPanel"><label>Yarışma adı<input id="yAd" value="${esc(y.ad)}" maxlength="60"></label>${kuralForm(y.k)}</section></div>
    <footer class="alt-cubuk"><p id="secOzet">${secOzet(n)}</p><button data-is="git" data-v="yarismalar">Vazgeç</button><button class="bas" data-is="kur" ${n < 2 ? 'disabled' : ''}>Turnuvayı hazırla</button></footer>`;
  },
  turnuva() {
    const t = T(), s = Core.siradaki(t);
    return `<div class="baslik"><div><h1>${esc(t.ad)}</h1><p>${esc(kuralOzet(t.kurallar))}</p></div><div class="sira">${s ? '<button data-is="kuralDuzenle">Kurallar</button>' : ''}<button data-is="yansitma">${seyirciAcik ? 'Yansıtmayı kapat' : 'Yansıtma ekranı'}</button><button data-is="sonucExcel">Sonuçları Excel'e aktar</button>${s ? `<button class="bas" data-is="macAc" data-v="${macYolu(s)}">${s.olaylar.length ? 'Maça devam et' : 'Sıradaki maçı başlat'}</button>` : ''}</div></div>${kursuHTML(t)}${tabloHTML(t, true)}`;
  },
  mac() {
    const t = T(), m = macBul(S.mac), k = Core.macKurali(t, m), d = Core.durum(m, k), w = m.simdi, g = DB.ayar.gizli, bitti = d.galip, son = m.olaylar.at(-1);
    const yan = y => { const p = kisi(t, m[y]); return `<section class="yan ${y}${d.sira === y && !bitti ? ' sirada' : ''}${bitti && bitti !== y ? ' sonuk' : ''}"><h2>${esc(p.ad)}</h2><p>${esc(p.sinif)}</p><div class="puan">${d[y].puan}</div>${gostergeHTML(d[y], k)}<p class="ist">${d[y].dogru} doğru, ${d[y].yanlis} yanlış</p>${!bitti && k.oynanis === 'ortak' ? `<button class="bildi" data-is="isle" data-v="${y}">Doğru yaptı <kbd>${y === 'a' ? '←' : '→'}</kbd></button>` : ''}</section>`; };
    const z = m.zor ?? 'oto';
    const kart = bitti ? `<div class="orta"><small>Maçı kazanan</small><strong class="galipAd">${esc(kisi(t, m[bitti]).ad)}</strong><p>${d.a.puan} – ${d.b.puan}</p><button class="bas" data-is="onayla" data-v="${bitti}">Sonucu onayla</button><button data-is="geriAl">Son kararı geri al</button></div>`
      : !w ? '<div class="orta"><p>Açık kelime kalmadı. Kelimeler sayfasından kelime açın.</p></div>'
      : `<div class="orta"><div class="kUst"><span class="sv z${w.z}">${SEV[w.z]}</span><span>${d.uzatma ? 'Uzatma' : (d.tur + 1) + '. tur'}</span>${k.sure ? `<button class="sure${say.sn <= 5 ? ' az' : ''}" id="sure" data-is="sure" title="Süreyi başlat / durdur (T)">${say.sn}</button>` : ''}</div>
      ${g ? '<div class="gizli">Kelime gizli</div>' : `${petek(w.k)}<p class="anlam">${[w.t, w.a].filter(Boolean).map(esc).join(' · ')}</p>${w.c ? `<p class="cumle" lang="en">${esc(w.c)}</p>` : ''}`}
      <div class="sira merkez"><button class="bas" data-is="oku">Kelimeyi oku <kbd>Boşluk</kbd></button>${w.c ? '<button data-is="okuC">Cümleyi oku <kbd>C</kbd></button>' : ''}<button data-is="degistir">Kelimeyi değiştir</button></div></div>`;
    return `<div class="arena">${yan('a')}${yan('b')}<div class="ustSerit"><button data-is="turnuvaAc" data-v="${t.id}">Turnuvaya dön</button><b>${m.ucuncu ? 'Üçüncülük maçı' : Core.turAdi(t, m.tur)}</b><span>${esc(kuralOzet(k))}</span>
      <label>Zorluk<select data-deg="macZor">${[['oto', 'Kurala göre'], ['karisik', 'Karışık'], [1, 'Kolay'], [2, 'Orta'], [3, 'Zor'], [4, 'Uzman']].map(([v, a]) => `<option value="${v}" ${String(z) === String(v) ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
      <button data-is="gizle" aria-pressed="${g}">${g ? 'Kelimeyi göster' : 'Kelimeyi gizle'}</button><button data-is="yansitma">${seyirciAcik ? 'Yansıtmayı kapat' : 'Yansıtma ekranı'}</button><button data-is="elle">Kazananı elle seç</button></div>
      ${kart}<div class="altSerit">${!bitti && w ? (k.oynanis === 'ortak' ? '<button data-is="isle" data-v="iki">İkisi de doğru <kbd>↑</kbd></button><button data-is="isle" data-v="hic">İkisi de yanlış <kbd>↓</kbd></button>' : `<span class="kimde">Sıra: ${esc(kisi(t, m[d.sira]).ad)}</span><button class="dogru" data-is="isle" data-v="dogru">Doğru <kbd>↑</kbd></button><button class="yanlis" data-is="isle" data-v="yanlis">Yanlış <kbd>↓</kbd></button>`) : ''}${m.olaylar.length && !bitti ? '<button data-is="geriAl">Geri al <kbd>Ctrl Z</kbd></button>' : ''}${son && !bitti ? `<span class="onceki">Önceki kelime: <b lang="en">${esc(son.w.k)}</b></span>` : ''}</div></div>`;
  },
  kelimeler() {
    const L = kelimeler();
    return `<div class="baslik"><h1>Kelimeler <span class="adet">${L.length}</span></h1><div class="sira"><button data-is="kelSablon">Örnek Excel indir</button><button class="bas" data-is="excelKel">Excel'den aktar</button></div></div>
    <form class="ekle" data-form="kel"><label>Kelime<input name="k" required maxlength="40" lang="en" autocomplete="off" spellcheck="false"></label><label class="dar">Zorluk<select name="z">${[1, 2, 3, 4].map(z => `<option value="${z}">${SEV[z]}</option>`).join('')}</select></label><label>Türkçe anlamı<input name="a" maxlength="80" autocomplete="off"></label><label>Örnek cümle<input name="c" maxlength="200" lang="en" autocomplete="off"></label><button class="bas">Kelimeyi ekle</button></form>
    <div class="arac"><input type="search" data-ara="kel" placeholder="Kelime ya da anlam ara" aria-label="Kelime ara"><div class="cipler">${[0, 1, 2, 3, 4].map(z => `<button data-is="kelSev" data-v="${z}" aria-pressed="${(S.z || 0) === z}">${z ? `${SEV[z]} (${L.filter(x => x.z === z).length})` : 'Hepsi'}</button>`).join('')}</div></div>
    <p class="not">Kapalı kelimeler yarışmada çıkmaz.</p><div class="liste" id="kelListe">${kelSatir()}</div>`;
  },
  ayarlar() {
    return `<div class="baslik"><h1>Ayarlar</h1></div><section class="panel ayar"><h2>Maç ekranı</h2>
    <label class="kutu"><input type="checkbox" data-deg="gizli" ${DB.ayar.gizli ? 'checked' : ''}> Kelime maç ekranında gizli başlasın</label><p class="not">Öğretmen ekranı tahtaya yansıyorsa açın. İkinci ekran varsa bunun yerine "Yansıtma ekranı" kullanılabilir; o ekranda kelime ancak karar verildikten sonra görünür.</p>
    <label class="dar">Okuma hızı<select data-deg="hiz">${[[.75, 'Yavaş'], [1, 'Normal'], [1.2, 'Hızlı']].map(([v, a]) => `<option value="${v}" ${DB.ayar.sesHizi === v ? 'selected' : ''}>${a}</option>`).join('')}</select></label></section>
    <section class="panel ayar"><h2>Veriler</h2><p class="not">Öğrenciler ve yarışmalar yalnız bu bilgisayarda saklanır.</p><div class="sira"><button data-is="yedekAl">Yedek al</button><button data-is="yedekAc">Yedekten geri yükle</button><button data-is="klasor">Veri klasörünü aç</button></div></section>
    <footer class="kunye">Kocaeli Fen Lisesi Spelling Bee ${esc(surum)}<br>Uygulamayı yapan: Orhan Tahir Özata</footer>`;
  }
};
const uyar = (o, q) => !q || Core.sade([o.ad, o.sinif, o.no].join(' ')).includes(Core.sade(q));
const sirali = () => DB.ogrenciler.slice().sort((a, b) => a.sinif.localeCompare(b.sinif, 'tr', { numeric: true }) || a.ad.localeCompare(b.ad, 'tr'));
const ogrSatir = q => sirali().filter(o => uyar(o, q)).map(o => `<div class="satir"><b>${esc(o.ad)}</b><span>${esc(o.sinif)}</span><span>${esc(o.no)}</span><button data-is="ogrDuz" data-v="${o.id}">Düzenle</button><button class="sil" data-is="ogrSil" data-v="${o.id}">Sil</button></div>`).join('') || '<p class="yok">Eşleşen öğrenci yok.</p>';
const secSatir = () => sirali().filter(o => uyar(o, S.y.ara)).map(o => `<label class="satir"><input type="checkbox" data-deg="sec" value="${o.id}" ${S.y.sec.has(o.id) ? 'checked' : ''}><b>${esc(o.ad)}</b><span>${esc(o.sinif)}</span></label>`).join('') || `<p class="yok">${DB.ogrenciler.length ? 'Eşleşen öğrenci yok.' : 'Kayıtlı öğrenci yok. Önce Öğrenciler sayfasından ekleyin.'}</p>`;
function secOzet(n) {
  if (n < 2) return `<b>${n} öğrenci seçildi.</b> En az 2 öğrenci gerekli.`;
  let b = 2; while (b < n) b *= 2; const tur = Math.log2(b), bay = b - n, m = n - 1 + (S.y.k.ucunculuk && n >= 4 ? 1 : 0);
  return `<b>${n} öğrenci, ${tur} tur, ${m} maç.</b>${bay ? ` ${bay} öğrenci ilk turu rakipsiz geçer.` : ''}`;
}
function kelSatir() {
  const q = Core.sade(S.q || '');
  return kelimeler().filter(x => (!S.z || x.z === S.z) && (!q || x.k.toLowerCase().includes(q.replace(/ı/g, 'i')) || Core.sade(x.a).includes(q))).sort((a, b) => a.k.localeCompare(b.k, 'en')).map(x => `<div class="satir kel${x.acik ? '' : ' kapali'}"><b lang="en">${esc(x.k)}</b><span class="sv z${x.z}">${SEV[x.z]}</span><span class="genis">${esc(x.a)}</span><button data-is="dinle" data-v="${esc(x.k)}">Dinle</button><button data-is="kelAc" data-v="${esc(x.k)}">${x.acik ? 'Kapat' : 'Aç'}</button>${x.hazir ? '' : `<button class="sil" data-is="kelSil" data-v="${esc(x.k)}">Sil</button>`}</div>`).join('') || '<p class="yok">Eşleşen kelime yok.</p>';
}
function kuralForm(k) {
  const r = (ad, v, b, a) => `<label class="secenek"><input type="radio" name="${ad}" value="${v}" ${String(k[ad]) === String(v) ? 'checked' : ''}><span><b>${b}</b>${a ? `<small>${a}</small>` : ''}</span></label>`;
  const n = (ad, e, min, max, a = '') => `<label class="sayi" data-g="${ad}">${e}<input type="number" name="${ad}" min="${min}" max="${max}" value="${k[ad]}" required>${a}</label>`;
  const c = (ad, e) => `<label class="kutu"><input type="checkbox" name="${ad}" ${k[ad] ? 'checked' : ''}> ${e}</label>`;
  return `<form id="kural" data-kazanma="${k.kazanma}"><fieldset><legend>Oynanış</legend>${r('oynanis', 'ortak', 'Aynı kelime', 'İki öğrenci aynı kelimeyi yazar, öğretmen doğru yapanı seçer.')}${r('oynanis', 'sirali', 'Sırayla', 'Her öğrenciye kendi kelimesi gelir, öğretmen doğru ya da yanlış der.')}</fieldset>
  <fieldset><legend>Maçı kim kazanır?</legend>${r('kazanma', 'puan', 'Hedef puana ilk ulaşan')}${r('kazanma', 'tur', 'Belirli tur sonunda önde olan', 'Eşitlikte fark oluşana kadar sürer.')}${r('kazanma', 'can', 'Yanlış hakkı bitmeyen')}
  <div class="sayilar">${n('hedef', 'Hedef puan', 1, 50)}${n('fark', 'En az puan farkı', 1, 5)}${n('turSayisi', 'Tur sayısı', 1, 50)}${n('can', 'Yanlış hakkı', 1, 20)}${n('ceza', 'Yanlışta silinen puan', 0, 5)}${n('sure', 'Kelime süresi (sn, 0 = süresiz)', 0, 300)}</div>
  ${c('finalFarkli', 'Final daha uzun olsun')}<div class="sayilar finalH" ${k.finalFarkli ? '' : 'hidden'}>${n('finalHedef', 'Finaldeki sayı (puan, tur ya da hak)', 1, 50)}</div></fieldset>
  <fieldset><legend>Kelimeler</legend><label>Zorluk<select name="zorluk">${[['artan', 'Turlar ilerledikçe zorlaşsın'], ['karisik', 'Rastgele, hepsinden'], [1, 'Kolay'], [2, 'Orta'], [3, 'Zor'], [4, 'Uzman']].map(([v, a]) => `<option value="${v}" ${String(k.zorluk) === String(v) ? 'selected' : ''}>${a}</option>`).join('')}</select></label></fieldset>
  ${S.sayfa === 'yeni' ? `<fieldset><legend>Turnuva</legend><label>Eşleşme<select name="eslesme"><option value="rastgele">Kura ile</option><option value="liste" ${k.eslesme === 'liste' ? 'selected' : ''}>Listedeki sırayla</option></select></label>${c('ucunculuk', 'Üçüncülük maçı yapılsın')}</fieldset>` : ''}</form>`;
}
function kuralOku(f, eski) {
  const k = { ...eski };
  for (const e of f.elements) { if (!e.name || (e.type === 'radio' && !e.checked)) continue;
    k[e.name] = e.type === 'checkbox' ? e.checked : e.type === 'number' ? Math.min(+e.max, Math.max(+e.min, Math.round(+e.value || 0))) : e.value; }
  return k;
}

/* ---------- Pencereler ---------- */
function sor(baslik, govde, tamam, tehlike) {
  return new Promise(c => {
    pen.innerHTML = `<form method="dialog"><h2>${baslik}</h2>${govde}<div class="sira son"><button value="" formnovalidate>Vazgeç</button><button class="bas${tehlike ? ' tehlike' : ''}" value="1">${tamam}</button></div></form>`;
    pen.returnValue = ''; pen.onclose = () => c(pen.returnValue === '1' ? pen : null); pen.showModal();
  });
}

/* ---------- Maç ---------- */
function kelimeCek(m) {
  const t = T(), z = m.zor && m.zor !== 'oto' ? (m.zor === 'karisik' ? 'karisik' : +m.zor) : Core.zorlukSec(t, m);
  m.simdi = Core.kelimeSec(t, kelimeler().filter(x => x.acik), z); sureKur(m);
}
function sureKur(m) { sureDur(); say.sn = Core.macKurali(T(), m).sure; }
function sureDur() { clearInterval(say.h); say.h = null; }
function sureBas() {
  if (say.h) return sureDur(); if (!say.sn) sureKur(macBul(S.mac));
  say.h = setInterval(() => { say.sn--; const e = $('#sure'); if (e) { e.textContent = say.sn; e.classList.toggle('az', say.sn <= 5); } if (say.sn <= 0) { sureDur(); zil(); bildir('Süre doldu'); } yansit(); }, 1000);
}
function isle(v) {
  const t = T(), m = macBul(S.mac), k = Core.macKurali(t, m), d = Core.durum(m, k); if (d.galip || !m.simdi || m.kazanan) return;
  const w = m.simdi, o = k.oynanis === 'ortak' ? { w, s: v } : { w, y: d.sira, d: v === 'dogru' };
  if (!m.basladi) { m.basladi = true; m.kural = { ...t.kurallar }; }
  m.olaylar.push(o);
  if (Core.durum(m, Core.macKurali(t, m)).galip) { m.simdi = null; sureDur(); } else kelimeCek(m);
  kaydet(); ciz();
}
function geriAl() {
  const m = macBul(S.mac), o = m.olaylar.pop(); if (!o) return;
  if (m.simdi) T().kullanilan = T().kullanilan.filter(x => x !== m.simdi.k);
  m.simdi = o.w; if (!m.olaylar.length) { m.basladi = false; delete m.kural; } sureKur(m); kaydet(); ciz();
}

/* ---------- İşlemler ---------- */
const IS = {
  git: v => git(v),
  yeni() { const n = new Date(); git('yeni', { y: { ad: 'Spelling Bee ' + n.toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' }), sec: new Set(), ara: '', k: { ...Core.VARSAYILAN, ...DB.ayar.kural } } }); },
  secHepsi() { sirali().filter(o => uyar(o, S.y.ara)).forEach(o => S.y.sec.add(o.id)); secTaze(); },
  secHic() { S.y.sec.clear(); secTaze(); },
  secSinif(v) { const L = DB.ogrenciler.filter(o => o.sinif === v), hep = L.every(o => S.y.sec.has(o.id)); L.forEach(o => hep ? S.y.sec.delete(o.id) : S.y.sec.add(o.id)); secTaze(); },
  kur() {
    const f = $('#kural'); if (!f.reportValidity()) return;
    const y = S.y, k = kuralOku(f, y.k), L = sirali().filter(o => y.sec.has(o.id)), t = Core.turnuvaKur(L.map(o => o.id), k);
    Object.assign(t, { id: yeniId(), ad: $('#yAd').value.trim() || 'Spelling Bee', tarih: Date.now(), isimler: Object.fromEntries(L.map(o => [o.id, { ad: o.ad, sinif: o.sinif }])) });
    DB.turnuvalar.push(t); DB.ayar.kural = k; kaydet(); git('turnuva', { tid: t.id });
  },
  turnuvaAc: v => git('turnuva', { tid: v }),
  async turnuvaSil(v) { const t = DB.turnuvalar.find(x => x.id === v); if (await sor('Yarışma silinsin mi?', `<p>${esc(t.ad)} yarışması ve sonuçları kalıcı olarak silinir.</p>`, 'Yarışmayı sil', true)) { DB.turnuvalar = DB.turnuvalar.filter(x => x !== t); kaydet(); ciz(); } },
  async kuralDuzenle() { const t = T(), p = await sor('Kurallar', '<p class="not">Değişiklik, henüz başlamamış maçlarda geçerli olur.</p>' + kuralForm(t.kurallar).replace('<form', '<div').replace('</form>', '</div>'), 'Kuralları kaydet'); if (p) { t.kurallar = kuralOku($('form', p), t.kurallar); DB.ayar.kural = t.kurallar; kaydet(); ciz(); } },
  async macAc(v) {
    const t = T(), m = macBul(v);
    if (m.kazanan) {
      const ad = esc(kisi(t, m[m.kazanan]).ad), L = m.olaylar.map(o => `<li><b lang="en">${esc(o.w.k)}</b> ${esc(o.s ? { a: kisi(t, m.a).ad, b: kisi(t, m.b).ad, iki: 'İkisi de doğru', hic: 'İkisi de yanlış' }[o.s] : kisi(t, m[o.y]).ad + (o.d ? ': doğru' : ': yanlış'))}</li>`).join(''), g = Core.geriAcilabilir(t, m);
      const h = `<p>Kazanan: <b>${ad}</b> (${m.skor.join(' – ')})${m.elle ? ', öğretmen kararıyla' : ''}</p><ol class="gecmis">${L}</ol>`;
      if (!g) { await sor('Maç sonucu', h + '<p class="not">Sonraki maç başladığı için bu maç yeniden açılamaz.</p>', 'Tamam'); return; }
      if (!await sor('Maç sonucu', h, 'Maçı yeniden aç')) return; Core.geriAc(t, m);
    }
    S = { sayfa: 'mac', tid: t.id, mac: v }; if (!m.simdi && !Core.durum(m, Core.macKurali(t, m)).galip) kelimeCek(m); else sureKur(m); kaydet(); ciz();
  },
  isle, geriAl, oku: () => oku(macBul(S.mac).simdi), okuC: () => oku(macBul(S.mac).simdi, true), sure: () => sureBas(),
  degistir() { kelimeCek(macBul(S.mac)); kaydet(); ciz(); },
  gizle() { DB.ayar.gizli = !DB.ayar.gizli; kaydet(); ciz(); },
  onayla(v) { Core.bitir(T(), macBul(S.mac), v); kaydet(); git('turnuva', { tid: S.tid }); },
  async elle() {
    const t = T(), m = macBul(S.mac), r = y => `<label class="secenek"><input type="radio" name="g" value="${y}" required><span><b>${esc(kisi(t, m[y]).ad)}</b><small>${esc(kisi(t, m[y]).sinif)}</small></span></label>`;
    const p = await sor('Maçı kim kazandı?', `<p class="not">Rakip gelmediğinde ya da maç yarıda kaldığında kullanın.</p>${r('a')}${r('b')}`, 'Kazananı kaydet');
    if (p) { const v = $('input[name=g]:checked', p).value; Core.bitir(t, m, v, true); kaydet(); git('turnuva', { tid: t.id }); }
  },
  async yansitma() { seyirciAcik = await api.seyirciAc(); ciz(); },
  async sonucExcel() {
    const t = T(), s = Core.siralama(t), M = Core.tumMaclar(t), ad = id => id === null ? '' : kisi(t, id).ad;
    const D = [['Derece', 'Ad Soyad', 'Sınıf']]; if (s) [[1, s.bir], [2, s.iki], ...s.uc.map(x => [3, x])].forEach(([d, x]) => D.push([d, ad(x), kisi(t, x).sinif]));
    const r = await api.excelKaydet({ ad: t.ad.replace(/[\\/:*?"<>|]/g, '-') + '.xlsx', sayfalar: [{ ad: 'Dereceler', satirlar: D },
      { ad: 'Maçlar', satirlar: [['Tur', 'Birinci taraf', 'İkinci taraf', 'Skor', 'Kazanan'], ...M.map(m => [m.ucuncu ? 'Üçüncülük maçı' : Core.turAdi(t, m.tur), ad(m.a), m.bay ? 'Rakipsiz' : ad(m.b), m.skor ? m.skor.join(' - ') : '', m.kazanan ? ad(m[m.kazanan]) : ''])] },
      { ad: 'Kelimeler', satirlar: [['Tur', 'Kelime', 'Sonuç'], ...M.flatMap(m => m.olaylar.map(o => [m.ucuncu ? 'Üçüncülük maçı' : Core.turAdi(t, m.tur), o.w.k, o.s ? { a: ad(m.a) + ' bildi', b: ad(m.b) + ' bildi', iki: 'İkisi de bildi', hic: 'Bilen olmadı' }[o.s] : ad(m[o.y]) + (o.d ? ' doğru' : ' yanlış')]))] }] });
    if (r) bildir('Sonuçlar kaydedildi');
  },
  async excelOgr() {
    const x = await api.excelAc(); if (!x) return; const L = Core.ogrenciOku(x.sayfalar), var_ = new Set(DB.ogrenciler.map(o => Core.sade(o.ad + '|' + o.sinif + '|' + o.no))), yeni = L.filter(o => !var_.has(Core.sade(o.ad + '|' + o.sinif + '|' + o.no)));
    if (!L.length) return bildir('Bu dosyada öğrenci adı bulunamadı. Bir sütunun başlığı "Ad Soyad" olmalı.', true);
    if (!yeni.length) return bildir('Dosyadaki öğrencilerin hepsi zaten kayıtlı');
    if (await sor(`${yeni.length} öğrenci aktarılacak`, `<p class="not">${esc(x.ad)}${L.length > yeni.length ? `, zaten kayıtlı ${L.length - yeni.length} öğrenci atlandı` : ''}</p><div class="liste onizle">${yeni.map(o => `<div class="satir"><b>${esc(o.ad)}</b><span>${esc(o.sinif)}</span><span>${esc(o.no)}</span></div>`).join('')}</div>`, 'Öğrencileri aktar')) { yeni.forEach(o => DB.ogrenciler.push({ id: yeniId(), ...o })); kaydet(); ciz(); bildir(`${yeni.length} öğrenci eklendi`); }
  },
  async sablon() { if (await api.excelKaydet({ ad: 'ogrenci-listesi-ornek.xlsx', sayfalar: [{ ad: 'Öğrenciler', satirlar: [['Ad Soyad', 'Sınıf', 'Numara'], ['Örnek Öğrenci', '9/A', '101'], ['Deneme Öğrenci', '9/B', '102']] }] })) bildir('Örnek dosya kaydedildi'); },
  async ogrDuz(v) {
    const o = DB.ogrenciler.find(x => x.id === v), p = await sor('Öğrenciyi düzenle', `<label>Ad soyad<input name="ad" required maxlength="60" value="${esc(o.ad)}"></label><label>Sınıf<input name="sinif" maxlength="12" value="${esc(o.sinif)}"></label><label>Numara<input name="no" maxlength="10" value="${esc(o.no)}"></label>`, 'Değişikliği kaydet');
    if (p) { for (const a of ['ad', 'sinif', 'no']) o[a] = $(`[name=${a}]`, p).value.trim(); kaydet(); ciz(); }
  },
  ogrSil(v) { DB.ogrenciler = DB.ogrenciler.filter(o => o.id !== v); kaydet(); ciz(); bildir('Öğrenci silindi'); },
  async ogrHepsiSil() { if (await sor('Tüm öğrenciler silinsin mi?', `<p>${DB.ogrenciler.length} öğrenci kayıttan silinir. Yapılmış yarışmaların sonuçları kalır.</p>`, 'Tümünü sil', true)) { DB.ogrenciler = []; kaydet(); ciz(); } },
  kelSev(v) { S.z = +v; ciz(); },
  dinle: v => oku(kelimeler().find(x => x.k === v)),
  kelAc(v) { DB.kapali = DB.kapali.includes(v) ? DB.kapali.filter(x => x !== v) : [...DB.kapali, v]; kaydet(); $('#kelListe').innerHTML = kelSatir(); },
  kelSil(v) { DB.ozel = DB.ozel.filter(x => x.k !== v); kaydet(); ciz(); },
  async kelSablon() { if (await api.excelKaydet({ ad: 'kelime-listesi-ornek.xlsx', sayfalar: [{ ad: 'Kelimeler', satirlar: [['Kelime', 'Zorluk', 'Anlam', 'Cümle'], ['butterfly', 'Kolay', 'kelebek', 'A butterfly landed on the flower.'], ['rhythm', 'Zor', 'ritim', 'The drummer kept the rhythm.']] }] })) bildir('Örnek dosya kaydedildi'); },
  async excelKel() {
    const x = await api.excelAc(); if (!x) return; const L = new Map();
    for (const s of x.sayfalar) { let c = [0, 1, 2, 3];
      for (const r of s) { const h = r.map(Core.sade), i = h.findIndex(q => /^(kelime|word)(ler|s)?$/.test(q)); if (i >= 0) { c = [i, h.findIndex(q => /zorluk|seviye|level/.test(q)), h.findIndex(q => /anlam|türkçe|meaning/.test(q)), h.findIndex(q => /cümle|sentence/.test(q))]; continue; }
        const k = String(r[c[0]] ?? '').trim().toLowerCase(); if (!/^[a-z][a-z' -]{0,39}$/.test(k)) continue; const z = Core.sade(r[c[1]]);
        L.set(k, { k, z: +(Object.keys(SEV).find(q => Core.sade(SEV[q]) === z || q === z) || 2), a: String(r[c[2]] ?? '').trim(), c: String(r[c[3]] ?? '').trim() }); } }
    if (!L.size) return bildir('Bu dosyada kelime bulunamadı. İlk sütunun başlığı "Kelime" olmalı.', true);
    if (await sor(`${L.size} kelime aktarılacak`, `<div class="liste onizle">${[...L.values()].map(o => `<div class="satir"><b lang="en">${esc(o.k)}</b><span>${SEV[o.z]}</span><span class="genis">${esc(o.a)}</span></div>`).join('')}</div>`, 'Kelimeleri aktar')) { DB.ozel = [...DB.ozel.filter(o => !L.has(o.k)), ...L.values()]; kaydet(); ciz(); bildir(`${L.size} kelime eklendi`); }
  },
  async yedekAl() { if (await api.yedekAl(DB)) bildir('Yedek kaydedildi'); },
  async yedekAc() {
    const v = await api.yedekAc(); if (!v) return; if (!Array.isArray(v.ogrenciler) || !Array.isArray(v.turnuvalar)) return bildir('Bu dosya bir Spelling Bee yedeği değil', true);
    if (await sor('Yedek geri yüklensin mi?', `<p>Yedekte ${v.ogrenciler.length} öğrenci ve ${v.turnuvalar.length} yarışma var. Şu anki kayıtların yerine geçer.</p>`, 'Geri yükle', true)) { DB = { ...BOS(), ...v, ayar: { ...BOS().ayar, ...v.ayar } }; kaydet(); ciz(); bildir('Yedek yüklendi'); }
  },
  klasor: () => api.klasor()
};
function secTaze() { $('#secListe').innerHTML = secSatir(); secSay(); }
function secSay() { $('#secOzet').innerHTML = secOzet(S.y.sec.size); $('[data-is=kur]').disabled = S.y.sec.size < 2; }

document.addEventListener('click', async e => { const b = e.target.closest('[data-is]'); if (!b) return; try { await IS[b.dataset.is](b.dataset.v); } catch (h) { console.error(h); bildir(hataMetni(h), true); } });
document.addEventListener('input', e => {
  const x = e.target, a = x.dataset.ara;
  if (a === 'ogr') $('#ogrListe').innerHTML = ogrSatir(x.value); if (a === 'kel') { S.q = x.value; $('#kelListe').innerHTML = kelSatir(); } if (a === 'sec') { S.y.ara = x.value; $('#secListe').innerHTML = secSatir(); }
  if (x.id === 'yAd') S.y.ad = x.value;
});
document.addEventListener('change', e => {
  const x = e.target, d = x.dataset.deg, kf = x.closest('#kural');
  if (kf) { if (x.name === 'kazanma') kf.dataset.kazanma = x.value; if (x.name === 'finalFarkli') $('.finalH', kf).hidden = !x.checked; if (S.y) { S.y.k = kuralOku($('#kural'), S.y.k); secSay(); } }
  if (d === 'sec') { x.checked ? S.y.sec.add(x.value) : S.y.sec.delete(x.value); secSay(); }
  if (d === 'gizli') { DB.ayar.gizli = x.checked; kaydet(); } if (d === 'hiz') { DB.ayar.sesHizi = +x.value; kaydet(); }
  if (d === 'macZor') { const m = macBul(S.mac); m.zor = x.value; if (m.simdi) kelimeCek(m); kaydet(); ciz(); }
});
document.addEventListener('submit', e => {
  const f = e.target, t = f.dataset.form; if (!t) { if (f.id === 'kural') e.preventDefault(); return; } e.preventDefault(); const v = Object.fromEntries(new FormData(f)); for (const k in v) v[k] = v[k].trim();
  if (t === 'ogr') { if (!v.ad) return; if (DB.ogrenciler.some(o => Core.sade(o.ad + '|' + o.sinif + '|' + o.no) === Core.sade(v.ad + '|' + v.sinif + '|' + v.no))) return bildir('Bu öğrenci zaten kayıtlı', true); DB.ogrenciler.push({ id: yeniId(), ...v }); kaydet(); ciz(); $('[name=ad]').focus(); bildir(`${v.ad} eklendi`); }
  if (t === 'kel') { const k = v.k.toLowerCase(); if (!/^[a-z][a-z' -]*$/.test(k)) return bildir('Kelime yalnız İngilizce harflerden oluşmalı', true); if (kelimeler().some(x => x.k === k)) return bildir('Bu kelime listede var', true); DB.ozel.push({ k, z: +v.z, a: v.a, c: v.c }); kaydet(); ciz(); $('[name=k]').focus(); bildir(`${k} eklendi`); }
});
document.addEventListener('keydown', e => {
  if (S.sayfa !== 'mac' || pen.open || e.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  const m = macBul(S.mac), k = Core.macKurali(T(), m), or = k.oynanis === 'ortak', w = m.simdi;
  if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); return geriAl(); } if (e.ctrlKey || e.altKey || !w) return;
  const f = { ' ': () => oku(w), c: () => w.c && oku(w, true), t: () => k.sure && sureBas(), h: IS.gizle, ArrowLeft: () => or && isle('a'), ArrowRight: () => or && isle('b'), ArrowUp: () => isle(or ? 'iki' : 'dogru'), ArrowDown: () => isle(or ? 'hic' : 'yanlis') }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (f) { e.preventDefault(); f(); }
});
api.seyirciKapaninca(() => { if (seyirciAcik) { seyirciAcik = false; if (S.sayfa === 'mac' || S.sayfa === 'turnuva') ciz(); } });
(async () => { const r = await api.yukle(); surum = await api.surum(); if (r.veri) DB = { ...BOS(), ...r.veri, ayar: { ...BOS().ayar, ...r.veri.ayar } }; ciz(); if (r.bozuk) bildir('Kayıt dosyası okunamadı, bir kopyası saklandı: ' + r.bozuk, true); })();
