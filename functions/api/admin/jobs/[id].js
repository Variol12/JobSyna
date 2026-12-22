function authorized(request, env) {
  return Boolean(env.ADMIN_TOKEN && request.headers.get("Authorization") === `Bearer ${env.ADMIN_TOKEN}`);
}
export async function onRequestPatch({ request, env, params }) {
  if (!authorized(request, env)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!["published", "pending_review"].includes(body.status)) {
    return Response.json({ error: "Status must be published or pending_review." }, { status: 400 });
  }
  const checked = body.status === "published" ? new Date().toISOString() : null;
  const result = await env.DB.prepare("UPDATE jobs SET status = ?, last_checked = ? WHERE id = ?")
    .bind(body.status, checked, params.id).run();
  if (!result.meta?.changes) return Response.json({ error: "Job not found." }, { status: 404 });
  return Response.json({ ok: true, status: body.status });
}
export async function onRequestDelete({ request, env, params }) {
  if (!authorized(request, env)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  await env.DB.prepare("DELETE FROM jobs WHERE id = ?").bind(params.id).run();
  return Response.json({ ok: true });
}