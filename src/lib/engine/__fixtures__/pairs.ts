// CV / job posting pairs for the engine tests: Turkish and English, several professions, each
// with skills the engine must find and look-alikes it must not find ("Kubernetes node'ları" is not
// Node.js, "C1" is not the C language, "swift delivery" is not Swift).
import { demoEn } from "@/data/demo/en";
import { demoTr } from "@/data/demo/tr";

export interface Pair {
  id: string;
  locale: "tr" | "en";
  cv: string;
  job: string;
  /** Skills that must be found written in the CV. */
  cvSkills: string[];
  /** Skills that must not be found written in the CV. */
  cvNot: string[];
  /** Skills the posting must ask for (any importance). */
  jobSkills: string[];
  jobNot: string[];
  /** Expected range of the overall score. */
  score: [number, number];
}

const devopsCv = `Mert Yıldırım
DevOps Mühendisi · Ankara · mert.yildirim@example.com · github.com/mert-ornek

ÖZET
6 yıllık deneyime sahip DevOps mühendisiyim; bulut altyapısı, CI/CD ve izleme konularında uzmanım.

DENEYİM
Kıdemli DevOps Mühendisi — Atlas Bulut Teknolojileri, Ankara (Ocak 2022 – Günümüz)
• AWS üzerinde 40'tan fazla mikroservisi Kubernetes (EKS) kümelerine taşıdım; Kubernetes node'larının otomatik ölçeklenmesini yapılandırdım.
• Terraform ile tüm altyapıyı kod olarak yönettim, Helm chart'ları standartlaştırdım.
• Jenkins'ten GitHub Actions'a geçişi yönettim; dağıtım süresini 45 dakikadan 8 dakikaya indirdim.
• Prometheus ve Grafana ile izleme ve alarm altyapısını kurdum.

Sistem Yöneticisi — Kuzey Bilişim, Ankara (Mart 2019 – Aralık 2021)
• Linux sunucuları yönettim, Bash ve Python ile otomasyon betikleri yazdım.
• Go ile küçük CLI araçları geliştirdim.

EĞİTİM
Orta Doğu Teknik Üniversitesi — Elektrik-Elektronik Mühendisliği Lisans (2014 – 2019)

SERTİFİKALAR
Certified Kubernetes Administrator (CKA), AWS Certified Solutions Architect – Associate

DİLLER
Türkçe (ana dil), İngilizce (C1)`;

const devopsJob = `Platform Mühendisi (DevOps)
Bulutfon Yazılım A.Ş. — Ankara

Aranan nitelikler
• En az 5 yıl DevOps veya sistem mühendisliği deneyimi
• Kubernetes ve Docker ile üretim ortamında deneyim
• Terraform veya Pulumi ile altyapı otomasyonu
• AWS ya da Azure deneyimi
• Prometheus, Grafana gibi izleme araçları
• Linux ve Bash bilgisi
• İyi derecede İngilizce

Tercih sebebi
• Go veya Python ile araç geliştirme
• ArgoCD ile GitOps deneyimi
• CKA sertifikası`;

const mobileCv = `Daniel Brooks
Mobile Developer · Berlin · daniel.brooks@example.com · linkedin.com/in/daniel-brooks-example

SUMMARY
Mobile developer with 5 years of experience shipping native and cross-platform apps with swift delivery cycles.

EXPERIENCE
Senior Mobile Developer — Leafy Apps, Berlin (May 2022 – Present)
• Built the iOS app in Swift and SwiftUI, reaching 250,000 monthly users.
• Rewrote the Android app with Kotlin and Jetpack Compose, cutting crash rate by 60%.
• Set up Firebase Crashlytics and push notifications.

Mobile Developer — Pixel Garden, Hamburg (March 2020 – April 2022)
• Maintained a React Native app for a food delivery startup.
• Wrote unit tests and automated releases with Fastlane.

EDUCATION
Technical University of Munich — BSc in Computer Science (2016 – 2020)

LANGUAGES
English (C1), German (native)`;

const mobileJob = `Lead iOS Engineer
Trailmark — Berlin (Hybrid)

Requirements
• 5+ years of mobile development experience
• Expert knowledge of Swift and SwiftUI
• Experience with Firebase and REST APIs
• Familiarity with CI/CD for mobile apps
• Fluent English

Nice to have
• Kotlin or Flutter experience
• Experience mentoring other engineers`;

