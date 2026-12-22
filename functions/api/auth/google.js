const COOKIE = "__Host-jobsyna_google";
async function verifyGoogleCredential(token, clientId) {
  const response = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(token));
  if (!response.ok) return null;
  const data = await response.json();
  if (data.aud !== clientId || (data.iss !== "https://accounts.google.com" && data.iss !== "accounts.google.com") || data.email_verified !== "true" || Number(data.exp) <= Date.now() / 1000) return null;
  return { sub: data.sub, email: data.email, name: data.name || data.email.split("@")[0], picture: data.picture || "", exp: Number(data.exp) };
}
function cookieValue(request) {
  return (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1) || "";
}
export async function onRequestPost({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID) return Response.json({ error: "Google sign-in is not configured yet." }, { status: 503 });
  try {
    const { credential } = await request.json();
    if (typeof credential !== "string" || credential.length > 10000) return Response.json({ error: "Invalid Google credential." }, { status: 400 });
    const user = await verifyGoogleCredential(credential, env.GOOGLE_CLIENT_ID);
    if (!user) return Response.json({ error: "Google account verification failed." }, { status: 401 });
    const maxAge = Math.max(0, Math.min(3600, user.exp - Math.floor(Date.now() / 1000)));
    return Response.json({ user: { email: user.email, name: user.name, picture: user.picture } }, { headers: { "Set-Cookie": COOKIE + "=" + encodeURIComponent(credential) + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + maxAge, "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Unable to complete Google sign-in." }, { status: 400 });
  }
}
export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID) return Response.json({ user: null, configured: false }, { headers: { "Cache-Control": "no-store" } });
  const token = cookieValue(request);
  if (!token) return Response.json({ user: null, configured: true }, { headers: { "Cache-Control": "no-store" } });
  const user = await verifyGoogleCredential(decodeURIComponent(token), env.GOOGLE_CLIENT_ID).catch(() => null);
  return Response.json({ user: user ? { email: user.email, name: user.name, picture: user.picture } : null, configured: true }, { headers: { "Cache-Control": "no-store" } });
}
export async function onRequestDelete() {
  return new Response(null, { status: 204, headers: { "Set-Cookie": COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0", "Cache-Control": "no-store" } });
}
