// Interactive interpretation of BuiBui's two-page Canva proposal.
// Qualification routes follow the drawn W/L paths. Qualification-to-playoff
// seeding is deliberately not inferred from the unassigned slots.
export function esportsGraph(phase) {
 const nodes = [], edges = [];
 const node = (id,title,x,y,slots) => nodes.push({id,title,x,y,slots});
 const edge = (from,to,label) => edges.push({from,to,label});
 if (phase === 'qualification') {
  for (let i=0;i<8;i++) node('r1-'+i,'Round 1 · Match '+(i+1),20,65+i*104,['Team slot '+(2*i+1),'Team slot '+(2*i+2)]);
  for (const [route,offset,label] of [['w',0,'Winner'],['l',4,'Loser']]) {
   for (let i=0;i<4;i++) {
    const id=route+'2-'+i, y=65+(offset+i)*104;
    node(id,'Round 2 · '+(route==='w'?'Winners':'Recovery')+' '+(i+1),340,y,[label+' of R1 Match '+(2*i+1),label+' of R1 Match '+(2*i+2)]);
    edge('r1-'+(2*i),id,label); edge('r1-'+(2*i+1),id,label);
    node(route+'q-'+i,'Round 3 · Qualifier '+(offset+i+1),660,y,['Winner of '+(route==='w'?'Winners':'Recovery')+' '+(i+1)]);
    edge(id,route+'q-'+i,'Winner');
   }
  }
  return {nodes,edges,width:930,height:920,columns:['Round 1','Round 2 · W / L routes','Round 3 · Qualified slots'],format:'BO1',summary:'Follow the winner and recovery routes through BO1 qualification matches into eight playoff qualification slots.'};
 }
 for(let i=0;i<4;i++) node('qf-'+i,'Quarterfinal '+(i+1),20,90+i*175,['Playoff slot '+(2*i+1),'Playoff slot '+(2*i+2)]);
 for(let i=0;i<2;i++) {
  node('sf-'+i,'Semifinal '+(i+1),340,177+i*350,['Winner of Quarterfinal '+(2*i+1),'Winner of Quarterfinal '+(2*i+2)]);
  edge('qf-'+(2*i),'sf-'+i,'Winner');edge('qf-'+(2*i+1),'sf-'+i,'Winner');
 }
 node('final','Final',660,265,['Winner of Semifinal 1','Winner of Semifinal 2']);
 node('third','Third place',660,615,['Loser of Semifinal 1','Loser of Semifinal 2']);
 for(let i=0;i<2;i++){edge('sf-'+i,'final','Winner');edge('sf-'+i,'third','Loser');}
 return {nodes,edges,width:930,height:830,columns:['Quarterfinals','Semifinals','Medal matches'],format:'BO3',summary:'Eight playoff slots lead through quarterfinals and semifinals to the final. The other semifinalists play for third place. Team names, fixtures, and scores will appear after organizer publication.'};
}

export function mountEsportsBracket(host) {
 let division='SMA', phase='qualification', selected='';
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
 const controls=el('div','','esports-controls');
 function group(label,items,value,onchange) {
  const wrap=el('div','','bracket-switch');wrap.setAttribute('role','group');wrap.setAttribute('aria-label',label);
  for(const [key,text] of items){const b=el('button',text);b.type='button';b.dataset.value=key;b.setAttribute('aria-pressed',String(key===value));b.onclick=()=>onchange(key);wrap.append(b);}return wrap;
 }
 const divisions=group('Esports division',[['SMA','SMA'],['SMP','SMP']],division,key=>{division=key;selected='';render();});
 const phases=group('Tournament stage',[['qualification','Qualifications · BO1'],['playoffs','Playoffs · BO3']],phase,key=>{phase=key;selected='';render();});
 controls.append(divisions,phases);
 const intro=el('p','','intro'),scroll=el('div','','esports-scroll'),canvas=el('div','','esports-canvas'),details=el('section','','esports-details');
 scroll.tabIndex=0;scroll.setAttribute('aria-label','Scrollable Esports tournament bracket');scroll.append(canvas);
 details.setAttribute('aria-live','polite');details.setAttribute('aria-atomic','true');
 host.replaceChildren(controls,intro,scroll,details);
 function render(){
  const graph=esportsGraph(phase);canvas.replaceChildren();canvas.style.width=graph.width+'px';canvas.style.height=graph.height+'px';
  for(const b of divisions.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.value===division));
  for(const b of phases.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.value===phase));
  intro.textContent=division+' Esports · '+graph.summary;
  graph.columns.forEach((label,i)=>{const h=el('h3',label,'esports-column');h.style.left=(20+320*i)+'px';canvas.append(h);});
  const related=new Set(selected?[selected]:[]);
  // Highlight both all preceding feeders and all following routes without
  // turning sibling matches into supposed results or predicting a winner.
  function walk(id,direction,seen=new Set()) {if(seen.has(id))return;seen.add(id);for(const e of graph.edges){if(e[direction==='forward'?'from':'to']===id){const next=e[direction==='forward'?'to':'from'];related.add(next);walk(next,direction,seen);}}}
  if(selected){walk(selected,'forward');walk(selected,'back');}
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',graph.width);svg.setAttribute('height',graph.height);svg.setAttribute('aria-hidden','true');
  for(const e of graph.edges){const a=graph.nodes.find(n=>n.id===e.from),b=graph.nodes.find(n=>n.id===e.to);const line=document.createElementNS(svg.namespaceURI,'path');const x=a.x+240,y=a.y+42,mid=(x+b.x)/2;line.setAttribute('d',`M${x},${y} H${mid} V${b.y+42} H${b.x}`);line.setAttribute('class',related.has(a.id)&&related.has(b.id)?'active-path':e.label==='Loser'?'loser-path':'');svg.append(line);}
  canvas.append(svg);
  for(const n of graph.nodes){const card=el('button','','esports-match');card.type='button';card.style.left=n.x+'px';card.style.top=n.y+'px';card.setAttribute('aria-pressed',String(n.id===selected));card.classList.toggle('route-related',related.has(n.id));card.append(el('strong',n.title),...n.slots.map(s=>el('span',s)));card.onclick=()=>{selected=n.id;render();canvas.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});};canvas.append(card);}
  details.replaceChildren();const match=graph.nodes.find(n=>n.id===selected);
  details.append(el('h3',match?division+' · '+match.title:'Explore the tournament'),el('p',match?'Format: '+graph.format+'. '+match.slots.join(' vs ')+'.':'Select a match to inspect its feeder matches and advancement paths. Swipe or scroll horizontally to view the full bracket.'));
  if(match){const routes=graph.edges.filter(e=>e.from===match.id);details.append(el('p',routes.length?routes.map(e=>e.label+' → '+graph.nodes.find(n=>n.id===e.to).title).join(' · '):phase==='qualification'?'Qualified slot. Playoff position will be assigned by the organizers.':match.id==='final'?'Winner takes first place. The other finalist takes second place.':match.id==='third'?'Winner takes third place.':'Awaiting the next stage.'));const reset=el('button','Clear selection','button outline');reset.type='button';reset.onclick=()=>{selected='';render();};details.append(reset);}
 }
 render();
}
