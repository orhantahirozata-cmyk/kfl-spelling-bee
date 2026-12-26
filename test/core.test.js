const test = require('node:test'), assert = require('node:assert'), C = require('../src/core.js');
const ids = n => Array.from({ length: n }, (_, i) => 'o' + i);
const oyna = (k, ol) => C.durum({ olaylar: ol }, { ...C.VARSAYILAN, ...k });
const O = s => [...s].map(x => ({ k: 'w', s: { a: 'a', b: 'b', i: 'iki', h: 'hic' }[x] }));
const S = s => [...s].map((x, i) => ({ k: 'w', y: i % 2 ? 'b' : 'a', d: x === '+' }));

for (const es of ['rastgele', 'liste']) test('2-70 kişilik turnuva her zaman biter: ' + es, () => {
  for (let n = 2; n <= 70; n++) for (const u of [true, false]) {
    const T = C.turnuvaKur(ids(n), { eslesme: es, ucunculuk: u });
    const ilk = T.turlar[0].flatMap(m => [m.a, m.b]).filter(x => x !== null);
    assert.equal(new Set(ilk).size, n); assert.equal(ilk.length, n);
    let m, say = 0; const kayip = new Set();
    while ((m = C.siradaki(T))) { assert.ok(!kayip.has(m.a) || m.ucuncu); C.bitir(T, m, Math.random() < .5 ? 'a' : 'b', true); if (!m.ucuncu) kayip.add(C.kaybeden(m)); say++; }
    assert.equal(say, n - 1 + (u && n >= 4 ? 1 : 0));
    const s = C.siralama(T); assert.equal(new Set([s.bir, s.iki, ...s.uc]).size, n === 2 ? 2 : (n === 3 || (u && n >= 4)) ? 3 : 4);
  }
});
test('liste sırası eşleşmesi', () => { const T = C.turnuvaKur(ids(4), { eslesme: 'liste' }); assert.deepEqual(T.turlar[0].map(m => [m.a, m.b]), [['o0', 'o1'], ['o2', 'o3']]); });
test('hatalı katılım', () => { assert.throws(() => C.turnuvaKur(['x'], {})); assert.throws(() => C.turnuvaKur(['x', 'x'], {})); });
test('puan hedefi ve fark', () => {
  assert.equal(oyna({ hedef: 3 }, O('aab')).galip, null); assert.equal(oyna({ hedef: 3 }, O('aaba')).galip, 'a');
  let d = oyna({ hedef: 3 }, O('iii')); assert.equal(d.galip, null); assert.ok(d.uzatma);
  assert.equal(oyna({ hedef: 3 }, O('iiib')).galip, 'b');
  assert.equal(oyna({ hedef: 3, fark: 2 }, O('aabba')).galip, null); assert.equal(oyna({ hedef: 3, fark: 2 }, O('aabbaa')).galip, 'a');
});
test('sıralı oyunda iki taraf da eşit hak alır', () => {
  assert.equal(oyna({ oynanis: 'sirali', hedef: 1 }, S('+')).galip, null);
  assert.equal(oyna({ oynanis: 'sirali', hedef: 1 }, S('+-')).galip, 'a');
  assert.equal(oyna({ oynanis: 'sirali', hedef: 1 }, S('++')).uzatma, true);
  assert.equal(oyna({ oynanis: 'sirali' }, S('+')).sira, 'b');
});
test('tur sayısı ve ani ölüm', () => {
  assert.equal(oyna({ kazanma: 'tur', turSayisi: 3 }, O('ab')).galip, null);
  assert.equal(oyna({ kazanma: 'tur', turSayisi: 3 }, O('abh')).uzatma, true);
  assert.equal(oyna({ kazanma: 'tur', turSayisi: 3 }, O('abhb')).galip, 'b');
});
test('can bitince elenir', () => {
  assert.equal(oyna({ kazanma: 'can', can: 2 }, O('aa')).galip, 'a'); assert.equal(oyna({ kazanma: 'can', can: 2 }, O('hh')).galip, null);
  assert.equal(oyna({ kazanma: 'can', can: 2 }, O('hhb')).galip, 'b');
});
test('yanlış cezası sıfırın altına inmez', () => { const d = oyna({ ceza: 1 }, O('abb')); assert.deepEqual([d.a.puan, d.b.puan], [0, 2]); });
test('final hedefi ayrı', () => { const T = C.turnuvaKur(ids(4), { finalFarkli: true, finalHedef: 9 }); assert.equal(C.macKurali(T, T.turlar[1][0]).hedef, 9); assert.equal(C.macKurali(T, T.turlar[0][0]).hedef, 5); assert.equal(C.macKurali(T, T.ucuncu).hedef, 5); });
test('biten maçı geri açma', () => {
  const T = C.turnuvaKur(ids(4), {}), m = T.turlar[0][0]; C.bitir(T, m, 'a', true); assert.ok(T.ucuncu.a); C.geriAc(T, m);
  assert.equal(T.turlar[1][0].a, null); assert.equal(T.ucuncu.a, null);
  C.bitir(T, m, 'b', true); T.turlar[1][0].basladi = true; assert.throws(() => C.geriAc(T, m));
});
test('kelime tekrar etmez, havuz bitince sürer', () => {
  const L = ids(10).map(k => ({ k, z: 1 })), T = { kullanilan: [] };
  assert.equal(new Set(ids(10).map(() => C.kelimeSec(T, L, 1).k)).size, 10); assert.ok(C.kelimeSec(T, L, 1)); assert.ok(C.kelimeSec(T, L, 4)); assert.equal(C.kelimeSec(T, [], 1), null);
});
test('artan zorluk', () => { const T = C.turnuvaKur(ids(32), {}); assert.deepEqual(T.turlar.map(t => C.zorlukSec(T, t[0])), [1, 1, 2, 3, 4]); });
test('Excel: ad soyad, ayrı sütun, e-Okul, başlıksız', () => {
  assert.deepEqual(C.ogrenciOku([[['Ad Soyad', 'Sınıf', 'No'], ['Işıl Çağ', '9/A', 12], ['', '', ''], ['Işıl Çağ', '9/A', 12]]]), [{ ad: 'Işıl Çağ', sinif: '9/A', no: '12' }]);
  assert.deepEqual(C.ogrenciOku([[['ADI', 'SOYADI', 'SINIFI'], ['ALİ', 'ŞEN', '10/B']]]), [{ ad: 'ALİ ŞEN', sinif: '10/B', no: '' }]);
  assert.deepEqual(C.ogrenciOku([[['T.C. KOCAELİ VALİLİĞİ'], ['FL - 9. Sınıf / C Şubesi (ALANI YOK) Sınıf Listesi'], ['S.No', 'Öğrenci No', '', 'Adı', 'Soyadı', 'Cinsiyeti'], [1, 105, '', 'ECE', 'ÖZ', 'Kız'], ['Toplam', '', '', '', '', ''],
    ['FL - 10. Sınıf / A Şubesi Sınıf Listesi'], ['S.No', 'Öğrenci No', '', 'Adı', 'Soyadı', 'Cinsiyeti'], [1, 7, '', 'CAN', 'AK', 'Erkek']]]), [{ ad: 'ECE ÖZ', sinif: '9/C', no: '105' }, { ad: 'CAN AK', sinif: '10/A', no: '7' }]);
  assert.deepEqual(C.ogrenciOku([[[1, 'Ali Veli', '9-A'], [2, 'Ayşe Su', '9-B']]]), [{ ad: 'Ali Veli', sinif: '9-A', no: '' }, { ad: 'Ayşe Su', sinif: '9-B', no: '' }]);
  assert.equal(C.ogrenciOku([[['Adı Soyadı', 'Sınıfı'], ['Can Ak', '9/A']]])[0].sinif, '9/A');
});
