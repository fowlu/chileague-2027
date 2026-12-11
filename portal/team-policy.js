export const teamBranchLimits = {basketball:[10,12],futsal:[14,14],esports:[5,6],padel:[2,2],badminton:[1,2],research:[1,2],dance:[6,12],volleyball:[1,12],chess:[1,1],'arm-wrestling':[1,1],spark:[1,4]};
export function teamRosterLimits(branch){return teamBranchLimits[branch] || [1,50];}
export function teamText(value,max,required=false){
 if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim()))throw Object.assign(Error('Complete required fields within their displayed length limits.'),{status:400});
 return value.trim();
}
export function createTeamDraw(ids){
 if(!Array.isArray(ids)||ids.length<2||ids.length>32||new Set(ids).size!==ids.length)throw Error('Select 2–32 distinct accepted team entries.');
 // A draw is created explicitly by the owner. Byes preserve the supplied seed
 // order; no inferred draw, score or qualification is treated as official.
 let size=2;while(size<ids.length)size*=2;
 const slots=Array.from({length:size},(_,i)=>ids[i]||null),rounds=[];
 for(let round=0,count=size/2;count>=1;round++,count/=2){
  rounds.push(Array.from({length:count},(_,i)=>({id:`r${round}m${i}`,a:round?null:slots[i*2],b:round?null:slots[i*2+1],winner:null,score:'',complete:false})));
 }
 return settleTeamDraw({seeds:slots,rounds});
}
export function settleTeamDraw(draw){
 for(let r=0;r<draw.rounds.length;r++)for(let i=0;i<draw.rounds[r].length;i++){
  const match=draw.rounds[r][i];
  if(r){match.a=draw.rounds[r-1][2*i].winner;match.b=draw.rounds[r-1][2*i+1].winner;}
  const feederReady=r===0||[draw.rounds[r-1][2*i],draw.rounds[r-1][2*i+1]].every(m=>m.complete);
  if(!feederReady){match.winner=null;match.complete=false;match.score='';}
  else if(!match.a||!match.b){match.winner=match.a||match.b;match.complete=true;match.score='Bye';}
  else if(match.winner!==match.a&&match.winner!==match.b){match.winner=null;match.complete=false;match.score='';}
 }
 return draw;
}
export function recordTeamMatch(draw,id,winner,score){
 let round,index;
 for(let r=0;r<draw.rounds.length;r++){const i=draw.rounds[r].findIndex(m=>m.id===id);if(i>=0){round=r;index=i;break;}}
 if(round===undefined)throw Error('Choose a match in the selected draw.');
 const m=draw.rounds[round][index];
 if(!m.a||!m.b||![m.a,m.b].includes(winner))throw Error('Choose one of this match’s confirmed teams as the winner.');
 m.winner=winner;m.score=teamText(score,80,true);m.complete=true;
 // Correcting an earlier result invalidates every dependent result, even
 // when one of the downstream teams happens to remain unchanged.
 let child=index;
 for(let r=round+1;r<draw.rounds.length;r++){child=Math.floor(child/2);Object.assign(draw.rounds[r][child],{winner:null,complete:false,score:''});}
 return settleTeamDraw(draw);
}
