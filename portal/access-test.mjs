import assert from 'node:assert/strict';
import {serveSite} from './site-handler.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const assets={'/':{body:'PUBLIC SHELL',type:'text/html'},'/rules.json':{body:'PRIVATE RULEBOOK',type:'application/json'},'/downloads/form.pdf':{body:'PRIVATE FORM',type:'application/pdf'},'/assets/photo.jpg':{body:'PHOTO',type:'image/jpeg'}};
const env={ADMIN_EMAIL:'nickchandra9910@gmail.com'};
const call=(path,email)=>serveSite(new Request('https://portal.test'+path,{headers:email?{'oai-authenticated-user-id':'verified-user','oai-authenticated-user-email':email}:{}}),env,assets);
assert.equal((await call('/')).status,200);assert.equal((await call('/overview')).status,200);assert.equal((await call('/assets/photo.jpg')).status,200);
for(const p of ['/registration','/submissions','/rules','/timeline','/about','/map','/organizer','/downloads/form.pdf']){const r=await call(p);assert.equal(r.status,302,p);assert.ok(r.headers.get('location').startsWith('/auth/google?return_to='));assert.match(r.headers.get('cache-control'),/no-store/)}
assert.equal((await call('/rules.json')).status,401);
assert.equal((await call('/organizer','participant@example.test')).status,403);
assert.equal((await call('/organizer','nickchandra9910@gmail.com')).status,200);
assert.equal((await call('/rules.json','participant@example.test')).status,200);
assert.match((await call('/downloads/form.pdf','participant@example.test')).headers.get('cache-control'),/private, no-store/);
console.log('PASS public overview, all protected page/resource URLs, organizer authorization and private caching');
// Run the browser entry point with a minimal DOM to check initial and settled signed-out states.
const nodes=new Map();const node=s=>{if(!nodes.has(s))nodes.set(s,{innerHTML:'',hidden:true,classList:{toggle(){}},style:{}});return nodes.get(s)};
const requests=[];const timetableCalls=[];const sandbox={mountTimetable:(host,branch,title)=>timetableCalls.push({branch,title}),document:{documentElement:{dataset:{}},dispatchEvent(){},querySelector:node,querySelectorAll:()=>[],addEventListener(){},getElementById(){return null}},CustomEvent:class{constructor(name,options){this.type=name;this.detail=options.detail}},location:{hash:'#rules',pathname:'/'},window:{addEventListener(){},scrollTo(){}},fetch:async p=>{requests.push(p);return {ok:false,status:401,json:async()=>({error:'Sign in required.'})}},FormData,structuredClone,setTimeout,clearTimeout,console};
vm.createContext(sandbox);vm.runInContext((await readFile('portal/application-policy.js','utf8')).replaceAll('export ','')+'\n'+(await readFile('portal/research-guidebook.js','utf8')).replaceAll('export ','')+'\n'+(await readFile('portal/app.js','utf8')).replace(/^import .*;\r?\n/gm,''),sandbox);
assert.match(node('#main').innerHTML,/Checking your access/);assert.doesNotMatch(node('#main').innerHTML,/Search the rulebook/);
await new Promise(r=>setTimeout(r,0));assert.deepEqual(requests,['/api/me']);assert.match(node('#main').innerHTML,/Sign in to continue/);
for(const hash of ['#registration','#submissions','#timeline','#about','#map','#organizer','#rule-0']){sandbox.location.hash=hash;vm.runInContext('render()',sandbox);assert.match(node('#main').innerHTML,/Sign in to continue/)}
sandbox.location.hash='#overview';vm.runInContext('render()',sandbox);assert.match(node('#main').innerHTML,/Sustainable Cities and Communities/);assert.match(node('#main').innerHTML,/Question. Investigate. Create/);assert.equal(node('#admin-nav').hidden,true);
assert.ok(timetableCalls.some(c=>c.branch==='research'));
console.log('PASS no protected content flash or anonymous rulebook fetch; all hash routes gated; school gallery public');

assert.match((await call('/map','participant@example.test')).headers.get('content-security-policy'),/https:\/\/tile.openstreetmap.org/);assert.equal((await call('/map','participant@example.test')).headers.get('referrer-policy'),'strict-origin-when-cross-origin');console.log('PASS school map page, tile origin and browser referrer policy');
