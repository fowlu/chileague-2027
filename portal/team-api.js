import {teamText,teamRosterLimits,createTeamDraw,recordTeamMatch} from './team-policy.js';
import {putRegistrationPhoto,cleanRegistrationPhoto} from './registration-photo.js';
import {organizerRole} from './organizer-access.js';
import {eventDefaults} from './event-content.js';
import {eventRecord} from './event-api.js';
import {applicationTotal} from './branch-applications.js';

function teamResponse(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Cookie'}});}
function teamError(message,status=400){throw Object.assign(Error(message),{status});}
async function teamBody(request){const text=await request.text();if(text.length>24000)teamError('This update is too large.',413);try{return JSON.parse(text);}catch{teamError('Send valid form details.');}}
async function teamAccess(env,branch,email){const role=await organizerRole(env,email);return role.owner||role.universal||(branch==='research'?role.admin:!!await env.DB.prepare('SELECT 1 FROM event_branch_operators WHERE branch_id=? AND email=?').bind(branch,email).first());}
async function teamProfile(env,uid){return env.DB.prepare('SELECT * FROM member_profiles WHERE user_id=?').bind(uid).first();}
async function teamRoster(env,id){return (await env.DB.prepare('SELECT p.id,p.user_id,p.display_name,p.school,p.grade,p.bio,p.skills,p.avatar_key,p.public_profile FROM team_members m JOIN member_profiles p ON p.user_id=m.user_id WHERE m.team_id=? ORDER BY m.created,p.id').bind(id).all()).results;}
async function ownTeam(env,id,uid){const t=await env.DB.prepare('SELECT * FROM member_teams WHERE id=?').bind(id).first();if(!t||t.leader_id!==uid)teamError('Only this team’s leader can perform this action.',403);return t;}
async function joinTeam(env,t,uid){
 if(await env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(t.id,uid).first())return;
 const legacy=t.branch_id==='research'?await env.DB.prepare("SELECT 1 FROM entries WHERE owner=? AND status<>'draft'").bind(uid).first():await env.DB.prepare('SELECT 1 FROM event_applications WHERE branch_id=? AND applicant_id=?').bind(t.branch_id,uid).first();
 if(legacy)teamError('You already submitted an application in this branch. Contact the coordinator to link or correct that entry.',409);
 const max=teamRosterLimits(t.branch_id)[1];
 try{const inserted=await env.DB.prepare(`INSERT INTO team_members(team_id,user_id,branch_id,created)
 SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM team_entries WHERE team_id=?)
 AND (SELECT COUNT(*) FROM team_members WHERE team_id=?)<?
 AND NOT EXISTS(SELECT 1 FROM entries WHERE ?='research' AND owner=? AND status<>'draft')
 AND NOT EXISTS(SELECT 1 FROM event_applications WHERE branch_id=? AND applicant_id=?)
 ON CONFLICT(branch_id,user_id) DO NOTHING`).bind(t.id,uid,t.branch_id,new Date().toISOString(),t.id,t.id,max,t.branch_id,uid,t.branch_id,uid).run();
 if(!inserted.meta.changes)teamError('The roster is locked or full, or you already belong to a team in this branch.',409);
 }catch(error){if(error.status)throw error;teamError('The roster changed. Refresh the team before retrying.',409);}
}
function safeTeam(t){return {id:t.id,branch:t.branch_id,name:t.name,about:t.about,visibility:t.visibility,seeking:!!t.seeking,revision:t.revision};}
function safeTeamMember(p,privateView,t){
 const show=privateView||!!p.public_profile;
 return {id:show?p.id:null,name:show?p.display_name:'Private member',school:show?p.school:'',bio:show?p.bio:'',skills:show?p.skills:'',grade:privateView?p.grade:'',leader:p.user_id===t.leader_id,
  avatar:show&&p.avatar_key?'/api/community/avatar?'+new URLSearchParams({id:p.id,team:t.id}):null};
}
async function teamEntryView(env,t,privateView){
 const entry=await env.DB.prepare('SELECT * FROM team_entries WHERE team_id=?').bind(t.id).first();
 if(!entry)return null;
 return {id:privateView?entry.id:null,division:entry.division,status:entry.status,source:entry.source,created:entry.created,...privateView?{reference:entry.external_reference}: {}};
}
export async function researchTeamForLeader(env,uid){
 const t=await env.DB.prepare("SELECT * FROM member_teams WHERE branch_id='research' AND leader_id=?").bind(uid).first();
 if(!t)return null;
 const members=await teamRoster(env,t.id);
 return {id:t.id,name:t.name,revision:t.revision,members:members.map(p=>({name:p.display_name,school:p.school,grade:p.grade}))};
}
export async function validateLinkedResearchTeam(env,uid,data){
 const team=await researchTeamForLeader(env,uid);
 if(!team){if(await env.DB.prepare("SELECT 1 FROM team_members WHERE branch_id='research' AND user_id=?").bind(uid).first())teamError('Your Research team leader must submit the team entry.',403);return null;}
 const photos=await teamRoster(env,team.id);if(photos.some(p=>!p.avatar_key))teamError('Every confirmed Research teammate must add a profile photo before registration.');
 const a=team.members.map(m=>[m.name,m.school,m.grade].join('|')).sort();
 const b=data.members.map(m=>[m.name,m.school,m.grade].join('|')).sort();
 if(JSON.stringify(a)!==JSON.stringify(b))teamError('The research roster must match your confirmed member accounts. Update the team profiles or roster before submitting.');
 return team;
}
export async function syncResearchTeam(env,uid,entry){
 const t=await researchTeamForLeader(env,uid);if(!t)return;
 const roster=await teamRoster(env,t.id),now=new Date().toISOString();
 await env.DB.prepare(`INSERT INTO team_entries(id,team_id,branch_id,division,status,source,roster,legacy_entry,created,updated)
 VALUES(?,?,'research',?,'submitted','research',?,?,?,?) ON CONFLICT(team_id) DO UPDATE SET legacy_entry=excluded.legacy_entry,roster=excluded.roster,updated=excluded.updated`)
 .bind('TM27-'+crypto.randomUUID().slice(0,12).toUpperCase(),t.id,entry.data.division||'Research',JSON.stringify(roster.map(p=>({id:p.id,name:p.display_name,school:p.school,grade:p.grade}))),entry.id,now,now).run();
}

export async function handleCommunity(request,env,uid='',email=''){
 try{
 const url=new URL(request.url),route=url.pathname,now=new Date().toISOString();
 const requireUser=()=>{if(!uid||!email)teamError('Sign in with Google to continue.',401);};
 if(route==='/api/community/teams'&&request.method==='GET'){
  const q=(url.searchParams.get('q')||'').trim().slice(0,100),branch=url.searchParams.get('branch')||'';
  const offset=Math.max(0,Math.min(10000,Number(url.searchParams.get('offset'))||0));
  const {results}=await env.DB.prepare(`SELECT t.*, (SELECT COUNT(*) FROM team_members m WHERE m.team_id=t.id) AS members
   FROM member_teams t WHERE visibility='public' AND (?='' OR branch_id=?) AND instr(lower(name||' '||about),lower(?))>0
   ORDER BY seeking DESC,created DESC LIMIT 25 OFFSET ?`).bind(branch,branch,q,offset).all();
  return teamResponse({teams:results.map(t=>({...safeTeam(t),members:t.members})),next:results.length===25?offset+25:null});
 }
 if(route==='/api/community/team'&&request.method==='GET'){
  const t=await env.DB.prepare('SELECT * FROM member_teams WHERE id=?').bind(url.searchParams.get('id')||'').first();
  if(!t)teamError('Team page unavailable.',404);
  const member=uid&&await env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(t.id,uid).first();
  const staff=email&&await teamAccess(env,t.branch_id,email),privateView=!!(member||staff);
  if(t.visibility!=='public'&&!privateView)teamError('This team is private. Sign in with a team account or use an invitation.',404);
  const leader=uid===t.leader_id,roster=await teamRoster(env,t.id);
  const requests=leader?(await env.DB.prepare('SELECT p.id,p.display_name,p.school FROM team_join_requests r JOIN member_profiles p ON p.user_id=r.user_id WHERE r.team_id=? ORDER BY r.created').bind(t.id).all()).results:[];
  return teamResponse({team:safeTeam(t),leader,member:!!member,staff:!!staff,roster:roster.map(p=>safeTeamMember(p,privateView,t)),entry:await teamEntryView(env,t,privateView),requests,
   ...leader?{invite:t.invite_key}:{}});
 }
 if(route==='/api/community/avatar'&&request.method==='GET'){
  const p=await env.DB.prepare('SELECT * FROM member_profiles WHERE id=?').bind(url.searchParams.get('id')||'').first();
  const t=await env.DB.prepare('SELECT * FROM member_teams WHERE id=?').bind(url.searchParams.get('team')||'').first();
  let visible=p&&uid===p.user_id;
  if(p&&t){const belongs=await env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(t.id,p.user_id).first();
   const member=uid&&await env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(t.id,uid).first();
   visible||=!!belongs&&((t.visibility==='public'&&p.public_profile)||member||(email&&await teamAccess(env,t.branch_id,email)));}
  if(!visible||!p?.avatar_key)teamError('Photo unavailable.',404);
  const object=await env.BUCKET.get(p.avatar_key);if(!object)teamError('Photo unavailable.',404);
  return new Response(object.body,{headers:{'Content-Type':p.avatar_key.endsWith('.png')?'image/png':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }
 if(route==='/api/community/draws'&&request.method==='GET')return await publicTeamDraws(request,env,email);
 requireUser();
 if(route==='/api/community/limits'){
  if(!(await organizerRole(env,email)).owner)teamError('Only the site owner may set application limits.',403);
  const branch=url.searchParams.get('branch')||'';if(!eventDefaults.branches.some(b=>b.id===branch))teamError('Choose a competition.');
  if(request.method==='GET'){const limit=await env.DB.prepare('SELECT maximum FROM event_application_limits WHERE branch_id=?').bind(branch).first();return teamResponse({maximum:limit?.maximum||null,total:await applicationTotal(env,branch)});}
  if(request.method==='PUT'){const b=await teamBody(request);if(b.maximum!==null&&(!Number.isInteger(b.maximum)||b.maximum<1||b.maximum>50000))teamError('Use a whole-number cap of 1–50,000, or leave it empty for no cap.');
   if(b.maximum===null)await env.DB.prepare('DELETE FROM event_application_limits WHERE branch_id=?').bind(branch).run();
   else await env.DB.prepare('INSERT INTO event_application_limits(branch_id,maximum) VALUES(?,?) ON CONFLICT(branch_id) DO UPDATE SET maximum=excluded.maximum').bind(branch,b.maximum).run();return teamResponse({ok:true});}
  teamError('Method not allowed.',405);
 }
 if(route==='/api/community/me'&&request.method==='GET'){
  const p=await teamProfile(env,uid),role=await organizerRole(env,email);
  const {results}=await env.DB.prepare('SELECT t.* FROM member_teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? ORDER BY t.created DESC').bind(uid).all();
  return teamResponse({email,owner:role.owner,profile:p?{id:p.id,name:p.display_name,school:p.school,grade:p.grade,bio:p.bio,skills:p.skills,public:!!p.public_profile,revision:p.revision,avatar:p.avatar_key?'/api/community/avatar?id='+p.id:null}:null,
   teams:results.map(t=>({...safeTeam(t),leader:t.leader_id===uid}))});
 }
 if(route==='/api/community/profile'&&request.method==='PUT'){
  if(Number(request.headers.get('content-length'))>2200000)teamError('Upload a photo up to 2 MB.',413);
  const form=await request.formData();let b;try{b=JSON.parse(String(form.get('profile')));}catch{teamError('Complete the profile form.');}
  const old=await teamProfile(env,uid),name=teamText(b.name,100,true),school=teamText(b.school,180,true),grade=teamText(b.grade||'',2),bio=teamText(b.bio||'',500),skills=teamText(b.skills||'',180);
  if(grade&&!/^(?:[1-9]|1[0-2])$/.test(grade))teamError('Choose a grade from 1 to 12.');
  let key=null;
  if(form.get('photo') instanceof File&&form.get('photo').size){try{key=await putRegistrationPhoto(env,form.get('photo'));}catch(error){teamError(error.message);}}
  const photo=key||(b.removePhoto?null:old?.avatar_key||null);
  const saved=await env.DB.prepare(`INSERT INTO member_profiles(id,user_id,email,display_name,school,grade,bio,skills,avatar_key,public_profile,revision,created,updated)
   VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?) ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,school=excluded.school,grade=excluded.grade,bio=excluded.bio,skills=excluded.skills,
   avatar_key=excluded.avatar_key,public_profile=excluded.public_profile,revision=member_profiles.revision+1,updated=excluded.updated WHERE member_profiles.revision=? RETURNING id`)
   .bind(old?.id||crypto.randomUUID(),uid,email,name,school,grade,bio,skills,photo,b.public===true?1:0,now,now,Number(b.revision)||0).first();
  if(!saved){await cleanRegistrationPhoto(env,key);teamError('Your profile changed. Reload before saving again.',409);}
  if(old?.avatar_key&&old.avatar_key!==photo)await cleanRegistrationPhoto(env,old.avatar_key);
  return teamResponse({ok:true});
 }
 const profile=await teamProfile(env,uid);
 if(route==='/api/community/teams'&&request.method==='POST'){
  if(!profile)teamError('Create your member profile first.');
  const b=await teamBody(request),branch=eventDefaults.branches.find(x=>x.id===b.branch);if(!branch)teamError('Choose a competition.');
  const id=crypto.randomUUID();
  try{await env.DB.prepare(`INSERT INTO member_teams(id,branch_id,leader_id,name,about,visibility,seeking,invite_key,created,updated) VALUES(?,?,?,?,?,'private',0,?,?,?)`)
   .bind(id,branch.id,uid,teamText(b.name,100,true),teamText(b.about||'',600),crypto.randomUUID()+crypto.randomUUID(),now,now).run();}
  catch{teamError('You already belong to a team in this branch. Leave that team before creating another.',409);}
  return teamResponse({id},201);
 }
 if(route==='/api/community/invite'&&request.method==='POST'){
  const b=await teamBody(request),t=await env.DB.prepare('SELECT * FROM member_teams WHERE id=? AND invite_key=?').bind(String(b.id||''),String(b.token||'')).first();
  if(!t)teamError('This invitation is invalid or has been replaced.',404);
  if(b.accept!==true)return teamResponse({team:safeTeam(t),locked:!!await env.DB.prepare('SELECT 1 FROM team_entries WHERE team_id=?').bind(t.id).first()});
  if(!profile)teamError('Create your member profile before accepting an invitation.');
  await joinTeam(env,t,uid);return teamResponse({id:t.id});
 }
 if(route==='/api/community/team'&&request.method==='PUT'){
  const b=await teamBody(request),t=await ownTeam(env,String(b.id||''),uid);
  if(!['public','private'].includes(b.visibility))teamError('Choose public or private.');
  const saved=await env.DB.prepare('UPDATE member_teams SET name=?,about=?,visibility=?,seeking=?,revision=revision+1,updated=? WHERE id=? AND revision=? RETURNING id')
   .bind(teamText(b.name,100,true),teamText(b.about||'',600),b.visibility,b.seeking===true?1:0,now,t.id,Number(b.revision)||0).first();
  if(!saved)teamError('The team changed. Reload before saving.',409);
  return teamResponse({ok:true});
 }
 if(route==='/api/community/team-action'&&request.method==='POST'){
  const b=await teamBody(request),t=await env.DB.prepare('SELECT * FROM member_teams WHERE id=?').bind(String(b.id||'')).first();if(!t)teamError('Team unavailable.',404);
  if(b.action==='request'){
   if(!profile||t.visibility!=='public'||!t.seeking)teamError('This team is not accepting join requests.');
   if(await env.DB.prepare('SELECT 1 FROM team_entries WHERE team_id=?').bind(t.id).first())teamError('This roster has been registered.',409);
   await env.DB.prepare('INSERT INTO team_join_requests VALUES(?,?,?) ON CONFLICT DO NOTHING').bind(t.id,uid,now).run();return teamResponse({ok:true});
  }
  if(b.action==='leave'){
   if(uid===t.leader_id)teamError('The leader cannot leave the team. Contact the coordinator if the team must be transferred.');
   try{await env.DB.prepare('DELETE FROM team_members WHERE team_id=? AND user_id=?').bind(t.id,uid).run();}catch{teamError('The registered roster is locked. Contact the coordinator.',409);}
   return teamResponse({ok:true});
  }
  if(t.leader_id!==uid)teamError('Only the team leader can manage this roster.',403);
  if(b.action==='rotate'){await env.DB.prepare('UPDATE member_teams SET invite_key=? WHERE id=?').bind(crypto.randomUUID()+crypto.randomUUID(),t.id).run();return teamResponse({ok:true});}
  const person=await env.DB.prepare('SELECT user_id FROM member_profiles WHERE id=?').bind(String(b.profile||'')).first();if(!person||person.user_id===t.leader_id)teamError('Choose a teammate.');
  if(b.action==='approve'){
   if(!await env.DB.prepare('SELECT 1 FROM team_join_requests WHERE team_id=? AND user_id=?').bind(t.id,person.user_id).first())teamError('Join request unavailable.',404);
   await joinTeam(env,t,person.user_id);
  }else if(b.action==='remove'){
   try{await env.DB.prepare('DELETE FROM team_members WHERE team_id=? AND user_id=?').bind(t.id,person.user_id).run();}catch{teamError('The registered roster is locked. Contact the coordinator.',409);}
  }else if(b.action!=='decline')teamError('Choose a valid team action.');
  await env.DB.prepare('DELETE FROM team_join_requests WHERE team_id=? AND user_id=?').bind(t.id,person.user_id).run();return teamResponse({ok:true});
 }
 if(route==='/api/community/register'&&request.method==='POST'){
  const b=await teamBody(request),t=await ownTeam(env,String(b.id||''),uid),roster=await teamRoster(env,t.id);
  const existing=await env.DB.prepare('SELECT id FROM team_entries WHERE team_id=?').bind(t.id).first();if(existing)return teamResponse(existing);
  const [min,max]=teamRosterLimits(t.branch_id);
  if(roster.length<min||roster.length>max)teamError('This branch requires '+min+'–'+max+' confirmed members.');
  if(roster.some(p=>!p.avatar_key))teamError('Every teammate must add a profile photo before the leader registers. Photos remain subject to each member’s visibility choice.');
  if(b.ack!==true)teamError('Confirm that the roster and official requirements have been reviewed.');
  const division=teamText(b.division,90,true);
  if(t.branch_id==='research'){
   const entry=await env.DB.prepare("SELECT * FROM entries WHERE owner=? AND status<>'draft'").bind(uid).first();if(!entry)teamError('Complete the proposal and payment requirements in the Research portal first.');
   entry.data=JSON.parse(entry.data);await validateLinkedResearchTeam(env,uid,entry.data);await syncResearchTeam(env,uid,entry);return teamResponse({ok:true});
  }
  const record=await eventRecord(env),branch=record.content.branches.find(x=>x.id===t.branch_id);
  const external=!!branch.website||!!branch.registration&&!branch.registration.includes('/api/event/application-page');
  const reference=teamText(b.reference||'',150,external);
  const legacy=await env.DB.prepare('SELECT id FROM event_applications WHERE branch_id=? AND applicant_id=?').bind(t.branch_id,uid).first();
  const id='TM27-'+crypto.randomUUID().slice(0,12).toUpperCase();
  const result=await env.DB.prepare(`INSERT INTO team_entries(id,team_id,branch_id,division,status,source,external_reference,roster,legacy_entry,created,updated)
   SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (NOT EXISTS(SELECT 1 FROM event_application_limits l WHERE l.branch_id=? AND l.maximum<=
   ((SELECT COUNT(*) FROM event_applications WHERE branch_id=?)+(SELECT COUNT(*) FROM team_entries WHERE branch_id=? AND status<>'rejected' AND legacy_entry IS NULL))) OR ? IS NOT NULL)
   AND EXISTS(SELECT 1 FROM member_teams WHERE id=? AND revision=?)
   ON CONFLICT(team_id) DO NOTHING`)
   .bind(id,t.id,t.branch_id,division,external?'pending_external':'submitted',external?'external':'portal',reference,JSON.stringify(roster.map(p=>({id:p.id,name:p.display_name,school:p.school,grade:p.grade}))),legacy?.id||null,now,now,t.branch_id,t.branch_id,t.branch_id,legacy?.id||null,t.id,t.revision).run();
  if(!result.meta.changes)teamError('The branch is full or this team was already submitted. Refresh to check its status.',409);
  return teamResponse({id},201);
 }
 if(route==='/api/community/entries'&&request.method==='GET'){
  const branch=url.searchParams.get('branch')||'';if(!await teamAccess(env,branch,email))teamError('This branch is not assigned to your account.',403);
  const rows=await env.DB.prepare('SELECT e.*,t.name FROM team_entries e JOIN member_teams t ON t.id=e.team_id WHERE e.branch_id=? ORDER BY e.created DESC').bind(branch).all();
  return teamResponse({entries:rows.results.map(r=>({...r,roster:JSON.parse(r.roster)}))});
 }
 if(route==='/api/community/review'&&request.method==='PUT'){
  const b=await teamBody(request),entry=await env.DB.prepare('SELECT * FROM team_entries WHERE id=?').bind(String(b.id||'')).first();
  if(!entry||!await teamAccess(env,entry.branch_id,email))teamError('This branch is not assigned to your account.',403);
  if(!['accepted','rejected'].includes(b.status))teamError('Choose accepted or rejected.');
  if(entry.source==='research'&&b.status==='accepted'){
   const original=await env.DB.prepare('SELECT phase2,payment FROM entries WHERE id=?').bind(entry.legacy_entry).first();if(!original?.phase2||original.payment!=='verified')teamError('Receive the Research paper and verify payment in the Research dashboard first.');
  }
  if(entry.status==='accepted'&&b.status==='rejected'&&await env.DB.prepare('SELECT 1 FROM team_draws WHERE branch_id=? AND instr(content,?)>0').bind(entry.branch_id,entry.id).first())teamError('This entry is already in a published draw. Resolve the draw before changing eligibility.',409);
  if(entry.status==='accepted'&&b.status==='rejected'&&await env.DB.prepare('SELECT 1 FROM tournament_leaderboard WHERE branch_id=? AND (application_id=? OR application_id=?)').bind(entry.branch_id,entry.id,entry.legacy_entry||'').first())teamError('Remove this entry’s published leaderboard result before changing its eligibility.',409);
  await env.DB.prepare('UPDATE team_entries SET status=?,updated=? WHERE id=?').bind(b.status,now,entry.id).run();
  await env.DB.prepare('INSERT INTO audit(id,actor,entry,action,created) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),uid,entry.id,'Team entry '+b.status,now).run();return teamResponse({ok:true});
 }
 if(route==='/api/community/draws'&&request.method==='PUT')return await manageTeamDraws(request,env,uid,email);
 teamError('Page action unavailable.',404);
 }catch(error){return teamResponse({error:error.status?error.message:'The team service could not save this change. Refresh and try again.'},error.status||400);}
}

async function publicTeamDraws(request,env,email=''){
 const owner=(await organizerRole(env,email)).owner;
 const url=new URL(request.url),branch=url.searchParams.get('branch')||'',division=url.searchParams.get('division')||'';
 const {results}=await env.DB.prepare("SELECT * FROM team_draws WHERE (?='' OR branch_id=?) AND (?='' OR division=?) ORDER BY branch_id,division").bind(branch,branch,division,division).all();
 const entries=(await env.DB.prepare("SELECT e.id,e.team_id,e.branch_id,t.name,t.visibility FROM team_entries e JOIN member_teams t ON t.id=e.team_id WHERE e.status='accepted'").all()).results;
 return teamResponse({draws:results.map(r=>({branch:r.branch_id,division:r.division,revision:r.revision,...JSON.parse(r.content)})),teams:entries.map(e=>({id:e.id,branch:e.branch_id,name:owner||e.visibility==='public'?e.name:'Private team',url:owner||e.visibility==='public'?'/api/community#team='+e.team_id:null}))});
}
async function manageTeamDraws(request,env,uid,email){
 if(!(await organizerRole(env,email)).owner)teamError('Only the site owner can publish draws and match results.',403);
 const b=await teamBody(request),branch=eventDefaults.branches.find(x=>x.id===b.branch);if(!branch)teamError('Choose a competition.');
 if(!['basketball','badminton','futsal','esports','padel','arm-wrestling'].includes(branch.id))teamError('This branch uses its published judging or exhibition format, rather than this knockout draw.');
 const division=teamText(b.division,90,true),old=await env.DB.prepare('SELECT * FROM team_draws WHERE branch_id=? AND division=?').bind(branch.id,division).first();
 if((old?.revision||0)!==b.revision)teamError('This draw changed. Reload before saving.',409);
 let draw;
 if(b.action==='create'){
  if(old)teamError('A draw already exists for this division. Use a distinct division label for a new competition stage.',409);
  draw=createTeamDraw(b.entries);
  for(const id of b.entries){if(!await env.DB.prepare("SELECT 1 FROM team_entries WHERE id=? AND branch_id=? AND division=? AND status='accepted'").bind(id,branch.id,division).first())teamError('Every seed must be an accepted team in this exact branch and division.');}
 }else if(b.action==='result'&&old){draw=recordTeamMatch(JSON.parse(old.content),b.match,b.winner,b.score);}
 else teamError('Choose a valid draw action.');
 const saved=await env.DB.prepare(`INSERT INTO team_draws(branch_id,division,revision,content,updated) VALUES(?,?,1,?,?) ON CONFLICT(branch_id,division) DO UPDATE SET revision=team_draws.revision+1,content=excluded.content,updated=excluded.updated WHERE team_draws.revision=? RETURNING revision`)
  .bind(branch.id,division,JSON.stringify(draw),new Date().toISOString(),b.revision).first();
 if(!saved)teamError('This draw changed. Reload before saving.',409);
 await env.DB.prepare('INSERT INTO audit(id,actor,entry,action,created) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),uid,branch.id,'Tournament '+b.action+' / '+division,new Date().toISOString()).run();
 return teamResponse({revision:saved.revision});
}
