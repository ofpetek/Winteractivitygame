# Tokat Havayolları

Tarayıcıda oynanan 3 boyutlu uçak oyunu. Kurulum gerekmez: `index.html` dosyasına çift tıkla.

Klasörü bir bütün olarak taşı; `lib` ve `js` klasörleri olmadan oyun açılmaz.

## Görevler

| Görev | Ne yaparsın | Kazanç |
| --- | --- | --- |
| Valiz kontrolü | Röntgende yasak eşyayı bulur, valizi durdurur ya da geçirirsin | Valiz başına 30–80 ₺ |
| Taksi | Şehirde bekleyen yolcuları alır, otoyoldan havalimanına yetiştirirsin | Yolcu başına 70–158 ₺ |
| Bagaj yükleme | Fil, nükleer bomba, zürafa, piyano ve valizleri sırtlayıp rampadan bagaja taşırsın | Yük başına 20–250 ₺ |
| Uçak yıkama | Çamurlu uçağı su, köpük ve fırçayla temizlersin, platformla tepesine çıkarsın | Her %10 için 40 ₺, bitince 200–300 ₺ |
| Hostes | Mutfaktan ürün alıp isteyen yolcuya götürür, kaba yolcuya tokat atarsın | 25–45 ₺ |
| Kaptan pilot | 9 ülke arasında kalkar, halkalardan geçer, inersin | İniş başına 300 ₺ ve üstü |
| F-16 savaşı | Uçağın tepesinde dalga dalga gelen F-16'larla savaşırsın | Uçak başına 100 ₺ |

Dükkân uçağın arkasındadır: Glock 17, MP5, AK-47, Roketatar, Minigun ve çelik yelek. Menüdeki dükkânda temizlik rafı da var: elektrikli su tabancası, köpük hortumu, döner fırça ve kalkan platform.

## Tuşlar

- **Kabin:** WASD yürü, fare bak, E konuş/al/ver, F tokat, R yakasından tut ve fırlat, 0–5 veya Q silah, sol tık ateş, G bırak
- **Bagaj:** WASD yürü, Shift koş, E sırtla/bırak/yerleştir, R fırlat (bombayı sarsma!)
- **Tank (bagaj görevinde):** E bin/in, WASD sür, fare nişan, sol tık ateş; rampadan bagaja sürünce park eder
- **Taksi:** WASD sür, Boşluk el freni, E korna
- **Yıkama:** sol tık fışkırt, 1–4 veya Q alet, E platforma bin/in, Boşluk yukarı, C aşağı, B dükkân
- **Uçağın tepesi:** WASD yürü, sol tık ateş, 1–5 silah, R şarjör, E kabine in
- **Pilot:** E gaz, Q yavaşla/fren, ok tuşları yön, C kamera, O otopilot ve kabin
- **Valiz:** ← durdur, → geçir, yasak eşyaya tıkla
- **Her yerde:** P veya Esc mola

Telefonda dokunmatik düğmeler kendiliğinden çıkar.

## Dosyalar

- `js/core.js`: çizim motoru, ses, kontroller, arayüz
- `js/models.js`: uçak, F-16, silahlar, insanlar, ülkeler (silah fiyatları `GUNS`, ülkeler `LANDS` içinde)
- `js/cabin.js`, `js/roof.js`, `js/pilot.js`, `js/luggage.js`: dört görev (yolcu sözleri `cabin.js` içindeki `SAY` listesinde)
- `js/brawl.js`: kabinde fırlatma ve silah (kansız, çizgi film tarzı; kemancı çocuk, kaptan ve satıcı dokunulmaz)
- `js/cargo.js`: bagaj yükleme (yükler ve ödülleri `LOADS` listesinde)
- `js/tank.js`: sürülebilen tank, atış alanı ve devrilen eşyalar
- `js/taxi.js`: şehir, trafik ve taksi (yolcu sözleri `SAY.taksi` listesinde)
- `js/wash.js`: uçak yıkama (aletler `TOOLS`, fiyatlar `WSHOP` listesinde)
- `js/main.js`: menü, dükkân, varış
- `lib/three.min.js`: three.js 0.160.1 (MIT lisansı)
