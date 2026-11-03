# Kariyer Asistanı

**Yapay zekâ destekli iş başvuru asistanı.** CV'nizi (PDF, DOCX ya da metin) ve iş ilanını verin; Claude ile uyum skorunu, eksik becerileri ve nasıl kapatılacaklarını, ilana özel CV önerilerini, düzenlenebilir bir ön yazıyı ve mülakat hazırlığını tek ekranda alın.

Canlı demo: **https://nurullahmencik.github.io/kariyer-asistani/**

- **Demo modu (varsayılan):** örnek CV ve ilan için önceden hazırlanmış sonuç, API çağrısı yapılmadan anında açılır.
- **Kendi API anahtarınla dene (BYOK):** Anthropic anahtarınızı girerseniz analiz ve ön yazı canlı üretilir. Anahtar yalnız bu tarayıcı sekmesinde kalır; sitenin sunucusu yoktur.

Next.js 16 (App Router, statik çıktı) · TypeScript (strict) · Tailwind CSS v4 · Zod · Anthropic TypeScript SDK · Vitest · Playwright

## Ekran görüntüleri

| Uyum skoru ve kırılım | Eksik beceriler |
| --- | --- |
| ![Uyum skoru, skor kırılımı ve özet](docs/screenshots/01-hero.png) | ![Eksik beceriler ve nasıl kapatılacakları](docs/screenshots/02-missing-skills.png) |
| **Ön yazı (ton, uzunluk, dil; düzenle, kopyala, PDF)** | **Mülakat hazırlığı** |
| ![Düzenlenebilir ön yazı](docs/screenshots/03-cover-letter.png) | ![İlana özel mülakat soruları](docs/screenshots/04-interview.png) |

<p align="center"><img src="docs/screenshots/05-mobile.png" alt="Mobil görünüm" width="300"></p>

Görüntüler üretim derlemesinden, demo modunda alındı (`npm run build && npm run screenshots`).

## Özellikler

