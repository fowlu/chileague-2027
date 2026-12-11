import {applyBranchMedia} from '/branch-media.js';
import {enhanceBranchExperience} from '/branch-experiences.js';
import {eventDefaults} from '/event-content.js';
import {mountTimetable} from '/timetable-ui.js';

const byId = id => document.getElementById(id);
const home = byId('event-home');
const directory = byId('event-directory');
const about = byId('event-about');
const view = byId('event-view');
const categorySlugs = ['sports-games', 'arts-performance', 'academics'];
let content = eventDefaults;
let category = '';
let navigation = 0;

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text, url, className = '', external = false) {
  const node = element('a', text, className);
  node.href = url;
  if (external) {
    node.target = '_blank';
    node.rel = 'noopener noreferrer';
  }
  return node;
}

function button(text, className = 'button') {
  const node = element('button', text, className);
  node.type = 'button';
  return node;
}

function directoryHash(filter = '') {
  return filter === '' ? '#competitions' : '#competitions=' + categorySlugs[Number(filter)];
}

const branchPhotos = {
  basketball: 'jose-basketball-2027.png',
  badminton: 'jose-badminton-2027.png',
  futsal: 'jose-futsal-2027.png',
  volleyball: 'jose-volleyball-2027.png',
  padel: 'jose-padel-2027.png',
  esports: 'jose-esports-2027.png',
  dance: 'chileague-dance-banner-2027-v2.png',
  'arm-wrestling': 'chileague-arm-wrestling-banner-2027-v2.png',
  research: 'chileague-research-banner-2027-v2.png',
  chess: 'chileague-chess-banner-2027.png',
  chemun: 'chileague-chemun-banner-2027.png',
  spark: 'chileague-spark-banner-2027-v2.png'
};

function branchArt(branch) {
  const art = element('div', '', 'branch-art');
  art.setAttribute('aria-hidden', 'true');
  const photo = branch.headerImage || branch.banner || branchPhotos[branch.id];
  if (photo) {
    art.classList.add('has-branch-photo');
    if (/^(?:jose-[a-z]+-2027|chileague-(?:research|spark|chemun|chess|dance|arm-wrestling)-banner-2027(?:-v2)?)\.png$/.test(photo)) art.classList.add('has-supplied-banner');
    const image = element('img', '', 'branch-image');
    image.src = branch.headerImage || '/assets/' + photo;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    art.append(image);
  } else {
    art.append(element('span', '', 'art-shape'), element('span', '', 'art-detail'));
  }
  return art;
}

function branchWebsite(branch) {
  const destination = branch.website || (branch.id === 'research' ? '/research/' : '');
  if (!destination) return '';
  const url = new URL(destination, location.origin);
  const linksToBranch = url.origin === location.origin && url.pathname === '/' && url.hash.startsWith('#branch=');
  return linksToBranch ? '' : destination;
}

