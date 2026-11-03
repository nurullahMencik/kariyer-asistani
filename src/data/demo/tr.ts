import type { DemoBundle } from "./types";

// Fictional candidate and company. The result below was written in advance in the exact
// shape of the analysis schema (it is validated by the unit tests), so the demo opens
// instantly and costs nothing.

const cvText = `ELİF KAYA
Full-Stack Geliştirici (React · Next.js · .NET)
İstanbul · elif.kaya@example.com · +90 555 010 20 30 · elifkaya.example.com

ÖZET
4 yıllık deneyime sahip full-stack geliştiriciyim. React/Next.js ile kullanıcı arayüzleri, ASP.NET Core ve Node.js ile REST API'ler geliştiriyorum. Performans, test kültürü ve okunabilir kod konularında titizim.

DENEYİM

Software Developer — Nova Dijital Çözümler, İstanbul (Mart 2024 – Günümüz)
• E-ticaret müşterileri için Next.js ve TypeScript ile yönetim paneli geliştirdim.
• ASP.NET Core Web API ile sipariş ve stok servislerini yazdım; SQL Server ve Entity Framework Core kullandım.
• GitHub Actions ile CI/CD hattı kurdum, Docker ile uygulamaları paketledim.
• Sayfa yüklenme süresini iyileştirmek için performans çalışmaları yaptım.
• Yeni katılan iki geliştiriciye kod incelemelerinde destek oldum.

Junior Frontend Developer — Pixelhane Ajans, İstanbul (Eylül 2022 – Şubat 2024)
• 15'ten fazla kurumsal web sitesi ve kampanya sayfasını React ile geliştirdim.
• REST API entegrasyonları yaptım, Jest ile birim testleri yazdım.
• Tasarım ekibiyle birlikte Figma tasarımlarından yeniden kullanılabilir bir bileşen kütüphanesi oluşturdum.

Stajyer Yazılım Geliştirici — Atlas Bilişim, İzmir (Haziran – Eylül 2021)
• Node.js ve Express ile şirket içi raporlama aracı geliştirdim.

PROJELER
Randevu Takip Uygulaması (kişisel) — .NET 8 Web API + React; JWT kimlik doğrulama, rol tabanlı yetkilendirme, PostgreSQL.
Açık kaynak katkısı — Popüler bir React form kütüphanesinde erişilebilirlik hatasını düzelten PR'ım birleştirildi.

EĞİTİM
Dokuz Eylül Üniversitesi — Bilgisayar Mühendisliği Lisans (2018 – 2022), GNO 3,12/4,00

BECERİLER
Frontend: React, Next.js, TypeScript, JavaScript, Tailwind CSS, Redux Toolkit
Backend: C#, ASP.NET Core, Entity Framework Core, Node.js, Express
Veritabanı: SQL Server, PostgreSQL, Redis (temel)
Araçlar: Git, Docker, GitHub Actions, Jest, xUnit, Postman, Jira
Yöntemler: Scrum, kod incelemesi, REST API tasarımı

SERTİFİKALAR
Microsoft Learn — "Develop ASP.NET Core Web APIs" öğrenme yolu (2025)

DİLLER
Türkçe (ana dil), İngilizce (B2 — teknik dokümantasyon ve toplantılar)`;

