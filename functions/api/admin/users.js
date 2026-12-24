import { requireAdmin } from "../../_utils/session.js";
export async function onRequestGet({request,env}){
 if(!await requireAdmin(request,env))return Response.json({error:"Unauthorized"},{status:401});
 if(!env.DB)return Response.json({error:"Database is not configured."},{status:503});
 const now=new Date(),day=new Date(now.getTime()-86400000).toISOString(),week=new Date(now.getTime()-7*86400000).toISOString(),month=new Date(now.getTime()-30*86400000).toISOString(),active=new Date(now.getTime()-15*60000).toISOString();
 const [totals,users,logins,dailySignups]=await Promise.all([
  env.DB.prepare("SELECT COUNT(*) AS total_accounts, SUM(CASE WHEN created_at>=? THEN 1 ELSE 0 END) AS signups_today, SUM(CASE WHEN created_at>=? THEN 1 ELSE 0 END) AS signups_7d, SUM(CASE WHEN created_at>=? THEN 1 ELSE 0 END) AS signups_30d, SUM(CASE WHEN last_seen_at>=? THEN 1 ELSE 0 END) AS active_now, SUM(CASE WHEN last_seen_at>=? THEN 1 ELSE 0 END) AS active_24h, SUM(CASE WHEN last_seen_at>=? THEN 1 ELSE 0 END) AS active_7d FROM users").bind(day,week,month,active,day,week).first(),
  env.DB.prepare("SELECT id,name,email,provider,created_at,last_login_at,last_seen_at FROM users ORDER BY created_at DESC LIMIT 500").all(),
  env.DB.prepare("SELECT COUNT(*) AS total_logins, SUM(CASE WHEN logged_in_at>=? THEN 1 ELSE 0 END) AS logins_24h, SUM(CASE WHEN logged_in_at>=? THEN 1 ELSE 0 END) AS logins_7d FROM login_events").bind(day,week).first(),
  env.DB.prepare("SELECT substr(created_at,1,10) AS signup_date, COUNT(*) AS total FROM users WHERE created_at>=? GROUP BY substr(created_at,1,10) ORDER BY signup_date DESC").bind(month).all()
 ]);
 return Response.json({metrics:{...totals,...logins},users:users.results||[],daily_signups:dailySignups.results||[],updated_at:now.toISOString()},{headers:{"Cache-Control":"no-store"}});
}