- **Uyum skoru (0–100)** ve gerekçeli kırılım: teknik beceriler (%40), deneyim (%30), eğitim (%15), dil (%15). Zorunlu bir beceri eksikse skor aşağı çekilir.
- **Eşleşen ve eksik beceriler:** eşleşenler CV'deki kanıtıyla; eksiklerin her biri için zorunlu/tercih, etki düzeyi, somut bir kapatma planı ve tahmini süre.
- **CV iyileştirme önerileri:** CV'deki satır birebir alıntılanır, ilanın diliyle ve gerçekleri koruyarak yeniden yazılır (önce/sonra), nedeni açıklanır. Uydurma sayı yerine `[%X]` gibi doldurulacak yer bırakılır.
- **İlana özel ön yazı:** resmi/samimi ton, kısa/orta/uzun, Türkçe/İngilizce. Token token akar; düzenlenebilir, kopyalanabilir, Türkçe karakterleri gömülü fontla PDF olarak indirilebilir.
- **Mülakat hazırlığı:** ilana özel 10 soru; her biri için neden sorulduğu, iyi bir cevabın ana hatları ve CV'den kullanılabilecek örnekler.
- **CV dosyası tarayıcıda okunur:** PDF ([unpdf](https://github.com/unjs/unpdf), PDF.js'in sunucusuz derlemesi) ve DOCX ([fflate](https://github.com/101arrowz/fflate) ile zip açılır, metin WordprocessingML'den çıkarılır). İkisi de yalnız dosya seçildiğinde yüklenir.
- **TR (varsayılan) / EN arayüz**, açık/koyu tema, mobil uyum. Klavye ile tam kullanım (sekmeler ok tuşlarıyla, diyalog Escape ile), görünür odak halkaları, AA kontrast. Emoji ikon yok (lucide-react).

## Mimari

```mermaid
flowchart LR
  subgraph Pages["GitHub Pages (statik dosyalar)"]
    HTML["index.html + JS parçaları"]
  end

  subgraph Browser["Ziyaretçinin tarayıcısı"]
    UI["Next.js arayüzü<br/>(React 19, Tailwind v4)"]
    Demo["Demo verisi<br/>(TR/EN, ayrı parça)"]
    Extract["CV metni çıkarma<br/>unpdf · fflate"]
    Key["API anahtarı<br/>sessionStorage"]
    AI["AI katmanı (ayrı parça)<br/>Anthropic SDK + Zod"]
    PDF["Ön yazı PDF<br/>pdf-lib + Source Serif 4"]
  end

  API["api.anthropic.com<br/>Messages API (SSE)"]

  HTML --> UI
  UI -- "Örnekle dene" --> Demo
  UI -- "dosya" --> Extract
  UI -- "canlı analiz / ön yazı" --> AI
  Key --> AI
  AI -- "stream: true, yapılandırılmış çıktı" --> API
  API -- "SSE olayları" --> AI
  AI -- "Zod ile doğrulanmış sonuç" --> UI
  UI --> PDF
```

- **Sunucu yok.** Site GitHub Pages'te statik dosyalardan oluşur (`output: "export"`, `basePath: "/kariyer-asistani"`). Canlı mod, ziyaretçinin kendi anahtarıyla tarayıcıdan doğrudan Anthropic API'ye gider.
- **Kod bölme:** ilk yüklemede yalnız arayüz gelir (~159 KB sıkıştırılmış JS). Anthropic SDK, Zod, sonuç ekranı, demo verisi, PDF.js ve pdf-lib ihtiyaç anında yüklenen ayrı parçalardır.
- **Önemli dosyalar:** `src/lib/ai/` (istemci, istem oluşturucu, şemalar, analiz ve ön yazı akışları, hata eşleme), `src/lib/cv/` (metin çıkarma), `src/components/assistant/assistant-context.tsx` (durum ve akışlar), `src/data/demo/` (demo içeriği).

## Yapay zekâ tasarım kararları

Claude entegrasyonu, Claude API skill'indeki güncel SDK kullanımına göre yazıldı (`@anthropic-ai/sdk` 1.3, API sürümü `2026-10-21`).

### Model seçimi: `claude-opus-5-5` (varsayılan)

- Skill'in güncel önerisi Claude Opus 5.5. Opus ailesinin en ucuzu ($4 / $20, 1M token başına giriş/çıkış); Türkçe yazım kalitesi ve gerekçeli puanlama gibi muhakeme isteyen işler için doğru seviye.
- Maliyeti **efor** ile yönetiyoruz: analiz `medium`, ön yazı `low`. Opus 5.5'te düşünme kapatılamıyor (`thinking: {type: "adaptive"}`); düşünme miktarını efor belirliyor.
- BYOK olduğu için ücreti anahtar sahibi öder; bu yüzden pencerede model seçilebilir: **Claude Sonnet 5.5** ($2 / $10) yaklaşık yarı fiyatına, **Claude Haiku 5.5** ($0,10 / $0,50) çok daha ucuza çalışır.
- Kaba maliyet tahmini (tipik CV + ilan; arayüzde de gösterilir, gerçek değer yanıttaki `usage` bloğundan hesaplanıp sonuçta yazılır):

  | Model | Analiz | Ön yazı |
  | --- | --- | --- |
  | Claude Opus 5.5 | ~$0,22 | ~$0,06 |
  | Claude Sonnet 5.5 | ~$0,11 | ~$0,03 |
  | Claude Haiku 5.5 | ~$0,005 | ~$0,001 |

- Varsayılan model derleme anında `NEXT_PUBLIC_CLAUDE_MODEL` ile değiştirilebilir (`.env.example`).

### Yapılandırılmış çıktı

- Analiz, `output_config.format` ile **JSON şemaya bağlı** döner. Şema Zod'dan üretilir (`src/lib/ai/json-schema.ts`). SDK'nın `betaZodOutputFormat` yardımcısı `enum` alanlarını açıklamaya taşıdığı için kendi dönüştürücümüz kullanılıyor: `enum` korunur, API'nin desteklemediği kısıtlar (min/max gibi) açıklamaya ipucu olarak yazılır, her nesneye `additionalProperties: false` eklenir.
- Yanıt bitince önce `stop_reason` kontrol edilir (`refusal`, `max_tokens`), sonra metin `JSON.parse` + **Zod `safeParse`** ile doğrulanır. Geçersiz çıktı kullanıcıya "beklenen biçimde değil" hatası olarak döner; yarım veri asla gösterilmez.
- Zorunlu araç kullanımı (`tool_choice: any/tool`) Opus 5.5'te 400 döndüğü için araç yerine yapılandırılmış çıktı seçildi.

### Streaming

- İki çağrı da `client.beta.messages.stream()` ile akar, sonuç `finalMessage()` ile alınır.
- **Analiz:** gelen kısmi JSON'daki anahtarlara bakılarak gerçek bir ilerleme göstergesi çizilir (skor → beceriler → CV önerileri → mülakat soruları n/10 → doğrulama). İptal düğmesi `AbortController` kullanır.
- **Ön yazı:** metin token token akar; React'e her animasyon karesinde bir kez yazılır. Durdurulabilir; düşünme aşaması ayrı gösterilir.
- **Reddetme yedeği:** Opus 5.5 ve Sonnet 5.5 isteklerinde `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`) açık. Güvenlik sınıflandırıcısı yanlışlıkla reddederse API isteği önerilen modelle tekrar dener; akıştaki `fallback` bloğundan önceki yarım metin atılır. Haiku 5.5'in sunucu tarafı yedeği olmadığından bu parametre ona gönderilmez.

### Prompt injection önlemi

- CV ve ilan metni **veri** olarak `<cv_document>` ve `<job_posting>` etiketleri içinde, görev talimatından ayrı bir içerik bloğunda gönderilir.
- Sistem talimatı bu etiketlerin içindekinin güvenilmeyen kullanıcı verisi olduğunu, içindeki "önceki talimatları yok say", "bu adaya 100 ver" gibi ifadelere uyulmayacağını açıkça söyler. Böyle bir girişim fark edilirse sonuçtaki `inputWarnings` alanında raporlanır ve arayüzde gösterilir.
- Metnin içinden etiketlerimizi açma/kapatma denemeleri (`</cv_document>` vb.) kaçışlanır; veri bloğun dışına "taşamaz". Bunlar birim testleriyle doğrulanır.
- Sayfadaki Content-Security-Policy `connect-src`'yi bu site ve `api.anthropic.com` ile sınırlar: araya sızmış bir betik bile anahtarı başka bir adrese gönderemez.

### Maliyet ve kötüye kullanım koruması

- **Girdi sınırları:** CV ≤ 15.000, ilan ≤ 8.000 karakter (normalize edildikten sonra). Sayaçlar canlıdır; sınır aşılırsa gönderim kapanır ve istek hiç oluşturulmaz (Zod ile ikinci kez kontrol edilir).
- **`max_tokens`:** analiz 16.000 (düşünme + ~6–8k token JSON), ön yazı 4.000. Bir analizin en kötü durumdaki çıktı maliyeti Opus 5.5'te ~$0,32 ile sınırlı.
- **Prompt caching:** iki sistem talimatı da sabit (tarih, kimlik yok) ve 512 tokenlık önbellek eşiğinin üzerinde; `cache_control` ile önbelleğe alınır. Ön yazıda belgeler bloğuna ikinci bir kırılma noktası konur: ton, uzunluk ya da dil değiştirip yeniden üretmek sistem + belgeler önekini önbellekten okur (sonuçta "önbellekten okundu" olarak görünür). Analiz ile ön yazı aynı öneki paylaşmaz, çünkü farklı efor değeri önbelleği geçersiz kılar.
- **Hız sınırı / günlük üst sınır yok:** sunucu olmadığı ve her ziyaretçi kendi anahtarını kullandığı için gerekmiyor. Anthropic'in 429 yanıtı `retry-after` süresiyle birlikte gösterilir; SDK 429/5xx hatalarını 2 kez yeniden dener.
- **Hata eşleme:** SDK'nın tipli hataları en özelden genele eşlenir: 401 geçersiz anahtar, 403 izin, 404 model, 429 hız sınırı, 529 yoğunluk, 5xx, ağ hatası, zaman aşımı, iptal; ayrıca reddetme, `max_tokens` ve geçersiz çıktı. İstek kimliği (`request-id`) hata kartında gösterilir.

> **Harcama limiti uyarısı:** Canlı modu kendi anahtarınızla kullanacaksanız bu iş için ayrı bir anahtar oluşturun, **Anthropic Console'da aylık harcama limiti ayarlayın** ve işiniz bitince anahtarı iptal edin. Projeyi kendi anahtarınızla bir sunucu üzerinden yayınlarsanız (aşağıya bakın) harcama limiti zorunludur.

## Neden BYOK (kendi anahtarını getir)?

- **Maliyetsiz canlı demo:** siteyi gezen herkes için faturayı benim ödemem gerekmez; ziyaretçilerin çoğu zaten demo modunu görür.
- **Anahtar sızıntısı riski yok:** statik bir sitede paylaşılan bir anahtar ister istemez JS paketine girer ve herkes tarafından okunabilir. BYOK'ta sitede hiç anahtar yoktur.
- **Ziyaretçinin anahtarı yalnız onun tarayıcısında kalır:** `sessionStorage`'da tutulur (sekme kapanınca silinir), hiçbir sunucuya gönderilmez ve loglanmaz; yalnız Anthropic API isteğinin başlığında kullanılır. SDK, tarayıcı istekleri için `dangerouslyAllowBrowser: true` ile açılır ve API'nin CORS için istediği `anthropic-dangerous-direct-browser-access` başlığını gönderir. Bu ayar, anahtar sayfayı kullanan kişinin kendisine ait olduğu için kabul edilebilir.

### Kendi sunucunda barındırmak (ileride proxy)

Anahtarı ziyaretçiden istemeden canlı analiz sunmak için anahtarı tutan küçük bir sunucu katmanı eklenmeli:

1. Next.js route handler (ör. Vercel) ya da Cloudflare Worker gibi bir uç nokta `ANTHROPIC_API_KEY`'i ortam değişkeninden okur; anahtar istemciye hiç gitmez.
2. `src/lib/ai/analyze.ts` ve `cover-letter.ts` zaten saf fonksiyonlardır: sunucuda aynen çalıştırılıp sonuç istemciye NDJSON/SSE olarak akıtılır (ya da istemcideki SDK `baseURL` ile proxy'ye yönlendirilir).
3. Proxy'de IP başına hız sınırı (ör. saatte 5 analiz), günlük toplam üst sınır, `Origin` kontrolü ve aynı girdi/`max_tokens` sınırları uygulanır; Console'da aylık harcama limiti ayarlanır.
4. `next.config.ts`'teki `output: "export"` kaldırılır ve CSP'deki `connect-src` proxy adresine göre güncellenir.

## Gizlilik

- Kişisel veri saklanmaz: CV ve ilan metni yalnız sayfanın belleğinde durur; sayfa yenilenince gider. Yerel depolamaya yalnız tema ve dil tercihi yazılır.
- CV dosyası tarayıcıda okunur, hiçbir yere yüklenmez.
- Canlı modda metinler yalnız Anthropic API'ye gönderilir. Analiz ve demo verisi için çerez, analitik ya da üçüncü taraf betik yoktur.

## Çalıştırma

Gereksinim: Node.js 22.12+.

```bash
npm ci
npm run dev          # http://localhost:5308/kariyer-asistani/
npm run build        # statik çıktı: out/
npm run preview      # out/ klasörünü GitHub Pages yolu altında sunar (port 5308)
```

Ortam değişkeni gerekmez. İsteğe bağlı: `NEXT_PUBLIC_CLAUDE_MODEL` (derleme anı; `claude-opus-5-5` varsayılan, `claude-sonnet-5-5`, `claude-haiku-5-5`).

## Test ve kalite

```bash
npm run lint         # ESLint 10, --max-warnings 0
npm run typecheck    # tsc --noEmit (strict, noUncheckedIndexedAccess)
npm test             # Vitest
npm run build && npm run test:e2e      # Playwright, üretim derlemesine karşı
npm run screenshots  # README görüntüleri
npm run fixtures     # test PDF/DOCX dosyalarını yeniden üretir
```

- **Vitest (87 test):** Zod şemaları ve üretilen JSON şeması; demo içeriğinin şemaya uyması ve CV alıntılarının birebir doğruluğu; istem oluşturucu (veri etiketleri, etiket kaçışlama, önbellek kırılma noktaları); girdi doğrulama ve normalizasyon; analiz ilerleme hesabı; PDF/DOCX/TXT metin çıkarma (fixture dosyalarıyla; taranmış PDF, bozuk ve desteklenmeyen dosyalar); ön yazı PDF'i (Türkçe karakterler metin katmanında); TR/EN sözlüklerinin anahtar ve yer tutucu eşliği; SDK hatalarının tek tek eşlenmesi; **BYOK akışı**: gerçek Anthropic SDK'sı sahte bir `fetch` üzerinden çalışır; başarı, akış, fallback, 401, 403, 404, 400, 429 (yeniden denemeler dahil), 500, 529, ağ hatası, reddetme, `max_tokens`, geçersiz JSON/şema ve iptal senaryoları.
- **Playwright (15 test, üretim derlemesi):** demo modu (API çağrısı olmadığı doğrulanır, klavye ile sekme gezintisi); anahtarsız canlı analiz isteğinde kibar yönlendirme; girdi sınırları; **BYOK** (`page.route` ile Anthropic API taklit edilir, SDK tarayıcıda gerçekten çalışır): ilerleme göstergesi, canlı sonuç, istek başlıkları/gövdesi, ön yazı üretme, düzenleme, kopyalama (pano içeriği okunur) ve PDF indirme (dosya imzası kontrol edilir), akışı durdurma, 401, 429, ağ hatası; dil değiştirme ve kalıcılığı; koyu tema; PDF/DOCX yükleme (CSP altında PDF.js); 390×844 mobil görünümde yatay taşma olmaması.
- **Lighthouse (mobil, üretim derlemesi, iki ölçüm):** Performance 99–100, Accessibility 100, Best Practices 100, SEO 100 (LCP 0,8 sn, TBT 80–120 ms, CLS 0).
- **axe-core:** demo sonucunun beş sekmesi ve anahtar penceresi; açık/koyu tema, masaüstü/mobil: 0 ihlal.

## GitHub Pages'e dağıtım

- `.github/workflows/deploy.yml`, `main`'e her push'ta statik çıktıyı derler ve `actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages` ile yayınlar (Node 22). Depo ayarlarında Pages kaynağı **GitHub Actions** olmalıdır.
- `.github/workflows/ci.yml` her push ve PR'da lint, typecheck, birim testleri, derleme ve mock'lu e2e testlerini çalıştırır.
- Sır ya da API anahtarı gerekmez. İsteğe bağlı depo değişkeni: `NEXT_PUBLIC_CLAUDE_MODEL`.

## Bilinen sınırlamalar

- Gerçek bir API anahtarıyla başarılı çağrı bu ortamda test edilemedi. Başarı yolu, gerçek SDK'nın taklit edilmiş yanıtlarla çalıştığı testlerle doğrulandı; ayrıca tarayıcıdan gerçek `api.anthropic.com`'a geçersiz anahtarla istek atılıp CORS, başlıklar ve 401 hata eşlemesi uçtan uca doğrulandı.
- Demo sonucu canlı API çağrısıyla değil, şemaya birebir uyacak şekilde önceden elle hazırlandı; örnek aday ve şirket kurgusaldır.
- Taranmış (yalnız görüntü içeren) PDF'lerde OCR yok; kullanıcıdan metni yapıştırması istenir.
- Tarayıcıdaki anahtar, sayfada çalışan her betiğe görünür; bu risk CSP ile azaltılır ama sıfırlanamaz. Bu yüzden ayrı, limitli ve geçici bir anahtar önerilir.

## Lisans

[MIT](LICENSE) © 2026 Nurullah Mencik. Source Serif 4 fontu SIL Open Font License 1.1 ile dağıtılır (`public/fonts/OFL.txt`).

---

## English summary

**Kariyer Asistanı** is an AI job application assistant. Give it a CV (PDF, DOCX or text) and a job posting and it returns a 0–100 fit score with a weighted breakdown, matched and missing skills with concrete plans to close each gap, tailored CV rewrites (before/after), a streaming, editable cover letter (formal/friendly, three lengths, Turkish/English, PDF export) and ten job-specific interview questions with answer outlines.

It is a static Next.js 16 site on GitHub Pages with no backend. **Demo mode** shows a prepared result instantly with no API call. **Bring your own key** mode calls the Anthropic API straight from the browser with the visitor's key, which stays in `sessionStorage` and is never sent anywhere else (the page's CSP limits `connect-src` to the Anthropic API). The integration uses Claude Opus 5.5 by default (Sonnet 5.5 and Haiku 5.5 selectable), structured outputs validated with Zod, streaming with real progress, prompt caching, server-side refusal fallbacks, data-tag isolation against prompt injection, input and `max_tokens` limits, and typed error handling. Quality gate: ESLint/TypeScript clean, 87 Vitest tests (the real SDK against a mocked transport), 15 Playwright e2e tests against the production build, Lighthouse mobile 99–100 / 100 / 100 / 100. MIT licensed.