const jobText = `Kıdemli Full-Stack Geliştirici (React & .NET)
Rotaport Lojistik Teknolojileri — İstanbul (Hibrit: haftada 2 gün ofis)

Hakkımızda
Rotaport, Türkiye ve Avrupa'daki 1.200'den fazla nakliye firmasının sevkiyatlarını tek panelden yönetmesini sağlayan bir SaaS platformudur. Günde 300 binden fazla sevkiyat olayını gerçek zamanlı işliyoruz.

Rolün özeti
Ürün ekibimizde müşteri paneli ve sevkiyat takip servislerinin uçtan uca geliştirilmesinden sorumlu olacak, mimari kararlara katkı verecek ve ekipteki geliştiricilere mentorluk yapacaksın.

Sorumluluklar
• Next.js ve TypeScript ile yüksek trafikli müşteri panelini geliştirmek
• ASP.NET Core ile ölçeklenebilir REST API'ler ve arka plan servisleri tasarlamak
• Azure üzerinde çalışan servislerin dağıtımına, izlenmesine ve maliyet takibine katkı vermek
• Kod incelemeleri yapmak, test kültürünü güçlendirmek, junior geliştiricilere mentorluk etmek
• Ürün yöneticileri ve tasarımcılarla birlikte gereksinimleri netleştirmek

Aradığımız nitelikler
• Yazılım geliştirmede en az 5 yıl deneyim
• React ve TypeScript ile güçlü deneyim; Next.js (App Router) tecrübesi
• C# ve ASP.NET Core ile üretim ortamında API geliştirme deneyimi
• SQL Server veya PostgreSQL ile ilişkisel veritabanı tasarımı ve sorgu optimizasyonu
• Microsoft Azure (App Service, Azure Functions, Service Bus vb.) deneyimi
• Birim ve entegrasyon testleri yazma alışkanlığı
• İngilizce iletişim yetkinliği (C1): Avrupa'daki ekiplerle günlük toplantılar ve yazılı iletişim
• Bilgisayar Mühendisliği veya ilgili bölümlerden lisans derecesi

Tercih sebebi
• Kubernetes ve container orkestrasyonu
• RabbitMQ, Azure Service Bus veya Kafka ile mesaj tabanlı mimari
• Gözlemlenebilirlik araçları (OpenTelemetry, Application Insights)
• Lojistik veya tedarik zinciri alanında deneyim

Sunduklarımız
• Rekabetçi maaş ve yıllık performans primi
• Özel sağlık sigortası ve yemek kartı
• Yıllık eğitim ve konferans bütçesi
• Esnek çalışma saatleri`;

