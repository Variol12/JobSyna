const CLIENT_ID = "824920536926-3u1a9ghev1kjm79lr3l3qo2co9vllv0c.apps.googleusercontent.com";
const COOKIE = "__Host-jobsyna_session";
const enc = new TextEncoder();
function b64url(bytes) { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/=/g,"").replace(/\\+/g,"-").replace(/\\//g,"_"); }
function fromB64url(s) { s=s.replace(/-/g,"+").replace(/_/g,"/"); return Uint8Array.from(atob(s),c=>c.charCodeAt(0)); }
async function sign(value, secret) {
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(value))));
}
async function verifySession(request, secret) {
  const raw=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
  if(!raw)return null;
  const parts=raw.split("."); if(parts.length!==2)return null;
  if(await sign(parts[0],secret)!==parts[1])return null;
  try { const p=JSON.parse(new TextDecoder().decode(fromB64url(parts[0]))); return p.exp>Date.now()/1000?p:null; } catch { return null; }
}
export async function onRequestPost({request,env}) {
  if(!env.GOOGLE_CLIENT_ID || !env.SESSION_SECRET) return Response.json({error:"Google sign-in is not configured yet."},{status:503});
  try {
    const {credential}=await request.json();
    if(typeof credential!=="string" || credential.length>10000) return Response.json({error:"Invalid Google credential."},{status:400});
    const check=await fetch("https://oauth2.googleapis.com/tokeninfo?id_token="+encodeURIComponent(credential));
    if(!check.ok) return Response.json({error:"Google could not verify this sign-in."},{status:401});
    const g=await check.json();
    if(g.aud!==env.GOOGLE_CLIENT_ID || g.iss!=="https://accounts.google.com" && g.iss!=="accounts.google.com" || g.email_verified!=="true" || Number(g.exp)<=Date.now()/1000) return Response.json({error:"Google account verification failed."},{status:401});
    const user={sub:g.sub,email:g.email,name:g.name||g.email.split("@")[0],picture:g.picture||"",exp:Math.floor(Date.now()/1000)+604800};
    const payload=b64url(enc.encode(JSON.stringify(user)));
    const token=payload+"."+await sign(payload,env.SESSION_SECRET);
    return Response.json({user:{email:user.email,name:user.name,picture:user.picture}},{headers:{"Set-Cookie":COOKIE+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800","Cache-Control":"no-store"}});
  } catch { return Response.json({error:"Unable to complete Google sign-in."},{status:400}); }
}
export async function onRequestGet({request,env}) {
  if(!env.SESSION_SECRET)return Response.json({user:null},{headers:{"Cache-Control":"no-store"}});
  const user=await verifySession(request,env.SESSION_SECRET);
  return Response.json({user:user?{email:user.email,name:user.name,picture:user.picture}:null},{headers:{"Cache-Control":"no-store"}});
}
export async function onRequestDelete() {
  return new Response(null,{status:204,headers:{"Set-Cookie":COOKIE+"=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0","Cache-Control":"no-store"}});
}
