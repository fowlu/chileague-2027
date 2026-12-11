import {mountEsportsBracket} from '/api/event/esports-bracket.js';
import {mountFutsalBracket} from '/api/event/futsal-bracket.js';
import {mountTeamDraws} from '/api/community/team-draws.js';
const get = id => document.getElementById(id);
mountEsportsBracket(get('esports-bracket'));
mountFutsalBracket(get('futsal-bracket'));
get('bracket-competition').addEventListener('change', () => {
 const choice=get('bracket-competition').value,esports=choice==='esports';
 for(const id of ['bracket-rounds','bracket-status','basketball-division-label'])get(id).hidden=choice!=='basketball';
 for(const id of ['esports-bracket','esports-source'])get(id).hidden=!esports;
 get('futsal-bracket').hidden=choice!=='futsal';
});
const requestedCompetition=new URLSearchParams(location.search).get('competition');
if(['basketball','esports','futsal'].includes(requestedCompetition)){
 get('bracket-competition').value=requestedCompetition;
 get('bracket-competition').dispatchEvent(new Event('change'));
}

async function read(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The service is unavailable.');
  return data;
}

function options(select, values) {
  const previous = select.value;
  select.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
  if (values.some(([value]) => value === previous)) select.value = previous;
}

function tableRow(items) {
  const row = document.createElement('tr');
  for (const item of items) {
    const cell = row.insertCell();
    if (typeof item === 'string') cell.textContent = item;
    else cell.append(item);
  }
  return row;
}

