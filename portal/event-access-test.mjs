import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import worker from '../dist/server/index.js';

const db = new DatabaseSync(':memory:');
for (const file of ['0000_portal.sql', '0001_organizer_access.sql', '0002_event_hub.sql', '0004_branch_applications.sql','0005_tournament_leaderboards.sql','0007_members_and_teams.sql']) {
  db.exec(await readFile('drizzle/' + file, 'utf8'));
}
const DB = {prepare(sql) {
  const statement = db.prepare(sql);
  let args = [];
  return {
    bind(...values) { args = values; return this; },
    async first() { return statement.get(...args); },
    async all() { return {results: statement.all(...args)}; },
    async run() { return {meta: {changes: statement.run(...args).changes}}; }
  };
}};
const owner = 'owner@example.test';
const operator = 'operator@example.test';
const testPhotos=new Map();
const env = {DB, BUCKET: {async put(key,body){testPhotos.set(key,body)},async get(key){return testPhotos.has(key)?{body:testPhotos.get(key)}:null},async delete(key){testPhotos.delete(key)}}, ADMIN_EMAIL: owner, LOCAL_EVENT_HUB: true};
const origin = 'https://event.test';
function call(path, email, method = 'GET', data, requestOrigin = origin, overrides = {}) {
  const headers = {Origin: requestOrigin};
  if (email) Object.assign(headers, {'oai-authenticated-user-id': email, 'oai-authenticated-user-email': email});
  if (data && !(data instanceof FormData)) headers['Content-Type'] = 'application/json';
  return worker.fetch(new Request(origin + path, {method, headers, body: data instanceof FormData ? data : data ? JSON.stringify(data) : undefined}),
    {...env, ...overrides});
}

const homepage = await (await call('/')).text();
assert.match(homepage, /What is CHiLeague/);
assert.match(homepage, /id="event-directory"[^>]+hidden/);
assert.match(homepage, /id="campus-map-holder"/);
assert.match(await (await call('/research/')).text(), /Team registration/);
assert.equal((await call('/assets/chileague-team-roster-2027.docx')).status, 200);
const dancePdf = await call('/downloads/competition/CHiLeague_2027_Dance_Participant_Rules.pdf');
assert.equal(dancePdf.status, 200);
assert.equal(dancePdf.headers.get('content-type'), 'application/pdf');
assert.match(dancePdf.headers.get('content-disposition'), /attachment/);
assert.equal((await call('/downloads/CL-1_Team_Ethics_Indonesia.pdf')).status, 302);
assert.equal((await call('/api/event/manage')).status, 401);
assert.equal((await call('/api/event/manage', owner, 'GET', null, origin, {AUTH_MODE:'supabase'})).status, 401);
const initial = await (await call('/api/event/manage', owner)).json();
const {content} = initial;
assert.equal(content.branches.length, 12);
assert.equal(content.branches.find(branch => branch.id === 'research').website, '/research/');
assert.equal(content.branches.find(branch => branch.id === 'spark').category, '2');
content.branches.find(branch => branch.id === 'spark').website = 'https://spark.example.test/';
const basketball = content.branches.find(branch => branch.id === 'basketball');
// Synthetic portal-only registration setup for atomic capacity tests; live Basketball uses its official external form.
basketball.registration = '';
basketball.format = 'Group play followed by semifinals and finals.';
basketball.participantNotes = 'Check your division.\nConfirm the match date.';
const badminton = content.branches.find(branch => branch.id === 'badminton');
delete badminton.format;
delete badminton.participantNotes;
for (const branch of content.branches.filter(item => ['basketball', 'badminton'].includes(item.id))) {
  branch.staff = 'https://docs.google.com/spreadsheets/d/' + branch.id + '/edit';
  branch.resources = [{label:'Test handout',url:'https://example.test/handout.pdf'}];
}
const invalid = structuredClone(initial);
invalid.content.branches[1].registration = 'https://docs.google.com/forms/d/test/edit';
assert.equal((await call('/api/event/manage', owner, 'PUT', invalid)).status, 400);
assert.equal((await call('/api/event/manage', owner, 'PUT', initial, 'https://other.test')).status, 403);
assert.equal((await call('/api/event/manage', owner, 'PUT', initial)).status, 200);
assert.equal((await call('/api/event/manage', owner, 'PUT', initial)).status, 409);
const published = await (await call('/api/event')).json();
assert.equal(published.branches.length, 12);
assert.ok(published.branches.every(branch => !Object.hasOwn(branch, 'staff')));
assert.equal(published.branches[1].resources[0].label, 'Test handout');
assert.equal(published.branches[0].format, basketball.format);
assert.equal(published.branches[0].participantNotes, basketball.participantNotes);
assert.equal(published.branches[1].format, '');
assert.equal(published.branches[1].participantNotes, '');
assert.match(published.branches[1].registration, /docs.google.com\/forms/);
assert.equal((await call('/api/event/application-limits?branch=badminton', owner, 'PUT', {maximum:2})).status, 400);

