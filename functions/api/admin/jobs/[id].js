import { requireAdmin } from "../../../_utils/session.js";
export async function onRequestPatch({ request, env, params }) {
  if (!await requireAdmin(request,env)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  let body; try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const current = await env.DB.prepare("SELECT * FROM jobs WHERE id = ? LIMIT 1").bind(params.id).first();
  if (!current) return Response.json({ error: "Job not found." }, { status: 404 });
  const fields = ["title","company","category","work_type","location","eligible_countries","description","apply_url","source_url"];
  const next = Object.fromEntries(fields.map(key => [key, body[key] === undefined ? (current[key] || "") : String(body[key]).trim()]));
  if (!next.title || !next.company || !next.category || !next.work_type || !next.eligible_countries || !next.apply_url || !next.source_url) {
    return Response.json({ error: "Complete all required job fields." }, { status: 400 });
  }
  let apply, source;
  try { apply = new URL(next.apply_url); } catch { return Response.json({ error: "Application URL is invalid." }, { status: 400 }); }
  try { source = new URL(next.source_url); } catch { return Response.json({ error: "Official source URL is invalid." }, { status: 400 }); }
  if (apply.protocol !== "https:" || source.protocol !== "https:") return Response.json({ error: "Application and source links must use HTTPS." }, { status: 400 });
  const status = body.status === undefined ? current.status : body.status;
  if (!["published", "pending_review"].includes(status)) return Response.json({ error: "Status must be published or pending_review." }, { status: 400 });
  const checked = status === "published" ? (current.status === "published" ? current.last_checked : new Date().toISOString()) : null;
  await env.DB.prepare("UPDATE jobs SET title=?,company=?,category=?,work_type=?,location=?,eligible_countries=?,description=?,apply_url=?,source_url=?,status=?,last_checked=? WHERE id=?")
    .bind(next.title,next.company,next.category,next.work_type,next.location,next.eligible_countries,next.description,apply.href,source.href,status,checked,params.id).run();
  return Response.json({ ok: true, status });
}
export async function onRequestDelete({ request, env, params }) {
  if (!await requireAdmin(request,env)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  await env.DB.prepare("DELETE FROM jobs WHERE id = ?").bind(params.id).run();
  return Response.json({ ok: true });
}
