// Uçtan uca deneme: node test/uygulama.js [exe yolu]
const { _electron } = require('playwright-core'), fs = require('fs'), path = require('path'), os = require('os'), X = require('xlsx'), assert = require('assert');
(async () => {
  const kok = path.join(__dirname, '..'), gec = fs.mkdtempSync(path.join(os.tmpdir(), 'kfl-')), exe = process.argv[2], sh = path.join(gec, 'sh'); fs.mkdirSync(sh);
  const ac = () => _electron.launch({ ...(exe ? { executablePath: path.resolve(exe) } : {}), args: [...(exe ? [] : [kok]), '--user-data-dir=' + path.join(gec, 'veri')] });
  const S = require('../src/core.js'), hatalar = [];
  let a = await ac(), w = await a.firstWindow();
  const dinle = p => { p.on('pageerror', e => hatalar.push(e.message)); p.on('console', m => m.type() === 'error' && hatalar.push(m.text())); };
  dinle(w); w.setDefaultTimeout(8000);
  const tik = s => w.locator(s).first().click(), foto = (n, p = w) => p.screenshot({ path: path.join(sh, n + '.png') });
  const secim = f => a.evaluate(({ dialog }, f) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }); dialog.showSaveDialog = async () => ({ canceled: false, filePath: f }); }, f);
  await w.waitForSelector('.bosluk'); await foto('01-bos');
  // öğrenciler: elle + e-Okul biçimli xls
  await tik('[data-v=ogrenciler]'); await w.fill('[name=ad]', '<b>Işıl</b> Çağ'); await w.fill('[name=sinif]', '9/A'); await tik('.ekle .bas');
  assert.equal(await w.locator('#ogrListe .satir b').first().innerText(), '<b>Işıl</b> Çağ');
  const wb = X.utils.book_new(), ad = ['Ece Öztürk', 'Can Şahin', 'Zeynep Işık', 'Mert Yıldız', 'Defne Güneş', 'Kerem Çelik', 'Elif Doğan', 'Ali İhsan Kocabaşoğlu', 'Naz Ünal', 'Ömer Kılıç', 'Asya Demir', 'Bora Aydın'];
  X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['T.C. DENEME'], ['FL - 9. Sınıf / C Şubesi Sınıf Listesi'], ['S.No', 'Öğrenci No', '', 'Adı', 'Soyadı'], ...ad.map((n, i) => [i + 1, 100 + i, '', n.split(' ').slice(0, -1).join(' '), n.split(' ').at(-1)])]), 'Liste');
  const xls = path.join(gec, 'liste.xls'); X.writeFile(wb, xls, { bookType: 'biff8' }); await secim(xls);
  await tik('[data-is=excelOgr]'); await w.waitForSelector('dialog[open]'); await foto('02-aktar'); await tik('dialog .bas'); await w.waitForFunction(() => document.querySelectorAll('#ogrListe .satir').length === 13);
  await tik('[data-is=excelOgr]'); await w.waitForSelector('#bildirim.acik'); assert.match(await w.innerText('#bildirim'), /zaten kayıtlı/);
  await secim(path.join(gec, 'sablon.xlsx')); await tik('[data-is=sablon]'); await w.waitForTimeout(400); assert.equal(S.ogrenciOku([X.utils.sheet_to_json(X.readFile(path.join(gec, 'sablon.xlsx')).Sheets['Öğrenciler'], { header: 1 })]).length, 2);
  // kelimeler
  await tik('[data-v=kelimeler]'); await w.fill('[name=k]', 'Beekeeper'); await tik('.ekle .bas'); await w.fill('[data-ara=kel]', 'beek'); assert.equal(await w.locator('#kelListe .satir').count(), 1); await w.fill('[data-ara=kel]', ''); await foto('03-kelimeler');
  // yarışma: 13 kayıtlıdan 6'sı
  await tik('[data-v=yarismalar]'); await tik('[data-is=yeni]'); assert.ok(await w.locator('[data-is=kur]').isDisabled());
  for (let i = 0; i < 6; i++) await w.locator('.secliste input').nth(i).check();
  await w.fill('[name=hedef]', '2'); await w.fill('[name=sure]', '3'); await foto('04-yeni'); assert.match(await w.innerText('#secOzet'), /6 öğrenci, 3 tur, 6 maç/);
  await tik('[data-is=kur]'); await w.waitForSelector('.tablo'); await foto('05-tablo');
  // yansıtma
  const bek = a.waitForEvent('window'); await tik('[data-is=yansitma]'); const p2 = await bek; dinle(p2); await p2.waitForSelector('.sTablo');
  // maç: aynı kelime
  await tik('.baslik .bas'); await w.waitForSelector('.arena'); 
  const yerlesim = async p => { const r = await p.evaluate(() => { const q = s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom].map(Math.round); }; return { g: innerWidth, y: innerHeight, a: q('.yan.a'), b: q('.yan.b'), o: q('.orta'), ha: q('.a h2'), hb: q('.b h2'), tasma: document.documentElement.scrollWidth - innerWidth }; });
    assert.ok(r.a[0] === 0 && Math.abs(r.a[1] - r.g / 2) < 3 && Math.abs(r.b[0] - r.g / 2) < 3 && Math.abs(r.b[1] - r.g) < 3 && r.tasma <= 0, 'yerleşim ' + JSON.stringify(r)); if (r.g > r.y) assert.ok(r.ha[1] <= r.o[0] + 2 && r.hb[0] >= r.o[1] - 2, 'isim kartın altında ' + JSON.stringify(r)); };
  const boyut = (i, g, y) => a.evaluate(({ BrowserWindow }, [i, g, y]) => { const b = BrowserWindow.getAllWindows().sort((x, z) => x.id - z.id)[i]; b.setFullScreen(false); b.unmaximize(); b.setBounds({ x: 0, y: 0, width: g, height: y }); }, [i, g, y]);
  await boyut(1, 1280, 720); await boyut(0, 1024, 640); await w.waitForTimeout(700); await yerlesim(w); await foto('06b-kucuk'); await boyut(0, 1366, 768); await w.waitForTimeout(700); await yerlesim(w); await foto('06-mac');
  const kelime = () => w.locator('.orta .petek').getAttribute('aria-label'), ilk = await kelime();
  assert.ok(!(await p2.innerText('body')).includes(ilk.toUpperCase()), 'yansıtma kelimeyi erken gösteriyor');
  await tik('[data-is=oku]'); await w.waitForTimeout(700); assert.ok(await w.evaluate(() => calan && calan.currentTime > 0 && !calan.error), 'ses çalmıyor');
  await w.evaluate(() => document.activeElement.blur()); await w.keyboard.press('t'); await w.waitForTimeout(3400); assert.equal(await w.innerText('#sure'), '0');
  await w.keyboard.press('ArrowLeft'); assert.notEqual(await kelime(), ilk); await p2.waitForSelector('.sonKelime'); assert.equal(await p2.locator('.petek').getAttribute('aria-label'), ilk); await p2.waitForTimeout(500); await yerlesim(p2); await foto('07-yansitma', p2);
  await w.keyboard.press('Control+z'); assert.equal(await kelime(), ilk); assert.equal(await w.innerText('.a .puan'), '0');
  await w.keyboard.press('h'); assert.equal(await w.locator('.orta .petek').count(), 0); await w.keyboard.press('h');
  await w.keyboard.press('ArrowLeft'); await w.keyboard.press('ArrowDown'); await w.keyboard.press('ArrowRight');
  // kapat-aç: maç sürüyor mu
  await a.close(); a = await ac(); w = await a.firstWindow(); dinle(w); w.setDefaultTimeout(8000);
  await tik('.kartAc'); await tik('.baslik .bas'); assert.equal(await w.innerText('.b .puan'), '1'); await w.evaluate(() => document.activeElement.blur());
  await w.keyboard.press('ArrowLeft'); await w.waitForSelector('[data-is=onayla]'); await foto('08-kazanan'); await tik('[data-is=onayla]');
  // geri açıp yeniden bitir
  await tik('.mk:has(.galip):not(.bay)'); await tik('dialog .bas'); await tik('[data-is=onayla]');
  // elle kazanan
  await tik('.baslik .bas'); await tik('[data-is=elle]'); await w.locator('dialog input').nth(1).check(); await tik('dialog .bas');
  // kuralları sıralıya çevir
  await tik('[data-is=kuralDuzenle]'); await w.locator('dialog [name=oynanis][value=sirali]').check(); await tik('dialog .bas'); await tik('.baslik .bas'); await w.waitForTimeout(400); await foto('09-sirali');
  await tik('.dogru'); assert.ok(await w.locator('.b.sirada').count()); await tik('.yanlis'); await tik('.dogru'); assert.equal(await w.locator('[data-is=onayla]').count(), 0); await tik('.yanlis'); await tik('[data-is=onayla]');
  while (await w.locator('.baslik .bas').count()) { await tik('.baslik .bas'); while (!await w.locator('[data-is=onayla]').count()) { await tik('.dogru'); await tik('.yanlis'); } await tik('[data-is=onayla]'); }
  await w.waitForSelector('.kursu'); await foto('10-sonuc'); const son = path.join(gec, 'sonuc.xlsx'); await secim(son); await tik('[data-is=sonucExcel]'); await w.waitForTimeout(400);
  assert.equal(X.utils.sheet_to_json(X.readFile(son).Sheets['Dereceler']).length, 3);
  // yedek
  await tik('[data-v=ayarlar]'); assert.match(await w.innerText('.kunye'), /Orhan Tahir Özata/); await foto('11-ayarlar'); await secim(path.join(gec, 'y.json')); await tik('[data-is=yedekAl]'); await w.waitForTimeout(300); await tik('[data-is=yedekAc]'); await tik('dialog .bas');
  await w.setViewportSize({ width: 1024, height: 640 }).catch(() => {}); await tik('[data-v=yarismalar]'); await foto('12-liste');
  await a.close(); assert.deepEqual(hatalar, []); console.log('TAMAM', sh);
})().catch(e => { console.error('HATA', e); process.exit(1); });