const marketingCv = `Zeynep Arslan
Dijital Pazarlama Uzmanı · İstanbul
İletişim: zeynep.arslan@example.com · +90 555 222 33 44

ÖZET
4 yıldır e-ticaret markaları için performans pazarlaması ve SEO çalışmaları yürütüyorum.

DENEYİM
Dijital Pazarlama Uzmanı — Moda Dükkanı, İstanbul (Şubat 2022 – Günümüz)
• Google Ads ve Meta Ads kampanyalarını yönettim; reklam harcamasının getirisini %35 artırdım.
• Teknik SEO ve içerik pazarlaması çalışmalarıyla organik trafiği 6 ayda iki katına çıkardım.
• Google Analytics 4 ve Google Tag Manager ile dönüşüm takibini kurdum.
• Satış ekibiyle birlikte kampanya takvimini planladım.

Sosyal Medya Uzmanı — Renk Ajans, İstanbul (Ocak 2021 – Ocak 2022)
• Instagram ve LinkedIn hesaplarının içerik planlamasını yaptım.

EĞİTİM
Marmara Üniversitesi — İşletme Lisans (2016 – 2020)

BECERİLER
SEO, Google Ads, Meta Ads, Google Analytics, HubSpot, Excel, Canva

DİLLER
Türkçe (ana dil), İngilizce (B2)`;

const marketingJob = `Kıdemli Dijital Pazarlama Uzmanı
Yolcu Turizm A.Ş. — İstanbul

Aranan nitelikler
• Dijital pazarlama alanında en az 3 yıl deneyim
• Google Ads ve Meta Ads kampanya yönetimi
• SEO ve içerik pazarlaması bilgisi
• Google Analytics ile raporlama
• CRM araçları (HubSpot, Salesforce) deneyimi
• İleri düzey Excel

Tercih sebebi
• E-posta pazarlaması ve pazarlama otomasyonu deneyimi
• Turizm sektörü tecrübesi`;

const qaCv = `Priya Raman
QA Automation Engineer · Manchester · priya.raman@example.com · github.com/priya-qa-example

SUMMARY
QA engineer with 4 years of experience in manual and automated testing for fintech products. English C1, R&D background.

EXPERIENCE
QA Automation Engineer — Ledgerline, Manchester (April 2022 – Present)
• Built an end-to-end test suite with Playwright and TypeScript covering 120 critical flows.
• Automated API tests with Postman and Newman in the CI pipeline.
• Ran load tests with JMeter before each major release.

Software Tester — Brightbank, Leeds (September 2020 – March 2022)
• Wrote test cases and regression plans; tracked defects in Jira.
• Maintained a Selenium WebDriver suite in Java.

CERTIFICATIONS
ISTQB Foundation Level

EDUCATION
University of Leeds — BSc in Information Systems (2016 – 2020)`;

const qaJob = `Senior QA Engineer
Paywise — Remote (UK)

Requirements
• At least 4 years of software testing experience
• Test automation with Cypress or Playwright
• API testing with Postman or REST Assured
• Performance testing experience (JMeter or k6)
• SQL for test data
• ISTQB certification is a plus

Nice to have
• Experience with BDD (Cucumber)
• Basic knowledge of Docker`;

const financeCv = `Ahmet Koç
Muhasebe Uzmanı · Bursa · ahmet.koc@example.com · +90 555 777 88 99

ÖZET
7 yıllık genel muhasebe ve vergi deneyimine sahip, SMMM ruhsatlı muhasebe uzmanıyım.

DENEYİM
Muhasebe Uzmanı — Bursa Tekstil A.Ş., Bursa (Haziran 2019 – Günümüz)
• SAP FI modülünde ay sonu kapanış ve mutabakat süreçlerini yönettim; kapanış süresini 8 günden 4 güne indirdim.
• KDV ve kurumlar vergisi beyannamelerini hazırladım.
• TFRS'ye uygun konsolide finansal tabloları hazırladım.

Muhasebe Personeli — Ege Gıda Ltd. Şti., İzmir (Ocak 2017 – Mayıs 2019)
• Bordro ve SGK işlemlerini yürüttüm.
• İleri düzey Excel ile pivot tablolar ve raporlar hazırladım.

EĞİTİM
Uludağ Üniversitesi — İktisat Lisans (2012 – 2016)

SERTİFİKALAR
SMMM ruhsatı (2020)`;

const financeJob = `Finans ve Muhasebe Yöneticisi
Anadolu Lojistik A.Ş. — Bursa

Aranan nitelikler
• Muhasebe ve finans alanında en az 8 yıl deneyim
• SAP veya Logo ERP kullanımı
• Vergi mevzuatı ve beyannameler konusunda bilgi
• UFRS/TFRS raporlama deneyimi
• İleri düzey Excel
• İktisat, İşletme veya ilgili bölümlerden lisans mezunu

Tercih sebebi
• SMMM ruhsatı
• Bütçe planlama ve nakit yönetimi deneyimi`;

