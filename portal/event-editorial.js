import {stripPhotoMetadata} from './registration-photo.js';
import {decorateNews,announcementMediaRoute,validateNewsAttachments,saveNewsMetadata} from './announcement-media.js';
import {organizerRole} from './organizer-access.js';
import {eventRecord} from './event-api.js';
import {validateEventContent} from './event-content.js';
import {validateSwiss, swissStandings} from './swiss.js';
import {validateTimetable} from './timetable-policy.js';
export async function branchPermission(env,email,id){
 const role=await organizerRole(env,email);
 return role.owner||role.universal||(id==='research'?role.admin:!!await env.DB.prepare('SELECT 1 FROM event_branch_operators WHERE branch_id=? AND email=?').bind(id,email.toLowerCase()).first());
}
function editorResponse(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
function newsDates(row){const iso=value=>value&&!/[zZ]|[+-]\d\d:\d\d$/.test(value)?value.replace(' ','T')+'Z':value;return {...row,created:iso(row.created),updated:iso(row.updated)};}
async function editorJson(request){const raw=await request.text();if(raw.length>150000)throw Error('Update too large.');return JSON.parse(raw);}
export async function eventEditorialApi(request,env,email=''){
 const url=new URL(request.url),p=url.pathname,method=request.method;
 try {
  if(p==='/api/event/news-upload'||p.startsWith('/api/event/news-files/')){
   const role=await organizerRole(env,email||'');let permitted=false;
   if(p==='/api/event/news-upload'){
    if(!email)return editorResponse({error:'Sign in with Google.'},401);
    const scope=String((await request.clone().formData()).get('branch')||'');
    permitted=scope?await branchPermission(env,email,scope):role.owner||role.news||role.universal;
   }else{
    const file=await env.DB.prepare('SELECT f.author,n.branch_id FROM event_news_media f LEFT JOIN event_news n ON n.id=f.news_id WHERE f.id=?').bind(p.split('/').pop()).first();
    permitted=!!email&&!!file&&(file.branch_id?await branchPermission(env,email,file.branch_id):file.author===email||role.owner||role.news||role.universal);
   }
   return await announcementMediaRoute(request,env,email,{owner:permitted,news:false});
  }
  if(p==='/api/event/timetable'&&method==='GET'){
   const {content}=await eventRecord(env),id=url.searchParams.get('branch');
   if(id&&!content.branches.some(b=>b.id===id))return editorResponse({error:'Branch not found.'},404);
   const {results}=await env.DB.prepare('SELECT branch_id,content,revision,updated FROM event_timetables').all(),rows=new Map(results.map(r=>[r.branch_id,r]));
   return editorResponse({timezone:'Asia/Jakarta',branches:content.branches.filter(b=>!id||b.id===id).map(b=>{const r=rows.get(b.id);const entries=r?JSON.parse(r.content):[];
    // Present the authorized deadline over the untouched original seed only.
    // Any timetable published by an organizer (revision > 1) takes precedence.
    if(b.id==='research'&&r?.revision===1){const paper=entries.find(e=>e.id==='research-2');if(paper?.startDate==='2026-12-06'&&paper.endDate==='2027-01-18'&&paper.status==='confirmed'&&!paper.details){paper.endDate='2027-01-10';paper.status='tentative';paper.details='Paper and supporting documents deadline: 10 January 2027, 23:59 WIB (tentative).';}}
    return {id:b.id,name:b.name,revision:r?.revision||0,updated:r?.updated||null,entries};})});
  }
  if(p==='/api/event/news'&&method==='GET'){
   const {results}=await env.DB.prepare('SELECT id,title,body,branch_id,revision,created,updated FROM event_news WHERE published=1 ORDER BY updated DESC LIMIT 100').all();return editorResponse({posts:await decorateNews(env,results.map(newsDates))});
  }
  if(p.startsWith('/api/event/files/')&&['GET','HEAD'].includes(method)){
   const row=await env.DB.prepare('SELECT * FROM event_public_files WHERE id=?').bind(p.split('/').pop()).first();if(!row)return editorResponse({error:'Document not found.'},404);
   const obj=await env.BUCKET.get(row.object_key);if(!obj)return editorResponse({error:'Document not found.'},404);
   return new Response(method==='HEAD'?null:obj.body,{headers:{'Content-Type':row.mime,'Content-Disposition':(row.mime.startsWith('image/')?'inline':'attachment')+'; filename="'+row.name+'"','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'no-cache'}});
  }
  if(p==='/api/event/chess'&&method==='GET'){
   const {results}=await env.DB.prepare('SELECT * FROM chess_swiss ORDER BY division').all();return editorResponse({divisions:results.map(r=>({...r,content:JSON.parse(r.content),standings:swissStandings(JSON.parse(r.content))}))});
  }
  if(!email)return editorResponse({error:'Sign in with Google.'},401);
  const role=await organizerRole(env,email);
  if(p==='/api/event/timetable'&&method==='PUT'){
   const id=url.searchParams.get('branch')||'';
   if(!await branchPermission(env,email,id))return editorResponse({error:'This branch is outside your access.'},403);
   const {content}=await eventRecord(env),branch=content.branches.find(b=>b.id===id);if(!branch)return editorResponse({error:'Branch not found.'},404);
   const body=await editorJson(request);if(!Number.isInteger(body.revision)||body.revision<0)throw Error('Reload the timetable before publishing.');
   const entries=validateTimetable(body.entries),old=await env.DB.prepare('SELECT revision FROM event_timetables WHERE branch_id=?').bind(id).first();
   if((old?.revision||0)!==body.revision)return editorResponse({error:'Another organizer changed this timetable. Reload before saving.'},409);
   const now=new Date().toISOString(),saved=await env.DB.prepare(`INSERT INTO event_timetables VALUES(?,?,1,?) ON CONFLICT(branch_id) DO UPDATE SET content=excluded.content,revision=event_timetables.revision+1,updated=excluded.updated WHERE event_timetables.revision=?`).bind(id,JSON.stringify(entries),now,body.revision).run();
   if(!saved.meta.changes)return editorResponse({error:'Another organizer changed this timetable. Reload before saving.'},409);
   await editorialAudit(env,email,id,'timetable published');
   await env.DB.prepare('INSERT INTO event_news VALUES(?,?,?,?,?,1,?,?,?)').bind(crypto.randomUUID(),branch.name+' timetable updated','The '+branch.name+' timetable has been updated. Changed: Timetable dates, times or entries. View the current timetable on the competition page.',id,1,now,now,email).run();
   return editorResponse({ok:true,revision:body.revision+1});
  }
  if(p==='/api/event/branch-editor'){
   const id=url.searchParams.get('branch')||'';
   if(!await branchPermission(env,email,id))return editorResponse({error:'This branch is outside your access.'},403);
   const record=await eventRecord(env),old=record.content.branches.find(b=>b.id===id);if(!old)return editorResponse({error:'Branch not found.'},404);
   if(method==='GET')return editorResponse({revision:record.revision,branch:old,categories:record.content.categories});
   if(method!=='PUT')return editorResponse({error:'Method not allowed.'},405);
   const body=await editorJson(request);if(body.revision!==record.revision)return editorResponse({error:'Another editor saved changes. Reload before saving.'},409);
   const next={...old};for(const key of ['description','eligibility','schedule','location','format','participantNotes','website','registration','rulebook','consent','staff','resources','layout','banner','tabs','contentLayout','backgroundImage','headerImage','overviewImage','backgroundMode'])if(Object.hasOwn(body.branch||{},key))next[key]=body.branch[key];
   const content=validateEventContent({...record.content,branches:record.content.branches.map(b=>b.id===id?next:b)});
   const saved=await env.DB.prepare(`INSERT INTO event_site(id,revision,content,updated) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,content=excluded.content,updated=excluded.updated WHERE event_site.revision=?`).bind(record.revision+1,JSON.stringify(content),new Date().toISOString(),record.revision).run();
   if(!saved.meta.changes)return editorResponse({error:'Another editor saved changes. Reload before saving.'},409);
   await editorialAudit(env,email,id,'branch information published');
   const publicKeys=['description','eligibility','schedule','location','format','participantNotes','website','registration','rulebook','consent','resources','layout','banner','tabs','contentLayout','backgroundImage','headerImage','overviewImage','backgroundMode'];
   const labels={description:'Description',eligibility:'Eligibility',schedule:'Schedule',location:'Venue',format:'Competition format',participantNotes:'Participant instructions',website:'Competition website',registration:'Registration link',rulebook:'Rulebook',consent:'Consent form',resources:'Downloads and files',layout:'Header layout',banner:'Banner photo',tabs:'Custom tabs, text or photos',contentLayout:'Page layout',backgroundImage:'Page wallpaper',headerImage:'Header image',overviewImage:'Overview photo',backgroundMode:'Wallpaper layout'};
   const changes=publicKeys.filter(k=>JSON.stringify(old[k]??(k==='tabs'?[]:k==='contentLayout'?'original':k==='layout'?'standard':k==='backgroundMode'?'repeat':''))!==JSON.stringify(next[k]??(k==='tabs'?[]:k==='contentLayout'?'original':k==='layout'?'standard':k==='backgroundMode'?'repeat':'')));
   const specifics=[];if(changes.includes('tabs')){const before=old.tabs||[],after=next.tabs||[];if(before.length!==after.length)specifics.push('Tabs added or removed');if(after.some((t,i)=>(t.image||'')!==(before[i]?.image||'')))specifics.push('Tab photos');if(after.some((t,i)=>t.title!==before[i]?.title||t.body!==before[i]?.body))specifics.push('Tab titles or text');}if(changes.length){const now=new Date().toISOString(),nid=crypto.randomUUID();await env.DB.prepare('INSERT INTO event_news VALUES(?,?,?,?,?,1,?,?,?)').bind(nid,old.name+' information updated','The '+old.name+' competition page has been updated.\nChanged: '+[...changes.map(k=>labels[k]),...specifics].join(', ')+'.\nView the current information on this competition page.',id,1,now,now,email).run();await env.DB.prepare('INSERT INTO event_news_metadata VALUES(?,?)').bind(nid,'update').run();}
   return editorResponse({ok:true,revision:record.revision+1});
  }
  if(p==='/api/event/upload'&&method==='POST'){
   if(Number(request.headers.get('content-length'))>11000000)return editorResponse({error:'Maximum document size is 10 MB.'},413);
   const form=await request.formData(),id=String(form.get('branch')||''),file=form.get('file');
   if(!await branchPermission(env,email,id))return editorResponse({error:'This branch is outside your access.'},403);
   const record=await eventRecord(env);if(!record.content.branches.some(b=>b.id===id))throw Error('Select a branch.');
   if(!(file instanceof File)||!file.size||file.size>10*1024*1024||form.get('public')!=='yes')throw Error('Confirm that this is a public document, up to 10 MB.');
   let bytes=new Uint8Array(await file.arrayBuffer());let mime;
   if(/\.pdf$/i.test(file.name)&&new TextDecoder().decode(bytes.slice(0,5))==='%PDF-')mime='application/pdf';
   if(/\.docx$/i.test(file.name)&&bytes[0]===80&&bytes[1]===75)mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
   const isPng=[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v),isJpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
   if((isPng&&/\.png$/i.test(file.name))||(isJpeg&&/\.jpe?g$/i.test(file.name))){bytes=new Uint8Array(await (stripPhotoMetadata(bytes,isJpeg)).arrayBuffer());mime=isJpeg?'image/jpeg':'image/png';}
   if(!mime)throw Error('Upload a JPEG, PNG, PDF or DOCX file.');
   const fid=crypto.randomUUID(),key='public-branch-documents/'+id+'/'+fid,name=file.name.replace(/[^A-Za-z0-9._ -]/g,'_').slice(-150);
   await env.BUCKET.put(key,bytes);
   try{await env.DB.prepare('INSERT INTO event_public_files VALUES(?,?,?,?,?,?,?,?)').bind(fid,id,name,mime,key,file.size,new Date().toISOString(),email).run();}catch(e){await env.BUCKET.delete(key);throw e;}
   await editorialAudit(env,email,id,'public document uploaded');return editorResponse({url:new URL('/api/event/files/'+fid,env.PUBLIC_ORIGIN||url.origin).href,name});
  }
  if(p==='/api/event/news-manage'){
   const scope=url.searchParams.get('branch')||'';
   const allowed=scope?await branchPermission(env,email,scope):role.owner||role.news||role.universal;
   if(!allowed)return editorResponse({error:'You do not have announcement access for this page.'},403);
   if(method==='GET')return editorResponse({posts:await decorateNews(env,(await env.DB.prepare('SELECT id,title,body,branch_id,published,revision,created,updated FROM event_news WHERE branch_id=? ORDER BY updated DESC LIMIT 100').bind(scope).all()).results.map(newsDates))});
   if(method!=='PUT')return editorResponse({error:'Method not allowed.'},405);
   const b=await editorJson(request),id=b.id||crypto.randomUUID(),now=new Date().toISOString();
   if(typeof b.title!=='string'||!b.title.trim()||b.title.length>180||typeof b.body!=='string'||!b.body.trim()||b.body.length>12000)throw Error('Enter a title (180 characters) and message (12,000 characters maximum).');
   const {content}=await eventRecord(env);if(b.branch&&!content.branches.some(x=>x.id===b.branch))throw Error('Select a valid branch.');
   if((b.branch||'')!==scope)return editorResponse({error:'This post belongs to a different page.'},403);
   const existing=await env.DB.prepare('SELECT revision,branch_id FROM event_news WHERE id=?').bind(id).first();
   if(existing&&(existing.branch_id||'')!==scope)return editorResponse({error:'This post belongs to a different page.'},403);
   if((existing?.revision||0)!==(b.revision||0))return editorResponse({error:'This announcement changed. Reload before saving.'},409);
   const kind=b.kind||'announcement';if(!['announcement','update'].includes(kind))throw Error('Choose Announcements or Updates.');
   const attachments=b.attachments===undefined?((await decorateNews(env,[{id,title:b.title,body:b.body}]))[0].attachments):b.attachments;
   await validateNewsAttachments(env,attachments,id,email);
   const r=await env.DB.prepare(`INSERT INTO event_news VALUES(?,?,?,?,?,1,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,branch_id=excluded.branch_id,published=excluded.published,revision=event_news.revision+1,updated=excluded.updated,author=excluded.author WHERE event_news.revision=?`).bind(id,b.title.trim(),b.body.trim(),b.branch||'',b.published?1:0,now,now,email,b.revision||0).run();
   if(!r.meta.changes)return editorResponse({error:'This announcement changed. Reload before saving.'},409);
   await saveNewsMetadata(env,id,kind,attachments,(existing?.revision||0)+1);
   await editorialAudit(env,email,id,b.published?'announcement published':'announcement saved as draft');return editorResponse({ok:true,id});
  }
  if(p==='/api/event/chess'&&method==='PUT'){
   if(!await branchPermission(env,email,'chess'))return editorResponse({error:'Chess organizer access required.'},403);
   const b=await editorJson(request),data=validateSwiss(b.content);if(typeof b.division!=='string'||!b.division.trim()||b.division.length>70)throw Error('Name the division.');
   const old=await env.DB.prepare('SELECT revision FROM chess_swiss WHERE division=?').bind(b.division).first();if((old?.revision||0)!==b.revision)return editorResponse({error:'Results changed. Reload before publishing.'},409);
   const r=await env.DB.prepare(`INSERT INTO chess_swiss VALUES(?,?,1,?) ON CONFLICT(division) DO UPDATE SET content=excluded.content,revision=chess_swiss.revision+1,updated=excluded.updated WHERE chess_swiss.revision=?`).bind(b.division,JSON.stringify(data),new Date().toISOString(),b.revision).run();if(!r.meta.changes)return editorResponse({error:'Results changed. Reload before publishing.'},409);
   await editorialAudit(env,email,'chess','Swiss pairings/results published');return editorResponse({ok:true});
  }
  return null;
 }catch(e){return editorResponse({error:e.message||'Update failed.'},400);}
}
async function editorialAudit(env,email,entry,action){await env.DB.prepare('INSERT INTO audit VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),email,entry,action,new Date().toISOString()).run();}
