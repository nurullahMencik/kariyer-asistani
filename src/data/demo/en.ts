import type { DemoBundle } from "./types";

// English version of the demo: same fictional candidate, company and assessment.

const cvText = `ELİF KAYA
Full-Stack Developer (React · Next.js · .NET)
Istanbul · elif.kaya@example.com · +90 555 010 20 30 · elifkaya.example.com

SUMMARY
Full-stack developer with 4 years of experience. I build user interfaces with React/Next.js and REST APIs with ASP.NET Core and Node.js. I care about performance, a strong testing culture and readable code.

EXPERIENCE

Software Developer — Nova Dijital Çözümler, Istanbul (March 2024 – Present)
• Built an admin dashboard for e-commerce clients with Next.js and TypeScript.
• Wrote the order and inventory services with ASP.NET Core Web API, using SQL Server and Entity Framework Core.
• Set up a CI/CD pipeline with GitHub Actions and packaged the applications with Docker.
• Worked on performance to improve page load times.
• Supported two new developers in code reviews.

Junior Frontend Developer — Pixelhane Agency, Istanbul (September 2022 – February 2024)
• Built more than 15 corporate websites and campaign pages with React.
• Integrated REST APIs and wrote unit tests with Jest.
• Created a reusable component library from Figma designs together with the design team.

Software Development Intern — Atlas Bilişim, Izmir (June – September 2021)
• Built an internal reporting tool with Node.js and Express.

PROJECTS
Appointment Tracker (personal) — .NET 8 Web API + React; JWT authentication, role-based authorization, PostgreSQL.
Open source — My PR fixing an accessibility bug in a popular React form library was merged.

EDUCATION
Dokuz Eylül University — BSc in Computer Engineering (2018 – 2022), GPA 3.12/4.00

SKILLS
Frontend: React, Next.js, TypeScript, JavaScript, Tailwind CSS, Redux Toolkit
Backend: C#, ASP.NET Core, Entity Framework Core, Node.js, Express
Databases: SQL Server, PostgreSQL, Redis (basic)
Tools: Git, Docker, GitHub Actions, Jest, xUnit, Postman, Jira
Practices: Scrum, code review, REST API design

CERTIFICATIONS
Microsoft Learn — "Develop ASP.NET Core Web APIs" learning path (2025)

LANGUAGES
Turkish (native), English (B2 — technical documentation and meetings)`;

const jobText = `Senior Full-Stack Developer (React & .NET)
Rotaport Logistics Technologies — Istanbul (Hybrid: 2 days a week in the office)

About us
Rotaport is a SaaS platform that lets more than 1,200 carriers across Turkey and Europe manage their shipments from a single dashboard. We process more than 300,000 shipment events a day in real time.

The role
You will own the end-to-end development of our customer dashboard and shipment tracking services in the product team, contribute to architecture decisions and mentor the developers on the team.

Responsibilities
• Build our high-traffic customer dashboard with Next.js and TypeScript
• Design scalable REST APIs and background services with ASP.NET Core
• Contribute to deploying, monitoring and tracking the cost of services running on Azure
• Review code, strengthen our testing culture and mentor junior developers
• Clarify requirements together with product managers and designers

What we are looking for
• At least 5 years of software development experience
• Strong experience with React and TypeScript; experience with Next.js (App Router)
• Production experience building APIs with C# and ASP.NET Core
• Relational database design and query optimization with SQL Server or PostgreSQL
• Experience with Microsoft Azure (App Service, Azure Functions, Service Bus, etc.)
• A habit of writing unit and integration tests
• Professional English (C1): daily meetings and written communication with our teams in Europe
• A bachelor's degree in Computer Engineering or a related field

Nice to have
• Kubernetes and container orchestration
• Message-based architecture with RabbitMQ, Azure Service Bus or Kafka
• Observability tools (OpenTelemetry, Application Insights)
• Experience in logistics or supply chain

What we offer
• Competitive salary and an annual performance bonus
• Private health insurance and meal allowance
• Yearly training and conference budget
• Flexible working hours`;

