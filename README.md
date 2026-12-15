# sezg7music

**Canlı Demo:** [sezg7.github.io/sezg7music](https://sezg7.github.io/sezg7music/)

Tarayıcıda çalışan, kurulum gerektirmeyen müzik üretim stüdyosu (mini DAW). Hazır parçalarla başla, MIDI veya bilgisayar klavyesiyle çal, notaları düzenle, ses kaydet, tonunu düzelt, mikserle ve WAV olarak dışa aktar.

## Hikayesi

Bu proje benim ilk projemdi; ilk sürümünü **Aralık 2025**'te yaptım. Zamanla hem görünümünü hem de özelliklerini baştan sona yenileyerek çok daha kapsamlı, modern bir stüdyo arayüzüne taşıdım.

## Özellikler

- **5 sekme:** Stüdyo, Parçalar, Mikser, Ses laboratuvarı, Ayarlar
- **13 hazır parça:** lofi, boom bap, house, pop, ambient, trap, synthwave, bossa nova, rock, hicaz, reggae, balad ve sinematik (tümü kendi tonunda ve ölçeğinde açılır, her notası sonradan düzenlenebilir)
- **28 enstrüman:** piyano, e-piyano, org, akordeon, yaylılar, gitar, saz, arp, flüt, ney, klarnet, bakır üflemeler, marimba, vibrafon, synth'ler, koro, bas türleri ve daha fazlası
- **5 davul seti:** standart, 808, akustik, lofi ve darbuka
- **Kalıplar (A–D) ve şarkı sırası:** her kanalda 4 kalıp, en fazla 16 bölümlük şarkı dizilimi
- **Müzik teorisi ve akor aracı:** ton ve ölçek seçimi (majör, minör, harmonik minör, dorian, mixolydian, pentatonikler, blues, Hicaz), Do Re Mi ya da C D E adlandırması, A4 referansı (415–466 Hz), ölçeğe oturtma ve akor dizileri
- **MIDI ve klavye desteği:** sustain pedalı dahil MIDI klavye, bilgisayar klavyesi ve ekran piyanosu; kayıtta geri sayım ve 1/8 ya da 1/16 nota hizalama
- **Mikser ve enstrüman tasarımı:** kanal başına ses, pan, reverb, delay, mute, solo, canlı seviye göstergeleri; dalga, zarf, filtre, vibrato ve sürüş ayarlarıyla kendi sesini tasarlama
- **Ses laboratuvarı:** mikrofon ve mix kaydı, ses dosyası yükleme, ters çevirme, ses kanalına klip ekleme, ton düzeltme (autotune) ve canlı akort cihazı
- **Dışa aktarma ve yedekleme:** WAV dışa aktarma, tarayıcıda otomatik kayıt, proje kaydetme, JSON içe/dışa aktarma, açık/koyu tema ve 6 vurgu rengi

## Kısayollar

| Tuş | İşlev |
|---|---|
| `A W S E D F T G Y H U J K O L P ;` | Piyano tuşları (davul kanalında `A S D F G H J K`) |
| `Z` / `X` | Oktav aşağı / yukarı |
| `Ctrl + Z` | Geri al |
| `Boşluk` | Çal / duraklat |

## Çalıştırma

Hiçbir şey kurman gerekmez. Doğrudan [sezg7.github.io/sezg7music](https://sezg7.github.io/sezg7music/) adresinden veya `index.html` dosyasını Chrome, Edge ya da Firefox'ta açarak kullanabilirsin. *(MIDI klavye desteği için Chrome veya Edge gerekir.)*

## Dosya Yapısı

- `index.html` — arayüz ve sayfa yapısı
- `style.css` — tema ve görünüm
- `theory.js` — nota, ölçek, akor ve melodi kuralları
- `sound.js` — Web Audio sentez motoru, enstrümanlar, davul setleri ve ton düzeltme
- `library.js` — hazır parçalar, akor dizileri ve davul kalıpları
- `app.js` — arayüz kontrolleri ve çalma motoru

## Bilmen Gerekenler

- Tüm sesler tarayıcı içinde Web Audio API ile üretilir; sunucuya hiçbir veri gönderilmez.
- Ton düzeltme kaydedilmiş sesler üzerinde çalışır, canlı mikrofonda gerçek zamanlı değildir (canlı olarak yalnızca akort cihazı vardır).
- Hicaz ölçeği 12 sesli eşit düzene yaklaştırılmıştır; mikrotonlar (koma) çalınmaz.
- Kaydedilen veya yüklenen ses klipleri sayfa yenilenince sıfırlanır; notalar ve ayarlar tarayıcıda otomatik saklanır.

## Lisans

MIT