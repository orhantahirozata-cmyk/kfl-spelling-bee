/* Turnuva mantığı: arayüzden bağımsız, test edilebilir. */
(function (g, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else g.Core = f(); })(this, function () {
  const VARSAYILAN = {
    oynanis: 'ortak',      // ortak: aynı kelime iki tarafa | sirali: herkese kendi kelimesi
    kazanma: 'puan',       // puan: hedefe ilk ulaşan | tur: belirli tur sonunda önde olan | can: yanlış hakkı biten kaybeder
    hedef: 5, turSayisi: 5, can: 3,
    fark: 1, ceza: 0, sure: 0,
    finalFarkli: false, finalHedef: 7,
    zorluk: 'artan',       // artan | karisik | 1..4
    ucunculuk: true, eslesme: 'rastgele', harfGoster: true
  };
  function karistir(a, rnd = Math.random) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Boş geçişler (bay) tabloya dengeli dağılsın diye klasik seribaşı dizilimi
  function dizilim(n) {
    let s = [0];
    while (s.length < n) { const m = s.length * 2; s = s.flatMap(x => [x, m - 1 - x]); }
    return s;
  }
  const mac = (tur, no) => ({ tur, no, a: null, b: null, olaylar: [], kazanan: null, skor: null, elle: false, bay: false, basladi: false });
  function turnuvaKur(ids, kurallar, rnd) {
    if (ids.length < 2) throw new Error('En az 2 öğrenci gerekli');
    if (new Set(ids).size !== ids.length) throw new Error('Aynı öğrenci iki kez seçilemez');
    const k = { ...VARSAYILAN, ...kurallar };
    const sira = k.eslesme === 'liste' ? ids.slice() : karistir(ids, rnd);
    let boy = 2; while (boy < sira.length) boy *= 2;
    const turlar = [];
    for (let m = boy / 2, t = 0; m >= 1; m /= 2, t++) turlar.push(Array.from({ length: m }, (_, i) => mac(t, i)));
    const d = dizilim(boy);
    if (k.eslesme === 'liste') {
      // Listede art arda gelenler eşleşir; bay geçenler listenin başındakilerdir.
      const bay = new Set(d.map((x, i) => x >= sira.length ? i >> 1 : -1)); let p = 0;
      const bayMaclar = turlar[0].filter(m => bay.has(m.no)), dolu = turlar[0].filter(m => !bay.has(m.no));
      bayMaclar.forEach(m => { m.a = sira[p++]; }); dolu.forEach(m => { m.a = sira[p++]; m.b = sira[p++]; });
    } else turlar[0].forEach((m, i) => { m.a = sira[d[2 * i]] ?? null; m.b = sira[d[2 * i + 1]] ?? null; });
    const T = { kurallar: k, turlar, ucuncu: null, kullanilan: [] };
    if (k.ucunculuk && sira.length >= 4) T.ucuncu = { ...mac(turlar.length - 1, 0), ucuncu: true };
    turlar[0].forEach(m => { if (m.b === null) { m.bay = true; m.kazanan = 'a'; ilerlet(T, m); } });
    return T;
  }
  const kimlik = (m, y) => y === 'a' ? m.a : m.b;
  const kaybeden = m => m.kazanan ? kimlik(m, m.kazanan === 'a' ? 'b' : 'a') : null;
  function hedefler(T, m) {
    if (m.ucuncu) return [];
    const r = [], s = T.turlar[m.tur + 1];
    if (s) r.push([s[m.no >> 1], m.no % 2 ? 'b' : 'a', kimlik(m, m.kazanan)]);
    if (T.ucuncu && m.tur === T.turlar.length - 2) r.push([T.ucuncu, m.no % 2 ? 'b' : 'a', kaybeden(m)]);
    return r;
  }
  function ilerlet(T, m) { hedefler(T, m).forEach(([h, y, id]) => { h[y] = id; }); }
  function bitir(T, m, kazanan, elle) {
    if (m.a === null || m.b === null) throw new Error('Maçın iki tarafı da belli değil');
    if (m.kazanan) throw new Error('Maç zaten bitti');
    const d = durum(m, macKurali(T, m));
    m.kazanan = kazanan; m.elle = !!elle; m.skor = [d.a.puan, d.b.puan]; ilerlet(T, m);
  }
  const geriAcilabilir = (T, m) => !!m.kazanan && !m.bay && hedefler(T, m).every(([h]) => !h.basladi && !h.kazanan);
  function geriAc(T, m) {
    if (!geriAcilabilir(T, m)) throw new Error('Sonraki maç başladığı için bu maç yeniden açılamaz');
    hedefler(T, m).forEach(([h, y]) => { h[y] = null; });
    m.kazanan = null; m.skor = null; m.elle = false;
  }
  function macKurali(T, m) {
    const k = m.kural || T.kurallar, final = !m.ucuncu && m.tur === T.turlar.length - 1;
    if (!(final && k.finalFarkli)) return k;
    return { ...k, hedef: k.finalHedef, turSayisi: k.finalHedef, can: k.finalHedef };
  }
  /* Olay: {k:kelime, s:'a'|'b'|'iki'|'hic'} (ortak) ya da {k, y:'a'|'b', d:true|false} (sıralı) */
  function durum(m, k) {
    const a = { puan: 0, dogru: 0, yanlis: 0 }, b = { puan: 0, dogru: 0, yanlis: 0 };
    const isle = (x, dogru) => { if (dogru) { x.dogru++; x.puan++; } else { x.yanlis++; x.puan = Math.max(0, x.puan - k.ceza); } };
    let tur = 0, galip = null, uzatma = false;
    const tamam = () => {
      tur++;
      const p = Math.abs(a.puan - b.puan), onde = a.puan > b.puan ? 'a' : 'b';
      if (k.kazanma === 'puan') { if (Math.max(a.puan, b.puan) >= k.hedef) { if (p >= k.fark) galip = onde; else uzatma = true; } }
      else if (k.kazanma === 'tur') { if (tur >= k.turSayisi) { if (p > 0) galip = onde; else uzatma = true; } }
      else if (Math.max(a.yanlis, b.yanlis) >= k.can) { if (a.yanlis !== b.yanlis) galip = a.yanlis < b.yanlis ? 'a' : 'b'; else uzatma = true; }
    };
    let i = 0;
    for (const o of m.olaylar) {
      if (galip) break;
      if (k.oynanis === 'ortak') { isle(a, o.s === 'a' || o.s === 'iki'); isle(b, o.s === 'b' || o.s === 'iki'); tamam(); }
      else { isle(o.y === 'a' ? a : b, o.d); if (++i % 2 === 0) tamam(); }
    }
    return { a, b, tur, galip, uzatma: uzatma && !galip, sira: k.oynanis === 'sirali' ? (i % 2 ? 'b' : 'a') : null };
  }
  function turAdi(T, t) {
    const n = T.turlar[t].length;
    return n === 1 ? 'Final' : n === 2 ? 'Yarı final' : n === 4 ? 'Çeyrek final' : 'Son ' + n * 2;
  }
  function zorlukSec(T, m) {
    const z = (m.kural || T.kurallar).zorluk;
    if (z === 'artan') { // final uzman, yarı final zor, çeyrek orta, öncesi kolay
      if (m.ucuncu) return 3;
      return Math.max(1, 4 - (T.turlar.length - 1 - m.tur));
    }
    return z === 'karisik' ? 'karisik' : +z;
  }
  function kelimeSec(T, liste, zorluk, rnd = Math.random) {
    let h = zorluk === 'karisik' ? liste : liste.filter(x => x.z === zorluk);
    if (!h.length) h = liste;
    if (!h.length) return null;
    const son = T.kullanilan[T.kullanilan.length - 1], gor = new Set(T.kullanilan);
    let u = h.filter(x => !gor.has(x.k));
    if (!u.length) { // havuz bitti: yalnız bu zorluğu yeniden aç
      const s = new Set(h.map(x => x.k)); T.kullanilan = T.kullanilan.filter(x => !s.has(x));
      u = h.length > 1 ? h.filter(x => x.k !== son) : h;
    }
    const w = u[Math.floor(rnd() * u.length)]; T.kullanilan.push(w.k); return w;
  }
  const tumMaclar = T => [...T.turlar.slice(0, -1).flat(), ...(T.ucuncu ? [T.ucuncu] : []), T.turlar[T.turlar.length - 1][0]];
  const siradaki = T => tumMaclar(T).find(m => !m.kazanan && m.a !== null && m.b !== null) || null;
  function siralama(T) {
    const f = T.turlar[T.turlar.length - 1][0]; if (!f.kazanan) return null;
    let u = [];
    if (T.ucuncu) { if (T.ucuncu.kazanan) u = [kimlik(T.ucuncu, T.ucuncu.kazanan)]; }
    else if (T.turlar.length > 1) u = T.turlar[T.turlar.length - 2].map(kaybeden).filter(x => x !== null);
    return { bir: kimlik(f, f.kazanan), iki: kaybeden(f), uc: u };
  }

  /* Excel satırlarından öğrenci listesi (e-Okul sınıf listesi dahil) */
  const sade = s => String(s ?? '').toLocaleLowerCase('tr').replace(/[.:]/g, ' ').replace(/\s+/g, ' ').trim();
  const duzgun = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  function baslik(r) {
    const c = { tam: -1, ad: -1, soyad: -1, sinif: -1, no: -1 };
    r.forEach((h, i) => {
      const x = sade(h); if (!x || x.length > 30) return;
      if (/^s(ıra)? ?(no|nu)?$/.test(x)) return;
      if (/^((öğrenci(nin)? )?ad[ıi]?( ve |[ ,/&-]*)soyad[ıi]?|isim|ad[ıi]? soy ?isim|isim soyisim|öğrenci( ad[ıi]| ismi)?|name|full name|student( name)?)$/.test(x)) { if (c.tam < 0) c.tam = i; }
      else if (/^(öğrenci(nin)? )?ad[ıi]?$/.test(x)) { if (c.ad < 0) c.ad = i; }
      else if (/^(öğrenci(nin)? )?(soyad[ıi]?|soyisim)$/.test(x)) { if (c.soyad < 0) c.soyad = i; }
      else if (/^(sınıf[ıi]?|sinif|şube(si)?|sınıf[ıi]? ?[/ -] ?şube(si)?|class)$/.test(x)) { if (c.sinif < 0) c.sinif = i; }
      else if (/^((okul|öğrenci) )?(no|numara(sı)?|nu|number)$/.test(x)) { if (c.no < 0) c.no = i; }
    });
    return c.tam >= 0 || c.ad >= 0 ? c : null;
  }
  const isimMi = s => /^[\p{L}][\p{L}\s.'’-]+$/u.test(s) && s.length >= 2 && s.length <= 60;
  function ogrenciOku(sayfalar) {
    const out = [], gor = new Set();
    const ekle = (ad, sinif, no) => {
      ad = duzgun(ad); sinif = duzgun(sinif); no = duzgun(no);
      if (!isimMi(ad)) return;
      const key = sade(ad) + '|' + sade(sinif) + '|' + no; if (gor.has(key)) return;
      gor.add(key); out.push({ ad, sinif, no });
    };
    for (const satirlar of sayfalar) {
      let c = null, sinif = '';
      for (const r of satirlar) {
        const t = r.map(x => String(x ?? '')).join(' ').match(/(\d{1,2})\s*\.?\s*Sınıf\s*\/\s*([A-ZÇĞİÖŞÜ])(?![a-zçğıöşü])/i);
        if (t) sinif = t[1] + '/' + t[2].toLocaleUpperCase('tr');
        const b = baslik(r); if (b) { c = b; continue; }
        if (!c) continue;
        const ad = c.tam >= 0 ? r[c.tam] : duzgun(r[c.ad]) + ' ' + (c.soyad >= 0 ? duzgun(r[c.soyad]) : '');
        if (c.tam < 0 && c.soyad >= 0 && (!duzgun(r[c.ad]) || !duzgun(r[c.soyad]))) continue;
        ekle(ad, c.sinif >= 0 && duzgun(r[c.sinif]) ? r[c.sinif] : sinif, c.no >= 0 ? r[c.no] : '');
      }
      if (!c) for (const r of satirlar) { // başlıksız liste: isme benzeyen ilk hücre
        const d = r.map(duzgun), i = d.findIndex(x => isimMi(x) && x.length >= 3); if (i < 0) continue;
        const s = d.find((x, j) => j !== i && /^\d{1,2}\s*[-/ ]?\s*[A-Za-zÇĞİÖŞÜçğıöşü]$/.test(x)) || '';
        ekle(d[i], s, d.find((x, j) => j > 0 && j !== i && /^\d{1,6}$/.test(x)) || '');
      }
    }
    return out;
  }
  return { VARSAYILAN, karistir, turnuvaKur, bitir, geriAc, geriAcilabilir, durum, macKurali, turAdi, zorlukSec, kelimeSec, siradaki, siralama, tumMaclar, kimlik, kaybeden, ogrenciOku, sade };
});
