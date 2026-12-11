const main = document.getElementById('application-content');
const query = new URLSearchParams(location.search);
const branch = query.get('branch');
const review = query.get('review');
const view = review ? 'application-list' : branch ? 'application' : 'application-limits';
const target = view + (review || branch ? '?branch=' + encodeURIComponent(review || branch) : '');
const heading = review ? 'Branch applications' : branch ? 'Competition application' : 'Application limits';

function node(tag, value, className) {
  const result = document.createElement(tag);
  if (value) result.textContent = value;
  if (className) result.className = className;
  return result;
}

function link(label, href, className = 'text-link') {
  const result = node('a', label, className);
  result.href = href;
  return result;
}

async function request(path, method = 'GET', data) {
  const response = await fetch('/api/event/' + path, {
    method,
    cache: 'no-store',
    ...(data instanceof FormData ? {body:data} : data && {headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)})
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw Object.assign(new Error(body?.error || 'The application service is temporarily unavailable.'), {status: response.status});
  }
  return body;
}

function input(label, name, max, required = true) {
  const field = node('label', label);
  const control = node('input');
  control.type = 'text';
  control.name = name;
  control.required = required;
  control.maxLength = max;
  field.append(control);
  return field;
}

function applicationForm(data) {
  const form = node('form', '', 'panel fields');
  const confirm = node('label', ' I have reviewed the eligibility and entry information for this branch.');
  const checkbox = node('input');
  checkbox.type = 'checkbox';
  checkbox.required = true;
  confirm.prepend(checkbox);
  const submit = node('button', 'Submit application', 'button gold');
  const status = node('p', '', 'status');
  status.setAttribute('role', 'status');
  const photo = node('label','Participant or team photo (JPEG or PNG, up to 2 MB)');
  const file = node('input');
  file.name = 'photo';
  file.type = 'file';
  file.accept = 'image/jpeg,image/png';
  file.required = true;
  photo.append(file);
  const permission = node('label',' Allow your photo to appear with a published leaderboard result. If you are under 18, select this only with permission from your parent or guardian.');
  const consent = node('input');
  consent.type = 'checkbox';
  consent.name = 'photoConsent';
  consent.value = 'yes';
  permission.prepend(consent);
  form.append(input('Applicant name', 'name', 150), input('School', 'school', 180),
    input('Team name (if applicable)', 'team', 120, false), photo, node('p','Your photo is stored privately unless you allow leaderboard publication.'), permission, confirm, submit, status);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = 'Submitting…';
    try {
      if (file.files[0].size > 2 * 1024 * 1024) throw new Error('Upload a photo up to 2 MB.');
      const fields = new FormData(form);
      if (checkbox.checked) fields.set('acknowledged','yes');
      render(await request(target, 'POST', fields));
    } catch (error) {
      if (error.status === 409) {
        try { render(await request(target)); return; } catch { /* Keep the submission message. */ }
      }
      status.textContent = error.message;
      submit.disabled = false;
    }
  });
  main.append(node('p', data.eligibility || 'Review the entry information on your branch page.', 'intro'),
    node('p', 'You can submit once per branch with this Google account.'), form);
}

function application(data) {
  if (data.research) {
    main.append(link('Open Research registration ↗', '/research/#registration', 'button gold'));
  } else if (data.application) {
    const panel = node('section', '', 'panel');
    panel.append(node('h2', 'Application received'), node('p', 'Reference ' + data.application.id),
      node('p', 'Your Google account has already submitted an application for this branch.'));
    main.append(panel);
  } else if (!data.available) {
    main.append(node('p', 'CHiLeague applications are unavailable for this branch.', 'intro'));
    if (data.registration) main.append(link('Open branch registration ↗', data.registration, 'button gold'));
  } else if (data.full) {
    main.append(node('p', 'Applications are closed. This branch has reached its limit.', 'announcement'));
  } else {
    applicationForm(data);
  }
}

function limitForm(entry) {
  const form = node('form', '', 'panel access-panel fields');
  const title = node('h2', entry.name);
  const state = node('p', '', 'intro');
  form.append(title, state);
  if (!entry.canManage) {
    state.textContent = 'Registration is handled on the branch’s dedicated website.';
    return form;
  }
  const label = node('label', 'Maximum applications');
  const maximum = node('input');
  maximum.type = 'number';
  maximum.min = '1';
  maximum.max = '50000';
  maximum.step = '1';
  maximum.value = entry.maximum ?? '';
  label.append(maximum);
  const save = node('button', 'Save limit', 'button gold');
  const status = node('p', '', 'status');
  status.setAttribute('role', 'status');
  const stateText = (total, cap) => total + ' submitted' + (cap === null ? ' · No limit set' : ' / ' + cap + (total >= cap ? ' · Full' : ''));
  state.textContent = stateText(entry.total, entry.maximum);
  form.append(label, save, link('Review applications ↗', '/api/event/application-page?review=' + encodeURIComponent(entry.id)), status);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    save.disabled = true;
    status.textContent = 'Saving…';
    try {
      const updated = await request('application-limits?branch=' + encodeURIComponent(entry.id), 'PUT',
        {maximum: maximum.value === '' ? null : Number(maximum.value)});
      state.textContent = stateText(updated.total, updated.maximum);
      status.textContent = 'Limit saved.';
    } catch (error) { status.textContent = error.message; }
    finally { save.disabled = false; }
  });
  return form;
}

function reviewApplications(data) {
  if (data.research) {
    main.append(link('Open Research organizer dashboard ↗', '/research/#organizer', 'button'));
    return;
  }
  if (!data.entries.length) {
    main.append(node('p', 'No applications have been submitted through CHiLeague for this branch.', 'intro'));
    return;
  }
  const list = node('ul', '', 'resources');
  for (const entry of data.entries) {
    const item = node('li');
    item.append(node('strong', entry.name), node('p', [entry.school, entry.team, entry.email].filter(Boolean).join(' · ')),
      node('small', 'Reference ' + entry.id));
    list.append(item);
  }
  main.append(node('p', data.entries.length + (data.entries.length === 1 ? ' application' : ' applications')), list);
}

function render(data) {
  main.replaceChildren(link(branch ? '← Branch details' : '← Organizer dashboard',
    branch ? '/#branch=' + encodeURIComponent(branch) : '/#staff', 'back'),
  node('h1', data.branch ? data.branch + (review ? ' applications' : ' application') : heading));
  if (review) reviewApplications(data);
  else if (branch) application(data);
  else {
    const grid = node('div', '', 'dashboard-grid');
    grid.append(...data.branches.map(limitForm));
    main.append(node('p', 'Set a maximum to use the CHiLeague application form for a branch. Only applications submitted here count. Research keeps its existing form. Clear a maximum to restore the saved registration method and retain submitted entries.', 'intro'), grid);
  }
}

async function load() {
  try { render(await request(target)); }
  catch (error) {
    main.replaceChildren(node('h1', heading));
    if (error.status === 401) {
      const signIn = link('Continue with Google', '/auth/google?return_to=' + encodeURIComponent(location.pathname + location.search), 'button gold');
      signIn.target = '_top';
      main.append(node('p', 'Sign in to continue.', 'intro'), signIn);
    } else {
      main.append(node('p', error.message, 'intro'), link('Return to CHiLeague ↗', '/#competitions'));
    }
  }
}

await load();