export const demoEn: DemoBundle = {
  locale: "en",
  cvText,
  jobText,
  analysis: {
    candidateName: "Elif Kaya",
    jobTitle: "Senior Full-Stack Developer (React & .NET)",
    company: "Rotaport Logistics Technologies",
    breakdown: {
      technical: {
        score: 84,
        rationale:
          "React, Next.js, TypeScript, ASP.NET Core, EF Core and SQL Server match the core of the posting's stack one to one. Azure, which is required, does not appear in the CV at all; Docker and GitHub Actions are only partial evidence on the cloud side.",
      },
      experience: {
        score: 72,
        rationale:
          "About 4 years of experience excluding the internship, against a minimum of 5. End-to-end full-stack ownership at Nova Dijital and supporting new developers show growth toward a senior role, but high-traffic systems and architecture decisions are not yet evidenced.",
      },
      education: {
        score: 95,
        rationale:
          "A BSc in Computer Engineering from Dokuz Eylül University fully meets the requirement; the ASP.NET Core Web API learning path also supports the backend side.",
      },
      language: {
        score: 70,
        rationale:
          "Native Turkish and B2 English. The posting asks for C1 for daily communication with teams in Europe; experience with English documentation and meetings helps, but the level is one step below the requirement.",
      },
    },
    overallScore: 77,
    verdict: "A strong technical core; Azure experience and proof of seniority are the two weak spots.",
    summary:
      "Elif has used the posting's React/Next.js and ASP.NET Core stack together in production and owned both ends of the product. The required Azure experience is missing from the CV, and her total experience is about a year short of the 5-year minimum. Adding measurable results and mentoring examples would make her case for a senior role much more convincing.",
    strengths: [
      "Has used the posting's two main technologies, Next.js/TypeScript and ASP.NET Core, together in the same product",
      "Can test and ship applications on her own with Docker and GitHub Actions",
      "Unit testing habit with Jest and xUnit fits the testing culture the posting emphasizes",
      "Keeps learning, shown by an open source contribution and a personal .NET + React project",
    ],
    matchedSkills: [
      {
        skill: "React",
        importance: "required",
        evidence: "Built 15+ corporate websites with React at Pixelhane; uses it daily at Nova Dijital.",
      },
      {
        skill: "TypeScript",
        importance: "required",
        evidence: "The admin dashboard at Nova Dijital is written in Next.js and TypeScript.",
      },
      {
        skill: "Next.js",
        importance: "required",
        evidence: "Built the e-commerce admin dashboard with Next.js; App Router use is not stated in the CV.",
      },
      {
        skill: "C# / ASP.NET Core",
        importance: "required",
        evidence: "Wrote the order and inventory services with ASP.NET Core Web API; used .NET 8 in a personal project.",
      },
      {
        skill: "SQL Server / PostgreSQL",
        importance: "required",
        evidence: "SQL Server with EF Core (Nova Dijital) and PostgreSQL (personal appointment project).",
      },
      {
        skill: "Unit testing",
        importance: "required",
        evidence: "Wrote unit tests with Jest at Pixelhane; xUnit is listed in her skills.",
      },
      {
        skill: "Code review and mentoring",
        importance: "required",
        evidence: "Supported two new developers in code reviews at Nova Dijital.",
      },
      {
        skill: "Computer Engineering degree",
        importance: "required",
        evidence: "Dokuz Eylül University, graduated 2022, GPA 3.12.",
      },
      {
        skill: "Working with product and design",
        importance: "required",
        evidence: "Created a component library from Figma designs together with the design team.",
      },
    ],
    missingSkills: [
      {
        skill: "Microsoft Azure (App Service, Functions, Service Bus)",
        importance: "required",
        impact: "high",
        howToClose:
          "Move the personal appointment project to Azure App Service, run its reminder notifications on Azure Functions with a Service Bus queue, and update the GitHub Actions pipeline to deploy to Azure. Then prepare for the AZ-204 (Azure Developer Associate) certification and show the project in the CV with a short architecture summary.",
        timeToClose: "4–6 weeks",
      },
      {
        skill: "At least 5 years of experience",
        importance: "required",
        impact: "medium",
        howToClose:
          "You can't change the years, but you can strengthen the seniority signal: describe the services you own, the technical decisions you made and your mentoring, with measurable results. In the cover letter, stress that almost all of the 4 years were spent in production with end-to-end ownership.",
        timeToClose: "Immediately, with a CV update",
      },
      {
        skill: "English at C1",
        importance: "required",
        impact: "medium",
        howToClose:
          "Add evidence of spoken communication: meetings, presentations or open source discussions you have led in English. Certifying the level with an exam such as IELTS or TOEIC, and preparing to explain a technical topic in English in the interview, will make a difference.",
        timeToClose: "1–3 months",
      },
      {
        skill: "Message-based architecture (RabbitMQ, Service Bus, Kafka)",
        importance: "preferred",
        impact: "medium",
        howToClose:
          "Add a background service to the appointment project that sends reminder emails through a queue (MassTransit with RabbitMQ or Azure Service Bus). Explain your retry, dead-letter queue and idempotency decisions in the README.",
        timeToClose: "2–3 weeks",
      },
      {
        skill: "Kubernetes",
        importance: "preferred",
        impact: "low",
        howToClose:
          "Building on your Docker experience, run the application locally with kind and then on AKS; add a Helm chart, health checks and resource limits to the repository.",
        timeToClose: "2–4 weeks",
      },
      {
        skill: "Observability (OpenTelemetry, Application Insights)",
        importance: "preferred",
        impact: "low",
        howToClose:
          "Add traces and metrics to the ASP.NET Core service with OpenTelemetry and send them to Application Insights; put an example in the CV where you used this data to speed up a slow endpoint.",
        timeToClose: "1 week",
      },
      {
        skill: "Logistics / supply chain domain knowledge",
        importance: "preferred",
        impact: "low",
        howToClose:
          "Having built order and inventory services in e-commerce is close to logistics; use it as a bridge in the cover letter. Read up on shipment state machines and real-time tracking and bring an example to the interview.",
        timeToClose: "1 week",
      },
    ],
    cvImprovements: [
      {
        section: "Summary",
        before: "Full-stack developer with 4 years of experience.",
        after:
          "Full-stack developer with 4 years of production experience building products end to end with React/Next.js and ASP.NET Core, focused on performance, testability and knowledge sharing within the team.",
        reason:
          "The summary should carry the posting's keywords in its first line. Recruiters and ATS filters see the match within seconds.",
      },
      {
        section: "Experience — Nova Dijital Çözümler",
        before: "Worked on performance to improve page load times.",
        after:
          "Cut page load time on the Next.js dashboard from [X s to Y s] with code splitting, image optimization and caching, raising the Lighthouse performance score by [X%].",
        reason:
          "The posting talks about a “high-traffic customer dashboard”. A measurable performance result answers that need directly; fill the brackets with your real numbers.",
      },
      {
        section: "Experience — Nova Dijital Çözümler",
        before:
          "Wrote the order and inventory services with ASP.NET Core Web API, using SQL Server and Entity Framework Core.",
        after:
          "Designed and built order and inventory services handling [X] orders a day with ASP.NET Core Web API; cut response times by [X%] by optimizing EF Core queries and SQL Server indexes.",
        reason:
          "The posting asks for “scalable REST APIs” and “query optimization”. Showing scale and an improvement, rather than listing technologies, proves seniority.",
      },
      {
        section: "Experience — Nova Dijital Çözümler",
        before: "Supported two new developers in code reviews.",
        after:
          "Owned the onboarding of two new developers; through regular code reviews and pair programming, both were taking on tasks independently within three months.",
        reason:
          "Mentoring is one of the role's responsibilities. “Supported” is passive; ownership and an outcome are much stronger for a senior role.",
      },
      {
        section: "Experience — Nova Dijital Çözümler",
        before: "Set up a CI/CD pipeline with GitHub Actions and packaged the applications with Docker.",
        after:
          "Built a GitHub Actions CI/CD pipeline that automates testing, builds and Docker image publishing, cutting deployment time from [X minutes to Y minutes].",
        reason:
          "Deployment automation is your strongest evidence to offset the Azure gap. Quantifying its impact suggests you are ready to move to the cloud side.",
      },
    ],
    interviewQuestions: [
      {
        category: "technical",
        question:
          "How do you split server and client components in the Next.js App Router? What is your data fetching and caching strategy for a high-traffic dashboard?",
        whyAsked: "The customer dashboard is high-traffic; rendering strategy and caching knowledge directly affect performance.",
        answerOutline: [
          "Server Components by default, Client Components only where interaction is needed",
          "fetch caching, revalidation intervals and tag-based revalidation",
          "Combining client-side refresh for real-time shipment data with static content",
          "Measuring with Core Web Vitals and real user data",
        ],
        cvExamples: [
          "The Next.js + TypeScript e-commerce admin dashboard at Nova Dijital",
          "The page load performance work",
        ],
      },
      {
        category: "technical",
        question:
          "How would you design an ASP.NET Core API that processes hundreds of thousands of events a day? How do you handle background work and failures?",
        whyAsked: "Rotaport processes more than 300,000 shipment events a day; they will test how you think about scale and resilience.",
        answerOutline: [
          "Keep the request path light; move heavy work to queues and background services",
          "Idempotency keys and retry policies (e.g. Polly)",
          "The right indexes, pagination and batched writes",
          "Monitoring with structured logs, metrics and alerts",
        ],
        cvExamples: [
          "Order and inventory services (ASP.NET Core + EF Core + SQL Server)",
          "JWT and role-based authorization in the appointment project",
        ],
      },
      {
        category: "technical",
        question: "How do you diagnose and fix a slow query written with EF Core?",
        whyAsked: "The posting asks for relational database design and query optimization experience.",
        answerOutline: [
          "Log the generated SQL and read the execution plan",
          "Fix N+1 problems with Include or projections",
          "AsNoTracking, pagination and the right index",
          "Verify the change by measuring its effect",
        ],
        cvExamples: ["The inventory service at Nova Dijital built on SQL Server and Entity Framework Core"],
      },
      {
        category: "technical",
        question:
          "You haven't worked with Azure yet. If you had to move an existing .NET + React application to Azure, which services would you choose and how would you go about it?",
        whyAsked: "Azure is required and missing from the CV; they will want to see how you learn and how well you know the basics.",
        answerOutline: [
          "Acknowledge the gap honestly and lead with transferable experience (Docker, CI/CD)",
          "App Service or Container Apps, Azure SQL, Key Vault and Service Bus",
          "Passwordless deployment from GitHub Actions to Azure with OIDC",
          "A concrete learning plan applied to a personal project",
        ],
        cvExamples: [
          "The CI/CD pipeline built with GitHub Actions + Docker",
          "The Microsoft Learn ASP.NET Core Web API learning path",
        ],
      },
      {
        category: "technical",
        question: "What is your testing strategy? Which tests would you write for a new API endpoint?",
        whyAsked: "The team is looking for someone to strengthen its testing culture.",
        answerOutline: [
          "The testing pyramid: balancing unit, integration and end-to-end tests",
          "Integration tests with xUnit and WebApplicationFactory, Testcontainers for a real database",
          "Behavior-focused frontend tests with Jest and Testing Library",
          "Tests as a required gate in CI before merging",
        ],
        cvExamples: ["Unit tests written with Jest at Pixelhane", "xUnit skills and the GitHub Actions pipeline"],
      },
      {
        category: "behavioral",
        question: "Tell us about the hardest feedback you have given a junior developer and how it turned out.",
        whyAsked: "The role includes mentoring; how you give feedback shows your effect on team culture.",
        answerOutline: [
          "STAR structure: situation, task, action, result",
          "Feedback about the code, not the person, with concrete examples",
          "Support through pair programming or an example PR",
          "Measurable progress, e.g. fewer review rounds on their PRs",
        ],
        cvExamples: ["Code reviews with two new developers at Nova Dijital"],
      },
      {
        category: "behavioral",
        question: "Describe a time you disagreed with a product manager about the scope of a feature.",
        whyAsked: "The posting expects you to clarify requirements together with product managers and designers.",
        answerOutline: [
          "Make the cause of the disagreement visible with data",
          "Propose a phased solution or a smaller first release",
          "Decide together and follow up on the outcome",
        ],
        cvExamples: ["Building a component library with the design team at Pixelhane"],
      },
      {
        category: "situational",
        question:
          "The customer dashboard slows down in production and shipment tracking looks delayed. What do you do in the first 30 minutes?",
        whyAsked: "They are testing incident handling and prioritization in a real-time system.",
        answerOutline: [
          "Measure the impact and inform stakeholders",
          "Find the bottleneck with metrics and logs: API, database or queue",
          "Mitigate: scale out, use a feature flag or roll back",
          "Root cause analysis, a permanent fix and a blameless post-incident review",
        ],
        cvExamples: ["The performance work", "Fast rollbacks made possible by Docker and CI/CD"],
      },
      {
        category: "motivation",
        question: "Why logistics technology, and why Rotaport?",
        whyAsked: "You have no domain experience; they will want to know whether your motivation and interest will last.",
        answerOutline: [
          "Interest in the product's scale and its real-time data problems",
          "The bridge from e-commerce order and inventory work to logistics",
          "Wanting architecture and mentoring responsibility in a senior role",
          "A concrete detail that shows you researched the company",
        ],
        cvExamples: ["E-commerce order and inventory services"],
      },
      {
        category: "motivation",
        question: "Where do you see yourself technically in two years?",
        whyAsked: "For a senior role they look for a growth plan and a signal that you will stay.",
        answerOutline: [
          "Going deeper into cloud architecture and distributed systems (Azure, messaging)",
          "Technical leadership and mentoring in the team",
          "Engineering focused on product impact",
        ],
        cvExamples: [
          "The open source contribution",
          "The personal .NET + React appointment project",
          "The Microsoft Learn learning path",
        ],
      },
    ],
    inputWarnings: [],
  },
  letters: {
    formal: `Dear Hiring Team,

Taking end-to-end ownership, from the customer dashboard to the API layer, on a platform that processes more than 300,000 shipment events a day in real time is exactly the next step I want to take in my career. That is why I am applying for the Senior Full-Stack Developer position at Rotaport Logistics Technologies.

I have built user interfaces with React in production for four years, and for the last two years I have been responsible for both the frontend and the APIs of the same product at Nova Dijital Çözümler. While building an admin dashboard for e-commerce clients with Next.js and TypeScript, I also wrote its order and inventory services with ASP.NET Core Web API, Entity Framework Core and SQL Server. I packaged the applications with Docker and shipped them through a GitHub Actions pipeline I set up myself; the tests I wrote with Jest and xUnit were an integral part of that process.

The mentoring responsibility you highlight is not new to me. I worked with two developers who had just joined the team on their code reviews and saw first-hand how knowledge sharing speeds up a team.

I want to be open that my Azure experience is still limited. My experience with Docker packaging and automated deployment, however, gives me a solid foundation to get up to speed quickly with services such as App Service and Service Bus, and the ASP.NET Core Web API learning path I completed on Microsoft Learn shows how I teach myself within this ecosystem. I am confident that my work on e-commerce order and inventory flows carries over directly to real-time logistics problems such as shipment tracking.

I would welcome the chance to discuss in an interview how I could contribute to your team. Thank you for your time and consideration.

Kind regards,
Elif Kaya`,
    friendly: `Hi Rotaport team,

The idea of working on both the interface and the APIs of a product that brings thousands of carriers' shipments together on one dashboard genuinely excites me. Reading your Senior Full-Stack Developer posting, I thought this is exactly the role I have been looking for.

I have been building interfaces with React for four years, and for the last two years I have worked on both the frontend and the APIs of the same product at Nova Dijital Çözümler, which is where I like to be: thinking about both sides at once. I built an admin dashboard for our e-commerce clients with Next.js and TypeScript and wrote the same system's order and inventory services with ASP.NET Core Web API, EF Core and SQL Server. I package the code with Docker and ship it through a CI/CD pipeline I set up on GitHub Actions, and keeping untested code out of production is a habit our team built together and one I happily champion.

Code reviews and knowledge sharing are some of my favorite parts of the job. Pairing with two new teammates on their code reviews also tested how well I really understood the things I was explaining, which is why I loved the emphasis on mentoring in your posting.

To be upfront, I don't have deep Azure experience yet. Still, my hands-on practice with Docker and automated deployments makes me confident I can close that gap quickly, and I am used to teaching myself within the Microsoft ecosystem. Having worked with order and inventory flows in e-commerce also gives me a good starting point in the world of logistics.

I would love to meet you and talk about how I could help your team.

Best,
Elif Kaya`,
  },
};
