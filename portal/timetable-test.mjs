import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFile,readdir} from 'node:fs/promises';import worker from '../dist/server/index.js';import {validateSwiss,swissStandings} from './swiss.js';
const db=new DatabaseSync(':memory:');for(const f of (await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort())db.exec(await readFile('drizzle/'+f,'utf8'));
const bucket=new Map();const env={ADMIN_EMAIL:'owner@test.invalid',LOCAL_EVENT_HUB:true,BUCKET:{async put(k,b){bucket.set(k,b)},async get(k){return bucket.has(k)?{body:bucket.get(k)}:null},async delete(k){bucket.delete(k)}},DB:{prepare(sql){const stmt=db.prepare(sql);let args=[];return{bind(...x){args=x;return this},async first(){return stmt.get(...args)},async all(){return {results:stmt.all(...args)}},async run(){return {meta:{changes:stmt.run(...args).changes}}}}}}};
async function call(path,email='',method='GET',body){const h={Origin:'https://test.invalid'};if(email)Object.assign(h,{'oai-authenticated-user-id':email,'oai-authenticated-user-email':email});if(body&&!(body instanceof FormData))h['Content-Type']='application/json';return worker.fetch(new Request('https://test.invalid'+path,{method,headers:h,body:body instanceof FormData?body:body?JSON.stringify(body):undefined}),env);}

const owner='owner@test.invalid',op='sports@test.invalid',secretary='secretary@test.invalid',news='news@test.invalid';
for(const [branch,email]of [['badminton',op],['*',secretary],['announcements',news]])assert.equal((await call('/api/event/operators',owner,'POST',{action:'grant',branch,email})).status,200);
const before=await(await call('/api/event/timetable')).json();assert.equal(before.branches.length,12);assert.equal(before.timezone,'Asia/Jakarta');assert.ok(before.branches.find(b=>b.id==='research').entries.some(e=>e.startDate==='2026-12-18'&&e.startTime==='23:59'));
let data=await(await call('/api/event/timetable?branch=badminton')).json();let b=data.branches[0];
const next={revision:b.revision,entries:[...b.entries,{id:'test-round',title:'Test round',startDate:'2027-01-21',startTime:'10:00',endTime:'11:00',location:'Test court',details:'Synthetic test only',status:'tentative'}]};
assert.equal((await call('/api/event/timetable?branch=badminton','', 'PUT',next)).status,401);
assert.equal((await call('/api/event/timetable?branch=chess',op,'PUT',{revision:0,entries:[]})).status,403);
assert.equal((await call('/api/event/timetable?branch=badminton',news,'PUT',next)).status,403);
assert.equal((await call('/api/event/timetable?branch=badminton',op,'PUT',next)).status,200);
assert.equal((await call('/api/event/timetable?branch=badminton',op,'PUT',next)).status,409);
const after=await(await call('/api/event/timetable')).json();assert.equal(after.branches.find(b=>b.id==='badminton').entries.at(-1).title,'Test round');assert.ok(!JSON.stringify(after).includes(op));assert.deepEqual(after.branches.find(b=>b.id==='basketball'),before.branches.find(b=>b.id==='basketball'));
const rev=b.revision+1;for(const invalid of [{startDate:'2027-02-30'},{startTime:'25:00'},{startDate:'2027-01-22',endDate:'2027-01-21'},{startTime:'12:00',endTime:'11:00'},{title:''}])assert.equal((await call('/api/event/timetable?branch=badminton',op,'PUT',{revision:rev,entries:[{...next.entries.at(-1),...invalid}]})).status,400);
assert.equal((await call('/api/event/timetable?branch=chess',secretary,'PUT',{revision:0,entries:[]})).status,200);
assert.equal((await call('/api/event/timetable?branch=chess',owner,'PUT',{revision:1,entries:[]})).status,200);
assert.equal((await call('/api/event/timetable?branch=unknown')).status,404);
const posts=(await(await call('/api/event/news')).json()).posts;assert.ok(posts.some(p=>p.title==='Badminton timetable updated'));
console.log('PASS public aggregate, per-branch schedule, date/time validation, conflict protection, branch isolation, owner/universal access, news-only denial, and automatic change notice.');
