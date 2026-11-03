// Every sentence the engine writes into a result, in Turkish and English. Kept in one place so
// the wording stays consistent and the tests can check it for leftover placeholders.

import type { Skill, SkillCategory } from "./skills";

export type Locale = "tr" | "en";

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(vars[key] ?? ""));
}

const LEARN: Record<SkillCategory, { tr: string; en: string }> = {
  language: {
    tr: "{name} için temel kavramları resmî kaynaktan ({res}) çalışın, ardından ilandaki işe benzeyen küçük bir proje yazıp GitHub'da yayımlayın. CV'de projeyi, ne yaptığınızı ve sonucunu belirterek gösterin.",
    en: "Learn the fundamentals of {name} from the official resource ({res}), then build a small project similar to the role and publish it on GitHub. Show it in your CV with what you built and the outcome.",
  },
  frontend: {
    tr: "{name} ile ilandaki ürüne benzeyen bir arayüz geliştirin ({res}); erişilebilirlik ve performans ölçümlerini de ekleyip projeyi canlıya alın ve CV'nize bağlantısıyla ekleyin.",
    en: "Build an interface similar to the product in the posting with {name} ({res}); add accessibility and performance checks, deploy it and link it in your CV.",
  },
  backend: {
    tr: "{name} ile kimlik doğrulama, veritabanı ve testleri olan küçük bir servis yazın ({res}). README'de tasarım kararlarınızı anlatın ve projeyi CV'nizin projeler bölümüne ekleyin.",
    en: "Write a small service with {name} that has authentication, a database and tests ({res}). Explain your design decisions in the README and add the project to your CV.",
  },
  mobile: {
    tr: "{name} ile tek ekranlı değil, gezinme, ağ istekleri ve yerel depolama içeren bir uygulama geliştirin ({res}); mağazaya ya da TestFlight/dahili teste yüklemek deneyimi somutlaştırır.",
    en: "Build an app with {name} that has navigation, network calls and local storage ({res}); shipping it to a store or an internal test track makes the experience concrete.",
  },
  database: {
    tr: "{name} üzerinde gerçekçi bir veri modeli kurun, sorgu planlarını inceleyip indekslerle iyileştirin ({res}). Önce/sonra ölçümlerini CV'de bir madde olarak yazın.",
    en: "Model a realistic dataset in {name}, read the query plans and improve them with indexes ({res}). Write the before/after numbers as a CV bullet.",
  },
  cloud: {
    tr: "{name} ücretsiz katmanında mevcut bir projenizi çalıştırın ve dağıtımı otomatikleştirin ({res}). Kısa bir mimari özetle CV'ye ekleyin; ilgili temel sertifika deneyimi belgelemenin hızlı bir yoludur.",
    en: "Run one of your projects on the {name} free tier and automate its deployment ({res}). Add it to your CV with a short architecture summary; an entry-level certification is a quick way to document it.",
  },
  devops: {
    tr: "{name} ile kendi projenizin derleme, test ve dağıtım adımlarını otomatikleştirin ({res}). Depoda çalışan bir örnek, mülakatta anlatabileceğiniz en güçlü kanıttır.",
    en: "Automate the build, test and deployment of your own project with {name} ({res}). A working example in a repository is the strongest evidence you can talk about in an interview.",
  },
  data: {
    tr: "{name} ile açık bir veri seti üzerinde uçtan uca bir çalışma yapın ({res}): veri hazırlama, model ya da analiz, sonuçların yorumu. Notebook'u ve kısa bir özeti yayımlayıp CV'ye ekleyin.",
    en: "Do an end-to-end piece of work with {name} on a public dataset ({res}): data preparation, the model or analysis, and what the results mean. Publish the notebook with a short summary and add it to your CV.",
  },
  testing: {
    tr: "{name} ile mevcut bir projenize testler ekleyin ve CI'da çalıştırın ({res}). Kapsamı ya da yakalanan hata sayısını CV'de sayıyla gösterin.",
    en: "Add tests to an existing project with {name} and run them in CI ({res}). Show the coverage or the bugs they caught as a number in your CV.",
  },
  tool: {
    tr: "{name} ile birkaç gerçekçi görev üzerinde pratik yapın ({res}); CV'de hangi işte ve ne amaçla kullandığınızı belirtin.",
    en: "Practice {name} on a few realistic tasks ({res}); in your CV, say what you used it for and in which job.",
  },
  method: {
    tr: "{name} yaklaşımını kısa ve güvenilir bir kaynaktan öğrenin ({res}), sonra mevcut işinizde ya da bir projede uyguladığınız somut bir örnek oluşturun. CV'de bu örneği sonucuyla anlatın.",
    en: "Learn {name} from a short, reliable resource ({res}), then create a concrete example of applying it at work or in a project. Describe that example and its result in your CV.",
  },
  design: {
    tr: "{name} için küçük bir vaka çalışması hazırlayın ({res}): problem, süreç ve sonuç. Portfolyonuza ekleyip CV'den bağlantı verin.",
    en: "Prepare a small {name} case study ({res}): the problem, the process and the outcome. Add it to your portfolio and link it from your CV.",
  },
  security: {
    tr: "{name} konusunda OWASP gibi açık kaynaklarla çalışın ve kendi projenizde bir güvenlik incelemesi yapın ({res}); bulduğunuz ve kapattığınız açıkları CV'de anlatın.",
    en: "Study {name} with open resources such as OWASP and review the security of one of your own projects ({res}); describe the issues you found and fixed in your CV.",
  },
  soft: {
    tr: "{name} bir kursla değil, örnekle kanıtlanır: CV'nize bu beceriyi gösteren somut bir durum (ekip, proje, sonuç) ekleyin ve mülakat için STAR yapısında bir hikâye hazırlayın.",
    en: "{name} is proven with examples, not courses: add a concrete situation to your CV (team, project, result) and prepare a STAR story for the interview.",
  },
  business: {
    tr: "{name} için sektörde tanınan bir eğitim alın ({res}) ve gerçek ya da örnek veriyle küçük bir çalışma hazırlayın; CV'de ölçülebilir sonuçla gösterin.",
    en: "Take a recognised course in {name} ({res}) and prepare a small piece of work with real or sample data; show it in your CV with a measurable result.",
  },
  spoken: {
    tr: "{name} seviyenizi düzenli konuşma pratiği ve hedefe yönelik bir kursla yükseltin; seviyeyi IELTS, TOEFL ya da YDS gibi bir sınavla belgelemek CV'de güçlü bir kanıttır.",
    en: "Raise your {name} level with regular speaking practice and a targeted course; certifying it with an exam such as IELTS or TOEFL is strong evidence in a CV.",
  },
  cert: {
    tr: "{name} sınavının resmî müfredatını inceleyin ve deneme sınavlarıyla hazırlanın; ilan bu sertifikayı doğrudan anıyor.",
    en: "Go through the official {name} exam guide and prepare with practice tests; the posting names this certification directly.",
  },
};

