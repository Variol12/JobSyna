function esc(value = "") { return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function plain(value = "") { return String(value).replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/\s+/g," ").trim(); }
function rebuilt(html, response) {
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("ETag");
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=60, s-maxage=60");
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}
export async function onRequest({ env, next }) {
  const response = await next();
  if (!response.ok || !env.DB) return response;
  try {
    const { results = [] } = await env.DB.prepare("SELECT id,title,company,category,work_type,location,description FROM jobs WHERE status='published' ORDER BY created_at DESC LIMIT 10").all();
    if (!results.length) return response;
    const cards = results.map(job => {
      const summary = plain(job.description || "").slice(0, 190);
      const href = "/jobs/" + encodeURIComponent(job.id);
      return '<article class="jobcard"><div class="companymark" aria-hidden="true">' + esc((job.company || "?").slice(0,1).toUpperCase()) + '</div><div class="jobinfo"><h3><a href="' + esc(href) + '">' + esc(job.title) + '</a></h3><div class="company">' + esc(job.company) + ' · ' + esc(job.location || "Location not specified") + '</div><p class="job-summary">' + esc(summary || "Review the employer listing for full details.") + '</p><div class="tags"><span class="tag">' + esc(job.category || "Other") + '</span><span class="tag">' + esc(job.work_type || "Not specified") + '</span></div></div><div class="jobactions"><a class="apply" href="' + esc(href) + '">View job ↗</a></div></article>';
    }).join("");
    const html = await response.text();
    const placeholder = '<div class="joblist" id="jobList"><div class="empty"><div class="emptyicon">⌕</div><h3>Verified opportunities are coming</h3><p>There are no published vacancies yet. JobSyna only displays jobs after checking the employer source, application link, and country eligibility.</p></div></div>';
    if (!html.includes(placeholder)) return rebuilt(html, response);
    const replacement = '<div class="joblist" id="jobList">' + cards + '</div>';
    return rebuilt(html.replace(placeholder, replacement), response);
  } catch {
    return response;
  }
}
