import { createSession, getSession, clearSession, userView } from "../../_utils/session.js";
function json(data,status=200,headers={}) { return Response.json(data,{status,headers:{"Cache-Control":"no-store",...headers}}); }
function b64(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))); }
async function hashPassword(password,salt) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations:150000,hash:"SHA-256"},key,256);
  return b64(bits);
}
export async function onRequestGet({request,env}) {
  const user=await getSession(request,env);
  return json({user:userView(user)});
}
export async function onRequestPost({request,env}) {
  if(!env.DB) return json({error:"Account database is not configured."},503);
  let body; try{body=await request.json()}catch{return json({error:"Invalid request."},400)}
  const action=body.action, email=String(body.email||"").trim().toLowerCase(), password=String(body.password||"");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254) return json({error:"Enter a valid email address."},400);
  if(password.length<10||password.length>128) return json({error:"Password must be between 10 and 128 characters."},400);
  const now=new Date().toISOString();
  if(action==="register"){
    const name=String(body.name||"").trim().slice(0,80);
    if(name.length<2) return json({error:"Enter your name."},400);
    const existing=await env.DB.prepare("SELECT id FROM users WHERE email=? LIMIT 1").bind(email).first();
    if(existing) return json({error:"An account with this email already exists. Please sign in."},409);
    const id=crypto.randomUUID(),salt=b64(crypto.getRandomValues(new Uint8Array(16))),passwordHash=await hashPassword(password,salt);
    await env.DB.prepare("INSERT INTO users (id,email,name,provider,password_hash,password_salt,created_at,last_login_at,last_seen_at) VALUES (?,?,?,'email',?,?,?, ?,?)").bind(id,email,name,passwordHash,salt,now,now,now).run();
    const cookie=await createSession(env,id,"email");
    const user=await env.DB.prepare("SELECT id,email,name,picture,provider,is_admin FROM users WHERE id=?").bind(id).first();
    return json({user:userView(user)},201,{"Set-Cookie":cookie});
  }
  if(action==="login"){
    const row=await env.DB.prepare("SELECT id,email,name,picture,provider,is_admin,password_hash,password_salt FROM users WHERE email=? LIMIT 1").bind(email).first();
    if(!row||!row.password_hash||!row.password_salt) return json({error:"Email or password is incorrect."},401);
    const candidate=await hashPassword(password,row.password_salt);
    if(candidate!==row.password_hash) return json({error:"Email or password is incorrect."},401);
    await env.DB.prepare("UPDATE users SET last_login_at=?,last_seen_at=? WHERE id=?").bind(now,now,row.id).run();
    const cookie=await createSession(env,row.id,"email");
    return json({user:userView(row)},200,{"Set-Cookie":cookie});
  }
  return json({error:"Unknown account action."},400);
}
export async function onRequestDelete({request,env}) {
  const cookie=await clearSession(request,env);
  return new Response(null,{status:204,headers:{"Set-Cookie":cookie,"Cache-Control":"no-store"}});
}
