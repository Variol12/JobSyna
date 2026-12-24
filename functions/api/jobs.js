export async function onRequestGet({ env }) {
  if (!env.DB) return Response.json({ error: "Database is not configured." }, { status: 503 });
  const { results } = await env.DB.prepare("SELECT id,title,company,category,work_type,location,eligible_countries,substr(description,1,2400) AS description,apply_url,source_url,last_checked FROM jobs WHERE status = 'published' ORDER BY created_at DESC").all();
  return Response.json({ jobs: results || [] }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } });
}