const grant = {action: 'grant', branch: 'basketball', email: operator};
assert.equal((await call('/api/event/operators', operator, 'POST', grant)).status, 403);
assert.equal((await call('/api/event/operators', owner, 'POST', grant)).status, 200);
const session = await (await call('/api/event/session', operator)).json();
assert.deepEqual(session.branches.map(branch => branch.id), ['basketball']);
assert.equal(session.owner, false);
assert.equal((await call('/api/event/manage', operator, 'PUT', initial)).status, 403);
assert.equal((await call('/api/event/operator?branch=basketball', operator)).status, 200);
assert.equal((await call('/api/event/operator?branch=badminton', operator)).status, 403);
assert.equal((await call('/api/event/operator?branch=research', operator)).status, 403);
assert.equal((await call('/api/admin', operator)).status, 403);
const limits = branch => '/api/event/application-limits?branch=' + branch;
const application = branch => '/api/event/application?branch=' + branch;
const review = branch => '/api/event/application-list?branch=' + branch;
const applicant = 'participant@example.test';
const otherApplicant = 'other-participant@example.test';
const form = new FormData();
for (const [name,value] of Object.entries({name:'Example Applicant',school:'Example School',team:'',acknowledged:'yes',photoConsent:'yes'})) form.set(name,value);
form.set('photo',new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=','base64')],'test.png',{type:'image/png'}));
assert.equal((await call('/api/event/application-page')).status, 200);
assert.equal((await call('/api/event/application-ui.js')).status, 200);
assert.equal((await call(limits('basketball'), operator, 'PUT', {maximum:1})).status, 403);
assert.equal((await call(limits('basketball'), owner, 'PUT', {maximum:1.5})).status, 400);
assert.equal((await call(limits('spark'), owner, 'PUT', {maximum:1})).status, 400);
assert.equal((await call(limits('basketball'), owner, 'PUT', {maximum:1})).status, 200);
assert.equal((await call(limits('volleyball'), owner, 'PUT', {maximum:2})).status, 200);
assert.equal((await call(application('basketball'), '', 'POST', form)).status, 401);
assert.equal((await call(application('basketball'), applicant, 'POST', form, 'https://other.test')).status, 403);
assert.equal((await call(application('basketball'), applicant, 'POST', new FormData())).status, 400);
const race = await Promise.all([applicant, otherApplicant].map(person => call(application('basketball'), person, 'POST', form)));
assert.deepEqual(race.map(response => response.status).sort(), [201,409]);
const winner = race[0].status === 201 ? applicant : otherApplicant;
const rejected = winner === applicant ? otherApplicant : applicant;
const first = await race.find(response => response.status === 201).json();
const duplicate = await call(application('basketball'), winner, 'POST', form);
assert.equal(duplicate.status, 200);
assert.equal((await duplicate.json()).application.id, first.application.id);
assert.equal((await (await call(application('basketball'), rejected)).json()).full, true);
assert.equal((await call(application('volleyball'), winner, 'POST', form)).status, 201);
const photoUrl='/api/event/leaderboard-photo?branch=basketball&division=SMA&rank=1';
assert.equal((await call(photoUrl)).status,404);
const score={action:'publish',branch:'basketball',division:'SMA',rank:1,entry:first.application.id,name:'Example team',result:'First place'};
assert.equal((await call('/api/event/leaderboard',operator,'PUT',score)).status,403);
assert.equal((await call('/api/event/leaderboard',owner,'PUT',score)).status,200);
assert.equal((await call(photoUrl)).headers.get('content-type'),'image/png');
const publicRows=(await (await call('/api/event/leaderboard')).json()).rows;
assert.equal(publicRows[0].has_photo,1);
assert.equal(Object.hasOwn(publicRows[0],'application_id'),false);
assert.equal((await call('/api/event/leaderboard',owner,'PUT',{...score,action:'remove'})).status,200);
assert.equal((await call(photoUrl)).status,404);
assert.equal((await call('/api/event/tournaments')).status,200);
assert.equal((await (await call('/api/event/tournament-fixtures.json')).json()).length,64);
const search=await call('/api/event/rule-search','','POST',{branch:'badminton',question:'How many points per set?'});
assert.match((await search.json()).answer,/21 points/);
const botAsk=async(branch,question)=>(await (await call('/api/event/rule-search','','POST',{branch,question})).json());
const researchAnswer=await botAsk('research','When are papers due, when does registration close and how much do I pay?');
assert.match(researchAnswer.answer,/10 January 2027 \(tentative\)/);
assert.match(researchAnswer.answer,/18 December 2026/);
assert.match(researchAnswer.answer,/Rp200.067/);
assert.match((await botAsk('research','Who can participate?')).answer,/Grades 7–10/);
assert.match((await botAsk('chess','Badminton scoring format?')).answer,/21 points/);
assert.doesNotMatch((await botAsk('chess','What is the format?')).answer,/21 points/);
assert.match((await botAsk('chess','Tell me a joke')).answer,/published CHiLeague rules/);
assert.match((await botAsk('','What are the rules?')).answer,/Choose a competition/);
assert.match((await botAsk('chess','Is underwater chess allowed?')).answer,/could not verify|couldn.t verify/i);
assert.equal((await call(review('basketball'), winner)).status, 403);
assert.equal((await (await call(review('basketball'), operator)).json()).entries.length, 1);
assert.equal((await call(review('badminton'), operator)).status, 403);
assert.equal((await call(limits('basketball'), owner, 'PUT', {maximum:null})).status, 200);
assert.equal((await (await call(application('basketball'), rejected)).json()).available, false);
assert.equal((await (await call(review('basketball'), owner)).json()).entries.length, 1);
assert.equal((await call('/api/event/operators', owner, 'POST', {...grant, action:'revoke'})).status, 200);
assert.equal((await call('/api/event/operator?branch=basketball', operator)).status, 403);

// The SPARK migration updates existing owner content without replacing other fields.
const prior = structuredClone(content);
prior.title = 'Owner-updated event title';
prior.branches.find(branch => branch.id === 'spark').category = '';
db.prepare('UPDATE event_site SET content = ?, revision = ? WHERE id = 1').run(JSON.stringify(prior), 5);
const migration = await readFile('drizzle/0003_spark_academics.sql', 'utf8');
db.exec(migration);
db.exec(migration);
const migrated = await (await call('/api/event/manage', owner)).json();
assert.equal(migrated.revision, 6);
assert.equal(migrated.content.title, prior.title);
assert.equal(migrated.content.branches.find(branch => branch.id === 'spark').category, '2');
assert.equal(migrated.content.branches[0].staff, prior.branches[0].staff);
db.close();
console.log('PASS event homepage and Research window, owner-only publishing, revision conflicts, no public staff links, branch isolation and revocation');
