const SITE = "https://jobsyna.pages.dev";
const xml = (value) => String(value ?? "").replace(/[<>&"'\u0000-\u001f]/g, (c) => ({
  "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"
}[c] || ""));

export async function onRequestGet({ env }) {
  const urls = [{ loc: SITE + "/", lastmod: new Date().toISOString() }];
  if (env.DB) {
    const { results = [] } = await env.DB.prepare(
      "SELECT id, created_at FROM jobs WHERE status = 'published' ORDER BY created_at DESC"
    ).all();
    for (const job of results) {
      if (!job.id) continue;
      const lastmod = job.created_at && !Number.isNaN(Date.parse(job.created_at))
        ? new Date(job.created_at).toISOString()
        : null;
      urls.push({
        loc: SITE + "/jobs/" + encodeURIComponent(String(job.id)),
        lastmod
      });
    }
  }
  const body = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((item) => '<url><loc>' + xml(item.loc) + '</loc>' +
      (item.lastmod ? '<lastmod>' + xml(item.lastmod) + '</lastmod>' : '') +
      '</url>').join("") + '</urlset>';
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
