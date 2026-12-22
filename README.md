# JobSyna

JobSyna is an international job-discovery platform focused on clear country eligibility and direct applications to official employer websites.

## Current MVP foundation

- Responsive blue-and-white homepage for desktop and mobile.
- Search fields for keywords, applicant country, and work arrangement.
- Starter categories: customer support, AI training, virtual assistant, data annotation, and entry-level roles.
- Saved-jobs navigation foundation.
- Trust-first empty state: no fabricated or unverified vacancies are displayed.

## Important status

This repository currently contains the frontend foundation only. There is no live job database, ingestion pipeline, authentication, alert delivery, or secure admin dashboard yet. The visible empty state is intentional until verified listings can be sourced and stored.

## Deploy with Cloudflare Pages

1. In Cloudflare, open **Workers & Pages** and create a Pages project.
2. Connect the GitHub repository `Variol12/JobSyna`.
3. For this first static version, leave the build command empty and set the build output directory to `/` (the repository root).
4. Deploy. Future commits to the connected branch can trigger new deployments.

## Trust requirements for job data

Before publishing a vacancy, store and verify:
- Employer name and official career/application URL.
- Job title, category, work arrangement, and location.
- Explicit countries/regions eligible to apply; do not infer worldwide eligibility from the word “remote”.
- Original posting date and closing date when available.
- Last checked timestamp and source URL.

Use official company career pages, permitted public job-board feeds/APIs, and manual review. Respect source terms and do not scrape or copy restricted databases. Remove expired jobs and recheck application links regularly.

## Planned next milestones

1. Cloudflare D1 schema and secure admin workflow.
2. Verified employer-source registry and job ingestion/import review.
3. Country eligibility rules and duplicate/expiry checks.
4. Job details, saved jobs, and job alerts.
5. Broken-link monitoring, analytics, and optional advertising after meaningful traffic.