// Concepts (sorgu optimizasyonu, system design…) need advice about practice, not about a product.
const CONCEPT = {
  tr: "{name} konusunu güvenilir bir kaynaktan ({res}) çalışın ve öğrendiklerinizi mevcut bir projenizde uygulayın. Yaptığınız değişikliği ve sonucunu CV'de ölçülebilir bir madde olarak yazın.",
  en: "Study {name} from a reliable resource ({res}) and apply it in one of your projects. Write the change and its result as a measurable CV bullet.",
};

const CONCEPT_TIPS: Record<string, { tr: string; en: string }> = {
  "query-optimization": {
    tr: "Gerçekçi miktarda veriyle bir tablo oluşturup yavaş bir sorguyu execution plan ile inceleyin; uygun indeksi ekleyip süreyi önce ve sonra ölçün. Bu ölçümü CV'de bir madde olarak yazın.",
    en: "Load a table with realistic data, analyse a slow query with its execution plan, add the right index and measure the time before and after. Put that measurement in your CV.",
  },
  "integration-testing": {
    tr: "Bir API projenize gerçek veritabanıyla çalışan entegrasyon testleri ekleyin (ör. Testcontainers ya da WebApplicationFactory) ve CI'da çalıştırın. Hangi hataları yakaladığını CV'de belirtin.",
    en: "Add integration tests that run against a real database to an API project (for example with Testcontainers or WebApplicationFactory) and run them in CI. Mention the bugs they caught in your CV.",
  },
  "unit-testing": {
    tr: "Mevcut bir projenizin iş mantığına birim testleri yazın ve CI'da zorunlu adım yapın; kapsam oranını CV'de sayıyla gösterin.",
    en: "Write unit tests for the business logic of an existing project and make them a required CI step; show the coverage as a number in your CV.",
  },
  "system-design": {
    tr: "Ölçekleme, önbellek, kuyruk ve veritabanı çoğaltma kavramlarını System Design Primer gibi bir kaynakla çalışın; üzerinde çalıştığınız bir sistemin mimarisini çizip darboğazlarını ve iyileştirme önerilerinizi yazın. Mülakatta bu çizimi anlatmaya hazırlanın.",
    en: "Study scaling, caching, queues and database replication with a resource such as the System Design Primer; draw the architecture of a system you worked on and write down its bottlenecks and your improvements. Be ready to walk through it in an interview.",
  },
  "software-architecture": {
    tr: "Çalıştığınız bir projede verdiğiniz bir mimari kararı (katmanlama, servis ayrımı, veri modeli) kısa bir ADR olarak yazın; seçenekleri ve neden o kararı verdiğinizi anlatın. CV'de bu kararı sonucuyla belirtin.",
    en: "Write an architecture decision you made on a project (layering, service split, data model) as a short ADR, with the options and why you chose one. Mention the decision and its outcome in your CV.",
  },
  "load-balancing": {
    tr: "Bir servisinizi yatay ölçeklenebilir hâle getirin: durumsuz yapı, önbellek ve yük testi (k6 ya da JMeter). Yük testinin önce/sonra sonuçlarını CV'de sayıyla gösterin.",
    en: "Make one of your services horizontally scalable: stateless design, caching and a load test (k6 or JMeter). Show the before/after load test numbers in your CV.",
  },
  "background-jobs": {
    tr: "Bir projenize uzun süren bir işi kuyruğa alan arka plan servisi ekleyin (ör. Hangfire, BackgroundService, Celery ya da BullMQ); yeniden deneme ve hata durumlarını ele alıp README'de tasarımı anlatın.",
    en: "Add a background service that queues a long-running job to one of your projects (for example Hangfire, BackgroundService, Celery or BullMQ); handle retries and failures and explain the design in the README.",
  },
  finops: {
    tr: "Bulut sağlayıcınızın maliyet raporlarını inceleyin; etiketleme, doğru boyutlandırma ve otomatik kapatma ile bir projenin maliyetini düşürün ve tasarrufu CV'de yüzde olarak yazın.",
    en: "Study your cloud provider's cost reports; cut a project's cost with tagging, right-sizing and auto-shutdown, and put the saving in your CV as a percentage.",
  },
  observability: {
    tr: "Bir servisinize yapılandırılmış log, metrik ve dağıtık izleme ekleyin (OpenTelemetry, Prometheus/Grafana ya da Application Insights) ve anlamlı alarm eşikleri tanımlayın; bu verilerle çözdüğünüz bir sorunu CV'de anlatın.",
    en: "Add structured logs, metrics and distributed tracing to a service (OpenTelemetry, Prometheus/Grafana or Application Insights) and define meaningful alerts; describe a problem you solved with that data in your CV.",
  },
  microservices: {
    tr: "Bir monoliti iki küçük servise ayırarak servisler arası iletişimi, bağımsız dağıtımı ve izlemeyi deneyimleyin; kazanımları ve maliyetleri README'de anlatın.",
    en: "Split a monolith into two small services to experience inter-service communication, independent deployment and monitoring; describe the gains and costs in the README.",
  },
  "message-queue": {
    tr: "Bir projenize mesaj kuyruğu ekleyin (RabbitMQ, Kafka ya da Azure Service Bus); yeniden deneme, dead-letter kuyruğu ve idempotent tüketici kararlarını README'de anlatın.",
    en: "Add a message queue to a project (RabbitMQ, Kafka or Azure Service Bus); explain your retry, dead-letter queue and idempotent consumer decisions in the README.",
  },
  "db-design": {
    tr: "Bir alan için (ör. sipariş sistemi) ilişkisel şema tasarlayın: tablolar, ilişkiler, kısıtlar ve indeksler. ER diyagramını ve tasarım kararlarını projede belgeleyin.",
    en: "Design a relational schema for a domain (for example an order system): tables, relationships, constraints and indexes. Document the ER diagram and your decisions in the project.",
  },
  "requirements-analysis": {
    tr: "Bir sonraki işinizde talebi kullanıcı hikâyeleri ve kabul kriterlerine dönüştürün; paydaşlarla netleştirdiğiniz bir belirsizliği ve sonucunu CV'de ya da mülakat hikâyenizde anlatın.",
    en: "In your next task, turn the request into user stories and acceptance criteria; describe an ambiguity you clarified with stakeholders, and its outcome, in your CV or interview story.",
  },
  cicd: {
    tr: "Projenizin test, derleme ve dağıtım adımlarını GitHub Actions ya da GitLab CI ile otomatikleştirin; dağıtım süresindeki iyileşmeyi CV'de sayıyla gösterin.",
    en: "Automate your project's test, build and deploy steps with GitHub Actions or GitLab CI; show the improvement in deployment time as a number in your CV.",
  },
  "code-review": {
    tr: "Ekibinizde ya da açık kaynak projelerde düzenli kod incelemesi yapın; yakaladığınız hata türlerini ve önerdiğiniz iyileştirmeleri CV'de örnekleyin.",
    en: "Review code regularly in your team or in open source projects; give examples in your CV of the bugs you caught and the improvements you suggested.",
  },
  "tech-leadership": {
    tr: "Ekibinizde teknik bir girişimi sahiplenin (ör. test kapsamını artırmak, dağıtımı hızlandırmak); hedefi, ekibi nasıl yönlendirdiğinizi ve sonucu CV'de anlatın.",
    en: "Own a technical initiative in your team (for example raising test coverage or speeding up deployments); describe the goal, how you led the team and the result in your CV.",
  },
};

