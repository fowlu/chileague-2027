import {mountTimetable} from '/timetable-ui.js';
async function organizerManager(){if(!me?.owner)return '';const data=await api('/api/organizers');return `<section class="panel owner-access"><div class="section-kicker">Owner controls · Private</div><h2>Organizer access</h2><p>Only you can view and change this list. Added organizers can review registrations, abstracts, and uploaded files. They cannot grant access to anyone else.</p><form id="grant-organizer-form"><label class="field">Organizer email<input name="organizer-email" type="email" required autocomplete="off" placeholder="organizer@example.com"></label><button class="btn" type="submit">Grant organizer access</button></form><p class="help">Use the exact email used for sign-in. Revocation applies to subsequent requests. No invitation email is sent.</p><div class="owner-access-list">${data.organizers.length?data.organizers.map(x=>`<div><span>${esc(x.email)}</span><button class="btn light small" data-revoke-organizer="${esc(x.email)}">Revoke access</button></div>`).join(''):'<p class="help">No additional organizers have access.</p>'}</div></section>`}
function schoolMapPanel(compact=false){const destination=encodeURIComponent('Cita Hati Christian School, Jl. Kejawan Putih Barat 28-30, Pakuwon City, Surabaya');const open='https://www.google.com/maps/search/?api=1&query='+destination;const directions='https://www.google.com/maps/dir/?api=1&destination='+destination;return `<section class="school-map-panel ${compact?'map-compact':''}"><div class="map-information"><div class="section-kicker">Visit our host school</div><h2>Cita Hati<br>East Campus</h2><div class="map-address"><span aria-hidden="true">⌖</span><address>Jl. Kejawan Putih Barat 28–30<br>Pakuwon City (Laguna Indah)<br>Surabaya, Jawa Timur 60112</address></div><a class="map-contact" href="https://wa.me/6281310007451" target="_blank" rel="noopener">+62 813 1000 7451 ↗</a><a class="map-contact" href="mailto:info@bchati.sch.id">info@bchati.sch.id</a><div class="map-actions"><a class="btn orange" href="${directions}" target="_blank" rel="noopener noreferrer">Get directions ↗</a><a class="map-open" href="${open}" target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a></div>${compact?'<a class="map-detail" href="#map">View Map & Directions page →</a>':'<p class="map-help">For ChiLeague arrival and check-in questions, contact <a href="https://wa.me/6285236044789" target="_blank" rel="noopener">Nicholas Chandra ↗</a>.</p>'}</div><div class="map-frame"><div data-campus-map class="campus-map" role="region" aria-label="Interactive map of Cita Hati East Campus, Surabaya"></div><a class="map-fallback" href="${open}" target="_blank" rel="noopener noreferrer">Open map in a new tab ↗</a></div></section>`}
function schoolMap(){return head('Find Cita Hati East Campus.','Map, directions, and the official senior campus contact details.')+'<div class="map-breadcrumb"><a href="#about">← Back to Campus & Contact</a></div>'+schoolMapPanel()+``}
import {applicationIssues,revisionState,normalizeResearchDraft,RESEARCH_CATEGORIES,RESEARCH_VERSION} from '/application-policy.js';
import {researchPayment,researchGuidebookUrl,researchGuidebookSchedule,researchGuidebookSections,researchTemplates} from '/research-guidebook.js';
function researchPaymentDetails(){return `<div class="research-payment-details"><p class="payment-total">Transfer exactly <strong>${esc(researchPayment.displayAmount)}</strong> per entry</p><p>Rp200.000 registration fee + Rp67 identification code (kode belakang 67).</p><dl><div><dt>Bank</dt><dd>${esc(researchPayment.bank)}</dd></div><div><dt>Account number</dt><dd class="payment-account">${esc(researchPayment.account)}</dd></div><div><dt>Account holder</dt><dd>${esc(researchPayment.accountHolder)}</dd></div><div><dt>Transfer reference (Berita)</dt><dd><code>${esc(researchPayment.reference)}</code></dd></div></dl><p class="help">Replace (title) with your research title and school with your school name. Retain your payment proof. Payment is verified by the organizer.</p></div>`;}
function researchPaymentPanel(){return '<section class="panel research-payment" id="research-payment"><h2>Research registration payment</h2>'+researchPaymentDetails()+'</section>';}
function templateDownloads(){return `<section class="panel research-templates" id="research-templates"><h2>Research templates and forms</h2><p>Download an editable Word file or a PDF reference. Complete and sign the declaration and advisor endorsement before uploading them.</p><div class="template-downloads">${researchTemplates.map(([title,file,note])=>`<article><h3>${esc(title)}</h3><p>${esc(note)}</p><div class="row"><a class="btn light small" href="/assets/${file}.docx" download>Word ↓</a><a class="btn light small" href="/assets/${file}.pdf" download>PDF ↓</a></div></article>`).join('')}</div><p class="help">The proposal template was prepared for this portal using the official guidebook requirements. The paper and signed-form templates are reproduced from the <a href="https://drive.google.com/drive/folders/1vqnwaE466PN5owklPRS7xbDQFGBzdCwl" target="_blank" rel="noopener">official document folder ↗</a>. The guidebook governs the competition requirements.</p></section>`;}
// Netlify can preserve the callback query on its final redirect. The code is
// already exchanged server-side; remove it before rendering links or history.
if(typeof location.search==='string'&&location.search){const cleanUrl=new URL(location.href);let cleaned=false;for(const key of ['code','error','error_code','error_description'])if(cleanUrl.searchParams.has(key)){cleanUrl.searchParams.delete(key);cleaned=true}if(cleaned)history.replaceState(null,'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash)}
function revisionPolicy(){return head('Registration updates','Complete your entry before 18 December 2026.')+'<section class="panel"><p>You may update registration details and replace your proposal and payment proof through 18 December 2026, 23:59 WIB. Each participant or team may enter one project.</p><p>The paper and supporting documents have a separate submission window, from 6 December 2026 to 10 January 2027 (tentative).</p><a href="#rules">Read the official guidebook ↗</a></section>'}
function schoolIdentity(){return `<section class="school-identity"><div class="identity-heading"><img src="/assets/school-logo-reference.png" alt="Buah Hati and Cita Hati school identity" width="150" height="69"><div><div class="section-kicker">Cita Hati · Inquiry in action</div><h2>Question. Investigate. Create.</h2></div><a href="https://bchati.sch.id/citahati/student-life/" target="_blank" rel="noopener">Explore science at Cita Hati ↗</a></div><div class="school-story"><div><div class="section-kicker">Research begins with curiosity</div><h3>Ideas become stronger<br>when you test them.</h3><p>Cita Hati describes its science learning through hands-on projects, inquiry, and laboratory exploration. Students are encouraged to question, investigate, and innovate.</p><p>ChiLeague gives young researchers a structured path to turn a question into a study, an engineering solution, or a social intervention—and defend the evidence behind it.</p><div class="school-values"><span>Scientific inquiry</span><span>Creative engineering</span><span>Ethical research</span></div></div><figure class="student-portrait"><img src="/assets/research-experiment.webp" alt="Cita Hati senior students exploring robotic arms in a school laboratory" loading="lazy"><figcaption>Engineering exploration · Cita Hati official science gallery</figcaption></figure></div><div class="school-gallery research-gallery"><figure><img src="/assets/research-microscopy.jpg" alt="A Cita Hati student examining a specimen through a microscope" loading="lazy"><figcaption><strong>Observe with precision</strong><span>Microscopy · school science learning</span></figcaption></figure><figure><img src="/assets/research-investigation.jpg" alt="Cita Hati students with plant specimens in a greenhouse learning space" loading="lazy"><figcaption><strong>Investigate the living world</strong><span>Plant exploration · school science learning</span></figcaption></figure><figure><img src="/assets/science.jpg" alt="Cita Hati senior students conducting a shared laboratory activity" loading="lazy"><figcaption><strong>Develop ideas together</strong><span>Collaborative laboratory learning</span></figcaption></figure></div></section>`}
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let me=null,authReady=false,screen='overview',stage='phase2',draft=null,adminRows=[];

function toast(t,error=false){const x=$('#toast');x.textContent=t;x.className=error?'error':'';x.style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>x.style.display='none',6500)}
async function api(path,body){const res=await fetch(path,body instanceof FormData?{method:'POST',body}:body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});let data;try{data=await res.json()}catch{throw Error('The service did not return a valid response. Please try again.')}if(!res.ok)throw Object.assign(Error(data.error||'Request failed.'),{status:res.status,issues:data.issues||[]});return data}
async function refresh(){try{me=await api('/api/me');$('#account').innerHTML=`<span class="account-name">${esc(me.email)} <a href="/auth/signout?return_to=/" target="_top">Sign out</a></span>`;$('#admin-nav').hidden=!me.admin}catch(e){me=null;$('#admin-nav').hidden=true;$('#account').innerHTML='<a class="sign-in" href="/auth/google?return_to=/research/" target="_top">Continue with Google ↗</a>';if(e.status!==401)toast(e.message,true)}finally{authReady=true;document.documentElement.dataset.signedIn=String(!!me);document.dispatchEvent(new CustomEvent('portal:identity',{detail:{signedIn:!!me}}))}}

