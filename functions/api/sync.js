const COMPANY_NAMES = { canonical:"Canonical", gitlab:"GitLab", automattic:"Automattic", zapier:"Zapier", webflow:"Webflow", "1password":"1Password", figma:"Figma", datadog:"Datadog", elastic:"Elastic", hashicorp:"HashiCorp", docker:"Docker", hubspot:"HubSpot", stripe:"Stripe", notion:"Notion", cloudflare:"Cloudflare", reddit:"Reddit", miro:"Miro", monday:"monday.com", airtable:"Airtable", plaid:"Plaid", ramp:"Ramp", coinbase:"Coinbase", okta:"Okta", mongodb:"MongoDB", netlify:"Netlify", circleci:"CircleCI", twilio:"Twilio", affirm:"Affirm", instacart:"Instacart", shopify:"Shopify", asana:"Asana", dropbox:"Dropbox", digitalocean:"DigitalOcean", grammarly:"Grammarly", rippling:"Rippling", github:"GitHub", atlassian:"Atlassian", squarespace:"Squarespace", gusto:"Gusto", brex:"Brex", deel:"Deel", discord:"Discord", duolingo:"Duolingo", lyft:"Lyft", samsara:"Samsara", snyk:"Snyk", toast:"Toast", wayfair:"Wayfair", whatnot:"Whatnot", supabase:"Supabase", vercel:"Vercel", posthog:"PostHog", linear:"Linear", retool:"Retool", clerk:"Clerk", sourcegraph:"Sourcegraph", mercury:"Mercury", perplexity:"Perplexity", anthropic:"Anthropic", togetherai:"Together AI", runpod:"RunPod", cursor:"Cursor", railway:"Railway", loom:"Loom", incidentio:"incident.io", airbyte:"Airbyte", replit:"Replit", render:"Render", resend:"Resend", sentry:"Sentry", modal:"Modal", openai:"OpenAI", hotjar:"Hotjar", remote:"Remote", safetywing:"SafetyWing", oysterhr:"Oyster", buffer:"Buffer", calendly:"Calendly", mural:"Mural", betterup:"BetterUp", coursera:"Coursera", udemy:"Udemy", canva:"Canva", pleo:"Pleo", personio:"Personio", typeform:"Typeform" };

const GREENHOUSE = [
  "canonical","gitlab","automattic","zapier","webflow","1password","figma","datadog","elastic","hashicorp",
  "docker","hubspot","stripe","notion","cloudflare","reddit","miro","monday","airtable","plaid","ramp",
  "coinbase","okta","mongodb","netlify","circleci","twilio","affirm","instacart","shopify","asana",
  "dropbox","digitalocean","grammarly","rippling","github","atlassian","squarespace","gusto","brex",
  "deel","discord","duolingo","lyft","reddit","samsara","snyk","toast","wayfair","whatnot"
];

const ASHBY = [
  "supabase","vercel","posthog","linear","retool","clerk","sourcegraph","mercury","perplexity","anthropic",
  "togetherai","runpod","cursor","railway","loom","incidentio","scale","ramp","deel","airbyte",
  "replit","webflow","render","resend","sentry","modal","pinterest","openai","figma","notion"
];

const LEVER = [
  "deel","hotjar","remote","safetywing","oysterhr","buffer","zapier","webflow","calendly","mural",
  "betterup","coursera","udemy","duolingo","canva","pleo","personio","typeform","weworkremotely","canonical"
];

