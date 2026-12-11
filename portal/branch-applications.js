export const applicationPagePath = '/api/event/application-page';

export async function applicationLimits(env) {
  const {results} = await env.DB.prepare('SELECT branch_id, maximum FROM event_application_limits').all();
  return new Map(results.map(({branch_id, maximum}) => [branch_id, maximum]));
}

export function canUsePortalApplications(branch) {
  return branch.id === 'research' || (!branch.website && (!branch.registration || new URL(branch.registration).pathname === applicationPagePath));
}

export async function applicationTotal(env, branchId) {
  const count = branchId === 'research'
    ? await env.DB.prepare("SELECT COUNT(*) AS total FROM entries WHERE status <> 'draft'").first()
    : await env.DB.prepare('SELECT COUNT(*) AS total FROM event_applications WHERE branch_id = ?').bind(branchId).first();
  const teams=branchId==='research'?{total:0}:await env.DB.prepare("SELECT COUNT(*) AS total FROM team_entries WHERE branch_id=? AND status<>'rejected' AND legacy_entry IS NULL").bind(branchId).first();
  return count.total+teams.total;
}

function formText(value, limit, required = true) {
  if (typeof value !== 'string') throw new Error('Enter valid application details.');
  const clean = value.trim();
  if (clean.length > limit || (required && !clean)) throw new Error('Complete the required fields within their length limits.');
  return clean;
}

