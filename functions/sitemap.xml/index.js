const SITE = "https://jobsyna.pages.dev";

function xmlEscape(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[char]);
}

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return new Response("Sitemap database is unavailable.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "300" }
    });
  }

  const { results = [] } = await env.DB.prepare(
    "SELECT id, created_at, last_checked FROM jobs WHERE status = 'published' ORDER BY created_at DESC"
  ).all();

  const guidePaths = [
    "/guides/",
    "/guides/remote-customer-service-jobs/",
    "/guides/remote-data-entry-jobs/",
    "/guides/remote-ai-training-jobs/",
    "/guides/remote-virtual-assistant-jobs/",
    "/guides/how-to-find-remote-jobs-worldwide/"
  ];
  const urls = [
    `  <url><loc>${SITE}/</loc></url>`,
    `  <url><loc>${SITE}/jobs/</loc></url>`,
    ...guidePaths.map(path => `  <url><loc>${xmlEscape(SITE + path)}</loc></url>`),
    ...results.map((job) => {
      const loc = SITE + "/jobs/" + encodeURIComponent(job.id);
      const rawDate = job.last_checked || job.created_at;
      const date = rawDate && !Number.isNaN(Date.parse(rawDate))
        ? `<lastmod>${new Date(rawDate).toISOString().slice(0, 10)}</lastmod>`
        : "";
      return `  <url><loc>${xmlEscape(loc)}</loc>${date}</url>`;
    })
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;

  return new Response(sitemap, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
