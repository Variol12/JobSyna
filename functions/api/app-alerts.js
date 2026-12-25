import { getSession } from "../_utils/session.js";

function json(data,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store"}});}
async function ensureTables(db){
  await db.prepare("CREATE TABLE IF NOT EXISTS job_alert_preferences (user_id TEXT PRIMARY KEY, country TEXT NOT NULL, keywords TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS job_alert_reads (user_id TEXT NOT NULL, job_id TEXT NOT NULL, read_at TEXT NOT NULL, PRIMARY KEY(user_id,job_id))").run();
}
function matches(job,pref){
  const eligible=String(job.eligible_countries||"").toLowerCase();
  const country=String(pref.country||"").trim().toLowerCase();
  if(country && country!=="worldwide" && !eligible.includes("worldwide") && !eligible.split(",").some(x=>x.trim()===country))return false;
  const terms=String(pref.keywords||"").split(/[,;]+/).map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!terms.length)return true;
  const hay=[job.title,job.company,job.category,job.description].join(" ").toLowerCase();
  return terms.some(term=>hay.includes(term));
}
export async function onRequestGet({request,env}){
  if(!env.DB)return json({error:"Database is unavailable."},503);
  const user=await getSession(request,env);
  if(!user)return json({error:"Sign in to activate in-app job alerts.",signed_in:false},401);
  try{
    await ensureTables(env.DB);
    const pref=await env.DB.prepare("SELECT country,keywords,created_at,updated_at FROM job_alert_preferences WHERE user_id=?").bind(user.id).first();
    if(!pref)return json({signed_in:true,active:false,notifications:[],unread:0});
    const {results:jobs=[]}=await env.DB.prepare("SELECT id,title,company,category,location,eligible_countries,created_at FROM jobs WHERE status='published' AND created_at>=? ORDER BY created_at DESC LIMIT 250").bind(pref.created_at).all();
    const filtered=jobs.filter(j=>matches(j,pref)).slice(0,60);
    const {results:reads=[]}=await env.DB.prepare("SELECT job_id FROM job_alert_reads WHERE user_id=?").bind(user.id).all();
    const readSet=new Set(reads.map(x=>x.job_id));
    const notifications=filtered.map(j=>({...j,read:readSet.has(j.id)}));
    return json({signed_in:true,active:true,preference:pref,notifications,unread:notifications.filter(x=>!x.read).length});
  }catch(e){return json({error:"Could not load your in-app alerts."},500);}
}
export async function onRequestPost({request,env}){
  if(!env.DB)return json({error:"Database is unavailable."},503);
  const user=await getSession(request,env);
  if(!user)return json({error:"Sign in to activate in-app job alerts.",signed_in:false},401);
  let body;try{body=await request.json()}catch{return json({error:"Invalid request."},400);}
  try{
    await ensureTables(env.DB);
    if(body.action==="read"){
      const ids=Array.isArray(body.job_ids)?body.job_ids.map(String).filter(x=>x.length<=180).slice(0,100):[];
      const now=new Date().toISOString();
      for(const id of ids)await env.DB.prepare("INSERT OR IGNORE INTO job_alert_reads (user_id,job_id,read_at) VALUES (?,?,?)").bind(user.id,id,now).run();
      return json({ok:true});
    }
    const country=String(body.country||"").trim().slice(0,100);
    const keywords=String(body.keywords||"").trim().slice(0,180);
    if(!country)return json({error:"Choose a country for your job alerts."},400);
    const now=new Date().toISOString();
    await env.DB.prepare("INSERT INTO job_alert_preferences (user_id,country,keywords,created_at,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET country=excluded.country,keywords=excluded.keywords,created_at=excluded.created_at,updated_at=excluded.updated_at").bind(user.id,country,keywords,now,now).run();
    await env.DB.prepare("DELETE FROM job_alert_reads WHERE user_id=?").bind(user.id).run();
    return json({ok:true,message:"Your in-app job alerts are active. New matching jobs will appear here when you open JobSyna."});
  }catch(e){return json({error:"Could not save your in-app alert."},500);}
}
