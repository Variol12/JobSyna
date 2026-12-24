import { createSession, getSession, clearSession, userView } from "../../_utils/session.js";
async function verifyGoogleCredential(token, clientId) {
  const response = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(token));
  if (!response.ok) return null;
  const data = await response.json();
  if (data.aud !== clientId || (data.iss !== "https://accounts.google.com" && data.iss !== "accounts.google.com") || data.email_verified !== "true" || Number(data.exp) <= Date.now()/1000) return null;
  return {email:String(data.email||"").toLowerCase(),name:data.name||String(data.email||"").split("@")[0],picture:data.picture||""};
}
export async function onRequestPost({request,env}) {
  if(!env.GOOGLE_CLIENT_ID)return Response.json({error:"Google sign-in is not configured yet."},{status:503});
  if(!env.DB)return Response.json({error:"Account database is not configured."},{status:503});
  try {
    const {credential}=await request.json();
    if(typeof credential!=="string"||credential.length>10000)return Response.json({error:"Invalid Google credential."},{status:400});
    const profile=await verifyGoogleCredential(credential,env.GOOGLE_CLIENT_ID);
    if(!profile)return Response.json({error:"Google account verification failed."},{status:401});
    const now=new Date().toISOString(),id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO users (id,email,name,picture,provider,created_at,last_login_at,last_seen_at) VALUES (?,?,?,?,'google',?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name,picture=excluded.picture,last_login_at=excluded.last_login_at,last_seen_at=excluded.last_seen_at")
      .bind(id,profile.email,profile.name,profile.picture,now,now,now).run();
    // Grant owner access only after Google confirms this exact email is verified.
    if(profile.email==="smg81506@gmail.com") await env.DB.prepare("UPDATE users SET is_admin=1 WHERE lower(email)=lower(?)").bind(profile.email).run();
    const user=await env.DB.prepare("SELECT id,email,name,picture,provider,is_admin FROM users WHERE email=? LIMIT 1").bind(profile.email).first();
    const cookie=await createSession(env,user.id,"google");
    return Response.json({user:userView(user)},{headers:{"Set-Cookie":cookie,"Cache-Control":"no-store"}});
  } catch { return Response.json({error:"Unable to complete Google sign-in."},{status:400}); }
}
export async function onRequestGet({request,env}) {
  if(!env.GOOGLE_CLIENT_ID)return Response.json({user:null,configured:false},{headers:{"Cache-Control":"no-store"}});
  const user=await getSession(request,env);
  if(user && user.provider==="google" && String(user.email||"").toLowerCase()==="smg81506@gmail.com") { await env.DB.prepare("UPDATE users SET is_admin=1 WHERE id=?").bind(user.id).run(); user.is_admin=1; }
  return Response.json({user:userView(user),configured:true},{headers:{"Cache-Control":"no-store"}});
}
export async function onRequestDelete({request,env}) {
  const cookie=await clearSession(request,env);
  return new Response(null,{status:204,headers:{"Set-Cookie":cookie,"Cache-Control":"no-store"}});
}
