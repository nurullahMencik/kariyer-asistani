# Kariyer Asistanı

**Cihazınızda çalışan iş başvuru asistanı. Yapay zekâ tarayıcınızda çalışır: anahtar istemez, ücreti yoktur, verileriniz cihazınızdan çıkmaz.**

CV'nizi (PDF, DOCX ya da metin) ve iş ilanını verin. Uygulama size şunları tek ekranda sunar:

- gerekçeleriyle uyum skoru,
- eksik beceriler ve her birini nasıl kapatacağınız,
- ilana özel CV önerileri,
- düzenlenebilir bir ön yazı,
- mülakat hazırlığı.

Bütün analiz ziyaretçinin tarayıcısında, bir Web Worker içinde yapılır. Sunucu, API anahtarı ya da bulut LLM'i yoktur.

Canlı demo: **https://nurullahmencik.github.io/kariyer-asistani/**

Next.js 16 (App Router, statik çıktı) · TypeScript (strict) · Tailwind CSS v4 · Transformers.js 4 (ONNX Runtime Web) · Zod · Vitest · Playwright

## Ekran görüntüleri

| Uyum skoru ve kırılım | Eksik beceriler |
| --- | --- |
| ![Uyum skoru, skor kırılımı ve özet](docs/screenshots/01-hero.png) | ![Eksik beceriler ve nasıl kapatılacakları](docs/screenshots/02-missing-skills.png) |
| **Ön yazı (ton, uzunluk, dil; düzenle, kopyala, PDF)** | **Mülakat hazırlığı** |
| ![Düzenlenebilir ön yazı](docs/screenshots/03-cover-letter.png) | ![İlana özel mülakat soruları](docs/screenshots/04-interview.png) |

<p align="center"><img src="docs/screenshots/05-mobile.png" alt="Mobil görünüm" width="300"></p>

Görüntüler üretim derlemesinde, örnek CV ve ilanın motorla canlı analiz edilmesiyle alındı (`npm run build && npm run screenshots`). Masaüstü görüntülerde anlamsal mod açık, mobil görüntüde kelime tabanlı mod (mobildeki varsayılan) kullanıldı.

## Özellikler

- **Uyum skoru (0–100).** Skor deterministiktir ve gerekçesi açıklanır. Ağırlıklar: teknik beceriler %40, deneyim %30, eğitim %15, dil %15. Her bölümün yanında ne bulunduğu ve neyin eksik olduğu yazar. Zorunlu temel beceriler eksikse genel skorun üst sınırı düşer.
- **Eşleşen ve eksik beceriler.**
  - Eşleşenler CV'deki kanıt cümlesiyle gösterilir.
  - Her eksik beceri için zorunlu mu tercih sebebi mi olduğu, etki düzeyi, somut bir kapatma önerisi ve tahmini öğrenme süresi verilir.
- **CV önerileri.** Kurallara dayalı önce/sonra yeniden yazımlar:
  - zayıf fiil yerine güçlü eylem fiili,
  - sayı içermeyen maddelere `[%X]` gibi doldurulacak yer,
  - ilanın anahtar kelimeleriyle özet,
  - ATS kontrolleri: iletişim bilgisi, uzunluk, tarih biçimi, beceri bölümü.
- **Ön yazı.**
  - Şablon motoruyla CV'deki gerçek bilgilerden yazılır.
  - Resmi ya da samimi ton, kısa/orta/uzun, Türkçe ya da İngilizce seçilebilir; "başka bir varyasyon" düğmesi farklı bir yapı ve cümle seçimi getirir.
  - Metin düzenlenebilir, kopyalanabilir ve Türkçe karakterler gömülü fontla PDF olarak indirilebilir.
