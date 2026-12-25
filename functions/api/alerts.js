const encoder = new TextEncoder();
const hex = bytes => [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("");
async function hash(value){return hex(await crypto.subtle.digest("SHA-256",encoder.encode(value)));}
function token(){const b=new Uint8Array(32);crypto.getRandomValues(b);return [...b].map(x=>x.toString(16).padStart(2,"0")).join("");}
function json(data,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store"}});}
function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=254;}
async function send(env,to,subject,html){
 if(!env.RESEND_API_KEY||!env.ALERT_FROM_EMAIL)return {ok:false,reason:"Email delivery is not configured yet. Add RESEND_API_KEY and ALERT_FROM_EMAIL in Cloudflare Pages environment variables."};
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:env.ALERT_FROM_EMAIL,to:[to],subject,html})});
 const data=await r.json().catch(()=>({}));
 return r.ok?{ok:true,id:data.id}:{ok:false,reason:data.message||"Email provider rejected the message."};
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export async function onRequestGet({request,env}){
 if(!env.DB)return json({connected:false,error:"Database is not configured."},503);
 const u=new URL(request.url),verify=u.searchParams.get("verify"),unsubscribe=u.searchParams.get("unsubscribe");
 if(verify){
  const row=await env.DB.prepare("SELECT id FROM job_alert_subscriptions WHERE verify_token_hash=?").bind(await hash(verify)).first();
  if(!row)return new Response("This confirmation link is invalid or has already been used.",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  await env.DB.prepare("UPDATE job_alert_subscriptions SET verified_at=?,verify_token_hash='',updated_at=? WHERE id=?").bind(new Date().toISOString(),new Date().toISOString(),row.id).run();
  return new Response("<!doctype html><meta name='viewport' content='width=device-width'><title>JobSyna alerts confirmed</title><main style='font:16px system-ui;max-width:560px;margin:12vh auto;padding:24px;color:#14213d'><h1>Email alerts activated</h1><p>Your JobSyna email alert is confirmed. We will email you when matching jobs are published.</p><a href='https://jobsyna.pages.dev/#alerts'>Return to JobSyna</a></main>",{headers:{"Content-Type":"text/html; charset=utf-8"}});
 }
 if(unsubscribe){
  const row=await env.DB.prepare("SELECT id FROM job_alert_subscriptions WHERE unsubscribe_token_hash=?").bind(await hash(unsubscribe)).first();
  if(!row)return new Response("This unsubscribe link is invalid.",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  await env.DB.prepare("DELETE FROM job_alert_subscriptions WHERE id=?").bind(row.id).run();
  return new Response("<!doctype html><meta name='viewport' content='width=device-width'><title>Unsubscribed</title><main style='font:16px system-ui;max-width:560px;margin:12vh auto;padding:24px;color:#14213d'><h1>You are unsubscribed</h1><p>You will no longer receive JobSyna job alerts.</p><a href='https://jobsyna.pages.dev/'>Return to JobSyna</a></main>",{headers:{"Content-Type":"text/html; charset=utf-8"}});
 }
 const total=await env.DB.prepare("SELECT COUNT(*) AS total FROM job_alert_subscriptions WHERE verified_at IS NOT NULL").first();
 return json({connected:true,verified_subscriptions:total?.total||0,email_ready:!!(env.RESEND_API_KEY&&env.ALERT_FROM_EMAIL)});
}
export async function onRequestPost({request,env}){
 if(!env.DB)return json({error:"Database is not configured."},503);
 let body;try{body=await request.json();}catch{return json({error:"Invalid request."},400);}
 const email=String(body.email||"").trim().toLowerCase(),country=String(body.country||"").trim().slice(0,100),keywords=String(body.keywords||"").trim().slice(0,180);
 if(!validEmail(email))return json({error:"Enter a valid email address."},400);
 if(!country)return json({error:"Choose the country where you want to find eligible jobs."},400);
 if(!env.RESEND_API_KEY||!env.ALERT_FROM_EMAIL)return json({error:"JobSyna's email delivery is not configured yet. Your alert has not been activated. The site owner must connect the email sender first."},503);
 const verify=token(),unsubscribe=token(),now=new Date().toISOString(),id=crypto.randomUUID();
 await env.DB.prepare("INSERT INTO job_alert_subscriptions (id,email,country,keywords,verify_token_hash,unsubscribe_token_hash,unsubscribe_token,verified_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,NULL,?,?) ON CONFLICT(email) DO UPDATE SET country=excluded.country,keywords=excluded.keywords,verify_token_hash=excluded.verify_token_hash,unsubscribe_token_hash=excluded.unsubscribe_token_hash,unsubscribe_token=excluded.unsubscribe_token,verified_at=NULL,updated_at=excluded.updated_at").bind(id,email,country,keywords,await hash(verify),await hash(unsubscribe),unsubscribe,now,now).run();
 const confirmUrl="https://jobsyna.pages.dev/api/alerts?verify="+verify;
 const result=await send(env,email,"Confirm your JobSyna job alert",`<div style="font:16px/1.6 Arial,sans-serif;color:#14213d;max-width:560px;margin:auto"><h2>Confirm your JobSyna alert</h2><p>You asked to receive job alerts for <b>${esc(country)}</b>.</p><p>Keywords: ${esc(keywords||"All job categories")}</p><p><a href="${confirmUrl}" style="display:inline-block;background:#2457d6;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none">Confirm my job alert</a></p><p>If you did not request this, ignore this email.</p></div>`);
 if(!result.ok)return json({error:result.reason,subscription_saved:true},503);
 return json({ok:true,message:"Confirmation email sent. Open it to activate your job alert."});
}