const stripHtml = (s = "") => String(s).replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/\s+/g, " ").trim();
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
const categoryFor = (title = "") => {
  const t = title.toLowerCase();
  if (/support|customer|success|service|helpdesk/.test(t)) return "Customer Support";
  if (/sales|account executive|business development|partnership/.test(t)) return "Sales";
  if (/annotat|labeler|data quality|rater|evaluator|ai trainer/.test(t)) return "AI Training";
  if (/marketing|content|social|seo|communications/.test(t)) return "Marketing";
  if (/design|ux|ui|creative/.test(t)) return "Design";
  if (/finance|account|payroll|billing|tax/.test(t)) return "Finance";
  if (/people|human resources|recruit|talent/.test(t)) return "Human Resources";
  if (/operations|coordinator|administrator|admin/.test(t)) return "Operations";
  if (/product manager|product lead/.test(t)) return "Product";
  if (/engineer|developer|software|security|devops|data scientist|analyst|technical/.test(t)) return "Technology";
  return "Other";
};
const getEligibility = (location = "", description = "") => {
  const loc = String(location || "").trim();
  const head = stripHtml(description).slice(0, 3200);
  const combined = (loc + " " + head).toLowerCase();
  if (!/remote|distributed|work from home|home-based|home based/.test(combined)) return null;
  const restrictions = /(must be based in|only candidates (?:based|located|residing) in|residents of|applicants must reside in|currently hiring in|eligible to work in)/i;
  const restrictionMatch = head.match(restrictions);
  const globalInLocation = /(worldwide|anywhere|global|all countries|remote[- ]first)/i.test(loc);
  const globalInOpening = /(work from anywhere in the world|anywhere in the world|open to applicants worldwide|worldwide applicants|remote worldwide|location:\s*anywhere|based anywhere|anywhere globally)/i.test(head.slice(0, 1400));
  if ((globalInLocation || globalInOpening) && !restrictionMatch) return { eligible: "Worldwide", location: loc || "Remote — Worldwide" };
  const region = loc.match(/\b(EMEA|APAC|LATAM|Latin America|Europe|European Union|North America|Asia[- ]Pacific|Africa|Middle East|Americas|US and Canada|United States and Canada)\b/i);
  if (region) return { eligible: region[0], location: loc || "Remote — " + region[0] };
  const countryNames = ["United States","USA","US","Canada","United Kingdom","UK","Ireland","Germany","France","Spain","Portugal","Netherlands","Belgium","Switzerland","Poland","Italy","Sweden","Norway","Denmark","Finland","India","Philippines","Brazil","Mexico","Argentina","Colombia","Australia","New Zealand","South Africa","Nigeria","Kenya","Egypt","Singapore","Japan","South Korea","Israel","United Arab Emirates"];
  const found = countryNames.filter(c => new RegExp("\\b" + c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(loc));
  if (found.length) return { eligible: [...new Set(found)].join(", "), location: loc };
  if (restrictionMatch) {
    const after = head.slice(Math.max(0, restrictionMatch.index - 80), restrictionMatch.index + 240);
    const countries = countryNames.filter(c => new RegExp("\\b" + c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(after));
    if (countries.length) return { eligible: [...new Set(countries)].join(", "), location: loc || "Remote — " + countries.join(", ") };
  }
  return null;
};

async function fetchJson(url) {
  try {
    const r = await fetch(url, { headers: { "Accept": "application/json", "User-Agent": "JobSyna-JobIndexer/1.0" } });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}
async function greenhouse(board) {
  const data = await fetchJson("https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs?content=true");
  return (data?.jobs || []).map(j => ({
    id: "gh-" + board + "-" + j.id, title: j.title, company: COMPANY_NAMES[board] || j.company_name || board,
    location: j.location?.name || "", description: j.content || "",
    apply: j.absolute_url, source: j.absolute_url, remoteHint: /remote/i.test(j.location?.name || "")
  }));
}
async function ashby(board) {
  const data = await fetchJson("https://api.ashbyhq.com/posting-api/job-board/" + board);
  return (data?.jobs || []).map(j => ({
    id: "ashby-" + board + "-" + (j.id || slug(j.title)), title: j.title, company: COMPANY_NAMES[board] || board,
    location: j.location || "", description: j.descriptionHtml || j.descriptionPlain || "",
    apply: j.applyUrl || j.jobUrl, source: j.jobUrl || j.applyUrl, remoteHint: Boolean(j.isRemote) || /remote/i.test(j.location || "")
  }));
}
async function lever(board) {
  const data = await fetchJson("https://api.lever.co/v0/postings/" + board + "?mode=json");
  return (Array.isArray(data) ? data : []).map(j => ({
    id: "lever-" + board + "-" + (j.id || slug(j.text)), title: j.text, company: COMPANY_NAMES[board] || board,
    location: j.categories?.location || "", description: j.descriptionPlain || j.description || "",
    apply: j.applyUrl || j.hostedUrl, source: j.hostedUrl || j.applyUrl,
    remoteHint: /remote/i.test(j.categories?.location || "") || /remote/i.test(j.workplaceType || "")
  }));
}



async function runGroup(items, fn, size = 5) {
  const out = [];
  for (let i = 0; i < items.length; i += size) {
    const batch = await Promise.all(items.slice(i, i + size).map(x => fn(x)));
    for (const arr of batch) out.push(...arr);
  }
  return out;
}
export async function onRequestGet({ request, env }) {
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS job_sync_runs (id INTEGER PRIMARY KEY, last_run TEXT, last_added INTEGER DEFAULT 0)").run();
    const boards = [
      ...GREENHOUSE.map(board => ({ type: "greenhouse", board })),
      ...ASHBY.map(board => ({ type: "ashby", board })),
      ...LEVER.map(board => ({ type: "lever", board }))
    ];
    const url = new URL(request.url);
    const batchNo = Math.max(0, Math.min(2, Number.parseInt(url.searchParams.get("batch") || "0", 10) || 0));
    const batchSize = 35;
    const selected = boards.slice(batchNo * batchSize, (batchNo + 1) * batchSize);
    if (!selected.length) return Response.json({ ok: true, complete: true, message: "All ATS source batches have been checked." });
    const state = await env.DB.prepare("SELECT last_run FROM job_sync_runs WHERE id = ?").bind(batchNo + 1).first();
    if (state?.last_run && Date.now() - Date.parse(state.last_run) < 60 * 60 * 1000) {
      const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM jobs WHERE status='published'").first();
      return Response.json({ ok: true, skipped: true, batch: batchNo + 1, reason: "This source batch was already checked in the last hour.", published: count?.total || 0, last_run: state.last_run });
    }
    const results = await runGroup(selected, item => item.type === "greenhouse" ? greenhouse(item.board) : item.type === "ashby" ? ashby(item.board) : lever(item.board));
    const prepared = [];
    const seen = new Set();
    for (const j of results) {
      if (!j.title || !j.company || !j.apply || !j.source || !/^https:\/\//i.test(j.apply) || !/^https:\/\//i.test(j.source)) continue;
      if (!j.remoteHint && !/remote|distributed|work from home|home-based|home based/i.test(j.location + " " + stripHtml(j.description).slice(0, 1200))) continue;
      const scope = getEligibility(j.location, j.description);
      if (!scope) continue;
      const apply = j.apply.split("?")[0];
      if (seen.has(apply)) continue;
      seen.add(apply);
      prepared.push({ id: slug(j.id) || slug(j.company + "-" + j.title), title: j.title.trim(), company: String(j.company).trim(), category: categoryFor(j.title), location: scope.location, eligible: scope.eligible, description: stripHtml(j.description).slice(0, 12000), apply, source: j.source });
    }
    let added = 0;
    for (let i = 0; i < prepared.length; i += 40) {
      const batch = prepared.slice(i, i + 40);
      const statements = batch.map(j => env.DB.prepare("INSERT OR IGNORE INTO jobs (id,title,company,category,work_type,location,eligible_countries,description,apply_url,source_url,status,last_checked,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,'published',?,?)")
        .bind(j.id,j.title,j.company,j.category,"Remote",j.location,j.eligible,j.description,j.apply,j.source,new Date().toISOString(),new Date().toISOString()));
      const inserted = await env.DB.batch(statements);
      added += inserted.reduce((n, r) => n + (r.meta?.changes || 0), 0);
    }
    const now = new Date().toISOString();
    await env.DB.prepare("INSERT INTO job_sync_runs (id,last_run,last_added) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET last_run=excluded.last_run,last_added=excluded.last_added").bind(batchNo + 1,now,added).run();
    const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM jobs WHERE status='published'").first();
    return Response.json({ ok: true, batch: batchNo + 1, batches: Math.ceil(boards.length / batchSize), boards_checked: selected.length, listings_checked: results.length, eligible_remote_found: prepared.length, added, published: count?.total || 0, target: 1000, remaining: Math.max(0,1000-(count?.total||0)) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: "Sync failed.", detail: String(e?.message || e) }, { status: 500 });
  }
}