async function eventRequest(path, method = 'GET', data) {
  let response;
  try {
    response = await fetch('/api/event' + path, {
      method,
      cache: 'no-store',
      ...(method === 'GET' && {signal: AbortSignal.timeout(9000)}),
      ...(data && {headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)})
    });
  } catch {
    throw new Error('The event service could not be reached. Please try again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(result?.error || 'The event service is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return result;
}

let accessCheck = 0;
async function refreshOrganizerNavigation() {
  const check = ++accessCheck;
  const organizerLink = byId('event-organizer-link');
  organizerLink.hidden = true;
  try {
    const session = await eventRequest('/session');
    if (check !== accessCheck) return;
    organizerLink.hidden = !(session.owner || session.universal || session.news || session.branches?.length);
    byId('event-account-link').textContent = 'Your account';
  } catch {
    if (check === accessCheck) byId('event-account-link').textContent = 'Sign in';
  }
}

function paintBranches() {
  const term = byId('branch-search').value.trim().toLowerCase();
  const entries = content.branches.filter(branch => (!category || branch.category === category)
    && [branch.name, branch.description, branch.category === '' ? '' : content.categories[Number(branch.category)]]
      .join(' ').toLowerCase().includes(term));
  const cards = entries.map(branch => {
    const website = branchWebsite(branch);
    const card = link('', website || '#branch=' + branch.id, 'branch-card');
    card.dataset.branch = branch.id;
    card.dataset.category = branch.category;
    const copy = element('div', '', 'branch-card-copy');
    if (branch.category !== '') copy.append(element('span', content.categories[Number(branch.category)], 'eyebrow'));
    copy.append(element('h3', branch.name));
    if (branch.description) copy.append(element('p', branch.description));
    copy.append(element('span', website ? 'Open ' + branch.name + ' website ↗' : 'Branch details ↗', 'branch-action'));
    card.append(branchArt(branch), copy);
    return card;
  });
  byId('branch-results').textContent = entries.length === 1 ? '1 branch' : entries.length + ' branches';
  byId('branches').replaceChildren(...(cards.length ? cards : [element('p', 'No branches match your search.')]));
}

function paintFilters() {
  const filter = byId('categories');
  const choices = [['', 'All branches'], ...content.categories.map((name, index) => [String(index), name]).filter(([,name]) => name)];
  const filters = choices.map(([value, label]) => {
    const option = link(label, directoryHash(value), 'filter-option');
    if (category === value) option.setAttribute('aria-current', 'true');
    return option;
  });
  filter.replaceChildren(...filters);
}

function paintHome() {
  byId('event-title').textContent = content.title;
  byId('home-branch-count').textContent = content.branches.length;
  byId('event-dates').textContent = content.dates || '';
  byId('event-dates').hidden = !content.dates;
  byId('event-about-copy').textContent = content.about;
  byId('announcement').textContent = content.announcement;
  byId('announcement').hidden = !content.announcement;
  const cards = content.categories.flatMap((name, index) => {
    if (!name) return [];
    const entries = content.branches.filter(branch => branch.category === String(index));
    const card = link('', directoryHash(String(index)), 'category-card');
    card.dataset.category = index;
    const details = element('div', '', 'category-copy');
    details.append(element('h3', name),
      element('span', entries.length === 1 ? '1 branch' : entries.length + ' branches', 'category-count'));
    card.append(element('div', '', 'category-art'), details, element('span', '↗', 'category-arrow'));
    return [card];
  });
  byId('home-categories').replaceChildren(...cards);
}

function branchDetails(id) {
  const branch = content.branches.find(item => item.id === id);
  if (!branch) {
    view.append(element('h1', 'Branch unavailable'), element('p', 'Choose a competition from the branch directory.'));
    return;
  }
  view.dataset.branch = id;
  view.dataset.layout = branch.layout || "standard";
  view.dataset.category = branch.category;
  document.title = branch.name + ' · ' + content.title;
  const hero = element('header', '', 'branch-hero');
  const copy = element('div', '', 'branch-hero-copy');
  if (branch.category !== '') {
    copy.append(link(content.categories[Number(branch.category)], directoryHash(branch.category), 'eyebrow'));
  }
  copy.append(element('h1', branch.name), element('p', branch.description, 'intro'));
  const art = branchArt(branch);
  const banner = art.querySelector('.branch-image');
  if (banner) {
    banner.loading = 'eager';
    banner.fetchPriority = 'high';
    hero.classList.add('has-ambient-art');
    hero.style.setProperty('--hero-artwork', 'url("' + banner.getAttribute('src') + '")');
  }
  hero.append(copy, art);
  view.append(hero);
  const entry = element('section', '', 'branch-entry-callout');
  entry.setAttribute('aria-label', branch.name + ' registration');
  const destination = branch.registration || branchWebsite(branch);
  if (destination) {
    entry.append(link('Register now →', destination, 'button branch-register', destination.startsWith('https://')),
      element('p', branch.id === 'basketball' ? 'Invitation only · Only invited schools and participants may apply.' : 'Review the eligibility, required documents and payment instructions before submitting.'));
  } else {
    const action = button('Registration enquiries →', 'button branch-register');
    action.onclick = () => { location.href = 'https://wa.me/6282231103639'; };
    entry.append(action, element('p', 'Contact the enquiries team for registration information.'));
  }
  hero.after(entry);
  const timetableHost=element('div','','experience-timetable');view.append(timetableHost);
  mountTimetable(timetableHost,branch.id,branch.name+' timetable');
  const grid = element('div', '', 'details-grid');
  const detail = element('section', '', 'panel branch-panel');
  detail.append(element('h2', 'Competition details'));
  const facts = element('dl', '', 'facts');
  for (const [label, value] of [['Eligibility', branch.eligibility], ['Schedule', branch.schedule], ['Location', branch.location]]) {
    if (value) facts.append(element('dt', label), element('dd', value));
  }
  if (branch.format) facts.append(element('dt', 'Format'), element('dd', branch.format));
  if (facts.children.length) detail.append(facts);
  if (branch.participantNotes) {
    const reminders = element('ul', '', 'branch-reminders');
    for (const reminder of branch.participantNotes.split('\n').map(line => line.trim()).filter(Boolean)) {
      reminders.append(element('li', reminder));
    }
    detail.append(element('h3', 'What participants need to know'), reminders);
  }
  const resources = element('section', '', 'panel branch-panel');
  resources.append(element('h2', branch.registration ? 'Registration and resources' : 'Resources'));
  const items = element('ul', '', 'resources');
  const entries = [['Registration', branch.registration], ['Rulebook', branch.rulebook], ['Consent form', branch.consent]];
  for (const resource of branch.resources || []) entries.push([resource.label, resource.url]);
  for (const [label, url] of entries) {
    if (!url) continue;
    const item = element('li');
    const resourceUrl = new URL(url, location.origin);
    const pdf = /\.pdf$/i.test(resourceUrl.pathname);
    const sameOriginPdf = pdf && resourceUrl.origin === location.origin;
    const resource = link(pdf ? (label.endsWith('(PDF)') ? label : label + ' (PDF)') : label + ' ↗',
      url, '', !sameOriginPdf && url.startsWith('https://'));
    if (sameOriginPdf) resource.download = '';
    item.append(resource);
    items.append(item);
  }
  if (facts.children.length || branch.participantNotes) grid.append(detail);
  if (items.children.length) {
    resources.append(items);
    grid.append(resources);
  }
  if (grid.children.length) view.append(grid);
  enhanceBranchExperience(branch,hero,grid,timetableHost);
  view.dataset.contentLayout=branch.contentLayout||'original';
  const branchTabs=element('section','','branch-public-tabs panel');view.append(branchTabs);
  import('/editorial-ui.js').then(m=>m.mountBranchTabs(branchTabs,branch));
  const nav=view.querySelector('.experience-nav');if(nav){const messages=button('Announcements');messages.onclick=()=>branchTabs.scrollIntoView({behavior:'smooth',block:'start'});nav.append(messages);}
}

function mountCampusMap() {
  const holder = byId('campus-map-holder');
  if (holder.firstElementChild) return;
  const map = element('div', '', 'event-campus-map');
  map.dataset.campusMap = '';
  map.setAttribute('aria-label', 'Interactive map of Cita Hati East Campus');
  map.setAttribute('role', 'region');
  holder.append(map);
}

function googleGate(description, destination) {
  const panel = element('section', '', 'panel access-panel');
  const signIn = link('Continue with Google', '/auth/google?return_to=' + encodeURIComponent(destination), 'button gold');
  signIn.target = '_top';
  panel.append(element('h2', 'Sign in with Google'), element('p', description), signIn);
  return panel;
}

function accountAction(title, description, label, href) {
  const card = element('section', '', 'panel access-panel');
  card.append(element('h2', title), element('p', description), link(label + ' ↗', href, 'text-link'));
  return card;
}

function sessionError(error, signedOutMessage) {
  if (error.status === 401) {
    byId('event-account-link').textContent = 'Sign in';
    view.append(googleGate(signedOutMessage, '/' + location.hash));
    return;
  }
  const panel = element('section', '', 'panel access-panel');
  const retry = button('Try again', 'button outline');
  retry.addEventListener('click', route);
  panel.append(element('p', error.message), retry);
  view.append(panel);
}

function signOutLink() {
  const signOut = link('Sign out', '/auth/signout', 'button outline');
  signOut.target = '_top';
  return signOut;
}

async function accountView(current) {
  view.append(element('h1', 'Your CHiLeague account'));
  const loading = element('p', 'Checking your session…', 'intro');
  view.append(loading);
  try {
    const session = await eventRequest('/session');
    if (current !== navigation) return;
    byId('event-account-link').textContent = 'Your account';
    const actions = element('div', '', 'dashboard-grid');
    actions.append(accountAction('Member profile and teams','Set up your photo, create a team, invite members, and follow your registered roster.','Open your member space','/api/community#me'));
    actions.append(accountAction('Research', 'Register a team, review the rulebook, or return to your submissions.', 'Open Research', '/research/'),
      accountAction('Other competitions', 'Find the official registration form and instructions on your branch page.', 'Browse competitions', '#competitions'));
    if (session.owner || session.news || session.branches.length) {
      actions.append(accountAction('Organizer dashboard', 'Open the management tools and resources available to your account.', 'Open dashboard', '#staff'));
    }
    view.append(element('p', 'You are signed in with Google.', 'intro'), actions, signOutLink());
  } catch (error) {
    if (current === navigation) sessionError(error, 'Use your Team Leader account for Research, or the Google account assigned to you for organizer access.');
  } finally { loading.remove(); }
}

async function staffView(current, branchId) {
  view.append(element('h1', 'Organizer dashboard'));
  const loading = element('p', 'Checking organizer access…', 'intro');
  view.append(loading);
  try {
    const session = await eventRequest('/session');
    if (current !== navigation) return;
    byId('event-account-link').textContent = 'Your account';
    if (branchId) {
      const branch = await eventRequest('/operator?branch=' + encodeURIComponent(branchId));
      if (current !== navigation) return;
      const panel = element('section', '', 'panel');
      panel.append(element('h2', branch.name));
      if (branch.id === 'research') panel.append(link('Open Research dashboard ↗', '/research/#organizer', 'button'));
      if (branch.staff) panel.append(link('Open branch resources ↗', branch.staff, 'button', true));
      else if (branch.id !== 'research') panel.append(element('p', 'Organizer resources will appear here when the owner adds a link.'));
      if (branch.applicationWorkspace && branch.applicationWorkspace !== branch.staff) {
        panel.append(link('Review applications ↗', branch.applicationWorkspace, 'button', true));
      }
      panel.append(link('Edit information, layout & files', '#edit-branch='+branch.id, 'button gold'),link('Branch announcements', '#branch-news-manage='+branch.id,'button outline'),link('View public page','#branch='+branch.id,'button outline'));
      view.append(panel, link('← Organizer dashboard', '#staff', 'back'));
      return;
    }
    if (!session.owner && !session.news && !session.branches.length) {
      view.append(element('p', 'This Google account has no organizer access. Ask the coordinator if you need an assignment.', 'intro'), signOutLink());
      return;
    }
    const actions = element('div', '', 'dashboard-grid');
    if(session.news)actions.append(accountAction('Whole-event announcements','Publish CHiLeague-wide messages. Branch messages are managed inside each competition.','Manage announcements','#news-manage'));
    if(session.branches.length)actions.append(accountAction('Member teams','Review team registrations and confirmed rosters in your assigned competition branches.','Review team entries','/api/community#organizer'));
    if (session.owner) {
      actions.append(accountAction('Website and permissions', 'Publish event information and manage which branches each operator can access.', 'Edit event website', '#manage'));
      actions.append(accountAction('Application limits', 'Set the maximum number of applications and review entries by branch.', 'Manage applications', '/api/event/application-page'));
    }
    if (session.branches.some(branch => branch.id === 'research')) {
      actions.append(accountAction('Research entries', 'Review participants, applications, abstracts, and uploaded files.', 'Open Research dashboard', '/research/#organizer'));
    }
    if (actions.children.length) view.append(actions);
    const panel = element('section', '', 'panel');
    panel.append(element('h2', 'Branch workspaces'));
    const list = element('ul', '', 'resources branch-workspaces');
    for (const branch of session.branches) {
      const item = element('li');
      item.append(link(branch.name + ' workspace →', '#operator=' + branch.id),link('Edit page & files','#edit-branch='+branch.id,'button outline'),link('Write announcement','#branch-news-manage='+branch.id,'button outline'));
      list.append(item);
    }
    panel.append(list);
    view.append(panel, signOutLink());
  } catch (error) {
    if (current === navigation) sessionError(error, 'Use the Google account assigned to you by the CHiLeague coordinator.');
  } finally { loading.remove(); }
}

function editField(label, value, update, options = {}) {
  const control = element(options.long ? 'textarea' : 'input');
  if (!options.long) control.type = options.type || 'text';
  control.value = value;
  if (options.max) control.maxLength = options.max;
  if (options.required) control.required = true;
  control.addEventListener('input', () => update(control.value));
  const wrapper = element('label', label);
  wrapper.append(control);
  return wrapper;
}

function editBranch(branch, draft) {
  const details = element('details', '', 'panel');
  const title = element('summary', branch.name || 'New branch');
  details.append(title);
  const fields = element('div', '', 'fields');
  const categorySelect = element('select');
  function refreshCategories() {
    categorySelect.replaceChildren();
    for (const [value, name] of [['', 'Unassigned'], ...draft.categories.map((name, i) => [String(i), name || 'Category ' + (i + 1)])]) {
      const option = element('option', name);
      option.value = value;
      categorySelect.append(option);
    }
    categorySelect.value = branch.category;
  }
  refreshCategories();
  categorySelect.addEventListener('change', () => { branch.category = categorySelect.value; });
  const categoryLabel = element('label', 'Category');
  categoryLabel.append(categorySelect);
  fields.append(editField('Branch name', branch.name, value => {
    branch.name = value;
    title.textContent = value || 'New branch';
  }, {max: 100, required: true}), categoryLabel);
  for (const [key, label, max, long] of [
    ['description','About this branch',1600,true], ['eligibility','Eligibility',1000,true],
    ['schedule','Schedule',1000,true], ['location','Location',400,false],
    ['format','Format',1000,true], ['participantNotes','Participant notes (one item per line)',1600,true]
  ]) fields.append(editField(label, branch[key] ?? '', value => { branch[key] = value; }, {max, long}));
  if (branch.id === 'research') {
    fields.append(link('Open the Research portal', '/research/', 'text-link'));
  }
  fields.append(editField('Dedicated branch website URL', branch.website === '/research/' ? '' : (branch.website || ''),
    value => { branch.website = value; }, {type: 'url', max: 1600}));
  for (const [key, label] of [
    ['registration','Participant registration URL'], ['rulebook','Rulebook URL'],
    ['consent','Consent form URL'], ['staff','Private organizer resource URL']
  ]) fields.append(editField(label, branch[key], value => { branch[key] = value; }, {type: 'url', max: 1600}));
  branch.resources ??= [];
  const extra = element('div', '', 'fields');
  const addResource = button('Add participant resource', 'button outline');
  function showExtra() {
    extra.replaceChildren();
    branch.resources.forEach((resource, index) => {
      const row = element('div', '', 'panel fields');
      const remove = button('Remove resource', 'button outline');
      remove.addEventListener('click', () => { branch.resources.splice(index, 1); showExtra(); });
      row.append(editField('Resource label', resource.label, value => { resource.label = value; }, {max: 100, required: true}),
        editField('Public resource URL', resource.url, value => { resource.url = value; }, {type: 'url', max: 1600, required: true}), remove);
      extra.append(row);
    });
    addResource.disabled = branch.resources.length >= 8;
  }
  addResource.addEventListener('click', () => {
    branch.resources.push({label: '', url: ''});
    showExtra();
    extra.lastElementChild.querySelector('input').focus();
  });
  showExtra();
  fields.append(extra, addResource);
  details.append(fields);
  return {details, refreshCategories};
}

function operatorForm(draft, grants) {
  const panel = element('section', '', 'panel');
  panel.append(element('h2', 'Branch operator permissions'),
    element('p', 'Grant each operator access to their branch. Google Forms and response spreadsheets also enforce their own sharing settings.', 'intro'),
    link('Manage Research organizers ↗', '/research/#organizer', 'text-link'));
  const list = element('ul', '', 'grants');
  const status = element('p', '', 'status');
  status.setAttribute('role', 'status');
  function showGrants() {
    list.replaceChildren();
    for (const grant of grants) {
      const branch = draft.branches.find(item => item.id === grant.branch_id);
      const row = element('li', (branch?.name || grant.branch_id) + ' · ' + grant.email);
      const revoke = button('Revoke', 'button outline');
      revoke.addEventListener('click', async () => {
        revoke.disabled = true;
        try {
          await eventRequest('/operators', 'POST', {action: 'revoke', branch: grant.branch_id, email: grant.email});
          grants = grants.filter(item => item !== grant);
          showGrants();
          status.textContent = 'Access revoked.';
        } catch (error) { status.textContent = error.message; revoke.disabled = false; }
      });
      row.append(revoke);
      list.append(row);
    }
  }
  showGrants();
  const branches = [{id:'*',name:'Universal organizer · all branches (secretary)'},{id:'announcements',name:'Admin · announcements only'},...draft.branches];
  if (branches.length) {
    const form = element('form', '', 'fields');
    const select = element('select');
    for (const branch of branches) {
      const option = element('option', branch.name);
      option.value = branch.id;
      select.append(option);
    }
    const label = element('label', 'Branch');
    label.append(select);
    let email = '';
    const submit = button('Grant access');
    submit.type = 'submit';
    form.append(label, editField('Operator Google email', '', value => { email = value; }, {type: 'email', required: true, max: 254}), submit);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        await eventRequest('/operators', 'POST', {action: 'grant', branch: select.value, email});
        grants = (await eventRequest('/operators')).grants;
        showGrants();
        form.reset();
        status.textContent = 'Branch access granted.';
      } catch (error) { status.textContent = error.message; }
      finally { submit.disabled = false; }
    });
    panel.append(form);
  }
  panel.append(list, status);
  return panel;
}

