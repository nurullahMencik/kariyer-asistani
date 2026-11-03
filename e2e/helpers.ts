import type { Page } from "@playwright/test";

/** Lexical mode: the semantic model is switched off before the page loads, so nothing is downloaded. */
export async function useLexicalMode(page: Page) {
  await page.addInitScript(() => window.localStorage.setItem("ka-semantic", "off"));
}

/**
 * Records every request that leaves the local site. The app must not call any API: analysis
 * runs in the browser, and only the optional model download would reach Hugging Face.
 */
export function trackExternalRequests(page: Page): string[] {
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol === "data:" || url.protocol === "blob:") return;
    if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") external.push(request.url());
  });
  return external;
}

/** Loads the sample CV and posting and moves to the job step. */
export async function fillSamples(page: Page) {
  await page.getByTestId("sample-cv").click();
  await page.getByTestId("cv-next").click();
  await page.getByTestId("sample-job").click();
}

export const CUSTOM_CV = `Jane Doe
Data Analyst · London · jane.doe@example.com · linkedin.com/in/janedoe-example

SUMMARY
Data analyst with 3 years of experience turning messy data into decisions with SQL, Python and Power BI.

EXPERIENCE
Data Analyst — Northwind Retail, London (January 2023 – Present)
• Built Power BI dashboards used by 40 store managers every week.
• Wrote SQL queries and Python (pandas) scripts that cut the monthly reporting time from 3 days to 4 hours.
• Ran A/B tests on the newsletter and presented the results to the marketing team.

Junior Analyst — Contoso Bank, Manchester (June 2021 – December 2022)
• Cleaned and validated customer data in Excel and SQL Server.

EDUCATION
University of Leeds — BSc in Mathematics (2018 – 2021)

SKILLS
SQL, Python, pandas, Power BI, Excel, statistics, A/B testing

LANGUAGES
English (native), Spanish (B1)`;

export const CUSTOM_JOB = `Senior Data Analyst
Fabrikam Logistics — Remote

Requirements
• 4+ years of experience in data analysis
• Strong SQL and Python skills
• Experience with Tableau or Power BI
• Knowledge of statistics and A/B testing
• Bachelor's degree in Mathematics, Statistics or a related field

Nice to have
• Experience with Snowflake or BigQuery
• Airflow or dbt for data pipelines`;