function route() {
  const pages = [...document.querySelectorAll('.tournament-nav a')];
  const name = pages.find(link => link.hash === location.hash)?.hash.slice(1) || 'start';
  const descriptions={fixtures:'Basketball schedule · Filter by match day and division.',bracket:'Knockout brackets · Choose your competition, then your division.',chess:'Chess · Follow Swiss rounds, pairings and standings.', 'team-draws':'Published team draws · Select a competition and division.',statistics:'Results & statistics · Filter published rankings below.',live:'Live coverage · Official broadcast information.'};
  get('tournament-context').textContent=descriptions[name]||'';
  get('tournament-context').hidden=name==='start';
  for (const section of document.querySelectorAll('.tournament-panel')) section.hidden = section.id !== name;
  for (const link of pages) {
    if (link.hash === '#' + name) link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', route);
route();

function bracketMatch(fixture, name) {
  const [day,time,,first,second] = fixture;
  const match = document.createElement('article');
  match.className = 'bracket-match';
  const title = document.createElement('h4');
  title.textContent = name;
  const timing = document.createElement('p');
  timing.textContent = 'Day ' + day + ' · ' + time + ' WIB';
  const teams = document.createElement('ul');
  for (const slot of [first,second]) {
    const item = document.createElement('li');
    item.textContent = slot.replace(' SEM-', ' of Semifinal ');
    teams.append(item);
  }
  match.append(title,timing,teams);
  return match;
}

function renderBracket(fixtures, division) {
  const container = get('bracket-rounds');
  const semifinals = fixtures.filter(row => row[5] === 'Semifinal');
  const numbers = semifinals.flatMap((row,i) => row[2] === division ? [i+1] : []);
  const rounds = [
    ['Semifinals', numbers.map(number => [semifinals[number-1], 'Semifinal ' + number])],
    ['Medal matches', ['Final','Third place'].map(stage => [
      fixtures.find(row => row[2] === division && row[5] === stage), stage,
    ])],
  ];
  container.replaceChildren(...rounds.map(([name,matches]) => {
    const round = document.createElement('section');
    round.className = 'bracket-round';
    const heading = document.createElement('h3');
    heading.textContent = name;
    round.append(heading, ...matches.filter(([fixture]) => fixture).map(([fixture,label]) => bracketMatch(fixture,label)));
    return round;
  }));
  get('bracket-status').textContent = 'Semifinal winners advance to the final. The other semifinalists play for third place.';
}

async function loadFixtures() {
  try {
    const fixtures = await read('/api/event/tournament-fixtures.json');
    const day = get('fixture-day');
    const division = get('fixture-division');
    options(day, [['','All days'], ...[...new Set(fixtures.map(row => row[0]))].map(value => [String(value),'Day ' + value])]);
    const divisions = [...new Set(fixtures.map(row => row[2]))].map(value => [value,value]);
    options(division, [['','All divisions'], ...divisions]);
    const bracketDivision = get('bracket-division');
    options(bracketDivision, divisions);
    const render = () => {
      const rows = fixtures.filter(row => (!day.value || String(row[0]) === day.value) && (!division.value || row[2] === division.value));
      get('fixture-rows').replaceChildren(...rows.map(([d,time,group,a,b,stage]) => tableRow([(day.value ? '' : 'Day ' + d + ' · ') + time,group,a + ' vs ' + b,stage])));
      get('fixture-status').textContent = rows.length + (rows.length === 1 ? ' fixture' : ' fixtures');
    };
    day.addEventListener('change',render);
    division.addEventListener('change',render);
    bracketDivision.addEventListener('change', () => renderBracket(fixtures, bracketDivision.value));
    renderBracket(fixtures, bracketDivision.value);
    render();
  } catch {
    get('fixture-status').textContent = 'Use the schedule PDF to view fixtures.';
    get('bracket-status').textContent = 'Open the schedule PDF in Fixtures to view the knockout rounds.';
  }
}

let branches = [];
let results = [];
function renderResults() {
  const branch = get('result-branch').value;
  const available = results.filter(row => !branch || branch === row.branch_id);
  options(get('result-division'), [['','All divisions'], ...[...new Set(available.map(row => row.division))].map(name => [name,name])]);
  const division = get('result-division').value;
  const rows = available.filter(row => !division || row.division === division);
  get('result-table').hidden = !rows.length;
  get('result-status').textContent = rows.length ? rows.length + (rows.length === 1 ? ' result' : ' results') : 'No results have been published for this selection.';
  get('result-rows').replaceChildren(...rows.map(row => {
    const person = document.createElement('span');
    person.className = 'result-person';
    if (row.has_photo) {
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.src = '/api/event/leaderboard-photo?' + new URLSearchParams({branch:row.branch_id,division:row.division,rank:row.rank});
      img.addEventListener('error', () => img.remove(), {once:true});
      person.append(img);
    }
    if(row.team_url){const a=document.createElement('a');a.href=row.team_url;a.textContent=row.display_name;person.append(a);}else person.append(row.display_name);
    const name = branches.find(item => item.id === row.branch_id)?.name || row.branch_id;
    return tableRow([String(row.rank),person,branch ? row.division : name + ' · ' + row.division,row.result]);
  }));
}

async function refreshResults() {
  results = (await read('/api/event/leaderboard')).rows;
  renderResults();
}

async function loadResults() {
  try {
    ({branches} = await read('/api/event'));
    options(get('result-branch'), [['','All competitions'], ...branches.map(branch => [branch.id,branch.name])]);
    get('result-branch').addEventListener('change',renderResults);
    get('result-division').addEventListener('change',renderResults);
    await refreshResults();
  } catch { get('result-status').textContent = 'Results are temporarily unavailable.'; }
  try {
    if (!(await read('/api/event/session')).owner) return;
    const form = get('result-form');
    options(form.elements.branch, branches.map(branch => [branch.id,branch.name]));
    get('result-editor').hidden = false;
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(form));
      fields.rank = Number(fields.rank);
      fields.action = event.submitter?.value || 'publish';
      const buttons = [...form.querySelectorAll('button')];
      for (const button of buttons) button.disabled = true;
      try {
        await read('/api/event/leaderboard',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)});
        get('editor-status').textContent = fields.action === 'publish' ? 'Result published.' : 'Result removed.';
        await refreshResults();
      } catch (error) { get('editor-status').textContent = error.message; }
      finally { for (const button of buttons) button.disabled = false; }
    });
  } catch { /* Organizer controls appear only after owner authentication. */ }
}

await Promise.all([loadFixtures(),loadResults(),mountTeamDraws()]);