async function ownerView(current) {
  view.append(element('h1', 'Edit event website'));
  try {
    const session = await eventRequest('/session');
    if (current !== navigation) return;
    if (!session.owner) {
      view.append(element('p', 'Only the site owner can publish event updates.'));
      return;
    }
    const {revision, content: draft} = await eventRequest('/manage');
    const {grants} = await eventRequest('/operators');
    if (current !== navigation) return;
    const form = element('form', '', 'editor');
    const info = element('section', '', 'panel fields');
    info.append(element('h2', 'Event information'),
      editField('Event name', draft.title, value => { draft.title = value; }, {max: 100, required: true}),
      editField('Event dates', draft.dates || '', value => { draft.dates = value; }, {max: 140}),
      editField('About CHiLeague', draft.about, value => { draft.about = value; }, {max: 1800, required: true, long: true}),
      editField('Announcement (optional)', draft.announcement, value => { draft.announcement = value; }, {max: 750, long: true}));
    const sections = element('section', '', 'panel fields');
    sections.append(element('h2', 'Competition categories'));
    const branchEditors = [];
    draft.categories.forEach((name, index) => sections.append(editField('Category ' + (index + 1), name, value => {
      draft.categories[index] = value;
      branchEditors.forEach(editor => editor.refreshCategories());
    }, {max: 60})));
    const branchList = element('div', '', 'editor');
    function appendBranch(branch) {
      const editor = editBranch(branch, draft);
      branchEditors.push(editor);
      branchList.append(editor.details);
      return editor.details;
    }
    draft.branches.forEach(appendBranch);
    const add = button('Add a branch', 'button outline');
    add.disabled = draft.branches.length >= 12;
    add.addEventListener('click', () => {
      const branch = {id: crypto.randomUUID(), name: '', category: '', description: '', eligibility: '', schedule: '',
        location: '', format: '', participantNotes: '', website: '', registration: '', rulebook: '', consent: '', resources: [], staff: ''};
      draft.branches.push(branch);
      const editor = appendBranch(branch);
      editor.open = true;
      editor.querySelector('input').focus();
      add.disabled = draft.branches.length >= 12;
    });
    const save = button('Publish changes');
    save.type = 'submit';
    const status = element('p', '', 'status');
    status.setAttribute('role', 'status');
    const actions = element('div', '', 'actions');
    actions.append(add, save);
    form.append(info, sections, element('h2', 'Branches'), branchList, actions, status);
    form.addEventListener('invalid', event => {
      const panel = event.target.closest('details');
      if (panel) panel.open = true;
    }, true);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      save.disabled = true;
      status.textContent = 'Publishing…';
      status.classList.remove('error');
      try {
        await eventRequest('/manage', 'PUT', {revision, content: draft});
        await loadContent();
        if (current !== navigation) return;
        await route();
        view.prepend(element('p', 'Event changes published.', 'announcement'));
      } catch (error) {
        status.textContent = error.message;
        status.classList.add('error');
        save.disabled = false;
      }
    });
    view.append(link('Review member teams','/api/community#organizer','button gold'),form, operatorForm(draft, grants));
  } catch (error) {
    if (current !== navigation) return;
    sessionError(error, 'Sign in with the site owner’s Google account to edit the event website.');
  }
}

