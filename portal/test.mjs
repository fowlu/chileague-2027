import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {api,validate} from './server.js';
import {APPLICATION_CLOSE,PAPER_OPEN,PAPER_CLOSE,RESEARCH_VERSION,normalizeResearchDraft} from './application-policy.js';

const db=new DatabaseSync(':memory:');
for(const file of ['0000_portal.sql','0001_organizer_access.sql','0002_event_hub.sql','0004_branch_applications.sql','0005_tournament_leaderboards.sql','0007_members_and_teams.sql']){
 db.exec(await readFile('drizzle/'+file,'utf8'));
}
const objects=new Map();
const env={
 ADMIN_EMAIL:'organizer@example.test',
 DB:{prepare(sql){let args=[];return {
  bind(...values){args=values;return this},
  async first(){return db.prepare(sql).get(...args)||null},
  async all(){return {results:db.prepare(sql).all(...args)}},
  async run(){const result=db.prepare(sql).run(...args);return {...result,meta:{changes:result.changes}}},
 }}},
 BUCKET:{async put(key,bytes){objects.set(key,bytes)},async get(key){return objects.has(key)?{body:objects.get(key)}:null},async delete(key){objects.delete(key)}},
};
const data={
 title:'Sustainable water study',category:'science-technology',contact:'student@example.test',
 supervisor:'Research Advisor',supervisorContact:'teacher@example.test',
 members:[{name:'Student One',grade:'8',school:'School A'},{name:'Student Two',grade:'10',school:'School B'}],
 ack:true,paymentDeclared:true,rulebookVersion:RESEARCH_VERSION,
};
const photo=new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=','base64')],'photo.png',{type:'image/png'});
let now=Date.parse('2026-11-26T10:00:00+07:00');
const originalNow=Date.now;
Date.now=()=>now;
let passed=0;
async function check(label,fn){await fn();passed++;console.log('PASS',label)}
async function call(path,body,user='a',extra={}){
 if(path==='/api/entry'&&body?.submit){
  const form=new FormData();form.set('entry',JSON.stringify(body));form.set('photo',photo);body=form;
 }
 return api(new Request('https://portal.test'+path,{
  method:body?'POST':'GET',
  headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user==='admin'?'organizer@example.test':user+'@example.test',...extra},
  body:body instanceof FormData?body:body?JSON.stringify(body):undefined,
 }),env);
}
async function upload(kind,name,bytes='%PDF-1.7 sample',user='a'){
 const body=new FormData();body.set('kind',kind);body.set('file',new File([bytes],name));return call('/api/upload',body,user);
}
async function me(user='a'){return (await (await call('/api/me',null,user)).json()).entry}
try {
 await check('Cross-school and mixed SMP/SMA teams of two are accepted',()=>{
  const result=validate(data,true);assert.equal(result.members.length,2);assert.equal(result.division,'MIXED');
  assert.equal(validate({...data,members:[data.members[0]],category:'social-sciences'},true).category,'social-sciences');
 });
 await check('Invalid grades, team sizes, categories, and missing acknowledgments are rejected',()=>{
  for(const changed of [
   {members:[{...data.members[0],grade:'11'}]}, {members:[{...data.members[0],grade:'6'}]},
   {members:[...data.members,data.members[0]]}, {category:'A'}, {members:[{name:'Student',grade:'8'}]},
   {ack:false}, {rulebookVersion:''}, {paymentDeclared:false},
  ])assert.throws(()=>validate({...data,...changed},true));
 });
 await check('Previous stored fields and full rosters survive normalization',()=>{
  const old={title:'Previous entry',members:[{name:'One',grade:'11'},{name:'Two',grade:'9'},{name:'Three',grade:'8'}],school:'Previous School',abstract:'Saved abstract',track:'B',ack:true};
  const draft=normalizeResearchDraft(old);
  assert.equal(draft.members.length,3);assert.equal(draft.members[0].school,'Previous School');
  assert.equal(draft.abstract,'Saved abstract');assert.equal(draft.ack,false);assert.equal(draft.track,'B');
  assert.throws(()=>validate(draft,true));
 });
 await check('Identity, branch privacy, and cross-site write protections remain enforced',async()=>{
  assert.equal((await api(new Request('https://portal.test/api/me'),env)).status,401);
  assert.equal((await call('/api/entry',{data},'a',{origin:'https://attacker.test'})).status,403);
  assert.equal((await call('/api/admin')).status,403);
 });
 await check('Proposal is required before registration and supports draft uploads',async()=>{
  assert.equal((await call('/api/entry',{data,submit:true})).status,400);
  assert.equal((await call('/api/entry',{data})).status,200);
  assert.equal((await upload('proposal','proposal.pdf')).status,200);
  assert.equal((await call('/api/entry',{data,submit:true})).status,200);
  assert.equal((await me()).status,'registered');
 });
 await check('Saved proposal, photo, and entry are isolated from other accounts',async()=>{
  const entry=await me();
  assert.equal((await call('/api/file?entry='+entry.id+'&kind=proposal',null,'b')).status,404);
  assert.equal((await call('/api/file?entry='+entry.id+'&kind=proposal',null,'admin')).status,200);
  assert.equal(await me('b'),null);
 });
 await check('Capacity rejects a second account while allowing existing registration updates',async()=>{
  db.prepare("INSERT INTO event_application_limits VALUES ('research',1)").run();
  assert.equal((await call('/api/entry',{data},'b')).status,200);
  assert.equal((await upload('proposal','proposal.pdf','%PDF-1.7 sample','b')).status,200);
  assert.equal((await call('/api/entry',{data,submit:true},'b')).status,409);
  assert.equal((await call('/api/entry',{data:{...data,title:'Updated title'}})).status,200);
  assert.equal((await me()).data.title,'Updated title');
  db.prepare("DELETE FROM event_application_limits WHERE branch_id='research'").run();
 });
 await check('December 18 end-of-day boundary closes registration and proposal replacements',async()=>{
  now=APPLICATION_CLOSE;assert.equal((await call('/api/entry',{data})).status,200);
  now=APPLICATION_CLOSE+1;assert.equal((await call('/api/entry',{data})).status,400);
  assert.equal((await upload('proposal','updated.pdf')).status,403);
 });
 await check('Paper uploads open December 6 for registered applicants without semifinal screening',async()=>{
  now=PAPER_OPEN-1;assert.equal((await upload('paper_pdf','paper.pdf')).status,403);
  now=PAPER_OPEN;assert.equal((await upload('paper_pdf','paper.pdf')).status,200);
  assert.equal((await upload('paper_docx','paper.docx',new Uint8Array([80,75,3,4]))).status,200);
 });
 await check('New declarations are required and retired CL forms are excluded',async()=>{
  assert.equal((await call('/api/submit',{stage:'phase2'})).status,400);
  assert.equal((await upload('cl1','old.pdf')).status,400);
  assert.equal((await upload('originality','originality.pdf')).status,200);
  assert.equal((await call('/api/submit',{stage:'phase2'})).status,400);
  assert.equal((await upload('endorsement','endorsement.pdf')).status,200);
  assert.equal((await call('/api/submit',{stage:'phase2'})).status,200);
  assert.ok((await me()).phase2);
 });
 await check('A single paper format satisfies the paper requirement',async()=>{
  db.prepare("DELETE FROM uploads WHERE entry=? AND kind='paper_docx'").run((await me()).id);
  assert.equal((await call('/api/submit',{stage:'phase2'})).status,200);
 });
 await check('Files reject incorrect signatures and persist replacements privately',async()=>{
  assert.equal((await upload('paper_pdf','invalid.pdf','invalid')).status,400);
  assert.equal((await upload('paper_pdf','invalid.exe')).status,400);
  assert.equal((await upload('paper_pdf','updated.pdf')).status,200);
  assert.equal((await me()).files.find(file=>file.kind==='paper_pdf').name,'updated.pdf');
 });
 await check('Tentative January 10 deadline is enforced at the exact WIB boundary',async()=>{
  assert.equal(PAPER_CLOSE,Date.parse('2027-01-10T23:59:59.999+07:00'));
  now=PAPER_CLOSE;assert.equal((await call('/api/submit',{stage:'phase2'})).status,200);
  now=PAPER_CLOSE+1;assert.equal((await call('/api/submit',{stage:'phase2'})).status,403);
  assert.equal((await upload('paper_pdf','late.pdf')).status,403);
 });
 await check('Exhibition approval requires received documents and verified payment',async()=>{
  const entry=await me();
  assert.equal((await call('/api/admin',{id:entry.id,status:'semifinalist',payment:'not_verified'},'admin')).status,400);
  assert.equal((await call('/api/admin',{id:entry.id,status:'semifinalist',payment:'verified'},'admin')).status,200);
 });
 await check('Poster backup supports exhibition entrants and slides require a finalist',async()=>{
  assert.equal((await upload('poster','poster-A1.pdf')).status,200);
  assert.equal((await upload('slides_pdf','slides.pdf')).status,403);
  const entry=await me();
  assert.equal((await call('/api/admin',{id:entry.id,status:'finalist',payment:'verified'},'admin')).status,200);
  assert.equal((await upload('slides_pdf','slides.pdf')).status,200);
  assert.equal((await call('/api/submit',{stage:'final'})).status,200);
 });
 await check('Finalist selection is capped at five entries atomically',async()=>{
  for(let i=1;i<=4;i++)db.prepare("INSERT INTO entries (id,owner,email,data,status,phase2,payment,created,updated) VALUES(?,?,?,?,?,?,?,?,?)")
   .run('F'+i,'f'+i,'f'+i+'@example.test',JSON.stringify(data),'finalist','received','verified','now','now');
  db.prepare("UPDATE entries SET status='registered',phase2='received',payment='verified' WHERE owner='b'").run();
  const entry=await me('b');
  assert.equal((await call('/api/admin',{id:entry.id,status:'finalist',payment:'verified'},'admin')).status,409);
 });
 console.log(passed+' research workflow checks passed. Synthetic records only.');
}finally{Date.now=originalNow;db.close()}
