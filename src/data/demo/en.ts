import type { DemoBundle } from "./types";

// English version of the demo texts: same fictional candidate and company.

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
};
