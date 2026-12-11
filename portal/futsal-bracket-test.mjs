import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {futsalGraph} from './futsal-bracket.js';
const source=JSON.parse(await readFile('portal/futsal-bracket-reference.json','utf8')).cells;
const translate=s=>s.replace('JUARA GROUP','Winner Group').replace('RUNNER UP','Runner-up Group');
for(const division of ['SMA','SMP','SD']){
 const graph=futsalGraph(division),ids=new Set(graph.nodes.map(n=>n.id));
 assert.equal(ids.size,graph.nodes.length);
 const refs=division==='SMA'?[[25,18],[26,19],[27,20],[28,21]]:division==='SD'?[[25,18],[26,19]]:[[27,20],[28,21]],sheet=source[division==='SMA'?'RUNDOWN SMA':'RUNDOWN SD SMA'];
 for(const [match,row]of refs)assert.deepEqual(graph.nodes.find(n=>n.id==='p'+match).slots,[translate(sheet['K'+row]),translate(sheet['M'+row])]);
 for(const e of graph.edges){assert.ok(ids.has(e.from)&&ids.has(e.to));assert.notEqual(e.from,e.to);}
 const visit=(id,path=[])=>{assert.ok(!path.includes(id));for(const e of graph.edges.filter(e=>e.from===id))visit(e.to,[...path,id]);};graph.nodes.forEach(n=>visit(n.id));
 assert.equal(graph.edges.filter(e=>e.label==='Loser').length,2);
 const terminal=graph.nodes.filter(n=>!graph.edges.some(e=>e.from===n.id));assert.equal(terminal.length,2);
 for(const n of terminal)assert.equal(graph.edges.filter(e=>e.to===n.id).length,2);
 if(division==='SMA'){assert.equal(graph.nodes.length,8);for(let n=25;n<=28;n++)assert.equal(graph.edges.find(e=>e.from==='p'+n).to,n<27?'p29':'p30');assert.ok(graph.edges.filter(e=>e.to==='p31').every(e=>e.label==='Loser'));assert.ok(graph.edges.filter(e=>e.to==='p32').every(e=>e.label==='Winner'));}
 else {assert.equal(graph.nodes.length,4);assert.equal(graph.nodes.find(n=>n.id==='third').day,'Thursday');assert.equal(graph.nodes.find(n=>n.id==='final').day,'Friday');}
}
assert.throws(()=>futsalGraph('unknown'));
const worker=await import('../dist/server/index.js');const r=await worker.default.fetch(new Request('https://test.invalid/api/event/futsal-bracket.js'),{});assert.equal(r.status,200);assert.match(r.headers.get('Content-Type'),/javascript/);
console.log('PASS source-cell qualifier pairings, exact match numbers, acyclic winner/loser paths, medal routes, source weekdays, SD/SMP/SMA eligibility, and public bracket module.');