export const PAIRS: Pair[] = [
  {
    id: "tr-fullstack",
    locale: "tr",
    cv: demoTr.cvText,
    job: demoTr.jobText,
    cvSkills: ["react", "nextjs", "typescript", "csharp", "aspnet-core", "sql-server", "postgresql", "entity-framework", "docker", "github-actions", "jest", "xunit", "nodejs", "express", "mentoring", "code-review"],
    cvNot: ["azure", "kubernetes", "c", "go", "r", "java"],
    jobSkills: ["nextjs", "typescript", "react", "csharp", "aspnet-core", "azure", "kubernetes", "query-optimization", "integration-testing", "logistics"],
    jobNot: ["java", "c", "nodejs", "sales"],
    score: [65, 88],
  },
  {
    id: "en-fullstack",
    locale: "en",
    cv: demoEn.cvText,
    job: demoEn.jobText,
    cvSkills: ["react", "nextjs", "typescript", "csharp", "aspnet-core", "sql-server", "postgresql", "docker", "github-actions", "jest", "nodejs", "express", "code-review"],
    cvNot: ["azure", "kubernetes", "c", "go", "r", "user-research"],
    jobSkills: ["nextjs", "typescript", "react", "csharp", "aspnet-core", "azure", "kubernetes", "query-optimization"],
    jobNot: ["java", "c"],
    score: [65, 88],
  },
  {
    id: "tr-devops",
    locale: "tr",
    cv: devopsCv,
    job: devopsJob,
    cvSkills: ["aws", "kubernetes", "eks", "terraform", "helm", "jenkins", "github-actions", "prometheus", "grafana", "linux", "bash", "python", "go", "microservices", "cka", "aws-saa"],
    cvNot: ["nodejs", "c", "react", "azure"],
    jobSkills: ["kubernetes", "docker", "terraform", "aws", "azure", "prometheus", "grafana", "linux", "bash", "go", "argocd"],
    jobNot: ["nodejs", "java"],
    score: [75, 100],
  },
  {
    id: "en-mobile",
    locale: "en",
    cv: mobileCv,
    job: mobileJob,
    cvSkills: ["swift", "swiftui", "ios", "kotlin", "jetpack-compose", "android", "firebase", "react-native", "unit-testing", "app-store"],
    cvNot: ["react", "flutter", "c", "go"],
    jobSkills: ["swift", "swiftui", "firebase", "rest-api", "cicd", "kotlin", "flutter", "mentoring"],
    jobNot: ["react", "java"],
    score: [65, 100],
  },
  {
    id: "tr-marketing",
    locale: "tr",
    cv: marketingCv,
    job: marketingJob,
    cvSkills: ["google-ads", "meta-ads", "seo", "content-marketing", "google-analytics", "gtm", "hubspot", "excel", "canva", "ecommerce", "digital-marketing"],
    cvNot: ["communication", "sales", "salesforce", "c"],
    jobSkills: ["digital-marketing", "google-ads", "meta-ads", "seo", "content-marketing", "google-analytics", "crm", "excel-advanced", "email-marketing"],
    jobNot: ["sales", "java"],
    score: [65, 95],
  },
  {
    id: "en-qa",
    locale: "en",
    cv: qaCv,
    job: qaJob,
    cvSkills: ["playwright", "typescript", "postman", "performance-testing", "jira", "selenium", "java", "istqb", "e2e-testing", "manual-testing", "regression-testing"],
    cvNot: ["c", "r", "cypress", "docker"],
    jobSkills: ["test-automation", "cypress", "playwright", "postman", "api-testing", "performance-testing", "sql", "istqb", "bdd", "docker"],
    jobNot: ["java", "c"],
    score: [60, 92],
  },
  {
    id: "tr-finance",
    locale: "tr",
    cv: financeCv,
    job: financeJob,
    cvSkills: ["sap", "accounting", "tax", "ifrs", "financial-reporting", "payroll", "excel-advanced", "smmm"],
    cvNot: ["java", "c", "logistics"],
    jobSkills: ["accounting", "sap", "erp", "tax", "ifrs", "excel-advanced", "smmm", "budgeting", "treasury"],
    jobNot: ["java"],
    score: [60, 100],
  },
  {
    // A clear mismatch: a marketing CV against a DevOps posting.
    id: "mismatch",
    locale: "tr",
    cv: marketingCv,
    job: devopsJob,
    cvSkills: ["seo", "google-ads"],
    cvNot: ["kubernetes", "terraform"],
    jobSkills: ["kubernetes", "terraform"],
    jobNot: ["seo"],
    score: [0, 50],
  },
];
