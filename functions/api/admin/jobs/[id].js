function authorized(request, env) {
  return Boolean(env.ADMIN_TOKEN && request.headers.get("Authorization") === `Bearer ${env.ADMIN_TOKEN}`);
}
export async function onRequestDelete({ request, env, params }) {
  if (!authorized(request, env)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await env.DB.prepare("DELETE FROM jobs WHERE id = ?").bind(params.id).run();
  return Response.json({ ok: true });
}