# JobSyna

JobSyna is an international job-discovery platform focused on transparent country eligibility and direct applications to official employer websites.

## Website features

- Polished, responsive blue-and-white interface with accessible navigation and mobile-first layouts.
- Keyword, applicant-country, work-arrangement, and category filtering, plus live result counts and sorting.
- Job detail pages with eligibility, readable last-checked dates, and direct employer application links.
- Saved jobs stored safely in the visitor's browser, with clear empty and unavailable states.
- Job-alert preference capture (local device only in this release; email delivery is not connected).
- Admin dashboard with private review queue, approve/unpublish controls, and removal.
- New submissions remain hidden until an administrator verifies the employer source, application URL, and applicant-country eligibility.
- Public health endpoint at `/api/health` reports database and admin configuration without exposing secrets.
- Public jobs API backed by Cloudflare D1.
- Admin API protected by a Cloudflare secret token.
- No fabricated starter vacancies: the public feed remains empty until real listings are reviewed and published.

## Live Cloudflare project

- Public URL: https://jobsyna.pages.dev
- Cloudflare Pages project: `jobsyna`
- D1 database: `jobsyna-db` (binding name: `DB`)

## Deploy on Cloudflare Pages

1. Create a Cloudflare Pages project and connect `Variol12/JobSyna`.
2. Set the production branch to `main`. This is a static HTML + Pages Functions project; leave the build command empty and use `/` as the build output directory.
3. Create a D1 database in Cloudflare named `jobsyna-db`.
4. In the D1 console, run the SQL in `schema.sql`.
5. In Pages project **Settings → Functions → D1 database bindings**, bind the database to the variable name `DB`.
6. In Pages project **Settings → Variables and Secrets**, add the secret `ADMIN_TOKEN`. Use a long, random value and keep it private.
7. Redeploy the latest `main` commit.

The Pages Functions in `functions/api` provide:
- `GET /api/jobs` — public published listings.
- `GET /api/health` — safe service and configuration check.
- `GET /api/admin/jobs` — protected listing inventory.
- `POST /api/admin/jobs` — protected job submission to private review.
- `PATCH /api/admin/jobs/:id` — protected publish/unpublish action.
- `DELETE /api/admin/jobs/:id` — protected job removal.

Open `https://YOUR-PAGES-DOMAIN/#admin` to use the admin dashboard. Enter the same `ADMIN_TOKEN` secret configured in Cloudflare. Never put the token in source code or share it with job seekers.

## Publishing standards

Only publish a vacancy after checking:
- Employer name and official HTTPS application URL.
- Job title, category, work arrangement, location, and description.
- Explicit countries/regions eligible to apply. Never infer worldwide eligibility from the word "remote".
- Source URL and last-checked timestamp.
- Whether the vacancy is still open and the application link works.

Use official company career pages, permitted public job-board feeds/APIs, and manual review. Respect source terms and do not scrape or copy restricted databases. Remove expired jobs and recheck links regularly.

## Current limitations

This is the first working website/API foundation, not a fully automated job aggregator yet. Job alerts are saved locally but email delivery is not connected. There is no automated employer-source ingestion, scheduled expiry checker, user account system, or email service yet. The admin token is a simple single-admin gate; add stronger identity-based authentication and rate limiting before opening the admin endpoint to a broader team.

## Project structure

- `index.html` — responsive public site and admin interface.
- `functions/api/jobs.js` — public jobs endpoint.
- `functions/api/admin/jobs.js` — protected admin list/create endpoints.
- `functions/api/admin/jobs/[id].js` — protected publish, unpublish, and delete endpoints.
- `schema.sql` — D1 database schema.
- `_routes.json` — Pages Functions route configuration.
