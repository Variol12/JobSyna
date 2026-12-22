export async function onRequestGet({ env }) {
  let database = false;
  try {
    if (env.DB) {
      await env.DB.prepare("SELECT 1").first();
      database = true;
    }
  } catch {}
  const adminConfigured = Boolean(env.ADMIN_TOKEN);
  const ok = database && adminConfigured;
  return Response.json(
    { ok, database: database ? "connected" : "unavailable", admin: adminConfigured ? "configured" : "not_configured", checked_at: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
