function authorized(request, env) {
  const token = request.headers.get("Authorization") || "";
  return Boolean(env.ADMIN_TOKEN && token === `Bearer ${env.ADMIN_TOKEN}`);
}
export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  const { results } = await env.DB.prepare("SELECT id,title,company,category,work_type,location,eligible_countries,description,apply_url,source_url,status,last_checked,created_at FROM jobs ORDER BY created_at DESC").all();
  return Response.json({ jobs: results || [] });
}
export async function onRequestPost({ request, env }) {
  if (!authorized(request, env)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const required = ["title","company","category","work_type","eligible_countries","apply_url","source_url"];
  if (required.some(k => !String(body[k] || "").trim())) return Response.json({ error: "Complete all required fields." }, { status: 400 });
  let apply;
  try { apply = new URL(body.apply_url); } catch { return Response.json({ error: "Application URL is invalid." }, { status: 400 }); }
  if (apply.protocol !== "https:") return Response.json({ error: "Application links must use HTTPS." }, { status: 400 });
  let source;
  try { source = new URL(body.source_url); } catch { return Response.json({ error: "Official source URL is invalid." }, { status: 400 }); }
  if (source.protocol !== "https:") return Response.json({ error: "Source links must use HTTPS." }, { status: 400 });
  const duplicate = await env.DB.prepare("SELECT id FROM jobs WHERE apply_url = ? LIMIT 1").bind(apply.href).first();
  if (duplicate) return Response.json({ error: "This application link is already listed." }, { status: 409 });
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO jobs (id,title,company,category,work_type,location,eligible_countries,description,apply_url,source_url,status,last_checked,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,'pending_review',NULL,?)")
    .bind(id,body.title.trim(),body.company.trim(),body.category,body.work_type,body.location || "",body.eligible_countries.trim(),body.description || "",apply.href,source.href,new Date().toISOString()).run();
  return Response.json({ ok: true, id }, { status: 201 });
}