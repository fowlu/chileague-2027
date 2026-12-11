// Source: Buibui's FUTSAL C LEAGUE XLS attachment, sent 26 November 2026.
// RUNDOWN SMA K18:M24 and K30:M31; RUNDOWN SD SMA K20:M26.
// Preserve the B-vs-B and C-vs-C quarterfinal pairings exactly as supplied.
// Divisions follow the current published Futsal eligibility: SD, SMP and SMA.
export function futsalGraph(division) {
 if(!['SD','SMP','SMA'].includes(division))throw Error('Select SD, SMP or SMA.');
 const nodes=[],edges=[];
 const node=(id,title,x,y,slots,day)=>nodes.push({id,title,x,y,slots,day});
 const edge=(from,to,label)=>edges.push({from,to,label});
 if(division==='SMA'){
  const slots=[['Winner Group A','Runner-up Group D'],['Winner Group B','Runner-up Group B'],['Winner Group C','Runner-up Group C'],['Winner Group D','Runner-up Group A']];
  slots.forEach((s,i)=>node('p'+(25+i),'Quarterfinal · Match '+(25+i),20,85+i*175,s,'Thursday'));
  node('p29','Semifinal · Match 29',340,172,['Winner Match 25','Winner Match 26'],'Thursday');
  node('p30','Semifinal · Match 30',340,522,['Winner Match 27','Winner Match 28'],'Thursday');
  node('p32','Final · Match 32',660,260,['Winner Match 29','Winner Match 30'],'Friday');
  node('p31','Third place · Match 31',660,610,['Loser Match 29','Loser Match 30'],'Friday');
  for(let i=0;i<4;i++)edge('p'+(25+i),i<2?'p29':'p30','Winner');
  for(const id of ['p29','p30']){edge(id,'p32','Winner');edge(id,'p31','Loser');}
  return {nodes,edges,width:930,height:820,columns:['Quarterfinals','Semifinals','Final & third place'],summary:'Eight group qualifiers enter the quarterfinals. The semifinal winners contest the final; the other semifinalists play for third place.'};
 }
 const first=division==='SD'?25:27,a=division==='SD'?'A':'C',b=division==='SD'?'B':'D';
 node('p'+first,'Semifinal · Match '+first,20,135,['Winner Group '+a,'Runner-up Group '+b],'Thursday');
 node('p'+(first+1),'Semifinal · Match '+(first+1),20,485,['Winner Group '+b,'Runner-up Group '+a],'Thursday');
 node('final','Final',340,222,['Winner Match '+first,'Winner Match '+(first+1)],'Friday');
 node('third','Third place',340,572,['Loser Match '+first,'Loser Match '+(first+1)],'Thursday');
 for(const id of ['p'+first,'p'+(first+1)]){edge(id,'final','Winner');edge(id,'third','Loser');}
 return {nodes,edges,width:610,height:780,columns:['Semifinals','Final & third place'],summary:'Four qualifiers from Groups '+a+' and '+b+' enter the semifinals. The semifinal winners contest the final; the other semifinalists play for third place.'};
}

export function mountFutsalBracket(host){
 if(!host)return;let division='SMA',selected='';
 const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;};
 const controls=el('div','','esports-controls'),switches=el('div','','bracket-switch');switches.setAttribute('role','group');switches.setAttribute('aria-label','Futsal division');
 for(const key of ['SMA','SMP','SD']){const b=el('button',key);b.type='button';b.dataset.division=key;b.onclick=()=>{division=key;selected='';render();};switches.append(b);}controls.append(switches);
 const intro=el('p','','intro'),links=el('p','','table-status'),schedule=el('a','Futsal timetable'),draws=el('a','Published team draws and scores');schedule.href='/#schedule=futsal';draws.href='#team-draws';links.append(schedule,document.createTextNode(' · '),draws);
 const scroll=el('div','','esports-scroll'),canvas=el('div','','esports-canvas'),details=el('section','','esports-details');scroll.tabIndex=0;scroll.setAttribute('aria-label','Scrollable Futsal elimination bracket');scroll.append(canvas);details.setAttribute('aria-live','polite');
 host.replaceChildren(controls,intro,links,scroll,details);
 function render(){
  const graph=futsalGraph(division);canvas.replaceChildren();canvas.style.width=graph.width+'px';canvas.style.height=graph.height+'px';intro.textContent=division+' Futsal · '+graph.summary;
  for(const b of switches.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.division===division));
  graph.columns.forEach((label,i)=>{const h=el('h3',label,'esports-column');h.style.left=(20+320*i)+'px';canvas.append(h);});
  const related=new Set(selected?[selected]:[]);
  function walk(id,forward,seen=new Set()){if(seen.has(id))return;seen.add(id);for(const e of graph.edges){if(e[forward?'from':'to']===id){const next=e[forward?'to':'from'];related.add(next);walk(next,forward,seen);}}}
  if(selected){walk(selected,true);walk(selected,false);}
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',graph.width);svg.setAttribute('height',graph.height);svg.setAttribute('aria-hidden','true');
  for(const e of graph.edges){const a=graph.nodes.find(n=>n.id===e.from),b=graph.nodes.find(n=>n.id===e.to),line=document.createElementNS(svg.namespaceURI,'path'),x=a.x+240,y=a.y+42,mid=(x+b.x)/2;line.setAttribute('d',`M${x},${y} H${mid} V${b.y+42} H${b.x}`);line.setAttribute('class',related.has(a.id)&&related.has(b.id)?'active-path':e.label==='Loser'?'loser-path':'');svg.append(line);}canvas.append(svg);
  for(const n of graph.nodes){const card=el('button','','esports-match');card.type='button';card.style.left=n.x+'px';card.style.top=n.y+'px';card.setAttribute('aria-pressed',String(n.id===selected));card.classList.toggle('route-related',related.has(n.id));card.append(el('strong',n.title),...n.slots.map(s=>el('span',s)));card.onclick=()=>{selected=n.id;render();Array.from(canvas.querySelectorAll('button')).find(b=>b.getAttribute('aria-pressed')==='true')?.focus({preventScroll:true});};canvas.append(card);}
  const match=graph.nodes.find(n=>n.id===selected);details.replaceChildren(el('h3',match?division+' · '+match.title:'Follow the knockout paths'),el('p',match?match.slots.join(' vs ')+'. '+match.day+'.':'Select a match to highlight its qualification and advancement paths. Swipe or scroll horizontally to explore the bracket.'));
  if(match){const routes=graph.edges.filter(e=>e.from===match.id);details.append(el('p',routes.length?routes.map(e=>e.label+' → '+graph.nodes.find(n=>n.id===e.to).title).join(' · '):/Final/.test(match.title)?'Winner: first place. Other finalist: second place.':'Winner: third place.'));const clear=el('button','Clear selection','button outline');clear.type='button';clear.onclick=()=>{selected='';render();};details.append(clear);}
 }
 render();
}
