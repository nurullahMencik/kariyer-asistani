import type { DemoBundle } from "./types";

// Fictional candidate and company. Only the texts are stored: the result is produced live by
// the on-device engine, exactly as for a visitor's own CV and posting.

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
};