export const demoTr: DemoBundle = {
  locale: "tr",
  cvText,
  jobText,
  analysis: {
    candidateName: "Elif Kaya",
    jobTitle: "Kıdemli Full-Stack Geliştirici (React & .NET)",
    company: "Rotaport Lojistik Teknolojileri",
    breakdown: {
      technical: {
        score: 84,
        rationale:
          "React, Next.js, TypeScript, ASP.NET Core, EF Core ve SQL Server deneyimi ilanın çekirdek yığınıyla birebir örtüşüyor. Zorunlu tutulan Azure ise CV'de hiç geçmiyor; Docker ve GitHub Actions bulut tarafında yalnız kısmi bir dayanak sağlıyor.",
      },
      experience: {
        score: 72,
        rationale:
          "Staj hariç yaklaşık 4 yıl deneyim var; ilan en az 5 yıl istiyor. Nova Dijital'de uçtan uca full-stack sorumluluk ve yeni geliştiricilere destek kıdemli role doğru bir gelişim gösteriyor, ancak yüksek trafikli sistem ve mimari karar deneyimi kanıtlanmamış.",
      },
      education: {
        score: 95,
        rationale:
          "Dokuz Eylül Üniversitesi Bilgisayar Mühendisliği lisansı ilandaki şartı tam karşılıyor; ASP.NET Core Web API öğrenme yolu da backend tarafını destekliyor.",
      },
      language: {
        score: 70,
        rationale:
          "Türkçe ana dil, İngilizce B2. İlan Avrupa'daki ekiplerle günlük iletişim için C1 istiyor; İngilizce teknik dokümantasyon ve toplantı deneyimi olumlu ama seviye şartın bir basamak altında.",
      },
    },
    overallScore: 77,
    verdict: "Teknik çekirdek güçlü; Azure deneyimi ve kıdem kanıtı başvuruyu zorlayan iki nokta.",
    summary:
      "Elif, ilanın istediği React/Next.js ve ASP.NET Core yığınını üretim ortamında birlikte kullanmış ve ürünün iki ucunda da sorumluluk almış. Zorunlu tutulan Azure deneyimi CV'de görünmüyor ve toplam deneyim 5 yıl şartının yaklaşık bir yıl altında. Ölçülebilir sonuçlar ve mentorluk örnekleri eklendiğinde kıdemli role adaylık çok daha ikna edici hâle gelir.",
    strengths: [
      "İlanın iki ana teknolojisini, Next.js/TypeScript ve ASP.NET Core'u aynı üründe birlikte kullanmış olması",
      "Uygulamaları Docker ve GitHub Actions ile kendi başına test edip yayına alabilmesi",
      "Jest ve xUnit ile birim testi alışkanlığı; ilanın vurguladığı test kültürüne doğrudan uyuyor",
      "Açık kaynak katkısı ve kişisel .NET + React projesiyle kendini sürekli geliştirmesi",
    ],
    matchedSkills: [
      {
        skill: "React",
        importance: "required",
        evidence: "Pixelhane'de 15'ten fazla kurumsal siteyi React ile geliştirmiş; Nova Dijital'de güncel olarak kullanıyor.",
      },
      {
        skill: "TypeScript",
        importance: "required",
        evidence: "Nova Dijital'deki yönetim paneli Next.js ve TypeScript ile yazılmış.",
      },
      {
        skill: "Next.js",
        importance: "required",
        evidence: "E-ticaret yönetim paneli Next.js ile geliştirilmiş; App Router kullanımı CV'de belirtilmemiş.",
      },
      {
        skill: "C# / ASP.NET Core",
        importance: "required",
        evidence: "Sipariş ve stok servisleri ASP.NET Core Web API ile yazılmış; kişisel projede .NET 8 kullanılmış.",
      },
      {
        skill: "SQL Server / PostgreSQL",
        importance: "required",
        evidence: "SQL Server ve EF Core (Nova Dijital), PostgreSQL (kişisel randevu projesi).",
      },
      {
        skill: "Birim testleri",
        importance: "required",
        evidence: "Pixelhane'de Jest ile birim testleri yazmış; becerilerde xUnit de var.",
      },
      {
        skill: "Kod incelemesi ve mentorluk",
        importance: "required",
        evidence: "Nova Dijital'de yeni katılan iki geliştiriciye kod incelemelerinde destek olmuş.",
      },
      {
        skill: "Bilgisayar Mühendisliği lisansı",
        importance: "required",
        evidence: "Dokuz Eylül Üniversitesi, 2022 mezunu, GNO 3,12.",
      },
      {
        skill: "Ürün ve tasarım ekipleriyle çalışma",
        importance: "required",
        evidence: "Tasarım ekibiyle Figma tasarımlarından bileşen kütüphanesi oluşturmuş.",
      },
    ],
    missingSkills: [
      {
        skill: "Microsoft Azure (App Service, Functions, Service Bus)",
        importance: "required",
        impact: "high",
        howToClose:
          "Kişisel randevu projesini Azure App Service'e taşı; hatırlatma bildirimlerini Azure Functions ile, kuyruğu Service Bus ile çalıştır ve GitHub Actions hattını Azure'a dağıtacak şekilde güncelle. Ardından AZ-204 (Azure Developer Associate) sertifikasına hazırlan ve projeyi CV'de mimari özetiyle göster.",
        timeToClose: "4–6 hafta",
      },
      {
        skill: "En az 5 yıl deneyim",
        importance: "required",
        impact: "medium",
        howToClose:
          "Süreyi değiştiremezsin ama kıdem sinyalini güçlendirebilirsin: sahiplendiğin servisleri, aldığın teknik kararları ve mentorluk örneklerini ölçülebilir sonuçlarla yaz. Ön yazıda 4 yılın neredeyse tamamının üretim ortamında, uçtan uca sorumlulukla geçtiğini vurgula.",
        timeToClose: "CV güncellemesiyle hemen",
      },
      {
        skill: "İngilizce C1",
        importance: "required",
        impact: "medium",
        howToClose:
          "Sözlü iletişim kanıtı ekle: İngilizce yürüttüğün toplantı, sunum ya da açık kaynak tartışmaları varsa CV'ye yaz. Seviyeyi IELTS veya TOEIC gibi bir sınavla belgelemek ve mülakatta bir teknik konuyu İngilizce anlatmaya hazırlanmak fark yaratır.",
        timeToClose: "1–3 ay",
      },
      {
        skill: "Mesaj tabanlı mimari (RabbitMQ, Service Bus, Kafka)",
        importance: "preferred",
        impact: "medium",
        howToClose:
          "Randevu projesine hatırlatma e-postalarını kuyruk üzerinden gönderen bir arka plan servisi ekle (MassTransit ile RabbitMQ ya da Azure Service Bus). Yeniden deneme, dead-letter kuyruğu ve idempotency kararlarını README'de anlat.",
        timeToClose: "2–3 hafta",
      },
      {
        skill: "Kubernetes",
        importance: "preferred",
        impact: "low",
        howToClose:
          "Docker deneyimini temel alarak uygulamayı önce yerelde kind ile, sonra AKS üzerinde çalıştır; Helm chart, health check ve kaynak limitlerini depoya ekle.",
        timeToClose: "2–4 hafta",
      },
      {
        skill: "Gözlemlenebilirlik (OpenTelemetry, Application Insights)",
        importance: "preferred",
        impact: "low",
        howToClose:
          "ASP.NET Core servisine OpenTelemetry ile trace ve metrik ekleyip Application Insights'a gönder; bu verilerle yavaş bir uç noktayı iyileştirdiğin örneği CV'ye yaz.",
        timeToClose: "1 hafta",
      },
      {
        skill: "Lojistik / tedarik zinciri alan bilgisi",
        importance: "preferred",
        impact: "low",
        howToClose:
          "E-ticarette sipariş ve stok servisleri yazmış olman lojistiğe yakın bir deneyim; bunu ön yazıda köprü olarak kullan. Sevkiyat durum makineleri ve gerçek zamanlı takip üzerine kısa bir okuma yapıp mülakatta örnek ver.",
        timeToClose: "1 hafta",
      },
    ],
    cvImprovements: [
      {
        section: "Özet",
        before: "4 yıllık deneyime sahip full-stack geliştiriciyim.",
        after:
          "React/Next.js ve ASP.NET Core ile uçtan uca ürün geliştiren, üretim ortamında 4 yıllık deneyime sahip full-stack geliştiriciyim; performans, test edilebilirlik ve ekip içi bilgi paylaşımına odaklanırım.",
        reason:
          "Özet, ilanın anahtar kelimelerini ilk satırda taşımalı. İşe alım uzmanı ve ATS eşleşmeyi ilk saniyelerde görür.",
      },
      {
        section: "Deneyim — Nova Dijital Çözümler",
        before: "Sayfa yüklenme süresini iyileştirmek için performans çalışmaları yaptım.",
        after:
          "Next.js panelde kod bölme, görsel optimizasyonu ve önbellekleme ile sayfa yüklenme süresini [X sn'den Y sn'ye] düşürdüm; Lighthouse performans puanını [%X] artırdım.",
        reason:
          "İlan “yüksek trafikli müşteri paneli” diyor. Ölçülebilir bir performans sonucu bu ihtiyaca doğrudan cevap verir; köşeli parantezleri gerçek değerlerinle doldur.",
      },
      {
        section: "Deneyim — Nova Dijital Çözümler",
        before:
          "ASP.NET Core Web API ile sipariş ve stok servislerini yazdım; SQL Server ve Entity Framework Core kullandım.",
        after:
          "ASP.NET Core Web API ile günde [X] siparişi işleyen sipariş ve stok servislerini tasarlayıp geliştirdim; EF Core sorgularını ve SQL Server indekslerini optimize ederek yanıt sürelerini [%X] kısalttım.",
        reason:
          "İlan “ölçeklenebilir REST API” ve “sorgu optimizasyonu” istiyor. Teknolojiyi listelemek yerine ölçek ve iyileştirme sonucunu göstermek kıdemi kanıtlar.",
      },
      {
        section: "Deneyim — Nova Dijital Çözümler",
        before: "Yeni katılan iki geliştiriciye kod incelemelerinde destek oldum.",
        after:
          "İki yeni geliştiricinin oryantasyonunu üstlendim; düzenli kod incelemeleri ve eşli programlamayla ilk üç ayda bağımsız görev alabilmelerini sağladım.",
        reason:
          "Mentorluk ilanın sorumluluklarından biri. “Destek oldum” pasif kalıyor; sahiplenme ve sonuç vurgusu kıdemli rol için çok daha güçlü.",
      },
      {
        section: "Deneyim — Nova Dijital Çözümler",
        before: "GitHub Actions ile CI/CD hattı kurdum, Docker ile uygulamaları paketledim.",
        after:
          "Test, derleme ve Docker imajı yayınlamayı otomatikleştiren GitHub Actions CI/CD hattını kurdum; dağıtım süresini [X dakikadan Y dakikaya] indirdim.",
        reason:
          "Azure eksiğini kısmen dengeleyen en güçlü kanıtın dağıtım otomasyonu. Etkisini sayıyla göstermek bulut tarafına geçişe hazır olduğunu düşündürür.",
      },
    ],
    interviewQuestions: [
      {
        category: "technical",
        question:
          "Next.js App Router'da sunucu ve istemci bileşenlerini nasıl ayırırsın? Yüksek trafikli bir panelde veri çekme ve önbellekleme stratejini anlatır mısın?",
        whyAsked: "Müşteri paneli yüksek trafikli; render stratejisi ve önbellek bilgisi performansı doğrudan etkiliyor.",
        answerOutline: [
          "Varsayılan olarak Server Component, yalnız etkileşim gereken yerde Client Component",
          "fetch önbelleği, revalidate süresi ve etiket tabanlı yeniden doğrulama",
          "Gerçek zamanlı sevkiyat verisinde istemci tarafı yenileme ile statik içeriği birlikte kullanma",
          "Ölçüm: Core Web Vitals ve gerçek kullanıcı verisi",
        ],
        cvExamples: [
          "Nova Dijital'deki Next.js + TypeScript e-ticaret yönetim paneli",
          "Sayfa yüklenme süresini iyileştirme çalışması",
        ],
      },
      {
        category: "technical",
        question:
          "ASP.NET Core ile günde yüz binlerce olay işleyen bir API'yi nasıl tasarlarsın? Arka plan işlerini ve hata durumlarını nasıl yönetirsin?",
        whyAsked: "Rotaport günde 300 binden fazla sevkiyat olayı işliyor; ölçek ve dayanıklılık düşüncen sınanacak.",
        answerOutline: [
          "İstek yolunu hafif tut, ağır işleri kuyruğa ve arka plan servislerine taşı",
          "Idempotency anahtarları ve yeniden deneme politikaları (ör. Polly)",
          "Doğru indeksler, sayfalama ve toplu yazma",
          "Yapılandırılmış log, metrik ve alarmlarla izleme",
        ],
        cvExamples: [
          "Sipariş ve stok servisleri (ASP.NET Core + EF Core + SQL Server)",
          "Randevu projesindeki JWT ve rol tabanlı yetkilendirme",
        ],
      },
      {
        category: "technical",
        question: "EF Core ile yazılmış yavaş bir sorguyu nasıl teşhis edip iyileştirirsin?",
        whyAsked: "İlan ilişkisel veritabanı tasarımı ve sorgu optimizasyonu deneyimi istiyor.",
        answerOutline: [
          "Üretilen SQL'i loglayıp execution plan'i incelemek",
          "N+1 sorununu Include veya projection ile çözmek",
          "AsNoTracking, sayfalama ve doğru indeks seçimi",
          "Değişikliğin etkisini ölçerek doğrulamak",
        ],
        cvExamples: ["Nova Dijital'deki SQL Server + Entity Framework Core kullanılan stok servisi"],
      },
      {
        category: "technical",
        question:
          "Azure'da henüz çalışmadın. Mevcut bir .NET + React uygulamasını Azure'a taşıman gerekse hangi servisleri seçer, nasıl bir yol izlerdin?",
        whyAsked: "Azure zorunlu ve CV'de yok; öğrenme yaklaşımını ve temel kavramlara hâkimiyetini görmek isteyecekler.",
        answerOutline: [
          "Eksikliği dürüstçe kabul edip aktarılabilir deneyimi (Docker, CI/CD) öne çıkarmak",
          "App Service ya da Container Apps, Azure SQL, Key Vault ve Service Bus",
          "GitHub Actions'tan Azure'a OIDC ile parolasız dağıtım",
          "Somut bir öğrenme planı ve kişisel projede uygulama",
        ],
        cvExamples: [
          "GitHub Actions + Docker ile kurulan CI/CD hattı",
          "Microsoft Learn ASP.NET Core Web API öğrenme yolu",
        ],
      },
      {
        category: "technical",
        question: "Test stratejin nedir? Yeni bir API uç noktası için hangi testleri yazarsın?",
        whyAsked: "Ekip test kültürünü güçlendirecek birini arıyor.",
        answerOutline: [
          "Test piramidi: birim, entegrasyon ve uçtan uca testlerin dengesi",
          "xUnit ve WebApplicationFactory ile entegrasyon testi, gerçek veritabanı için Testcontainers",
          "Frontend'de Jest ve Testing Library ile davranış odaklı testler",
          "CI'da testlerin birleştirme öncesi zorunlu kapı olması",
        ],
        cvExamples: ["Pixelhane'de Jest ile yazılan birim testleri", "xUnit becerisi ve GitHub Actions hattı"],
      },
      {
        category: "behavioral",
        question: "Bir junior geliştiriciye verdiğin en zor geri bildirimi ve sonucunu anlatır mısın?",
        whyAsked: "Rol mentorluk içeriyor; geri bildirim verme biçimin ekip kültürüne etkini gösterir.",
        answerOutline: [
          "STAR yapısı: durum, görev, eylem, sonuç",
          "Kişiye değil koda odaklanan, somut örnekli geri bildirim",
          "Eşli programlama veya örnek bir PR ile destek",
          "Ölçülebilir gelişim, ör. PR'lardaki düzeltme turlarının azalması",
        ],
        cvExamples: ["Nova Dijital'de iki yeni geliştiriciyle yürütülen kod incelemeleri"],
      },
      {
        category: "behavioral",
        question: "Bir özelliğin kapsamı konusunda ürün yöneticisiyle anlaşamadığın bir durumu anlatır mısın?",
        whyAsked: "İlan, gereksinimleri ürün yöneticileri ve tasarımcılarla birlikte netleştirmeyi bekliyor.",
        answerOutline: [
          "Anlaşmazlığın nedenini veriyle ortaya koymak",
          "Aşamalı bir çözüm ya da daha küçük bir ilk sürüm önermek",
          "Kararı birlikte alıp sonucunu takip etmek",
        ],
        cvExamples: ["Pixelhane'de tasarım ekibiyle bileşen kütüphanesi oluşturma"],
      },
      {
        category: "situational",
        question:
          "Canlıda müşteri paneli yavaşladı ve sevkiyat takibi gecikmeli görünüyor. İlk 30 dakikada neler yaparsın?",
        whyAsked: "Gerçek zamanlı bir sistemde olay yönetimi ve önceliklendirme becerin sınanıyor.",
        answerOutline: [
          "Etkiyi ölçüp paydaşları bilgilendirmek",
          "Metrik ve loglarla darboğazı bulmak: API, veritabanı ya da kuyruk",
          "Geçici önlem: ölçekleme, özellik bayrağı ya da geri alma",
          "Kök neden analizi, kalıcı düzeltme ve suçlamasız bir olay sonrası değerlendirme",
        ],
        cvExamples: ["Performans iyileştirme çalışmaları", "Docker ve CI/CD ile hızlı geri alma imkânı"],
      },
      {
        category: "motivation",
        question: "Neden lojistik teknolojileri ve neden Rotaport?",
        whyAsked: "Alan deneyimin yok; motivasyonunun ve ilginin kalıcı olup olmadığını anlamak isteyecekler.",
        answerOutline: [
          "Ürünün ölçeğine ve gerçek zamanlı veri problemlerine duyulan ilgi",
          "E-ticaretteki sipariş ve stok deneyiminin lojistiğe köprüsü",
          "Kıdemli rolde mimari ve mentorluk sorumluluğu alma isteği",
          "Şirketi araştırdığını gösteren somut bir ayrıntı",
        ],
        cvExamples: ["E-ticaret sipariş ve stok servisleri"],
      },
      {
        category: "motivation",
        question: "Önümüzdeki iki yılda kendini teknik olarak nerede görüyorsun?",
        whyAsked: "Kıdemli rol için büyüme planın ve ekipte kalıcılık sinyalin aranıyor.",
        answerOutline: [
          "Bulut mimarisi ve dağıtık sistemlerde derinleşmek (Azure, mesajlaşma)",
          "Ekipte teknik liderlik ve mentorluk",
          "Ürün etkisine odaklanan mühendislik",
        ],
        cvExamples: [
          "Açık kaynak katkısı",
          "Kişisel .NET + React randevu projesi",
          "Microsoft Learn öğrenme yolu",
        ],
      },
    ],
    inputWarnings: [],
  },
  letters: {
    formal: `Sayın İşe Alım Ekibi,

Günde 300 binden fazla sevkiyat olayını gerçek zamanlı işleyen bir platformda, müşteri panelinden API katmanına kadar uçtan uca sorumluluk almak, kariyerimde atmak istediğim adımla birebir örtüşüyor. Bu nedenle Rotaport Lojistik Teknolojileri'ndeki Kıdemli Full-Stack Geliştirici pozisyonuna başvuruyorum.

Dört yıldır üretim ortamında React ile arayüz geliştiriyorum; son iki yıldır Nova Dijital Çözümler'de aynı ürünün hem arayüzünden hem API'lerinden sorumluyum. E-ticaret müşterileri için Next.js ve TypeScript ile yönetim panelini geliştirirken sipariş ve stok servislerini ASP.NET Core Web API, Entity Framework Core ve SQL Server ile yazdım. Uygulamaları Docker ile paketleyip kendi kurduğum GitHub Actions hattıyla yayına aldım; Jest ve xUnit ile yazdığım testler bu sürecin ayrılmaz bir parçasıydı.

İlanda vurguladığınız mentorluk sorumluluğu benim için yeni değil. Ekibe yeni katılan iki geliştiricinin kod incelemelerinde birlikte çalıştım ve bilgi paylaşımının ekip hızına etkisini yakından gördüm.

Azure deneyimimin henüz sınırlı olduğunu açıkça belirtmek isterim. Bununla birlikte Docker ile paketleme ve otomatik dağıtım konusundaki tecrübem, App Service ve Service Bus gibi servislere hızla uyum sağlamam için sağlam bir temel sunuyor. Microsoft Learn üzerinden tamamladığım ASP.NET Core Web API öğrenme yolu da bu ekosistemde kendi kendime öğrenme alışkanlığımı gösteriyor. E-ticarette sipariş ve stok akışları üzerine edindiğim deneyimin sevkiyat takibi gibi gerçek zamanlı lojistik problemlerine doğrudan taşınabileceğine inanıyorum.

Ekibinize nasıl katkı sunabileceğimi bir görüşmede ayrıntılı olarak konuşmaktan memnuniyet duyarım. Zaman ayırdığınız için teşekkür ederim.

Saygılarımla,
Elif Kaya`,
    friendly: `Merhaba Rotaport ekibi,

Binlerce nakliye firmasının sevkiyatlarını tek panelde toplayan bir ürünün hem arayüzünde hem de API'lerinde çalışma fikri beni gerçekten heyecanlandırıyor. Kıdemli Full-Stack Geliştirici ilanınızı okurken aradığım rolün tam olarak bu olduğunu düşündüm.

Dört yıldır React ile arayüz geliştiriyorum; son iki yıldır da Nova Dijital Çözümler'de aynı ürünün hem arayüzünde hem API'lerinde çalışıyorum ve iki tarafı birlikte düşünmeyi seviyorum. E-ticaret müşterilerimiz için Next.js ve TypeScript ile yönetim panelini geliştirdim; aynı sistemin sipariş ve stok servislerini ASP.NET Core Web API, EF Core ve SQL Server ile yazdım. Kodu Docker ile paketleyip GitHub Actions'ta kurduğum CI/CD hattıyla yayına alıyorum. Testsiz kodun yayına çıkmaması da ekipçe edindiğimiz ve benim de savunduğum bir alışkanlık.

Kod incelemelerini ve bilgi paylaşımını işin en keyifli parçalarından biri olarak görüyorum. Ekibe yeni katılan iki arkadaşımızla kod incelemelerinde birlikte çalışmak, bir konuyu anlatırken onu ne kadar iyi bildiğimi de sınadı. İlandaki mentorluk vurgusunu bu yüzden çok sevdim.

Açık konuşmak gerekirse Azure'da henüz derin bir tecrübem yok. Yine de Docker ve otomatik dağıtım tarafındaki pratiğim sayesinde bu açığı hızla kapatabileceğime inanıyorum; Microsoft ekosisteminde kendi kendime öğrenmeye alışkınım. E-ticarette sipariş ve stok akışlarıyla uğraşmış olmam da lojistik dünyasına geçerken bana iyi bir başlangıç noktası veriyor.

Sizinle tanışıp ekibinize nasıl katkı sağlayabileceğimi konuşmayı çok isterim.

İyi çalışmalar dilerim,
Elif Kaya`,
  },
};