function head(title,subtitle,tag='2027 EDITION'){return `<div class="page-head"><div><div class="eyebrow">ChiLeague Research</div><h1>${title}</h1><p>${subtitle}</p></div><span class="season-tag">${tag}</span></div>`}
function stateName(){return ({draft:'Draft saved',registered:'Registration submitted',semifinalist:'Poster Exhibition approved',finalist:'Final Presentation finalist',not_selected:'Not selected'})[me?.entry?.status]||'Not registered'}
function badge(s){return `<span class="badge ${['semifinalist','finalist'].includes(s)?'green':''}">${esc(({draft:'Draft',registered:'Registered',semifinalist:'Poster Exhibition approved',finalist:'Final Presentation finalist',not_selected:'Not selected'})[s]||s)}</span>`}
function overview(){
 return head('CHiLeague Research 2027','Sustainable Cities and Communities · SDG 11')+`<section class="hero modern-hero"><div class="hero-copy"><div class="eyebrow">Cita Hati · East Campus</div><h2>Research for a<br><span>greater tomorrow.</span></h2><p>Explore how science, technology, and social research can make cities and communities safer, more inclusive, and more sustainable.</p><div class="hero-actions"><a class="btn orange" href="${researchGuidebookUrl}" target="_blank" rel="noopener">Official guidebook (PDF) ↗</a><a class="hero-secondary" href="#rules">Read the rules →</a></div><div class="hero-points"><span>Grades 7–10</span><span>Individual or teams of two</span></div></div><figure class="hero-visual research-banner-visual"><img src="/assets/chileague-research-banner-2027-v2.png" alt="CHiLeague Research: scientific inquiry for sustainable cities, inclusive transport and green communities" fetchpriority="high"></figure></section><div class="quick-facts"><div><span>Registration</span><strong>16 Nov – 18 Dec 2026</strong></div><div><span>Transfer amount</span><strong>Rp200.067 per entry</strong></div><div><span>Poster exhibition</span><strong>28 January 2027</strong></div><a href="#timeline">Explore all dates <span>↗</span></a></div><div class="section-title track-heading"><h2>Research categories</h2></div><div class="tracks"><a class="track track-science" href="#rules"><span class="track-label">Discover · Experiment · Innovate</span><h3>Science &amp; Technology</h3><p>Investigate scientific questions or develop technical solutions connected to SDG 11.</p></a><a class="track track-social" href="#rules"><span class="track-label">Observe · Understand · Connect</span><h3>Social Sciences</h3><p>Investigate how people, institutions, and communities can contribute to sustainable cities.</p></a></div>`+researchPaymentPanel()+templateDownloads()+schoolIdentity();
}
function signIn(){const destination=location.pathname.replace(/\/$/,'')==='/research'?'/research/#'+(screen||'overview'):'/#'+(screen||'overview');return `<section class="panel empty auth-gate"><div class="symbol">◈</div><div class="section-kicker">Participant access</div><h2>Sign in to continue.</h2><p>The overview is open to everyone. Registration, submissions, the rulebook, timeline, and campus pages require sign-in. Use the same Team Leader account throughout the competition.</p><a class="btn" href="/auth/google?return_to=${encodeURIComponent(destination)}" target="_top">Continue with Google ↗</a><a class="gate-back" href="#overview">Return to the public overview</a></section>`}
function field(label,key,value='',type='text',help=''){return `<label class="field">${label}<input name="${key}" type="${type}" value="${esc(value)}" maxlength="${key==='title'?250:300}">${help?`<span class="help">${help}</span>`:''}</label>`}
function select(label,key,options,value){return `<label class="field">${label}<select name="${key}"><option value="">Select…</option>${Object.entries(options).map(([k,v])=>`<option value="${k}" ${k===value?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`}
function defaultDraft(){return normalizeResearchDraft({});}

function memberRows(){
 const locked=!revisionState(me?.entry).canSave||!!me?.team;
 return draft.members.map((member,index)=>`<div class="member-row">
 <label class="field">${index===0?'Team Leader':'Team Member '+(index+1)} *
 <input data-member="${index}" data-key="name" value="${esc(member.name)}" maxlength="150" ${locked?'readonly':''}></label>
 <label class="field">Grade *
 <select data-member="${index}" data-key="grade" ${locked?'disabled':''}><option value="">Select</option>
 ${['7','8','9','10'].map(grade=>`<option value="${grade}" ${grade===String(member.grade)?'selected':''}>${grade}</option>`).join('')}</select></label>
 <label class="field">Student’s school *
 <input data-member="${index}" data-key="school" value="${esc(member.school)}" maxlength="180" ${locked?'readonly':''}></label>
 <button type="button" class="btn light small" data-remove="${index}" aria-label="Remove team member ${index+1}" ${index===0||locked?'disabled':''}>Remove</button></div>`).join('');
}

function registration(){
 if(!me)return head('Research registration','Begin your research journey.')+signIn();
 draft=draft||normalizeResearchDraft(me.entry?.data);
 if(me.team){draft.members=me.team.members.map(member=>({...member}));draft.school=draft.members[0]?.school||draft.school;}
 const data=draft, state=revisionState(me.entry);
 const submitted=me.entry && me.entry.status!=='draft';
 const proposal=me.entry?.files.find(file=>file.kind==='proposal');
 const payment=me.entry?.files.find(file=>file.kind==='receipt');
 const legacy=me.entry && me.entry.data.rulebookVersion!==RESEARCH_VERSION;
 return head('Introduce your research.','Grades 7–10 · Individual or team of two · SDG 11',stateName())+`
 <div class="notice">Registration and proposal submission close on 18 December 2026. The portal accepts submissions through 23:59 WIB. ${state.canSave?'You can save a draft and update your details before the cutoff.':'Self-service registration updates are closed. Contact the organizer for assistance.'}</div>
 ${legacy?'<div class="notice">Review your saved entry against the current guidebook. Confirm the category, eligible students, school details, proposal, and payment before submitting.</div>':''}
 ${me.team?`<div class="notice">Linked team <strong>${esc(me.team.name)}</strong>. This submission includes every confirmed member account. Manage your roster and member profiles in <a href="/api/community#team=${encodeURIComponent(me.team.id)}">your team space</a> before submitting. The roster locks after registration.</div>`:'<p class="help"><a href="/api/community?branch=research#create">Set up member accounts and a shared team page</a> before registering, or continue with this registration form.</p>'}
 <div id="application-errors" class="application-errors" role="alert" tabindex="-1" hidden></div>
 <form id="registration-form">
 <section class="panel form-section"><h2>Project and advisor</h2><div class="field-grid">
 ${field('Research title *','title',data.title)}
 ${select('Research category *','category',RESEARCH_CATEGORIES,data.category)}
 ${field('Team Leader email or WhatsApp *','contact',data.contact)}
 ${field('Research advisor name *','supervisor',data.supervisor)}
 ${field('Advisor email or WhatsApp *','supervisorContact',data.supervisorContact)}
 </div><p class="help">Every project must demonstrate a meaningful connection to SDG 11, Sustainable Cities and Communities.</p></section>
 <section class="panel form-section"><h2>Student participants</h2>
 <p class="help">Enter individually or as a team of two students in Grades 7–10. Students may attend different schools, and SMP and SMA students may form a team together.</p>
 <div id="members" class="members">${memberRows()}</div>
 <button type="button" class="btn light small" id="add-member" ${data.members.length>=2||!state.canSave||me.team?'disabled':''}>+ Add team member</button></section>
 <section class="panel form-section"><h2>Research proposal</h2>
 <p>Maximum 3 pages, covering the introduction, proposed methodology, expected contribution, and references.</p>
 <p class="help">A4 · Times New Roman 12 pt · 1.5 spacing · 2.54 cm margins · Justified · APA 7. Upload PDF or Word, up to 10 MB.</p>
 ${proposal?`<p><a href="/api/file?entry=${encodeURIComponent(me.entry.id)}&kind=proposal">Saved proposal · ${esc(proposal.name)} ↗</a></p>`:''}
 <label class="field">${proposal?'Replace proposal':'Upload research proposal *'}<input type="file" name="proposal" accept=".pdf,.docx"></label>
 <div class="row"><a href="/assets/CHiLeague_2027_Research_Proposal_Template.docx" download>Download proposal template (Word) ↓</a><a href="/assets/CHiLeague_2027_Research_Proposal_Template.pdf" download>PDF reference ↓</a></div><p class="help">Portal template following the official guidebook’s proposal requirements.</p></section>
 <section class="panel form-section"><h2>Registration payment</h2>
 ${researchPaymentDetails()}
 <label class="check"><input name="paymentDeclared" type="checkbox" ${data.paymentDeclared?'checked':''}>I confirm that Rp200.067 has been transferred using the bank details and reference above.</label>
 ${payment?`<p><a href="/api/file?entry=${encodeURIComponent(me.entry.id)}&kind=receipt">Saved payment proof · ${esc(payment.name)} ↗</a></p>`:''}
 <label class="field">Payment proof (optional)<input type="file" name="receipt" accept=".pdf,.png,.jpg,.jpeg"></label></section>
 <section class="panel form-section"><h2>Guidebook acknowledgment</h2>
 <label class="check"><input name="ack" type="checkbox" ${data.ack?'checked':''}>I have read the official guidebook, confirm that this is the participant’s or team’s only project, and confirm compliance with originality, attribution, ethics, and consent requirements.</label>
 <p class="help">Previously submitted or awarded research is eligible when it complies with the guidebook. Each entry needs one research advisor.</p>
 <a class="text-small" href="#rules">Read the official rules ↗</a>
 ${!submitted?`<label class="field">Participant or team photo *<input type="file" name="photo" accept="image/jpeg,image/png"></label>
 <p class="help">JPEG or PNG, up to 2 MB. The photo is stored privately.</p>
 <label class="check"><input name="photoConsent" type="checkbox">Allow the photo to appear with a published leaderboard result. Participants under 18 must have parent or guardian permission.</label>`:''}
 <div class="form-actions"><button type="button" class="btn light application-check" id="check-application"><img src="/assets/cheetahbot-icon.png" alt=""> Check application</button>
 <button type="button" class="btn light" id="save-draft">${submitted?'Save updates':'Save draft'}</button>
 ${!submitted?`<button class="btn" type="submit" ${!me.registrationOpen?'disabled':''}>Submit research registration ↗</button>`:'<span class="badge green">Registration submitted</span>'}</div></section></form>`;
}

function readDraft(){
 const element=$('#registration-form');
 if(!element)return;
 const form=new FormData(element);
 for(const key of ['title','category','contact','supervisor','supervisorContact'])draft[key]=String(form.get(key)||'');
 for(const key of ['ack','paymentDeclared'])draft[key]=element.elements[key].checked;
 draft.rulebookVersion=RESEARCH_VERSION;
 $$('[data-member]').forEach(control=>{draft.members[Number(control.dataset.member)][control.dataset.key]=control.value});
 draft.school=draft.members[0]?.school||'';
}

function configureRegistration(){
 const form=$('#registration-form');
 if(form&&!revisionState(me.entry).canSave)form.querySelectorAll('input,select,textarea,button').forEach(control=>control.disabled=control.id!=='check-application');
}
function showApplicationIssues(issues){const summary=$('#application-errors');if(!summary)return;$$('.field-error').forEach(x=>{x.classList.remove('field-error');x.removeAttribute('aria-invalid')});summary.hidden=!issues.length;if(!issues.length){summary.innerHTML='';return}summary.innerHTML='<strong>Please review these fields before submitting.</strong><ul>'+issues.map(x=>'<li>'+esc(x.message)+'</li>').join('')+'</ul>';for(const i of issues){const fields=i.field==='members'?$$('[data-member]'):$$('[name="'+i.field+'"]');fields.forEach(x=>{x.classList.add('field-error');x.setAttribute('aria-invalid','true')})}summary.focus()}
function checkCurrentApplication(){readDraft();const issues=applicationIssues(draft),state=revisionState(me.entry);showApplicationIssues(issues);document.dispatchEvent(new CustomEvent('portal:check',{detail:{issues,deadline:state.deadline,locked:state.rosterLocked,canSave:state.canSave}}))}
document.addEventListener('portal:focus-field',e=>{const x=e.detail==='members'?$('#members input'):$('#registration-form [name="'+e.detail+'"]');if(x){x.focus();x.scrollIntoView({behavior:'smooth',block:'center'})}});

const $$=s=>[...document.querySelectorAll(s)];
async function uploadRegistrationFile(kind,file){
 if(!file)return;
 if(file.size>10*1024*1024)throw Error('Upload a file up to 10 MB.');
 const body=new FormData();
 body.set('kind',kind);
 body.set('file',file);
 await api('/api/upload',body);
}

async function save(submit){
 readDraft();
 const form=$('#registration-form');
 const data=structuredClone(draft);
 const issues=submit||me.entry?.status==='registered'?applicationIssues(data):[];
 const storedProposal=me.entry?.files.some(file=>file.kind==='proposal');
 if(submit&&!storedProposal&&!form.elements.proposal.files[0])issues.push({field:'proposal',message:'Upload your research proposal.'});
 if(submit&&(!me.entry||me.entry.status==='draft')&&!form.elements.photo.files[0])issues.push({field:'photo',message:'Upload a participant or team photo.'});
 showApplicationIssues(issues);
 if(issues.length){toast('Please correct the highlighted fields.',true);return}
 const buttons=[...form.querySelectorAll('.form-actions button')];
 buttons.forEach(button=>button.disabled=true);
 try{
  const proposal=form.elements.proposal.files[0], receipt=form.elements.receipt.files[0];
  const photo=form.elements.photo?.files[0], photoConsent=form.elements.photoConsent?.checked;
  if(photo&&photo.size>2*1024*1024)throw Error('Upload a photo up to 2 MB.');
  await api('/api/entry',{data,submit:false});
  await uploadRegistrationFile('proposal',proposal);
  await uploadRegistrationFile('receipt',receipt);
  let result;
  if(submit){
   const body=new FormData();
   body.set('entry',JSON.stringify({data,submit:true}));
   if(photo)body.set('photo',photo);
   if(photoConsent)body.set('photoConsent','yes');
   result=await api('/api/entry',body);
  }
  await refresh();
  draft=null;
  render();
  toast(submit?'Registration received. Your reference is '+result.id:'Your registration details and selected files have been saved.');
 }catch(error){
  if(error.issues?.length)showApplicationIssues(error.issues);
  toast(error.message,true);
  buttons.forEach(button=>button.disabled=false);
 }
}
function submissions(){
 if(!me)return head('My submissions','Your research documents and progress.')+signIn();
 if(!me.entry)return head('My submissions','Your research documents and progress.')+`<section class="panel empty"><h2>Begin with registration.</h2><a class="btn" href="#registration">Create an entry ↗</a></section>`;
 const entry=me.entry;
 const final=stage==='final';
 const files=entry.files;
 const currentKinds=final?['slides_pptx','slides_pdf','poster']:['paper_pdf','paper_docx','originality','endorsement'];
 const enabled=final?entry.status==='finalist':me.paperOpen&&['registered','semifinalist','finalist'].includes(entry.status);
 const hasPaper=files.some(file=>['paper_pdf','paper_docx'].includes(file.kind));
 const count=final?files.filter(file=>['slides_pptx','slides_pdf'].includes(file.kind)).length:Number(hasPaper)+Number(files.some(file=>file.kind==='originality'))+Number(files.some(file=>file.kind==='endorsement'));
 return head('Keep your research moving.',esc(entry.id)+' · '+esc(entry.data.title||'Untitled project'),stateName())+`
 <div class="tabs"><button data-stage="phase2" class="${!final?'active':''}">Paper &amp; documents</button><button data-stage="final" class="${final?'active':''}">Final presentation materials</button></div>
 ${entry.note?`<div class="notice"><strong>Organizer message</strong><p>${esc(entry.note)}</p></div>`:''}
 <div class="content-grid"><section class="panel">
 <h2>${final?'Presentation materials':'Required research documents'}</h2>
 <p>${final?'Finalists present for 10 minutes, followed by 5 minutes of Q&A on 29 January 2027. Slides may be uploaded here as a backup.':'Submit your full paper, signed Declaration of Originality, and signed Research Advisor Endorsement from 6 December 2026 to 10 January 2027 (tentative).'}</p>
 <p class="help">${final?'The guidebook requires a printed A1 poster for the on-site exhibition on 28 January. Digital poster and slide uploads are optional.':'Upload the paper in PDF or Word. Maximum 10 pages. The portal accepts documents through 23:59 WIB on 10 January 2027 (tentative).'} Up to 10 MB per file.</p>
 ${!enabled?`<p class="notice">${final?'Final presentation uploads open after organizer selection.':'Paper uploads open on 6 December for submitted registrations.'}</p>`:''}
 ${currentKinds.map(kind=>{
 const file=files.find(item=>item.kind===kind);
 return `<div class="upload"><div><h3>${esc(me.kinds[kind][0])}</h3><p>${file?esc(file.name):me.kinds[kind][1].map(ext=>'.'+ext).join(' / ')}</p>
 ${file?`<a href="/api/file?entry=${encodeURIComponent(entry.id)}&kind=${kind}">Download saved file ↗</a>`:''}</div>
 <label>${file?'Replace':'Upload'}<input aria-label="Upload ${esc(me.kinds[kind][0])}" type="file" data-upload="${kind}" accept="${me.kinds[kind][1].map(ext=>'.'+ext).join(',')}" ${!enabled?'disabled':''}></label></div>`;
 }).join('')}
 <div class="form-actions"><span class="help">${final?count+' slide file(s) uploaded':count+' / 3 document requirements uploaded'}</span>
 <button id="complete-stage" class="btn" ${!enabled?'disabled':''}>${final?'Save presentation package':'Complete paper submission'} ↗</button></div>
 </section><aside><section class="panel"><h2>Official specifications</h2>
 <p>Proposal maximum 3 pages. Paper maximum 10 pages. Use A4, Times New Roman 12 pt, 1.5 spacing, 2.54 cm margins, justified text, and APA 7 references.</p>
 <p>Bring a printed A1 poster to the exhibition. Follow research ethics and obtain proper consent where required.</p>
 <a class="btn light small" href="#rules">Download templates and forms →</a><a class="text-small" href="${researchGuidebookUrl}" target="_blank" rel="noopener">Official guidebook (PDF) ↗</a></section>
 <section class="panel" style="margin-top:18px"><h2>Registration payment</h2><span class="badge">${esc(entry.payment.replaceAll('_',' '))}</span>
 ${researchPaymentDetails()}</section></aside></div>`;
}
function rulebook(){
 return head('Official Research Guidebook','Theme, eligibility, submissions, judging, and awards for CHiLeague Research 2027.')+`
 <div class="row" style="margin-bottom:20px"><a class="btn" href="${researchGuidebookUrl}" target="_blank" rel="noopener">Open official guidebook (PDF) ↗</a><a class="btn light" href="${researchGuidebookUrl}" download>Download PDF ↓</a></div>
 ${researchPaymentPanel()}
 ${templateDownloads()}
 <input class="search rule-search" id="rule-search" aria-label="Search guidebook" placeholder="Search eligibility, fee, deadlines, or judging…">
 <div class="rules-content">${researchGuidebookSections.map(([title,paragraphs],index)=>`<details id="rule-${index}" ${index===0?'open':''}><summary>${esc(title)}</summary><div class="rules-body">${paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')}</div></details>`).join('')}</div>`;
}
function about(){return head('Meet the community behind ChiLeague.','Cita Hati Christian Senior High School · East Campus, Surabaya.')+`<section class="about-hero"><img src="/assets/campus.png" alt="Pakuwon City senior school campus image from the official school website"><div><div class="eyebrow">CITA HATI · PAKUWON CITY CAMPUS</div><h2>Curiosity, character,<br>and a wider perspective.</h2><p>The senior school campus in East Surabaya supports students preparing for university and beyond, with programmes including the IB Diploma Programme.</p><a class="btn" href="https://bchati.sch.id/citahati/cita-hati-sma-pakuwon-city-campus/" target="_blank" rel="noopener">Visit the official campus page ↗</a><a class="about-map-link" href="#map">Map & directions ↗</a></div></section>${schoolIdentity()}<div class="contact-cards"><section class="panel"><div class="eyebrow">SCHOOL CONTACT</div><h2>Cita Hati East Campus</h2><p>Jl. Kejawan Putih Barat 28–30<br>Pakuwon City, Surabaya<br>Jawa Timur 60112</p><a href="https://wa.me/6281310007451" target="_blank" rel="noopener">+62 813 1000 7451 ↗</a><a href="mailto:info@bchati.sch.id">info@bchati.sch.id</a></section><section class="panel"><div class="eyebrow">COMPETITION COORDINATOR</div><h2>Nicholas Chandra</h2><p>Contact Nicholas for ChiLeague registration, submission, and rulebook questions.</p><a href="https://wa.me/6285236044789" target="_blank" rel="noopener">+62 852 3604 4789 ↗</a><a href="mailto:sse_nicholas.chandra@bchati.sch.id">sse_nicholas.chandra@bchati.sch.id</a></section></div>${schoolMapPanel(true)}<div class="photo-source">School facts and photographs: <a href="https://bchati.sch.id/citahati/cita-hati-sma-pakuwon-city-campus/" target="_blank" rel="noopener">official campus page</a> and <a href="https://bchati.sch.id/citahati/student-life/" target="_blank" rel="noopener">student life</a>. These school images do not depict confirmed ChiLeague participants.</div>`}
function timeline(){return head('Research timeline','Published Research dates and activities. All times are in WIB.')+`<p><a href="${researchGuidebookUrl}" target="_blank" rel="noopener">Official guidebook (PDF)</a></p>`;}

async function organizer(){if(!me?.admin){$('#main').innerHTML=head('Organizer dashboard','Restricted to the authorized organizer.')+(me?'<div class="panel empty"><h2>Coordinator access only.</h2><p>This dashboard is available only to Nicholas Chandra’s authorized account. You can view your own entry under My submissions.</p><a class="btn" href="#submissions">My submissions ↗</a></div>':signIn());return;}try{adminRows=(await api('/api/admin')).entries;const accessPanel=await organizerManager();$('#main').innerHTML=head('Your organizer dashboard.','Qualification, payment checks, and submitted documents.')+`<div class="admin-guidance"><strong>Coordinator-only area.</strong> Only the site owner and organizers explicitly authorized by the owner can review this list, abstracts, and files. Participants can access only their own entry.</div>${accessPanel}<div class="row" style="margin-bottom:20px"><span class="badge">${adminRows.length} entries</span><span class="badge">${adminRows.reduce((n,r)=>n+r.data.members.length,0)} student participants</span><button id="export-csv" class="btn light small">Export registrations · CSV ↓</button><button id="refresh-admin" class="btn light small">Refresh</button></div><div class="panel" style="overflow:auto"><table class="admin-table"><thead><tr><th>Entry</th><th>School / division</th><th>Student participants</th><th>Status</th><th>Package</th><th></th></tr></thead><tbody>${adminRows.length?adminRows.map(r=>`<tr><td><strong>${esc(r.data.title||'Untitled draft')}</strong><br><span class="help">${esc(r.id)} · ${esc(RESEARCH_CATEGORIES[r.data.category]||'Category needs confirmation')}</span></td><td>${esc(r.data.school)}<br><span class="help">${esc(r.data.division)} · ${esc(r.data.city)}</span></td><td>${r.data.members.map(m=>esc(m.name||"Unnamed student")+" <span class=muted>(grade "+esc(m.grade||"—")+")</span>").join("<br>")}</td><td>${badge(r.status)}</td><td class="help">Paper: ${r.phase2?'received':'pending'}<br>Final media: ${r.final?'received':'pending'}</td><td><button data-review="${esc(r.id)}">Review ↗</button></td></tr>`).join(''):'<tr><td colspan="6">No registrations yet. Real participant records will appear here.</td></tr>'}</tbody></table></div><p class="help">Qualification and payment are organizer decisions. Submitted files are available only to the entry owner and authorized organizer. Public-facing status messages are visible to the relevant team.</p>`}catch(e){toast(e.message,true)}}
function render(){if(draft&&screen==='registration'&&location.hash!=='#registration')readDraft();screen=(location.hash==='#privacy-notice'?'overview':location.hash.slice(1))||location.pathname.slice(1).replace(/\/$/,'')||'overview';const views={overview,registration,submissions,rules:rulebook,timeline,about,map:schoolMap};if(!views[screen]&&screen!=='organizer'&&!screen.startsWith('rule-')&&screen!=='revision-policy')screen='overview';$$('nav a').forEach(a=>a.classList.toggle('active',a.dataset.nav===(screen.startsWith('rule-')||screen==='revision-policy'?'rules':screen==='map'?'about':screen)));$('#breadcrumb').innerHTML='ChiLeague 2027 <b>/</b> '+esc(({overview:'Overview',registration:'Team registration',submissions:'My submissions',rules:'Rulebook & forms',timeline:'Timeline',about:'Campus & contact',map:'Map & directions',organizer:'Organizer dashboard'})[screen]||'Rulebook');if(screen!=='overview'&&!authReady){$('#main').innerHTML=head('Connecting your account.','Checking your access…');return}if(screen!=='overview'&&!me){$('#main').innerHTML=head('Your participant portal.','Sign in to access this page.')+signIn();return}if(screen==='revision-policy'){$('#main').innerHTML=revisionPolicy();return}if(screen.startsWith('rule-')){if(!$('#rule-search'))$('#main').innerHTML=rulebook();const el=document.getElementById(screen);if(el){el.open=true;el.scrollIntoView({behavior:'smooth'})}return}if(screen==='organizer')organizer();else $('#main').innerHTML=views[screen]();if(['overview','timeline'].includes(screen))mountTimetable($('#main'),'research','Research timetable');if(screen==='registration')configureRegistration();window.scrollTo(0,0);if(location.hash==='#privacy-notice'){const notice=document.getElementById('privacy-notice');if(notice){notice.open=true;notice.scrollIntoView({behavior:'smooth'})}}}

async function review(id){const r=adminRows.find(r=>r.id===id),files=(await api('/api/admin/files?id='+encodeURIComponent(id))).files;const dialog=document.createElement('dialog');dialog.innerHTML=`<div class="dialog-head"><h2>${esc(r.id)}</h2><button class="btn light small" data-close>Close ×</button></div><p><strong>${esc(r.data.title)}</strong></p><div class="details">School: ${esc(r.data.school)} · ${esc(r.data.city)}, ${esc(r.data.province)}<br>Account: ${esc(r.email)}<br>Contact: ${esc(r.data.contact)}<br>Supervisor: ${esc(r.data.supervisor)} · ${esc(r.data.supervisorContact)}<br>Students: ${r.data.members.map(m=>esc(m.name)+' (grade '+esc(m.grade)+', '+esc(m.school||r.data.school)+')').join('; ')}<br>Category: ${esc(RESEARCH_CATEGORIES[r.data.category]||'Needs confirmation')}${r.data.abstract?'<br><strong>Previously saved abstract</strong><br>'+esc(r.data.abstract):''}</div><div class="field-grid">${select('Qualification','review-status',{registered:'Registered',semifinalist:'Approved for Poster Exhibition',finalist:'Final Presentation finalist',not_selected:'Not selected'},r.status)}${select('Payment verification','review-payment',{not_verified:'Not verified',verified:'Verified',query:'Query required'},r.payment)}</div><label class="field" style="margin-top:18px">Message visible to this team<textarea id="review-note">${esc(r.note)}</textarea></label><h3 style="font-size:14px">Submitted files</h3>${files.length?files.map(f=>`<p class="text-small"><a href="/api/file?entry=${encodeURIComponent(id)}&kind=${encodeURIComponent(f.kind)}">${esc(me.kinds[f.kind]?.[0]||f.kind)} · ${esc(f.name)} ↗</a></p>`).join(''):'<p class="help">No files submitted.</p>'}<button class="btn" id="save-review" ${r.status==='draft'?'disabled':''}>Save review</button>`;document.body.append(dialog);dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.querySelector('#save-review').onclick=async()=>{try{await api('/api/admin',{id,status:dialog.querySelector('[name=review-status]').value,payment:dialog.querySelector('[name=review-payment]').value,note:dialog.querySelector('#review-note').value});dialog.close();await organizer();toast('Organizer dashboard saved.')}catch(e){toast(e.message,true)}}}
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;try{if(t.dataset.revokeOrganizer){await api('/api/organizers',{action:'revoke',email:t.dataset.revokeOrganizer});await organizer();toast('Organizer access revoked.')}if(t.id==='check-application')checkCurrentApplication();if(t.id==='add-member'){readDraft();draft.members.push({name:'',grade:'',school:''});$('#members').innerHTML=memberRows();t.disabled=draft.members.length>=2}if(t.dataset.remove){readDraft();draft.members.splice(Number(t.dataset.remove),1);$('#members').innerHTML=memberRows();$('#add-member').disabled=false}if(t.id==='save-draft')await save(false);if(t.dataset.stage){stage=t.dataset.stage;render()}if(t.id==='complete-stage'){t.disabled=true;await api('/api/submit',{stage,paymentDeclared:!!me.entry?.data.paymentDeclared});await refresh();render();toast('Submission completed. Qualification remains subject to organizer review.')}if(t.dataset.review)await review(t.dataset.review);if(t.id==='refresh-admin')await organizer();if(t.id==='export-csv'){const cols=['Reference','Project','Division','Research category','Previous discipline','School','City','Province','Leader','All team members','Contact','Supervisor','Account','Status','Payment','Paper submitted','Final submitted'];const cell=v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"';const csv=[cols,...adminRows.map(r=>[r.id,r.data.title,r.data.division,RESEARCH_CATEGORIES[r.data.category]||'',r.data.discipline,r.data.school,r.data.city,r.data.province,r.data.members[0]?.name,r.data.members.map(m=>m.name+" (grade "+m.grade+")").join("; "),r.data.contact,r.data.supervisor,r.email,r.status,r.payment,r.phase2,r.final])].map(r=>r.map(cell).join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));a.download='ChiLeague-2027-registrations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}catch(err){toast(err.message,true);t.disabled=false}});
document.addEventListener('submit',async e=>{if(e.target.id==='grant-organizer-form'){e.preventDefault();const email=e.target.querySelector('[name=organizer-email]').value;try{await api('/api/organizers',{action:'grant',email});await organizer();toast('Organizer access granted.')}catch(err){toast(err.message,true)}return}if(e.target.id==='registration-form'){e.preventDefault();save(true)}});
document.addEventListener('input',e=>{if(e.target.id==='rule-search'){const q=e.target.value.toLowerCase();$$('.rules-content details').forEach(d=>{const match=d.textContent.toLowerCase().includes(q);d.hidden=!match;d.open=!!q&&match})}});
document.addEventListener('change',async e=>{if(e.target.dataset.upload){const file=e.target.files[0];if(!file)return;if(file.size>10*1024*1024){toast('The portal upload limit is 10 MB per file.',true);return}const f=new FormData();f.append('kind',e.target.dataset.upload);f.append('file',file);e.target.disabled=true;toast('Saving your document…');try{await api('/api/upload',f);await refresh();render();toast('Document saved.')}catch(err){toast(err.message,true);e.target.disabled=false}}});
window.addEventListener('hashchange',render);
async function init(){render();await refresh();render()}init();
