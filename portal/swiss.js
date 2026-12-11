// Arbiter-confirmed Swiss rounds. No knockout elimination or invented tie-break policy.
export function validateSwiss(data){
 if(!data||!Array.isArray(data.players)||data.players.length>256||!Array.isArray(data.rounds)||data.rounds.length>30)throw Error('Provide up to 256 players and 30 rounds.');
 const players=data.players.map(p=>{if(typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>100)throw Error('Every player needs a unique identifier and name.');return {id:p.id,name:p.name.trim()};});
 const ids=new Set(players.map(p=>p.id));if(ids.size!==players.length)throw Error('Player identifiers must be unique.');
 const seen=new Set(),byes=new Set();
 const rounds=data.rounds.map((round,i)=>{if(!Array.isArray(round)||round.length>128)throw Error('Invalid round.');const used=new Set();return round.map(m=>{
  if(!ids.has(m.white)||used.has(m.white)||m.black===m.white||(m.black!==null&&(!ids.has(m.black)||used.has(m.black))))throw Error('A player can appear only once in a round.');used.add(m.white);if(m.black)used.add(m.black);
  if(!['','1-0','0-1','0.5-0.5','bye'].includes(m.result)||(!m.black&&m.result!=='bye')||(m.black&&m.result==='bye'))throw Error('Use 1-0, 0-1, 0.5-0.5, or a bye.');
  if(m.black){const key=[m.white,m.black].sort().join(':');if(seen.has(key))throw Error('Swiss pairings cannot repeat an opponent.');seen.add(key);}else{if(byes.has(m.white))throw Error('A player cannot receive a second pairing bye.');byes.add(m.white);}
  if(i<data.rounds.length-1&&!m.result)throw Error('Complete previous rounds before publishing the next round.');
  return {white:m.white,black:m.black,result:m.result};
 });});
 const byePoints=data.byePoints??1;if(![0,0.5,1].includes(byePoints))throw Error('Select bye points: 0, 0.5 or 1.');
 return {players,rounds,byePoints};
}
export function swissStandings(data){
 const rows=new Map(data.players.map(p=>[p.id,{...p,points:0,played:0,wins:0,draws:0,losses:0,byes:0,opponents:[]}]));
 for(const round of data.rounds)for(const m of round){const a=rows.get(m.white),b=rows.get(m.black);if(!a||!m.result)continue;if(!b){a.points+=data.byePoints??1;a.byes++;continue;}a.played++;b.played++;a.opponents.push(b.id);b.opponents.push(a.id);if(m.result==='0.5-0.5'){a.points+=.5;b.points+=.5;a.draws++;b.draws++;}else{const w=m.result==='1-0'?a:b,l=w===a?b:a;w.points++;w.wins++;l.losses++;}}
 return [...rows.values()].map(({opponents,...r})=>({...r,buchholz:opponents.reduce((sum,id)=>sum+rows.get(id).points,0)})).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
}
