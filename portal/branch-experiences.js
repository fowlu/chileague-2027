// Presentation only. All rule text and links continue to come from organizer content.
const concepts={
 basketball:{identity:'Court side',line:'Bring your game.',detail:'The game plan',notes:'Before tip-off',entry:'Enter the court',schedule:'Court calendar',shape:'court'},
 badminton:{identity:'On the rally',line:'Every rally. Every point.',detail:'Your match essentials',notes:'Ready for the rally',entry:'Take your place',schedule:'Match days',shape:'rally'},
 futsal:{identity:'Under the lights',line:'Move as one.',detail:'Inside the competition',notes:'Match-day preparation',entry:'Join the lineup',schedule:'Match calendar',shape:'pitch'},
 volleyball:{identity:'Across the net',line:'One team. One rhythm.',detail:'The exhibition',notes:'On-court essentials',entry:'Team resources',schedule:'Exhibition timetable',shape:'net'},
 padel:{identity:'Find your partner',line:'Two players. One court.',detail:'The court briefing',notes:'Make every game count',entry:'Ready to play?',schedule:'Your court time',shape:'glass'},
 esports:{identity:'Player lobby',line:'Squad up. Step forward.',detail:'Game information',notes:'Before you queue',entry:'Registration terminal',schedule:'Match lobby',shape:'grid'},
 'arm-wrestling':{identity:'At the table',line:'Strength meets resolve.',detail:'Competition briefing',notes:'Before the contest',entry:'Participant resources',schedule:'Competition timetable',shape:'strength'},
 chess:{identity:'Across the board',line:'Think beyond the next move.',detail:'The playing conditions',notes:'At the board',entry:'Player resources',schedule:'Rounds & timetable',shape:'board'},
 dance:{identity:'In the spotlight',line:'Make the stage yours.',detail:'The performance brief',notes:'Before the spotlight',entry:'Your next step',schedule:'From audition to stage',shape:'spotlight'},
 chemun:{identity:'A world of perspectives',line:'Your voice. A wider world.',detail:'Conference brief',notes:'Delegate information',entry:'Delegate resources',schedule:'Conference agenda',shape:'diplomacy'},
 spark:{identity:'Built for possibility',line:'Imagine. Build. Make a difference.',detail:'Innovation brief',notes:'For the makers',entry:'Explore SPARK',schedule:'Innovation calendar',shape:'circuit'},
};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const activityPhotographs={
 basketball:'school-sports.webp',badminton:'activity-badminton.jpg',futsal:'activity-futsal.jpg',volleyball:'activity-volleyball.jpg',padel:'activity-padel.jpg',chess:'activity-chess.jpg',esports:'activity-esports.jpg','arm-wrestling':'activity-arm-wrestling.jpg',dance:'school-arts.jpg',chemun:'research-social-category.jpg',spark:'research-experiment.webp'
};
function arenaPhotograph(id,override){const image=node('img','','arena-photograph');image.src=override||'/assets/'+activityPhotographs[id];image.alt='';image.setAttribute('aria-hidden','true');image.loading='lazy';image.decoding='async';return image;}
export function enhanceBranchExperience(branch,hero,grid,timetable){
 const design=concepts[branch.id];if(!design)return;
 const view=hero.parentElement;view.classList.add('branch-experience');view.dataset.experience=design.shape;
 const copy=hero.querySelector('.branch-hero-copy');
 copy.prepend(node('p',design.identity,'experience-kicker'));
 copy.insertBefore(node('p',design.line,'experience-line'),copy.querySelector('.intro'));
 const detail=grid.querySelector('.branch-panel'),resources=grid.querySelectorAll('.branch-panel')[1]||grid.querySelector('.branch-panel:has(.resources)');
 if(detail?.querySelector('.facts'))detail.querySelector('h2').textContent=design.detail;
 if(detail?.querySelector('h3'))detail.querySelector('h3').textContent=design.notes;
 if(resources)resources.querySelector('h2').textContent=design.entry;
 if(timetable?.querySelector('h2'))timetable.querySelector('h2').textContent=design.schedule;
 const areas=[['Overview',detail],['Timetable',timetable],['Rules & entry',resources]].filter(([,target])=>target);
 const nav=node('nav','','experience-nav');nav.setAttribute('aria-label',branch.name+' page sections');
 for(const [label,target]of areas){const b=node('button',label);b.type='button';b.onclick=()=>{target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});const heading=target.querySelector('h2');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true})};nav.append(b)}
 const entry=hero.parentElement.querySelector('.branch-entry-callout');(entry||hero).after(nav);
 // Use the organizer's actual content, never illustrative scores or invented fixtures.
 const brief=node('section','','experience-brief competition-arena');brief.setAttribute('aria-label',branch.name+' at a glance');
 for(const [label,value]of [['Who can join',branch.eligibility],['When',branch.schedule],['How it works',branch.format]]){
  if(!value)continue;const item=node('article','','experience-brief-item');item.append(node('span',label),node('p',value));brief.append(item);
 }
 if(!brief.children.length){const item=node('article','','experience-brief-item');item.append(node('span','The conference'),node('p',branch.description));brief.append(item)}
 brief.style.setProperty('--brief-columns',String(Math.max(1,brief.children.length)));brief.prepend(arenaPhotograph(branch.id,branch.overviewImage));
 if(brief.children.length)nav.after(brief);
 if(branch.id==='chess'){
  const points=node('section','','chess-points');points.setAttribute('aria-label','Swiss scoring');
  for(const [score,label]of [['1','Win'],['½','Draw'],['0','Loss']]){const item=node('div');item.append(node('strong',score),node('span',label));points.append(item)}
  points.append(node('p','Swiss pairings · Every round is a new position. Players continue after a loss.'));brief.after(points);
 }
 if(branch.id==='chemun'){
  const strip=node('div','','delegate-strip');for(const text of ['Represent','Debate','Collaborate'])strip.append(node('span',text));copy.append(strip);
 }
 if(branch.id==='spark'){
  const strip=node('div','','maker-strip');for(const text of ['Robotics','Automation','Engineering'])strip.append(node('span',text));copy.append(strip);
 }
 // Compact facts at the top are an overview. The complete, unabridged rules remain below.
 grid.classList.add('experience-details');
}
