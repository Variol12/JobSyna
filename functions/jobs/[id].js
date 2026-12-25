const SITE = "https://jobsyna.pages.dev";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function decodeHtmlEntities(value = "") {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return String(value).replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (match, entity) => {
    if (entity[0] === "#") {
      const hex = entity[1].toLowerCase() === "x";
      const number = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(number) && number > 0 && number <= 0x10ffff
        ? String.fromCodePoint(number) : " ";
    }
    return named[entity.toLowerCase()] ?? match;
  });
}

function plainText(value = "") {
  return decodeHtmlEntities(value)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/section|\/article)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export async function onRequestGet({ env, params }) {
  if (!env.DB) return new Response("Job data is temporarily unavailable.", { status: 503 });

  const id = String(params.id || "");
  if (!id || id.length > 200) return new Response("Not found", { status: 404 });

  const job = await env.DB.prepare(
    "SELECT id,title,company,category,work_type,location,eligible_countries,description,apply_url,source_url,created_at,last_checked FROM jobs WHERE id = ? AND status = 'published' LIMIT 1"
  ).bind(id).first();

  if (!job) return new Response("Job not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" }
  });

  const canonical = SITE + "/jobs/" + encodeURIComponent(job.id);
  const title = String(job.title || "Job opportunity");
  const company = String(job.company || "Employer");
  const summary = plainText(job.description || "") || title + " at " + company + ". View eligibility and apply through the employer's official application page on JobSyna.";
  const description = (summary.length > 300 ? summary.slice(0, 297) + "..." : summary);
  const location = String(job.location || "Location not specified");
  const remote = /remote|distributed|work from home/i.test(String(job.work_type || "") + " " + location);
  const eligible = String(job.eligible_countries || "").split(",").map((name) => name.trim()).filter(Boolean);
  const posted = job.created_at && !Number.isNaN(Date.parse(job.created_at)) ? new Date(job.created_at).toISOString() : undefined;

  const structured = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description: plainText(job.description || summary),
    identifier: { "@type": "PropertyValue", name: company, value: String(job.id) },
    hiringOrganization: { "@type": "Organization", name: company },
    ...(posted ? { datePosted: posted } : {}),
    ...(remote ? {
      jobLocationType: "TELECOMMUTE",
      ...(eligible.length ? { applicantLocationRequirements: eligible.map((name) => ({ "@type": "Country", name })) } : {})
    } : {
      jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: location } }
    })
  };

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)} at ${escapeHtml(company)} | JobSyna</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${escapeHtml(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(title)} at ${escapeHtml(company)} | JobSyna">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(canonical)}">
<meta property="og:site_name" content="JobSyna">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">${safeJson(structured)}</script>
<style>
:root{color-scheme:light;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#17233b;background:#f5f7fb}
*{box-sizing:border-box}body{margin:0}.top{background:#071a3a;padding:18px 22px}.top a{color:#fff;text-decoration:none;font-size:22px;font-weight:800;letter-spacing:-.5px}.wrap{max-width:850px;margin:38px auto;padding:0 18px}.crumb{color:#52627c;font-size:14px;margin-bottom:18px}.crumb a{color:#155eef;text-decoration:none}.panel{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:clamp(22px,5vw,40px);box-shadow:0 12px 35px #1024480d}.eyebrow{color:#155eef;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.07em}h1{font-size:clamp(27px,5vw,40px);line-height:1.15;letter-spacing:-1px;margin:10px 0}.company{font-size:18px;font-weight:650;color:#33435f}.meta{display:flex;gap:9px;flex-wrap:wrap;margin:20px 0}.tag{background:#eef4ff;color:#244b91;border-radius:30px;padding:7px 12px;font-size:13px}.section{border-top:1px solid #e8edf4;margin-top:26px;padding-top:22px}.section h2{font-size:19px}.description{line-height:1.75;color:#394963;white-space:pre-wrap;overflow-wrap:anywhere}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}.btn{display:inline-block;background:#155eef;color:#fff;text-decoration:none;padding:13px 19px;border-radius:10px;font-weight:700}.back{color:#155eef;text-decoration:none;font-weight:650}.fine{font-size:13px;color:#65738b;margin-top:24px;line-height:1.6}
</style>
</head>
<body>
<header class="top"><a href="/">JobSyna</a></header>
<main class="wrap">
<div class="crumb"><a href="/">Home</a> / Job details</div>
<article class="panel">
<div class="eyebrow">${escapeHtml(job.category || "Job opportunity")} · ${escapeHtml(job.work_type || "Work arrangement not specified")}</div>
<h1>${escapeHtml(title)}</h1>
<div class="company">${escapeHtml(company)}</div>
<div class="meta"><span class="tag">${escapeHtml(location)}</span><span class="tag">Eligible: ${escapeHtml(job.eligible_countries || "See employer requirements")}</span></div>
<section class="section"><h2>About this opportunity</h2><div class="description">${escapeHtml(plainText(job.description || "Please review the employer's official listing for full job details and requirements."))}</div></section>
<div class="actions"><a class="btn" href="/#apply/${encodeURIComponent(job.id)}">View application options</a><a class="back" href="/">Browse more jobs</a></div>
<p class="fine">JobSyna helps job seekers discover opportunities. Always review the employer's official requirements and application details before applying.</p>
</article>
</main>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