- **Mülakat hazırlığı.** 177 soruluk TR/EN bankadan ilana göre 10 soru seçilir. Her soru için neden sorulduğu, iyi bir cevabın ana hatları ve CV'nizden kullanılabilecek örnek cümleler verilir.
- **CV dosyası tarayıcıda okunur.**
  - PDF: [unpdf](https://github.com/unjs/unpdf) ile.
  - DOCX: [fflate](https://github.com/101arrowz/fflate) ile zip açılır, metin WordprocessingML'den çıkarılır.
- **Arayüz.** TR (varsayılan) ve EN dilleri, açık ve koyu tema, mobil uyum, klavyeyle tam kullanım, AA kontrast. Emoji ikon kullanılmaz (lucide-react).

## Mimari

```mermaid
flowchart LR
  subgraph Pages["GitHub Pages (statik dosyalar)"]
    HTML["index.html + JS parçaları"]
    ORT["/ort/ ONNX Runtime wasm"]
  end

  subgraph Browser["Ziyaretçinin tarayıcısı"]
    UI["Arayüz (ana iş parçacığı)<br/>React 19, Tailwind v4"]
    Extract["CV metni çıkarma<br/>unpdf · fflate"]
    subgraph Worker["Web Worker"]
      Engine["Analiz motoru<br/>sözlük + kurallar + TF-IDF"]
      TJS["Transformers.js<br/>(yalnız anlamsal modda)"]
    end
    Cache[("Cache Storage<br/>transformers-cache")]
    Letter["Ön yazı şablon motoru<br/>+ PDF (pdf-lib)"]
  end

  HF["Hugging Face CDN<br/>multilingual-e5-small (q8)"]

  HTML --> UI
  UI -- "dosya" --> Extract
  UI -- "CV + ilan metni" --> Engine
  Engine -- "1. kelime tabanlı sonuç (<1 sn)" --> UI
  Engine -- "cümle gömme" --> TJS
  TJS -- "wasm" --> ORT
  TJS -- "ilk seferde indirir" --> HF
  TJS <--> Cache
  Engine -- "2. anlamsal sonuç" --> UI
  UI --> Letter
```

- **Sunucu yok.** Site, GitHub Pages'te statik dosyalardan oluşur (`output: "export"`, `basePath: "/kariyer-asistani"`). Sayfa yüklendikten sonra yapılabilecek tek dış istek, anlamsal mod açıkken model dosyalarının Hugging Face CDN'inden bir kez indirilmesidir.
- **Ana iş parçacığı serbest kalır.** Analizin tamamı `src/lib/engine/engine.worker.ts` içinde çalışır. Worker önce kelime tabanlı sonucu gönderir. Anlamsal mod açıksa model yüklenir, ardından aynı analiz anlamsal sıralamayla tekrarlanıp sonuç güncellenir.
- **Kod bölme.** İlk yüklemede yalnız arayüz gelir: 8 dosya, yaklaşık 191 KB sıkıştırılmış JS. Diğer parçalar ihtiyaç anında yüklenir:

  | Parça | Sıkıştırılmış boyut | Ne zaman yüklenir |
  | --- | --- | --- |
  | Analiz motoru (sözlükler dahil) | ~89 KB | İlk analizde |
  | Transformers.js | ~146 KB | Yalnız anlamsal modda |
  | ONNX Runtime wasm | 26,9 MB (gzip ile 6,6 MB) | Yalnız anlamsal modda; siteden gelir |
  | PDF.js, pdf-lib | — | Dosya seçildiğinde ya da PDF indirilirken |

- **Analiz hattı (`src/lib/engine/`):**
  1. `text.ts`, `turkish.ts`: normalizasyon ve Türkçe ek motoru.
  2. `sections.ts`: TR/EN bölüm başlıkları.
  3. `skills.ts` ve `data/skills.json`: beceri eşleyici.
  4. `cv.ts`, `job.ts`: CV ve ilan profilleri.
  5. `experience.ts`, `education.ts`, `spoken.ts`: deneyim, eğitim ve dil.
  6. `score.ts`: skorlar.
  7. `similarity.ts`, `embedder.ts`: TF-IDF ve anlamsal sıralama.
  8. `suggestions.ts`, `interview.ts`, `letter.ts`: öneriler, mülakat ve ön yazı.
  9. `analyze.ts`: hepsini birleştirir.

  Çıktı, `schemas.ts`'teki `Analysis` Zod şemasıyla doğrulanır. Arayüzdeki `src/components/results/*` bileşenleri yalnız bu şemayı okur.

## Cihaz üstü yapay zekâ

### Analiz motoru (her zaman çalışır)

- **Türkçeye duyarlı normalizasyon.**
  - `İ/I/ı/i` doğru katlanır; aksanlar ve büyük-küçük harf farkı silinir.
  - Kesme işaretli ekler ayıklanır, ör. `React'te`, `Kubernetes'i`, `.NET'le`.
  - Kök bulmada ek toleransı vardır. Kısaltma ve özel adlar için büyük-küçük harfe duyarlı eşanlamlılar kullanılır.
- **Bölümler.** CV ve ilan, Türkçe ve İngilizce başlıklara göre bölümlere ayrılır. "Deneyim:" gibi satır içi başlıklar da tanınır.
- **Beceri sözlüğü** (`src/lib/engine/data/skills.json`):
  - 566 beceri, 17 kategori ve 2.712 eşanlamlı (TR/EN).
  - 255 becerinin çıkarım kuralı vardır; ör. Next.js bilen React'i, PostgreSQL bilen veritabanı tasarımını bilir. Çıkarımla bulunan beceriler kısmi puan alır.
  - Her becerinin seviyesi, öğrenme önerisi ve tahmini süresi tutulur.
  - Örtüşen eşleşmeler yalnız biri diğerini tamamen içeriyorsa elenir.
- **Deneyim.**
  - TR/EN ay adlarıyla yazılmış tarih aralıkları ve "Günümüz/Present" okunur. Çakışan dönemler birleştirilir, stajlar ayrı sayılır.
  - İlandaki şart "en az 5 yıl", "3-5 yıl" ya da "5+ years" gibi kalıplardan okunur; aralıklarda alt sınır alınır.
  - Kariyer alanıyla ilgisiz deneyim (teknik uyum %50'nin altındaysa) orantılı olarak düşürülür.
- **Eğitim.** Öğrenim düzeyi (lise–doktora), alan grupları ve yakın alanlar.
- **Dil.** CEFR seviyesi şunlardan çıkarılır: açık seviye (B2, C1), sınav puanı (IELTS, TOEFL, YDS/YÖKDİL) ya da "ileri düzey", "fluent" gibi ifadeler.
- **Skor formülü** (`score.ts`):
  - **Teknik skor:**
    - Önce gereksinim kapsaması hesaplanır. Ağırlıklar: zorunlu ×3, tercih ×0,6, sorumluluk ×0,5. Yumuşak beceriler, yöntemler ve araçlar daha düşük ağırlık alır.
    - Teknik skor = 100 · (0,85 · kapsama^0,6 + 0,15 · cümle kapsaması).
  - **Genel skor** dört bölümün ağırlıklı toplamıdır.
    - Zorunlu temel becerilerden 1, 3 ya da 5 tanesi eksikse genel skor sırasıyla 89, 79 ya da 69 ile sınırlanır.
  - Aynı girdi her zaman aynı sonucu verir. Fixture testleri skor aralıklarını sabitler.

### Anlamsal mod (isteğe bağlı)

Arayüzdeki ayar: **"Gelişmiş anlamsal analiz (~135 MB)"**.

- **Model.** [`Xenova/multilingual-e5-small`](https://huggingface.co/Xenova/multilingual-e5-small), [`intfloat/multilingual-e5-small`](https://huggingface.co/intfloat/multilingual-e5-small) modelinin ONNX dışa aktarımıdır. Lisans: **MIT**.
  - 8 bit nicemlenmiş (`dtype: "q8"`), WebAssembly üzerinde çalışır.
  - İndirme: `model_quantized.onnx` 118,3 MB + `tokenizer.json` 17,1 MB, toplam ~135 MB.
  - Model bir kez indirilir ve tarayıcının Cache Storage'ında (`transformers-cache`) saklanır. Sonraki ziyaretlerde ağdan değil önbellekten yüklenir.
  - Model depoya ya da siteye konmaz; çalışma anında Hugging Face CDN'inden indirilir.
- **Neden bu model?**
  - Türkçe ve İngilizceyi aynı vektör uzayında temsil eder; Türkçe bir ilan cümlesi İngilizce bir CV maddesiyle eşleşebilir.
  - Küçüktür, MIT lisanslıdır ve hazır q8 ONNX sürümü vardır.
- **Ne işe yarar?**
  - İlandaki her gereksinim cümlesi (`query: ` önekiyle) ve her CV cümlesi (`passage: ` önekiyle) vektöre çevrilir. Kosinüs benzerliği 0–1 aralığına ölçeklenir ve bölüm ağırlığıyla çarpılır; deneyim maddesi beceri listesinden değerlidir.
  - Sonuç şunlarda kullanılır:
    - teknik skorun %15'lik cümle kapsaması bölümü,
    - "en güçlü kanıt" cümlesi,
    - mülakat sorularındaki CV örnekleri.
  - Beceri tespiti sözlük tabanlı ve deterministik kalır. Model skoru yalnız sınırlı bir payla etkiler; örnek analizde kelime tabanlı 76, anlamsal 78.
- **Varsayılan.** Masaüstünde açık. Mobilde (dokunmatik ana işaretçi ya da 768 px'ten dar ekran) ve veri tasarrufu (`saveData`) açıkken kapalı. Kullanıcının seçimi `localStorage`'da hatırlanır.
- **Akış.**
  - Kelime tabanlı sonuç hemen gösterilir.
  - Model inerken bir ilerleme çubuğu ve "Vazgeç" düğmesi görünür. "Vazgeç", Worker'ı sonlandırarak indirmeyi durdurur.
  - Model hazır olunca sonuç anlamsal sürümle değiştirilir ve rozet "Anlamsal analiz · multilingual-e5-small" olur.
- **Bozulmaz yedek.** Şu durumların hepsinde kelime tabanlı sonuç ekranda kalır ve kısa bir not gösterilir:
  - indirme hatası,
  - CSP engeli,
  - bellek yetersizliği,
  - 60 saniyeyi aşan bir hesaplama grubu,
  - ONNX Runtime hatası.

  Yükleme sırasında ve yarı yolda hata veren sahte embedder'larla yazılmış birim testleri bu yolu doğrular.
- **ONNX Runtime.**
  - wasm dosyaları `scripts/copy-ort.mjs` ile derlemeden önce `node_modules`'tan `public/ort/`'a kopyalanır ve siteden sunulur; CDN'e bağımlılık yoktur.
  - Turbopack'teki bir `resolveAlias`, aynı 26 MB'lık wasm'ın pakete ikinci kez gömülmesini önler.

### Neden LLM yok?

- **Bulut LLM ile sorunlar.**
  - Ya ziyaretçiden API anahtarı istenir: çoğu kişide anahtar yoktur ve anahtarı bir web sayfasına yapıştırmak doğru bir alışkanlık değildir.
  - Ya da maliyeti site sahibi öder. Bu durumda anahtarı saklayan bir sunucu, hız sınırı ve harcama takibi gerekir.
  - Bu projenin iki şartı, ziyaretçiden anahtar istenmemesi ve sahibine maliyet çıkmamasıydı. Bulut LLM ikisiyle de çelişir.
- **Tarayıcıda LLM ile sorunlar.**
  - 1–4 GB indirme gerektirir, çoğu zaman WebGPU ister ve telefonlarda çok yavaştır.
  - Küçük modellerin Türkçe yazımı tutarsızdır ve uydurma riski taşır.
- **Bu projenin seçimi.** Deterministik bir kural ve sözlük motoru, üstüne yalnız eşleştirme için küçük bir gömme modeli. Bunun getirileri:
  - skorlar açıklanabilir,
  - aynı girdi aynı sonucu verir,
  - davranış fixture'larla test edilebilir,
  - analiz bir saniyenin altında biter,
  - ücret yoktur ve veri cihazdan çıkmaz.

  Bedeli, serbest metin üretimi olmamasıdır: ön yazı ve CV önerileri şablon ve kural tabanlıdır.

### Ön yazı şablon motoru ve sınırları

- **Ne yazar?** Mektup yalnız CV'den ve ilandan çıkarılan gerçeklerle doldurulur:
  - rol ve şirket,
  - en güçlü eşleşen beceriler,
  - sayı içeren başarı cümleleri,
  - son rol,
  - ilanın "hakkımızda" bölümündeki somut bir cümle.

  Boş yer tutucu bırakılmaz; bunu testler kontrol eder.
- **Yapı.**
  - Kısa ön yazı 2, orta 3, uzun 4 bloktan oluşur: kanıt, uyum, eksik ve motivasyon blokları farklı sıralarla birleşir.
  - Her uzunluğun 3 yapı varyasyonu vardır. Cümle seçimleri de varyasyona göre değişir.
- **Türkçe dil bilgisi.**
  - `turkish.ts`, özel adlara kesme işaretiyle doğru hâl ekini ekler. Bunu ünlü uyumuna ve kelimenin okunuşuna göre yapar; kısaltmalar ve sayılar da desteklenir, ör. `React'te`, `Docker'da`, `AWS'ye`, `Rotaport'un`, `2020'de`.
  - Eki güvenle çekemeyeceği yerlerde eksiz kalıplar kullanır, ör. "… bünyesinde".
  - CV'deki birinci tekil geçmiş zamanlı cümleler ("geliştirdim", "kurdum") mektuba aynen alınır. İngilizcede "Built …" ile başlayan maddeler "I built …" biçimine çevrilir. Mektup başka bir dilde yazılıyorsa CV cümlesi alıntılanmaz.
- **Sınırlar.**
  - Bir LLM gibi yeni bir hikâye kuramaz. Motivasyon bölümü, ilanda somut bir cümle yoksa genel kalır.
  - CV cümlelerini neredeyse aynen kullanır. Metin doğru ama zaman zaman kalıplaşmış okunur.
  - Alışılmadık okunuşlu özel adlarda Türkçe ek hatalı olabilir.
  - Bu yüzden metin düzenlenebilir. Arayüz, göndermeden önce kendi sesinize göre düzeltmenizi açıkça önerir.

## Gizlilik ve güvenlik

- **Veri saklanmaz ve gönderilmez.**
  - CV ve ilan metni yalnız sayfanın belleğinde işlenir; sayfa yenilenince silinir.
  - `localStorage`'a yalnız tema, dil ve anlamsal mod tercihi yazılır.
  - Çerez, analitik ya da üçüncü taraf betik yoktur.
- **Content-Security-Policy.** Üretim derlemesinde `<meta>` ile uygulanır:
  - `connect-src 'self' https://huggingface.co https://*.huggingface.co https://*.hf.co`: sayfa yalnız kendi sitesine ve model CDN'ine bağlanabilir.
  - `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'`: wasm için gereklidir.
  - `worker-src 'self' blob:`.
- **Doğrulama.**
  - Kelime tabanlı modda: e2e testleri sayfadan hiçbir dış isteğin çıkmadığını kontrol eder.
  - Anlamsal modda: gerçek ölçümde yalnız `huggingface.co` ve `us.aws.cdn.hf.co` adreslerine istek gitti (135,5 MB).

## Çalıştırma

Gereksinim: Node.js 22.12+.

```bash
npm ci
npm run dev          # http://localhost:5308/kariyer-asistani/
npm run build        # statik çıktı: out/ (önce ONNX Runtime dosyaları public/ort/'a kopyalanır)
npm run preview      # out/ klasörünü GitHub Pages yolu altında sunar (port 5308)
```

Ortam değişkeni, sır ya da API anahtarı gerekmez.

## Test ve kalite

```bash
npm run lint         # ESLint 10, --max-warnings 0
npm run typecheck    # tsc --noEmit (strict, noUncheckedIndexedAccess)
npm test             # Vitest
npm run build && npm run test:e2e      # Playwright, üretim derlemesine karşı, kelime tabanlı modda
npm run screenshots  # README görüntüleri (masaüstü anlamsal modda; modeli indirir)
npm run fixtures     # test PDF/DOCX dosyalarını yeniden üretir
```

### Vitest: 15 dosyada 180 test

- **Normalizasyon ve Türkçe ekler:** `İ/ı`, kesme işaretli ekler, kısaltma ve sayı okunuşları.
- **8 TR/EN CV–ilan çifti:**
  - Alanlar: full-stack (TR ve EN), DevOps, mobil, dijital pazarlama, QA, finans, ayrıca ilgisiz bir eşleşme.
  - Her çift için beklenen beceriler bulunur, yanlış pozitif yoktur ve skor beklenen aralıktadır.
- **Deneyim yılı:** tarih aralıkları, çakışmalar, stajlar ve ilandaki şart kalıpları.
- **Eğitim ve CEFR seviyeleri.**
- **Kurallar:** CV öneri kuralları ve ATS kontrolleri.
- **Ön yazı:** her çift, seçenek ve varyasyonda boş yer tutucu ya da bozuk boşluk ve noktalama yok; Türkçe ekler doğru.
- **Mülakat:** soru seçimi, determinizm ve bankanın bütünlüğü.
- **Anlamsal sıralama ve yedeğe düşme:** sahte embedder'larla; yükleme sırasında ve yarı yolda hata veren durumlar dahil.
- **Diğer:** TR/EN metin sözlüklerinin eşliği, girdi doğrulama, PDF/DOCX/TXT metin çıkarma, ön yazı PDF'i (Türkçe karakterler metin katmanında).

### Playwright: 12 test, üretim derlemesine karşı, model indirilmeden

- örnek analiz (dış istek olmadığı doğrulanır),
- kendi CV'si ve ilanıyla analiz,
- girdi sınırları,
- anlamsal ayarın varsayılanı,
- ön yazı: ton, uzunluk, dil, varyasyon, düzenleme, kopyalama (pano okunur) ve PDF indirme (dosya imzası kontrol edilir),
- TR/EN geçişi ve kalıcılığı,
- koyu tema,
- PDF/DOCX yükleme (CSP altında PDF.js),
- 390×844 mobil görünüm.

### Lighthouse (mobil, üretim derlemesi, 3 ölçüm)

| Ölçüt | Sonuç |
| --- | --- |
| Performance | 99, 99, 100 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |
| FCP / LCP | 0,8 sn |
| TBT | 90–110 ms |
| CLS | 0 |
| Toplam aktarım | 306 KiB |

### axe-core

Taranan ekranlar: giriş sayfası, ilan adımı (anlamsal ayar dahil) ve sonuçların beş sekmesi. Açık ve koyu temada, masaüstü ve mobil görünümde **0 ihlal** bulundu.

### Ölçülen süreler

Ölçüm koşulları: örnek CV ve ilan, üretim derlemesi, headless Chromium, 20 çekirdekli WSL2 makinesi, hızlı bağlantı.

| Durum | Süre |
| --- | --- |
| Kelime tabanlı analiz (motorun hesaplama süresi) | 89–109 ms |
| Tıklamadan sonuca, kelime tabanlı | 0,35–0,9 sn |
| Anlamsal mod, ilk ziyaret (135,5 MB model indirmesi dahil) | 10,7–11,2 sn |
| Anlamsal mod, model önbellekte | 3,1–3,6 sn |
| Anlamsal analizin hesaplama süresi | 1,6–1,8 sn |

İlk ziyaretteki süre bağlantı hızına bağlıdır. Daha yavaş cihazlarda anlamsal hesaplama daha uzun sürer; 60 saniyeyi aşarsa motor kelime tabanlı sonuca döner.

## GitHub Pages'e dağıtım

- `.github/workflows/deploy.yml`: `main`'e her push'ta statik çıktıyı derler. Ardından `actions/configure-pages`, `actions/upload-pages-artifact` ve `actions/deploy-pages` ile yayınlar (Node 22). Depo ayarlarında Pages kaynağının **GitHub Actions** olması gerekir.
- `.github/workflows/ci.yml`: her push ve PR'da lint, typecheck, birim testleri, derleme ve e2e testlerini çalıştırır. E2E testleri kelime tabanlı modda koşar, model indirilmez.
- Sır ya da ortam değişkeni gerekmez.

## Bilinen sınırlamalar

- **Şablon tabanlı metinler.** Ön yazı ve CV önerileri şablon ve kural tabanlıdır; bir LLM'in serbest yazımı kadar akıcı değildir. Metnin düzenlenmesi gerekir.
- **Sözlüğe bağlı beceri tespiti.** 566 becerilik sözlükte olmayan bir beceri skora girmez. Anlamsal mod yalnız cümle eşleştirmesini ve kanıt seçimini iyileştirir.
- **Model boyutu.** Model ~135 MB, ONNX Runtime wasm ~27 MB (sıkıştırılmış 6,6 MB). Bu yüzden anlamsal mod mobilde varsayılan olarak kapalıdır. Düşük bellekli cihazlarda model yüklenemezse kelime tabanlı sonuç kalır.
- **Test edilen tarayıcılar.** Yalnız Chromium'da test edildi. Firefox ve Safari'de, özellikle Safari 26 öncesi için seçilen asyncify'sız ONNX Runtime yolunda, test yapılmadı.
- **Yayın.** GitHub Pages yayını bu ortamda doğrulanmadı; doğrulama yerel üretim derlemesiyle yapıldı.
- **Tarih bağımlılığı.** "Günümüz" o günün tarihine göre hesaplanır. Bu yüzden örnek analizdeki deneyim yılı ve skor zamanla bir iki puan değişebilir.
- **Taranmış PDF'ler.** Yalnız görüntü içeren PDF'lerde OCR yoktur; kullanıcıdan metni yapıştırması istenir.
- **Örnek veriler** (aday, şirketler) kurgusaldır.

## Lisans

[MIT](LICENSE) © 2026 Nurullah Mencik.

Üçüncü taraf bileşenler:

- **Source Serif 4 fontu:** SIL Open Font License 1.1 (`public/fonts/OFL.txt`).
- **multilingual-e5-small modeli:** MIT (intfloat). Depoda yer almaz; çalışma anında indirilir.
- **ONNX Runtime Web:** MIT (Microsoft). Derleme sırasında `public/ort/`'a kopyalanır.

---

## English summary

**Kariyer Asistanı** is a job application assistant that runs entirely in the visitor's browser. There is no API key, no cost, and no server, and the CV never leaves the device.

Given a CV (PDF, DOCX or text) and a job posting, it returns:

- an explainable, deterministic 0–100 fit score (technical 40%, experience 30%, education 15%, language 15%),
- matched and missing skills, each missing one with its importance, a way to close the gap and a time estimate,
- rule-based CV rewrites (before/after) with ATS checks,
- an editable cover letter (formal or friendly tone, three lengths, Turkish or English, copy and PDF export),
- ten interview questions from a 177-question bilingual bank, each with an answer outline and examples from the CV.

The analysis runs in a Web Worker. It is built on:

- Turkish-aware normalisation,
- a 566-skill TR/EN dictionary with synonyms and implications,
- date-range experience totals (internships counted separately),
- education and CEFR parsing,
- TF-IDF ranking.

An optional semantic mode, on by default on desktop and off on phones or in data-saver mode, loads `Xenova/multilingual-e5-small` (MIT, 8-bit quantized). It is downloaded once (~135 MB) from the Hugging Face CDN, kept in Cache Storage, and run with Transformers.js and ONNX Runtime Web. It matches requirement sentences to CV evidence by meaning. Whenever the model cannot be used, the app falls back to the keyword result.

There is no LLM:

- a cloud model would need either the visitor's key or the owner's money,
- an in-browser LLM is too large and unreliable in Turkish.

The cover letter therefore comes from a template engine. It uses facts from the CV and applies correct Turkish case suffixes.

Quality gate:

- ESLint and TypeScript clean.
- 180 Vitest tests, including 8 TR/EN fixture pairs.
- 12 Playwright e2e tests against the production build, with no outgoing requests.
- Lighthouse mobile: 99–100 / 100 / 100 / 100.
- axe: 0 violations.

MIT licensed.
