import {applicationIssues,revisionState,APPLICATION_CLOSE_LABEL,APPLICATION_OPEN,APPLICATION_CLOSE,PAPER_OPEN,PAPER_CLOSE,RESEARCH_VERSION} from './application-policy.js';
import {organizerRole,organizerAccessApi} from './organizer-access.js';
import {answerRuleQuestion} from './cheetahbot-knowledge.js';
import {handleEventApi} from './event-api.js';
import {applicationTotal} from './branch-applications.js';
import {putRegistrationPhoto, cleanRegistrationPhoto} from './registration-photo.js';
import {handleCommunity,researchTeamForLeader,validateLinkedResearchTeam,syncResearchTeam} from './team-api.js';
const OPEN = APPLICATION_OPEN;
const CLOSE = {registration:APPLICATION_CLOSE, phase2:PAPER_CLOSE};
export const KINDS = {
 proposal:['Research proposal · maximum 3 pages',['pdf','docx']],
 receipt:['Registration payment proof',['pdf','png','jpg','jpeg']],
 paper_pdf:['Research paper · PDF · maximum 10 pages',['pdf']],
 paper_docx:['Research paper · Word · maximum 10 pages',['docx']],
 originality:['Signed Declaration of Originality',['pdf']],
 endorsement:['Signed Research Advisor Endorsement',['pdf']],
 poster:['A1 poster · optional digital backup',['pdf']],
 slides_pptx:['Final presentation slides · PowerPoint',['pptx']],
 slides_pdf:['Final presentation slides · PDF',['pdf']],
};
const LEGACY_KINDS = {
 cl1:['Previous CL-1 ethics form',['pdf']],
 cl2:['Previous CL-2 risk form',['pdf']],
 consent:['Previous blank consent template',['pdf']],
 ai_log:['Previous AI log',['pdf']],
};
function researchFileWindow(kind, entry, now = Date.now()) {
 if (['proposal','receipt'].includes(kind)) return revisionState(entry,now).canSave;
 if (['paper_pdf','paper_docx','originality','endorsement'].includes(kind)) {
  return now >= PAPER_OPEN && now <= PAPER_CLOSE && ['registered','semifinalist','finalist'].includes(entry.status);
 }
 if (kind === 'poster') return ['semifinalist','finalist'].includes(entry.status);
 return entry.status === 'finalist';
}

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}
function fail(msg,status=400){throw Object.assign(new Error(msg),{status})}
function text(x,max=300){return String(x??'').trim().slice(0,max)}
export function validate(data, complete = false) {
 if (!data || typeof data !== 'object' || Array.isArray(data)) fail('Provide a valid application form.');
 const members = Array.isArray(data.members) ? data.members.map(member => ({
  name:text(member?.name,150), grade:text(member?.grade,2), school:text(member?.school || data.school,180),
 })) : [];
 const grades = new Set(members.map(member => Number(member.grade) <= 9 ? 'SMP' : 'SMA'));
 const result = {
  title:text(data.title,250), category:text(data.category,40),
  school:members[0]?.school || text(data.school,180),
  division:grades.size > 1 ? 'MIXED' : [...grades][0] || '',
  city:text(data.city), province:text(data.province),
  contact:text(data.contact), supervisor:text(data.supervisor), supervisorContact:text(data.supervisorContact),
  members, ack:!!data.ack, paymentDeclared:!!data.paymentDeclared,
  rulebookVersion:data.rulebookVersion === RESEARCH_VERSION ? RESEARCH_VERSION : '',
  abstract:text(data.abstract,10000), keywords:text(data.keywords,400),
  track:text(data.track), discipline:text(data.discipline), region:text(data.region),
  risk:!!data.risk, ai:!!data.ai,
 };
 if (complete) {
  const issues = applicationIssues(result);
  if (issues.length) throw Object.assign(new Error(issues[0].message),{status:400,issues});
 }
 return result;
}
function shape(r,files=[]){return r?{...r,data:JSON.parse(r.data),files}:null}
async function audit(env,actor,id,action){await env.DB.prepare('INSERT INTO audit (id,actor,entry,action,created) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(),actor,id,action,new Date().toISOString()).run()}
export async function api(request,env){try{
 const url=new URL(request.url),path=url.pathname;
 if(request.method!=='GET'&&request.method!=='HEAD'){if(request.headers.get('origin')&&request.headers.get('origin')!==url.origin&&request.headers.get('origin')!==env.PUBLIC_ORIGIN)fail('Cross-site request rejected.',403);if(request.headers.get('sec-fetch-site')==='cross-site')fail('Cross-site request rejected.',403)}
 if(path==='/api/event'&&request.method==='GET')return await handleEventApi(request,env);
 const uid=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');
 if(path.startsWith('/api/community/'))return await handleCommunity(request,env,uid||'',email||'');
 if(!uid||!email)fail('Sign in with Google to access your entry.',401);
 if(path.startsWith('/api/event/'))return await handleEventApi(request,env,email);
 const {admin,owner}=await organizerRole(env,email);
 if(path==='/api/organizers')return organizerAccessApi(request,env,uid,email);
 if(path==='/api/cheetahbot'&&request.method==='POST'){
  const body=await request.text();if(body.length>2000)fail('Ask one short question, up to 500 characters.',413);
  let b;try{b=JSON.parse(body)}catch{fail('Enter a valid question.');}
  return json(answerRuleQuestion(b?.question));
 }
 if(!env.DB||!env.BUCKET)fail('The portal storage is not available. Please contact the organizer.',503);
 if(path==='/api/me'){
  const r=await env.DB.prepare('SELECT * FROM entries WHERE owner=?').bind(uid).first();const f=r?(await env.DB.prepare('SELECT kind,name,size,created FROM uploads WHERE entry=?').bind(r.id).all()).results:[];
  const limit=await env.DB.prepare("SELECT maximum FROM event_application_limits WHERE branch_id = 'research'").first();
  const registrationFull=!!limit&&(!r||r.status==='draft')&&(await applicationTotal(env,'research'))>=limit.maximum;
  return json({email,admin,owner,entry:shape(r,f),team:await researchTeamForLeader(env,uid),registrationFull,registrationOpen:!registrationFull&&Date.now()>=OPEN&&Date.now()<=CLOSE.registration,revisions:revisionState(r),kinds:{...LEGACY_KINDS,...KINDS},rulebookVersion:RESEARCH_VERSION,paperOpen:Date.now()>=PAPER_OPEN&&Date.now()<=PAPER_CLOSE});
 }
 if(path.startsWith('/api/admin')){
  if(!admin)fail('Organizer access required.',403);
  if(path==='/api/admin'&&request.method==='GET'){const rows=(await env.DB.prepare('SELECT * FROM entries ORDER BY updated DESC').all()).results;return json({entries:rows.map(r=>shape(r))})}
  if(path==='/api/admin'&&request.method==='POST'){const b=await request.json();const r=await env.DB.prepare('SELECT * FROM entries WHERE id=?').bind(text(b.id)).first();if(!r)fail('Entry not found.',404);
   if(!['registered','semifinalist','finalist','not_selected'].includes(b.status)||!['not_verified','verified','query'].includes(b.payment))fail('Invalid review status.');
   if(r.status==='draft')fail('A draft cannot be advanced. The team must register first.');
   if(['semifinalist','finalist'].includes(b.status) && (b.payment!=='verified'||!r.phase2))fail('Verify payment and receive the required paper and documents before approving on-site participation.');
   const updated=await env.DB.prepare(`UPDATE entries SET status=?,payment=?,note=?,updated=? WHERE id=?
    AND (? <> 'finalist' OR status='finalist' OR (SELECT COUNT(*) FROM entries WHERE status='finalist') < 5)
    RETURNING id`).bind(b.status,b.payment,text(b.note,3000),new Date().toISOString(),r.id,b.status).first();
   if(!updated)fail('The guidebook allows five entries to advance to the Final Presentation.',409);
   await audit(env,uid,r.id,'Review: '+b.status+' / payment '+b.payment);return json({ok:true});}
  if(path==='/api/admin/files'){const f=(await env.DB.prepare('SELECT kind,name,size,created FROM uploads WHERE entry=?').bind(url.searchParams.get('id')).all()).results;return json({files:f})}
 }
 if(path==='/api/entry'&&request.method==='POST'){
  const multipart=request.headers.get('content-type')?.startsWith('multipart/form-data');
  if(Number(request.headers.get('content-length'))>2300000)fail('Upload a photo up to 2 MB.',413);
  const form=multipart?await request.formData():null;
  const b=form?JSON.parse(String(form.get('entry'))):await request.json();
  const r=await env.DB.prepare('SELECT * FROM entries WHERE owner=?').bind(uid).first();
  if(!revisionState(r).canSave)fail('Applications and self-service corrections are closed. The cutoff is '+APPLICATION_CLOSE_LABEL+'. Contact the coordinator for an administrative query.');
  const d=validate(b.data,b.submit===true||!!r&&r.status!=='draft');
  const linkedTeam=b.submit||r&&r.status!=='draft'?await validateLinkedResearchTeam(env,uid,d):null;
  if(b.submit && (Date.now()<OPEN || Date.now()>CLOSE.registration))fail('Registration is open from 16 November to 18 December 2026, closing at 23:59 WIB.');
  if(b.submit){const proposal=await env.DB.prepare("SELECT kind FROM uploads WHERE entry=? AND kind='proposal'").bind(r?.id || '').first();if(!proposal)fail('Upload your research proposal before submitting registration.');}
  const id=r?.id||'CL27-'+crypto.randomUUID().slice(0,8).toUpperCase(),now=new Date().toISOString();
  const status=b.submit&&(!r||r.status==='draft')?'registered':r?.status||'draft';
  let photo=null,saved;
  if(b.submit&&(!r||r.status==='draft')){
   try{photo=await putRegistrationPhoto(env,form?.get('photo'));}catch(error){fail(error.message);}
  }
  try { saved=await env.DB.prepare(`
   INSERT INTO entries (id,owner,email,data,status,created,updated,photo_key,photo_consent)
   SELECT ?,?,?,?,?,?,?,?,?
   WHERE (? <> 'registered'
     OR EXISTS (SELECT 1 FROM entries WHERE owner = ? AND status <> 'draft')
     OR NOT EXISTS (
       SELECT 1 FROM event_application_limits
       WHERE branch_id = 'research' AND maximum <= (SELECT COUNT(*) FROM entries WHERE status <> 'draft')
     )) AND (? IS NULL OR EXISTS(SELECT 1 FROM member_teams WHERE id=? AND revision=?))
   ON CONFLICT(owner) DO UPDATE SET data=excluded.data,status=excluded.status,updated=excluded.updated,
     photo_key=COALESCE(excluded.photo_key,entries.photo_key),
     photo_consent=CASE WHEN excluded.photo_key IS NOT NULL THEN excluded.photo_consent ELSE entries.photo_consent END
   WHERE entries.status = ? AND (? IS NULL OR EXISTS(SELECT 1 FROM member_teams WHERE id=? AND revision=?))
   RETURNING id,status
  `).bind(id,uid,email,JSON.stringify(d),status,r?.created||now,now,photo,form?.get('photoConsent')==='yes'?1:0,status,uid,linkedTeam?.id||null,linkedTeam?.id||null,linkedTeam?.revision||0,r?.status||'draft',linkedTeam?.id||null,linkedTeam?.id||null,linkedTeam?.revision||0).first();
  } catch(error) { await cleanRegistrationPhoto(env,photo); throw error; }
  if(!saved){
   await cleanRegistrationPhoto(env,photo);
   if(linkedTeam)fail('The team changed or registration is full. Refresh your team and entry before retrying.',409);
   const current=await env.DB.prepare('SELECT status FROM entries WHERE owner=?').bind(uid).first();
   if(current?.status!==(r?.status??undefined))fail('Your application changed. Reload it before trying again.',409);
   fail('Research registration is full. Existing registrations can still be corrected within the published revision window.',409);
  }
  if(linkedTeam&&saved.status!=='draft')await syncResearchTeam(env,uid,{id:saved.id,data:d});
  await audit(env,uid,saved.id,b.submit?'Research registration submitted':r?.status==='registered'?'Registration updated before cutoff':'Draft saved');return json({ok:true,id:saved.id,status:saved.status});
 }
 if(path==='/api/file'&&request.method==='GET'){
  const id=url.searchParams.get('entry'),kind=url.searchParams.get('kind');const r=await env.DB.prepare('SELECT * FROM entries WHERE id=?').bind(id).first();if(!r||r.owner!==uid&&!admin)fail('File not found.',404);
  const f=await env.DB.prepare('SELECT * FROM uploads WHERE entry=? AND kind=?').bind(id,kind).first();if(!f)fail('File not found.',404);const obj=await env.BUCKET.get(f.object_key);if(!obj)fail('File unavailable.',404);
  return new Response(obj.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(f.name),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }
 const r=await env.DB.prepare('SELECT * FROM entries WHERE owner=?').bind(uid).first();
 if(!r)fail('Save your registration before submitting files.');
 if(path==='/api/upload'&&request.method==='POST'){
  if(Number(request.headers.get('content-length'))>11*1024*1024)fail('The portal upload limit is 10 MB per file.',413);
  const form=await request.formData(),kind=text(form.get('kind')),file=form.get('file');if(!KINDS[kind]||!(file instanceof File))fail('Choose a supported document.');
  if(!researchFileWindow(kind,r))fail('This upload is outside its submission window or your entry is not eligible for this material.',403);
  if(!file.size||file.size>10*1024*1024)fail('Select a non-empty file of no more than 10 MB.');const ext=file.name.split('.').pop().toLowerCase();if(!KINDS[kind][1].includes(ext))fail('Incorrect file format for this document.');
  const bytes=new Uint8Array(await file.arrayBuffer());if(ext==='pdf'&&new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')fail('The selected file is not a valid PDF.');if(['docx','pptx'].includes(ext)&&(bytes[0]!==80||bytes[1]!==75))fail('The selected file is not an Office document.');if(['png','jpg','jpeg'].includes(ext)&&!(bytes[0]===137&&bytes[1]===80||bytes[0]===255&&bytes[1]===216))fail('The selected image format is invalid.');
  const old=await env.DB.prepare('SELECT * FROM uploads WHERE entry=? AND kind=?').bind(r.id,kind).first();const key=r.id+'/'+kind+'/'+crypto.randomUUID();await env.BUCKET.put(key,bytes);try{await env.DB.prepare('INSERT INTO uploads (entry,kind,name,size,object_key,created) VALUES (?,?,?,?,?,?) ON CONFLICT(entry,kind) DO UPDATE SET name=excluded.name,size=excluded.size,object_key=excluded.object_key,created=excluded.created').bind(r.id,kind,text(file.name,200),file.size,key,new Date().toISOString()).run()}catch(e){await env.BUCKET.delete(key);throw e}if(old)await env.BUCKET.delete(old.object_key);await audit(env,uid,r.id,'Uploaded '+kind);return json({ok:true});
 }
 if(path==='/api/submit'&&request.method==='POST'){
  const body=await request.json();
  if(!['phase2','final'].includes(body.stage))fail('Unknown submission stage.');
  const files=(await env.DB.prepare('SELECT kind FROM uploads WHERE entry=?').bind(r.id).all()).results.map(file=>file.kind);
  if(body.stage==='phase2'){
   if(!researchFileWindow('paper_pdf',r))fail('Paper submissions are open from 6 December 2026 to 10 January 2027 (tentative).',403);
   if(!files.some(kind=>['paper_pdf','paper_docx'].includes(kind)) || !files.includes('originality') || !files.includes('endorsement')) {
    fail('Upload your research paper, signed Declaration of Originality, and signed Research Advisor Endorsement.');
   }
   if(r.payment!=='verified' && !JSON.parse(r.data).paymentDeclared)fail('Registration payment must be declared or verified.');
  } else {
   if(r.status!=='finalist')fail('Final Presentation qualification is required.',403);
   if(!files.some(kind=>['slides_pptx','slides_pdf'].includes(kind)))fail('Upload your presentation slides before marking this optional package complete.');
  }
  await env.DB.prepare('UPDATE entries SET '+body.stage+'=?,updated=? WHERE id=?')
   .bind(new Date().toISOString(),new Date().toISOString(),r.id).run();
  await audit(env,uid,r.id,body.stage+' submitted');
  return json({ok:true});
 }

 fail('Endpoint not found.',404);
 }catch(e){return json({error:e.status?e.message:'The operation could not be completed. Please try again or contact the organizer.',...(e.issues?{issues:e.issues}:{})},e.status||500)}}
