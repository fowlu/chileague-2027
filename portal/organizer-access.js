export async function organizerRole(env,email){
 const normalized=String(email||'').trim().toLowerCase();
 const owner=!!normalized&&normalized===String(env.ADMIN_EMAIL||'').trim().toLowerCase();
 if(owner)return {owner:true,admin:true,universal:true,news:true};
 if(!normalized||!env.DB)return {owner:false,admin:false};
 const row=await env.DB.prepare('SELECT email FROM organizer_access WHERE email=?').bind(normalized).first();
 const grants=await env.DB.prepare('SELECT branch_id FROM event_branch_operators WHERE email=?').bind(normalized).all();
 const scopes=new Set(grants.results.map(r=>r.branch_id));
 return {owner:false,admin:!!row||scopes.has('*')||scopes.has('research'),universal:scopes.has('*'),news:scopes.has('*')||scopes.has('announcements')};
}
export async function organizerAccessApi(request,env,actor,email){
 const role=await organizerRole(env,email);
 const respond=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store'}});
 if(!role.owner)return respond({error:'Only the site owner may manage organizer access.'},403);
 if(request.method==='GET')return respond({owner:email,organizers:(await env.DB.prepare('SELECT email,created FROM organizer_access ORDER BY created DESC').all()).results});
 if(request.method!=='POST')return respond({error:'Method not allowed.'},405);
 let body;try{body=await request.json()}catch{return respond({error:'Provide a valid organizer request.'},400)}
 const target=String(body?.email||'').trim().toLowerCase();
 if(target.length>254||!/^([^\s@]+)@([^\s@]+)\.([^\s@]+)$/.test(target))return respond({error:'Enter a valid email address.'},400);
 if(target===String(env.ADMIN_EMAIL||'').trim().toLowerCase())return respond({error:'The owner account is permanent and cannot be changed here.'},400);
 if(!['grant','revoke'].includes(body.action))return respond({error:'Choose Grant or Revoke.'},400);
 const now=new Date().toISOString();
 if(body.action==='grant')await env.DB.prepare('INSERT INTO organizer_access(email,granted_by,created) VALUES(?,?,?) ON CONFLICT(email) DO NOTHING').bind(target,actor,now).run();
 else await env.DB.prepare('DELETE FROM organizer_access WHERE email=?').bind(target).run();
 await env.DB.prepare('INSERT INTO audit(id,actor,entry,action,created) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),actor,'ORGANIZER-ACCESS',body.action+' organizer: '+target,now).run();
 return respond({ok:true});
}
