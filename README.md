# Kocaeli Fen Lisesi Spelling Bee

Öğrenci düellolarıyla oynanan İngilizce heceleme turnuvası için Windows ve Linux uygulaması.

## İndirme

### Windows

**[KFL-Spelling-Bee.exe dosyasını indir](https://github.com/orhantahirozata-cmyk/kfl-spelling-bee/releases/latest/download/KFL-Spelling-Bee.exe)** ve çift tıkla. Kurulum ve internet gerekmez (Windows 10/11, 64 bit).

Windows "bilgisayarınızı korudu" uyarısı verirse **Ek bilgi → Yine de çalıştır** seçilir. Uygulama ücretli bir imza sertifikasıyla imzalanmadığı için bu uyarı çıkar.

### Linux

| Bilgisayar | Dosya |
|---|---|
| Raspberry Pi 4 / 5 (64 bit Raspberry Pi OS) | [KFL-Spelling-Bee-linux-arm64.deb](https://github.com/orhantahirozata-cmyk/kfl-spelling-bee/releases/latest/download/KFL-Spelling-Bee-linux-arm64.deb) |
| Normal bilgisayar (Pardus, Debian, Ubuntu, Mint) | [KFL-Spelling-Bee-linux-amd64.deb](https://github.com/orhantahirozata-cmyk/kfl-spelling-bee/releases/latest/download/KFL-Spelling-Bee-linux-amd64.deb) |
| Diğer Linux sistemleri, kurulumsuz | [x86_64 AppImage](https://github.com/orhantahirozata-cmyk/kfl-spelling-bee/releases/latest/download/KFL-Spelling-Bee-linux-x86_64.AppImage), [arm64 AppImage](https://github.com/orhantahirozata-cmyk/kfl-spelling-bee/releases/latest/download/KFL-Spelling-Bee-linux-arm64.AppImage) |

`.deb` dosyasını indirdiğiniz klasörde terminal açıp kurun, sonra menüden **KFL Spelling Bee**'yi açın:

```bash
sudo apt install ./KFL-Spelling-Bee-linux-arm64.deb
```

Normal bilgisayarda komuttaki dosya adı `KFL-Spelling-Bee-linux-amd64.deb` olur. 32 bit sistemlerde çalışmaz.

## Kullanım

1. **Öğrenciler:** Tek tek ekleyin ya da Excel'den aktarın (.xlsx, .xls, .csv). Başlık satırında `Ad Soyad`, `Sınıf`, `Numara` yeterlidir.
2. **Yarışma oluştur:** Bu yarışmaya katılacak öğrencileri seçin, kuralları belirleyin. Eşleşmeler kişi sayısına göre hazırlanır.
3. **Maç:** Kelimeyi okutun, doğru yapan tarafı seçin. Hata olursa geri alın.
4. **Yansıtma ekranı:** İkinci ekranda skoru gösterir; kelime ancak karar verildikten sonra görünür.

| Tuş | Aynı kelime | Sırayla |
|---|---|---|
| ← / → | Sol / sağ taraf doğru | |
| ↑ / ↓ | İkisi de doğru / yanlış | Doğru / yanlış |
| Boşluk, C | Kelimeyi, cümleyi oku | Aynı |
| T, H | Süre, kelimeyi gizle | Aynı |
| Ctrl+Z, F11 | Geri al, tam ekran | Aynı |

Uygulamada 4 zorlukta 534 kelime vardır; yenileri eklenebilir. Öğrenci bilgileri yalnız kullanılan bilgisayarda saklanır.

## Geliştirme

`npm install`, `npm start`, `npm test`, `npm run test:uygulama`, `npm run dist`

Yazı tipleri: Zilla Slab ve Figtree (SIL OFL 1.1). Sesler Piper ve LJSpeech ile üretilmiştir.

Uygulamayı yapan: Orhan Tahir Özata