export async function handleApplications(request, env, content, role, email) {
  const url = new URL(request.url);
  const branch = content.branches.find(item => item.id === url.searchParams.get('branch'));
  const applicant = request.headers.get('oai-authenticated-user-id');
  if (url.pathname === '/api/event/application-limits') {
    if (!role.owner) return eventResponse({error: 'Only the site owner can set application limits.'}, 403);
    if (request.method === 'GET') {
      const limits = await applicationLimits(env);
      const {results} = await env.DB.prepare('SELECT branch_id, COUNT(*) AS total FROM event_applications GROUP BY branch_id').all();
      const totals = new Map(results.map(({branch_id, total}) => [branch_id, total]));
      totals.set('research', await applicationTotal(env, 'research'));
      return eventResponse({branches: content.branches.map(item => ({
        id: item.id, name: item.name, maximum: limits.get(item.id) ?? null,
        total: totals.get(item.id) ?? 0, canManage: canUsePortalApplications(item)
      }))});
    }
    if (request.method === 'PUT' && branch && canUsePortalApplications(branch)) {
      let maximum;
      try { ({maximum} = await eventBody(request)); } catch { return eventResponse({error: 'Enter a valid limit.'}, 400); }
      if (maximum !== null && (!Number.isInteger(maximum) || maximum < 1 || maximum > 50000)) {
        return eventResponse({error: 'Enter a whole number from 1 to 50,000 or clear the limit.'}, 400);
      }
      if (maximum === null) {
        await env.DB.prepare('DELETE FROM event_application_limits WHERE branch_id = ?').bind(branch.id).run();
      } else {
        await env.DB.prepare('INSERT INTO event_application_limits (branch_id, maximum) VALUES (?, ?) ON CONFLICT (branch_id) DO UPDATE SET maximum = excluded.maximum')
          .bind(branch.id, maximum).run();
      }
      return eventResponse({maximum, total: await applicationTotal(env, branch.id)});
    }
    return eventResponse({error: 'Choose a branch with CHiLeague-managed applications.'}, 400);
  }
  if (!branch) return eventResponse({error: 'Competition branch unavailable.'}, 404);
  if (url.pathname === '/api/event/application-list' && request.method === 'GET') {
    const grant = branch.id === 'research' ? role.admin : await env.DB
      .prepare('SELECT 1 FROM event_branch_operators WHERE branch_id = ? AND email = ?').bind(branch.id, email).first();
    if (!role.owner && !role.universal && !grant) return eventResponse({error: 'You do not have access to this branch.'}, 403);
    if (branch.id === 'research') return eventResponse({branch: branch.name, research: true});
    const {results} = await env.DB.prepare('SELECT id, name, email, school, team, created FROM event_applications WHERE branch_id = ? ORDER BY created, id').bind(branch.id).all();
    return eventResponse({branch: branch.name, entries: results});
  }
  if (url.pathname !== '/api/event/application') return eventResponse({error: 'Application endpoint unavailable.'}, 404);
  if (branch.id === 'research') return eventResponse({branch: branch.name, research: true});
  const own = await env.DB.prepare('SELECT id, created FROM event_applications WHERE branch_id = ? AND applicant_id = ?').bind(branch.id, applicant).first();
  if (own) return eventResponse({branch: branch.name, application: own});
  if(request.method==='POST'&&await env.DB.prepare('SELECT 1 FROM team_members WHERE branch_id=? AND user_id=?').bind(branch.id,applicant).first())return eventResponse({error:'Your team leader must register the confirmed roster from the Teams and members page.'},409);
  const limit = canUsePortalApplications(branch) && await env.DB.prepare('SELECT maximum FROM event_application_limits WHERE branch_id = ?').bind(branch.id).first();
  if (!limit) return eventResponse({branch: branch.name, available: false, registration: branch.website || branch.registration});
  if (request.method === 'GET') {
    const full = (await applicationTotal(env, branch.id)) >= limit.maximum;
    return eventResponse({branch: branch.name, available: true, full, eligibility: branch.eligibility});
  }
  if (request.method !== 'POST') return eventResponse({error: 'Method not allowed.'}, 405);
  let fields;
  let photo;
  let consent;
  try {
    if (Number(request.headers.get('content-length')) > 2200000) throw new Error('Upload a photo up to 2 MB.');
    const body = await request.formData();
    if (body.get('acknowledged') !== 'yes') throw new Error('Confirm that you reviewed the eligibility and entry information.');
    fields = [formText(body.get('name'), 150), formText(body.get('school'), 180), formText(body.get('team') ?? '', 120, false)];
    consent = body.get('photoConsent') === 'yes' ? 1 : 0;
    photo = await putRegistrationPhoto(env, body.get('photo'));
  } catch (error) { return eventResponse({error: error.message}, 400); }
  const id = crypto.randomUUID();
  const created = new Date().toISOString();
  // The capacity check and insert share a single write statement.
  let result;
  try {
    result = await env.DB.prepare(`
    INSERT INTO event_applications (id, branch_id, applicant_id, email, name, school, team, created, photo_key, photo_consent)
    SELECT ?, limits.branch_id, ?, ?, ?, ?, ?, ?, ?, ?
    FROM event_application_limits AS limits
    WHERE limits.branch_id = ? AND (
      SELECT (SELECT COUNT(*) FROM event_applications WHERE branch_id = limits.branch_id)+(SELECT COUNT(*) FROM team_entries WHERE branch_id=limits.branch_id AND status<>'rejected' AND legacy_entry IS NULL)
    ) < limits.maximum
    AND NOT EXISTS(SELECT 1 FROM team_members WHERE branch_id=limits.branch_id AND user_id=?)
    ON CONFLICT (branch_id, applicant_id) DO NOTHING
    `).bind(id, applicant, email, ...fields, created, photo, consent, branch.id,applicant).run();
  } catch (error) {
    await cleanRegistrationPhoto(env, photo);
    throw error;
  }
  if (result.meta.changes) return eventResponse({branch: branch.name, application: {id, created}}, 201);
  await cleanRegistrationPhoto(env, photo);
  const recorded = await env.DB.prepare('SELECT id, created FROM event_applications WHERE branch_id = ? AND applicant_id = ?').bind(branch.id, applicant).first();
  if (recorded) return eventResponse({branch: branch.name, application: recorded});
  return eventResponse({error: 'Applications for this branch are closed or full.'}, 409);
}