async function route() {
  const current = ++navigation;
  const hash = location.hash.slice(1);
  const isEditorial = hash==='news'||hash==='news-manage'||hash.startsWith('branch-news-manage=')||hash.startsWith('edit-branch=');
  const isTimetable = hash.startsWith('schedule=');
  const isBranch = hash.startsWith('branch=')||hash.startsWith('branch-info=');
  const branch = isBranch ? content.branches.find(item => item.id === hash.slice(hash.startsWith('branch-info=')?12:7)) : null;
  document.documentElement.dataset.activeBranch = branch?.id || '';
  applyBranchMedia(branch);
  const website = branch&&!hash.startsWith('branch-info=') ? branchWebsite(branch) : '';
  if (website) {
    location.replace(website);
    return;
  }
  const isOperator = hash.startsWith('operator=');
  const isStaff = hash === 'staff' || hash === 'dashboard' || isOperator || hash === 'manage';
  const isAccount = hash === 'account';
  const isPrivateView = isStaff || isAccount || isEditorial || isTimetable;
  const isDirectory = hash === 'competitions' || hash.startsWith('competitions=');
  const aboutAnchor = hash === 'host' ? 'campus-map'
    : ['school-values', 'competition-values', 'campus-map'].includes(hash) ? hash : '';
  const isAbout = !!aboutAnchor || hash === 'about-us' || hash === 'event-about';
  const changingWindow = !isDirectory || directory.hidden;
  home.hidden = isBranch || isPrivateView || isDirectory || isAbout;
  directory.hidden = !isDirectory;
  about.hidden = !isAbout;
  view.hidden = !isBranch && !isPrivateView;
  const page = isEditorial ? (hash==='news'?'news':'staff') : isAbout ? 'about' : isDirectory || isBranch ? 'competitions' : isStaff ? 'staff' : isAccount ? 'account' : 'home';
  for (const item of document.querySelectorAll('[data-page]')) {
    if (item.dataset.page === page) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  if (changingWindow) window.scrollTo(0, 0);
  document.title = isAbout ? 'About Us · ' + content.title
    : isDirectory ? 'Competitions · ' + content.title : content.title + ' · Cita Hati East Campus';
  if (isDirectory) {
    const timetable=byId('event-timetable');timetable.replaceChildren();timetable.hidden=true;
    const index = categorySlugs.indexOf(hash.split('=')[1]);
    category = index >= 0 && content.categories[index] ? String(index) : '';
    const heading = category === '' ? 'Competitions' : content.categories[index];
    directory.dataset.category = category;
    byId('branches-title').textContent = heading;
    document.title = heading + ' · ' + content.title;
    paintFilters();
    paintBranches();
    return;
  }
  if (isAbout) {
    mountCampusMap();
    if (aboutAnchor) byId(aboutAnchor).scrollIntoView();
    return;
  }
  if (view.hidden) return;
  delete view.dataset.branch;
  delete view.dataset.experience;
  view.classList.remove('branch-experience');
  delete view.dataset.category;
  view.replaceChildren(link(isBranch ? '← Competition branches' : '← Event homepage',
    isBranch ? directoryHash(category) : '#home', 'back'));
  if(isEditorial){window.dispatchEvent(new CustomEvent('event-editorial-route',{detail:{hash}}));return;}
  if(isTimetable){const b=content.branches.find(b=>b.id===hash.slice(9));if(!b){view.append(element('h1','Competition unavailable'));return;}view.append(element('h1',b.name+' timetable'),link('Competition details', '#branch='+b.id,'button'));mountTimetable(view,b.id,b.name+' schedule');return;}
  if (isBranch) branchDetails(hash.slice(hash.startsWith('branch-info=')?12:7));
  if (hash === 'manage') await ownerView(current);
  else if (isStaff) await staffView(current, isOperator ? hash.slice(9) : '');
  else if (isAccount) await accountView(current);
}

async function loadContent() {
  try { content = await eventRequest(''); } catch { /* The verified default branch remains available. */ }
  paintHome();
}

if (location.search) {
  const url = new URL(location.href);
  for (const key of ['code','error','error_code','error_description','return_to']) url.searchParams.delete(key);
  if (url.href !== location.href) history.replaceState(null, '', url.pathname + url.search + url.hash);
}

function mountSchoolGallery() {
  const gallery = document.querySelector('.school-carousel');
  if (!gallery) return;
  const track = gallery.querySelector('.school-slide-track');
  const slides = [...track.children];
  const dots = [...gallery.querySelectorAll('[data-gallery-index]')];
  const play = gallery.querySelector('[data-gallery-play]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0, position = 1, moving = false, paused = reduced.matches, hovering = false;
  for (const [slide,where] of [[slides.at(-1),'prepend'],[slides[0],'append']]) {
    const clone = slide.cloneNode(true); clone.setAttribute('aria-hidden','true');
    clone.querySelector('img').alt = ''; clone.dataset.galleryClone = 'true'; track[where](clone);
  }
  function update() {
    slides.forEach((s,i)=>s.setAttribute('aria-hidden',String(i!==current)));
    dots.forEach((d,i)=>d.setAttribute('aria-pressed',String(i===current)));
    play.textContent = paused ? 'Play' : 'Pause';
    play.setAttribute('aria-label',paused?'Start automatic slideshow':'Pause automatic slideshow');
  }
  function settle() {
    if (!moving) return;
    if (position === 0 || position === slides.length+1) {
      position = current+1; track.classList.add('is-reset');
      track.style.transform = 'translateX(-'+position*100+'%)';
      requestAnimationFrame(()=>requestAnimationFrame(()=>track.classList.remove('is-reset')));
    }
    moving = false;
  }
  function move(delta,manual=false) {
    if (moving) return;
    if (manual) paused = true;
    if (delta === 0) { update(); return; }
    moving = true; current = (current+delta+slides.length)%slides.length; position += delta;
    track.style.transform = 'translateX(-'+position*100+'%)'; update();
    if (reduced.matches) settle();
  }
  track.addEventListener('transitionend',e=>{if(e.target===track&&e.propertyName==='transform')settle();});
  gallery.querySelector('[data-gallery-prev]').addEventListener('click',()=>move(-1,true));
  gallery.querySelector('[data-gallery-next]').addEventListener('click',()=>move(1,true));
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>move(i-current,true)));
  play.addEventListener('click',()=>{paused=!paused;update();});
  gallery.addEventListener('pointerenter',()=>{hovering=true;});
  gallery.addEventListener('pointerleave',()=>{hovering=false;});
  gallery.addEventListener('focusin',e=>{if(e.target!==play){paused=true;update();}});
  reduced.addEventListener('change',()=>{if(reduced.matches){paused=true;settle();update();}});
  setInterval(()=>{if(!paused&&!hovering&&!document.hidden&&!home.hidden)move(1);},5500);
  update();
}
mountSchoolGallery();

byId('branch-search').addEventListener('input', paintBranches);
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  byId('main').focus();
});
window.addEventListener('hashchange', route);
window.addEventListener('focus', refreshOrganizerNavigation);
window.addEventListener('pageshow', event => { if (event.persisted) refreshOrganizerNavigation(); });
refreshOrganizerNavigation();
paintHome();
if (!location.hash.startsWith('#branch=')) route();
await loadContent();
if (location.hash.startsWith('#competitions') || location.hash.startsWith('#branch=')) await route();
