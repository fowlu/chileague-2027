import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {eventDefaults,validateEventContent} from './event-content.js';
import {esportsGraph} from './esports-bracket.js';
import {canUsePortalApplications} from './branch-applications.js';
import {answerEventRule} from './event-rule-search.js';
import {answerRuleQuestion} from './cheetahbot-knowledge.js';

validateEventContent(eventDefaults);
const db=new DatabaseSync(':memory:');
db.exec(await readFile('drizzle/0002_event_hub.sql','utf8'));
const previous=structuredClone(eventDefaults);
previous.title='Owner title';
for(const branch of previous.branches){branch.registration='';branch.participantNotes='';branch.resources=[];}
previous.branches.find(b=>b.id==='padel').registration='https://example.test/owner-form';
previous.branches.find(b=>b.id==='chess').participantNotes='Owner note';
previous.branches.find(b=>b.id==='dance').staff='https://example.test/private';
db.prepare('INSERT INTO event_site VALUES(1,5,?,?)').run(JSON.stringify(previous),'before');
const migration=await readFile('drizzle/0006_official_registration.sql','utf8');
db.exec(migration);db.exec(migration);
let stored=db.prepare('SELECT * FROM event_site').get();
assert.equal(stored.revision,6);
const content=JSON.parse(stored.content);
assert.equal(content.title,'Owner title');
assert.equal(content.branches.find(b=>b.id==='padel').registration,'https://example.test/owner-form');
assert.equal(content.branches.find(b=>b.id==='chess').participantNotes,'Owner note');
assert.equal(content.branches.find(b=>b.id==='dance').staff,'https://example.test/private');
validateEventContent(content);
for(const branch of eventDefaults.branches.filter(b=>/docs.google.com\/forms/.test(b.registration))){
 assert.equal(canUsePortalApplications(branch),false);
 assert.match(answerEventRule('What is the entry fee?',branch.id,eventDefaults.branches).sources[0][1],/viewform$/);
}
assert.match(answerEventRule('How long is the live performance?','dance',eventDefaults.branches).answer,/1–2 minutes/);
assert.equal(answerRuleQuestion('I cannot access the proposal template').topic,'templates');
assert.ok(answerRuleQuestion('proposal template').sources.some(([,url])=>url.endsWith('.docx')));
for(const phase of ['qualification','playoffs']){
 const {nodes,edges}=esportsGraph(phase);const ids=new Set(nodes.map(n=>n.id));
 assert.equal(ids.size,nodes.length);
 for(const edge of edges){assert.ok(ids.has(edge.from));assert.ok(ids.has(edge.to));assert.notEqual(edge.from,edge.to);}
 const visit=(id,seen=[])=>{assert.ok(!seen.includes(id),'No cyclic advancement');for(const e of edges.filter(e=>e.from===id))visit(e.to,[...seen,id]);};
 nodes.forEach(n=>visit(n.id));
 if(phase==='qualification'){assert.equal(nodes.filter(n=>n.id.startsWith('r1-')).length,8);assert.equal(nodes.filter(n=>n.id.includes('q-')).length,8);assert.equal(edges.filter(e=>e.label==='Loser').length,8);}
 else{assert.equal(nodes.length,8);assert.equal(edges.filter(e=>e.to==='third').length,2);}
}
db.close();
console.log('PASS one-time content migration, owner edits, official external forms, corrected template answers, and acyclic Esports win/loss routes');