const CONCEPT_EXCLUDED = new Set(["soft", "spoken", "cert", "business"]);

const TIME: Record<1 | 2 | 3, { tr: string; en: string }> = {
  1: { tr: "1–2 hafta", en: "1–2 weeks" },
  2: { tr: "3–6 hafta", en: "3–6 weeks" },
  3: { tr: "2–3 ay", en: "2–3 months" },
};

export function learnTip(skill: Skill, name: string, locale: Locale, adjacent: string | null): string {
  let base: string;
  if (skill.tip) base = skill.tip[locale];
  else if (CONCEPT_TIPS[skill.id]) base = CONCEPT_TIPS[skill.id]![locale];
  else {
    const template = skill.nameTr && !CONCEPT_EXCLUDED.has(skill.cat) ? CONCEPT[locale] : LEARN[skill.cat][locale];
    // Without a known resource the parenthesis is dropped rather than filled with filler.
    base = fill(template.replace(/\s?\(\{res\}\)/g, skill.res ? ` (${skill.res})` : ""), { name });
  }
  if (!adjacent) return base;
  return `${base} ${fill(locale === "tr" ? "CV'nizdeki {adjacent} deneyimi bu geçişi kolaylaştırır." : "Your {adjacent} experience is a good starting point.", { adjacent })}`;
}

