const COOKIE = "__Host-jobsyna_session";
function cookieToken(request) {
  return (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1) || "";
}
function b64url(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
async function digest(value) { return b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))); }
export async function createSession(env, userId, provider) {
  const raw = new Uint8Array(32); crypto.getRandomValues(raw);
  const token = b64url(raw), now = new Date(), expires = new Date(now.getTime() + 30*24*60*60*1000);
  await env.DB.prepare("INSERT INTO user_sessions (token_hash,user_id,created_at,expires_at) VALUES (?,?,?,?)").bind(await digest(token),userId,now.toISOString(),expires.toISOString()).run();
  await env.DB.prepare("INSERT INTO login_events (id,user_id,provider,logged_in_at) VALUES (?,?,?,?)").bind(crypto.randomUUID(),userId,provider,now.toISOString()).run();
  return COOKIE + "=" + token + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000";
}
export async function getSession(request, env) {
  if (!env.DB) return null;
  const token = cookieToken(request); if (!token) return null;
  const row = await env.DB.prepare("SELECT u.id,u.email,u.name,u.picture,u.provider,u.is_admin,u.last_seen_at FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? LIMIT 1").bind(await digest(decodeURIComponent(token)),new Date().toISOString()).first();
  if (!row) return null;
  const seen = row.last_seen_at ? Date.parse(row.last_seen_at) : 0;
  if (!seen || Date.now()-seen>5*60*1000) await env.DB.prepare("UPDATE users SET last_seen_at=? WHERE id=?").bind(new Date().toISOString(),row.id).run();
  return row;
}
export async function clearSession(request, env) {
  const token = cookieToken(request);
  if (token && env.DB) await env.DB.prepare("DELETE FROM user_sessions WHERE token_hash=?").bind(await digest(decodeURIComponent(token))).run();
  return COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}
export function userView(row) { return row ? {id:row.id,email:row.email,name:row.name,picture:row.picture||"",provider:row.provider,is_admin:!!row.is_admin} : null; }
export async function requireAdmin(request,env) {
  const user=await getSession(request,env);
  return user && user.is_admin ? user : null;
}