export function learnTime(skill: Skill, locale: Locale): string {
  if (skill.cat === "soft") return locale === "tr" ? "CV'de hemen; gelişim sürekli" : "Right away in the CV; ongoing growth";
  if (skill.cat === "spoken") return locale === "tr" ? "3–6 ay" : "3–6 months";
  if (skill.cat === "cert") return { 1: { tr: "2–4 hafta", en: "2–4 weeks" }, 2: { tr: "6–8 hafta", en: "6–8 weeks" }, 3: { tr: "3–6 ay", en: "3–6 months" } }[skill.lvl ?? 2][locale];
  return TIME[skill.lvl ?? 2][locale];
}

export const M = {
  tr: {
    jobFallback: "İlan",
    and: "ve",
    // technical
    techCoverage: "İlandaki {total} beceri gereksiniminin {matched} tanesi CV'de karşılanıyor; zorunlu olanlarda bu oran {reqMatched}/{reqTotal}.",
    techStrong: "Güçlü eşleşmeler: {list}.",
    techMissing: "CV'de görünmeyen zorunlu beceriler: {list}.",
    techEvidence: "En güçlü kanıt: “{evidence}”.",
    techNoSkills: "İlanda sözlükte tanınan bir beceri bulunamadı; puan, gereksinim cümlelerinin CV'deki karşılığına göre hesaplandı.",
    techStatements: "Gereksinim cümlelerinin %{percent} kadarı CV'de güçlü bir karşılık buluyor ({mode}).",
    modeLexical: "kelime tabanlı eşleştirme",
    modeSemantic: "anlamsal eşleştirme",
    // experience
    expComputed: "CV'deki tarihlerden yaklaşık {years} yıl iş deneyimi hesaplandı{intern}.",
    expInternship: " (stajlar hariç; {months} ay staj ayrıca sayıldı)",
    expClaimed: "CV'de tarih aralığı bulunamadı; özetteki “{years} yıl” ifadesi esas alındı.",
    expUnknown: "CV'de tarih aralığı ya da toplam deneyim ifadesi bulunamadı.",
    expRequired: "İlan en az {years} yıl istiyor.",
    expNoRequirement: "İlan belirli bir deneyim süresi şart koşmuyor.",
    expMeets: "Süre şartı karşılanıyor.",
    expShort: "Şartın yaklaşık {gap} {unit} altında.",
    expEntries: "Son rol: {title}{company}.",
    expUnrelated: "Deneyim ilandaki alanla büyük ölçüde örtüşmediği için kısmen sayıldı.",
    // education
    eduCv: "CV: {level}{field}.",
    eduCvNone: "CV'de eğitim düzeyi belirlenemedi.",
    eduRequired: "İlan {level} istiyor{field}.",
    eduNoRequirement: "İlan belirli bir eğitim şartı koymuyor.",
    eduMeets: "Eğitim şartı karşılanıyor.",
    eduFieldOff: "Düzey yeterli, ancak bölüm ilandaki alanla doğrudan örtüşmüyor.",
    eduBelow: "Eğitim düzeyi ilandaki şartın altında.",
    eduLine: "Kanıt: “{line}”.",
    fieldComputing: "bilgisayar/yazılım",
    fieldEngineering: "mühendislik",
    fieldMath: "matematik/istatistik",
    fieldBusiness: "işletme/ekonomi",
    fieldDesign: "tasarım",
    fieldCommunication: "iletişim",
    fieldLaw: "hukuk",
    fieldHealth: "sağlık",
    fieldScience: "temel bilimler",
    // languages
    langExplicit: "{language}: ilan {required} istiyor, CV'de {actual}.",
    langInferred: "{language}: ilanda açıkça belirtilmemiş; ilanın dili {language} olduğu için çalışma dili kabul edildi. CV'de {actual}.",
    langMissing: "CV'de belirtilmemiş",
    langNoLevel: "seviye belirtilmemiş",
    langLevel: "{level} seviyesi",
    langWrittenIn: "CV bu dilde yazılmış",
    // verdicts
    verdictExcellent: "Çok güçlü uyum: zorunlu gereksinimlerin neredeyse tamamı CV'de karşılanıyor.",
    verdictStrong: "Güçlü bir aday; {gap} açığı kapatılırsa başvuru çok daha güçlü olur.",
    verdictStrongNoGap: "Güçlü bir aday; ilanın temel gereksinimleri CV'de karşılanıyor.",
    verdictPartial: "Kısmi uyum: temel beceriler var, ancak {gap} öne çıkan eksikler.",
    verdictWeak: "Zayıf uyum: ilanın zorunlu gereksinimlerinin çoğu CV'de görünmüyor.",
    summaryMatch: "{who} ilanın öne çıkan {list} gereksinimlerini CV'sinde gösteriyor.",
    summaryNoMatch: "{who} CV'sinde ilanın istediği becerilerden yalnız birkaçı açıkça görünüyor.",
    summaryCandidate: "Aday",
    summaryCandidatePossessive: "Adayın",
    summaryExperienceOk: "Deneyim süresi ilandaki şartı karşılıyor.",
    summaryExperienceShort: "Toplam deneyim, ilandaki {years} yıl şartının yaklaşık {gap} {unit} altında.",
    yearUnit: "yıl",
    yearsUnit: "yıl",
    summaryGap: "En önemli açık: {list}.",
    summaryNoGap: "Zorunlu gereksinimlerde belirgin bir açık görünmüyor.",
    // strengths
    strengthSkills: "İlanın zorunlu tuttuğu {list} becerilerini CV'de gösteriyor",
    strengthYears: "Yaklaşık {years} yıllık iş deneyimi",
    strengthNumbers: "Ölçülebilir başarı içeren madde: “{evidence}”",
    strengthEducation: "{level} mezuniyeti ilandaki eğitim şartını karşılıyor",
    strengthCert: "İlgili sertifika: {list}",
    strengthEvidence: "“{requirement}” gereksinimine CV'den kanıt: “{evidence}”",
    strengthFallback: "CV, ilandaki rolle karşılaştırılabilecek kadar ayrıntılı",
    // gaps
    gapYears: "En az {years} yıl deneyim",
    gapYearsHow: "Süreyi değiştiremezsiniz ama kıdem sinyalini güçlendirebilirsiniz: sahiplendiğiniz işleri, aldığınız teknik kararları ve ekibe katkınızı ölçülebilir sonuçlarla yazın. Ön yazıda deneyiminizin yoğunluğunu vurgulayın.",
    gapYearsTime: "CV güncellemesiyle hemen",
    gapLanguage: "{language} {level}",
    gapEducation: "{level} ({field})",
    gapEducationHow: "Eğitim şartını kısa sürede değiştirmek zordur; ilgili sertifikalar, çevrim içi programlar ve somut projelerle aynı yetkinliği gösterin ve bunu CV'de öne çıkarın.",
    gapEducationTime: "Sertifikayla 2–6 ay",
    // warnings
    warnNoDates: "CV'de tarih aralığı bulunamadı; deneyim süresi tahmini. Her iş için “Mart 2022 – Günümüz” gibi tarihler yazın.",
    warnUnstructured: "İlanda “Aranan nitelikler / Tercih sebebi” gibi başlıklar bulunamadı; önem derecesi cümlelerdeki ipuçlarından çıkarıldı.",
    warnFewSkills: "İlanda tanınan beceri sayısı az ({count}); sonuç daha çok cümle benzerliğine dayanıyor.",
    warnShortCv: "CV metni kısa ({words} kelime); daha ayrıntılı bir CV daha isabetli sonuç verir.",
    warnSemanticFailed: "Anlamsal model kullanılamadı; sonuç kelime tabanlı eşleştirmeyle üretildi.",
  },
  en: {
    jobFallback: "Job posting",
    and: "and",
    techCoverage: "{matched} of the {total} skill requirements in the posting are met by the CV; {reqMatched} of {reqTotal} required ones.",
    techStrong: "Strong matches: {list}.",
    techMissing: "Required skills not visible in the CV: {list}.",
    techEvidence: "Strongest evidence: “{evidence}”.",
    techNoSkills: "No skill from the dictionary was found in the posting; the score is based on how the requirement sentences are covered by the CV.",
    techStatements: "About {percent}% of the requirement sentences find strong support in the CV ({mode}).",
    modeLexical: "keyword matching",
    modeSemantic: "semantic matching",
    expComputed: "About {years} years of work experience were calculated from the dates in the CV{intern}.",
    expInternship: " (internships excluded; {months} months of internship counted separately)",
    expClaimed: "No date ranges were found in the CV; the “{years} years” in the summary was used.",
    expUnknown: "No date ranges or total experience were found in the CV.",
    expRequired: "The posting asks for at least {years} years.",
    expNoRequirement: "The posting does not require a specific amount of experience.",
    expMeets: "The requirement is met.",
    expShort: "About {gap} {unit} short of the requirement.",
    expEntries: "Latest role: {title}{company}.",
    expUnrelated: "The experience counts only partly because it is largely outside the field of the posting.",
    eduCv: "CV: {level}{field}.",
    eduCvNone: "The education level could not be determined from the CV.",
    eduRequired: "The posting asks for a {level}{field}.",
    eduNoRequirement: "The posting does not set an education requirement.",
    eduMeets: "The education requirement is met.",
    eduFieldOff: "The level is sufficient, but the field does not directly match the posting.",
    eduBelow: "The education level is below the requirement.",
    eduLine: "Evidence: “{line}”.",
    fieldComputing: "computing/software",
    fieldEngineering: "engineering",
    fieldMath: "mathematics/statistics",
    fieldBusiness: "business/economics",
    fieldDesign: "design",
    fieldCommunication: "communication",
    fieldLaw: "law",
    fieldHealth: "health",
    fieldScience: "natural sciences",
    langExplicit: "{language}: the posting asks for {required}; the CV states {actual}.",
    langInferred: "{language}: not stated in the posting; as the posting is written in {language}, it is taken as the working language. The CV states {actual}.",
    langMissing: "nothing",
    langNoLevel: "no level",
    langLevel: "{level}",
    langWrittenIn: "the CV is written in it",
    verdictExcellent: "Excellent fit: almost every required skill is covered by the CV.",
    verdictStrong: "A strong candidate; closing the {gap} gap would make the application much stronger.",
    verdictStrongNoGap: "A strong candidate; the core requirements are covered by the CV.",
    verdictPartial: "Partial fit: the basics are there, but {gap} stand out as gaps.",
    verdictWeak: "Weak fit: most required skills in the posting are not visible in the CV.",
    summaryMatch: "{whose} CV shows the key requirements of the posting: {list}.",
    summaryNoMatch: "Only a few of the skills the posting asks for are clearly visible in {whose} CV.",
    summaryCandidate: "The candidate",
    summaryCandidatePossessive: "The candidate's",
    summaryExperienceOk: "The amount of experience meets the requirement.",
    summaryExperienceShort: "Total experience is about {gap} {unit} short of the {years}-year requirement.",
    yearUnit: "year",
    yearsUnit: "years",
    summaryGap: "The most important gap: {list}.",
    summaryNoGap: "There is no clear gap in the required skills.",
    strengthSkills: "Shows the required skills {list} in the CV",
    strengthYears: "About {years} years of work experience",
    strengthNumbers: "A bullet with a measurable result: “{evidence}”",
    strengthEducation: "A {level} that meets the education requirement",
    strengthCert: "Relevant certification: {list}",
    strengthEvidence: "Evidence for “{requirement}”: “{evidence}”",
    strengthFallback: "The CV is detailed enough to compare with the role",
    gapYears: "At least {years} years of experience",
    gapYearsHow: "You cannot change the years, but you can strengthen the seniority signal: describe what you owned, the technical decisions you made and your impact on the team, with measurable results. Stress the depth of your experience in the cover letter.",
    gapYearsTime: "Immediately, with a CV update",
    gapLanguage: "{language} {level}",
    gapEducation: "{level} ({field})",
    gapEducationHow: "An education requirement is hard to change quickly; show the same capability with relevant certifications, online programmes and concrete projects, and put them forward in your CV.",
    gapEducationTime: "2–6 months with a certification",
    warnNoDates: "No date ranges were found in the CV, so the experience estimate is rough. Add dates such as “March 2022 – Present” to each job.",
    warnUnstructured: "No headings such as “Requirements / Nice to have” were found in the posting; importance was inferred from cue words.",
    warnFewSkills: "Few skills were recognised in the posting ({count}); the result relies more on sentence similarity.",
    warnShortCv: "The CV text is short ({words} words); a more detailed CV gives a more accurate result.",
    warnSemanticFailed: "The semantic model could not be used; the result was produced with keyword matching.",
  },
} as const;

export type Messages = (typeof M)["tr"];
