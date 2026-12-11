import {eventEditorialApi} from './event-editorial.js';
import {eventDefaults, validateEventContent} from './event-content.js';
import {organizerRole} from './organizer-access.js';
import {applicationLimits, applicationPagePath, canUsePortalApplications, handleApplications} from './branch-applications.js';
import {manageTournamentApi} from './tournament-api.js';

export async function eventRecord(env) {
  const row = await env.DB.prepare('SELECT revision, content FROM event_site WHERE id = 1').first();
  if (!row) return {revision: 0, content: eventDefaults};
  const content = JSON.parse(row.content);
  const research = content.branches.find(branch => branch.id === 'research');
  const latest = eventDefaults.branches.find(branch => branch.id === 'research');
  const previous = {
    description: 'Develop an original investigation and present your findings. The Research portal covers Theoretical & Fundamental Studies, Applied Engineering & Invention Studies, and Humanities & Social Intervention Studies.',
    eligibility: 'Junior and Senior divisions. Teams of one to four student researchers.',
    schedule: 'Registration opens 16 November 2026 and closes 11 December 2026. Grand Final on 29 January 2027.',
    location: 'Cita Hati East Campus, Surabaya, with online participation under the Research rulebook.',
  };
  if (research) {
    research.schedule=String(research.schedule||'').replaceAll('5 December 2026','18 December 2026');
    if (research.description === 'Develop an original investigation and present your findings. Choose from Theoretical & Fundamental Studies, Applied Engineering & Invention Studies, and Humanities & Social Intervention Studies.') {
      research.description = latest.description;
    }
    if (!research.rulebook || /docs\.google\.com\//.test(research.rulebook)) research.rulebook = latest.rulebook;
    for (const [field, text] of Object.entries(previous)) {
      if (research[field] === text) research[field] = latest[field];
    }
  }
  const basketball=content.branches.find(b=>b.id==='basketball');
  if(basketball&&!basketball.eligibility.includes('Invitation only'))basketball.eligibility='Invitation only. Only schools and participants invited by the Basketball organizers may join. '+basketball.eligibility;
  return {revision: row.revision, content};
}

function eventResponse(value, status = 200) {
  return Response.json(value, {status, headers: {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff'
  }});
}

async function eventBody(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new Error('Send a JSON request.');
  }
  const body = await request.text();
  if (body.length > 360000) throw new Error('This update is too large.');
  return JSON.parse(body);
}

export async function handleEventApi(request, env, email = '') {
  const url = new URL(request.url);
  const route = url.pathname;
  if (route.startsWith('/api/event/news-files/') || route.startsWith('/api/event/files/') || ['/api/event/timetable','/api/event/news','/api/event/news-manage','/api/event/news-upload','/api/event/branch-editor','/api/event/upload','/api/event/chess'].includes(route)) { const response=await eventEditorialApi(request,env,email); if(response)return response; }
  if (!env.DB) return eventResponse({error: 'Event storage is unavailable.'}, 503);
  if (route === '/api/event' && request.method === 'GET') {
    const [{content}, limits] = await Promise.all([eventRecord(env), applicationLimits(env)]);
    const origin = env.PUBLIC_ORIGIN || url.origin;
    return eventResponse({...content, branches: content.branches.map(({staff, ...branch}) => {
      if (branch.id !== 'research' && canUsePortalApplications(branch) && limits.has(branch.id)) {
        branch.registration = new URL(applicationPagePath + '?branch=' + encodeURIComponent(branch.id), origin).href;
      }
      return branch;
    })});
  }
  if (!email) return eventResponse({error: 'Sign in with Google to continue.'}, 401);
  const normalized = email.toLowerCase();
  const {owner, admin, universal, news} = await organizerRole(env, normalized);
  if (route === '/api/event/leaderboard' && request.method === 'PUT') {
    const {content} = await eventRecord(env);
    return manageTournamentApi(request, env, content, owner);
  }
  if (['/api/event/application', '/api/event/application-limits', '/api/event/application-list'].includes(route)) {
    const {content} = await eventRecord(env);
    return handleApplications(request, env, content, {owner, admin, universal}, normalized);
  }
  if (route === '/api/event/session' && request.method === 'GET') {
    const {content} = await eventRecord(env);
    const grants = await env.DB.prepare('SELECT branch_id FROM event_branch_operators WHERE email = ?')
      .bind(normalized).all();
    const allowed = new Set(grants.results.map(grant => grant.branch_id));
    const branches = content.branches.filter(branch => owner || universal
      || (branch.id === 'research' ? admin : allowed.has(branch.id)));
    return eventResponse({owner,universal,news, branches: branches.map(({id, name}) => ({id, name}))});
  }
  if (route === '/api/event/operator' && request.method === 'GET') {
    const id = url.searchParams.get('branch') || '';
    const grant = id === 'research' ? admin : await env.DB
      .prepare('SELECT 1 FROM event_branch_operators WHERE branch_id = ? AND email = ?')
      .bind(id, normalized).first();
    if (!owner && !universal && !grant) return eventResponse({error: 'You do not have access to this branch.'}, 403);
    const {content} = await eventRecord(env);
    const branch = content.branches.find(item => item.id === id);
    if (!branch) return eventResponse({error: 'Branch unavailable.'}, 404);
    const limit = await env.DB.prepare('SELECT maximum FROM event_application_limits WHERE branch_id = ?').bind(id).first();
    const workspace = id !== 'research' && limit
      ? new URL(applicationPagePath + '?review=' + encodeURIComponent(id), env.PUBLIC_ORIGIN || url.origin).href
      : '';
    return eventResponse({id: branch.id, name: branch.name, staff: branch.staff || workspace, applicationWorkspace: workspace});
  }
  if (!owner) return eventResponse({error: 'Only the site owner may manage the event.'}, 403);
  if (route === '/api/event/manage' && request.method === 'GET') {
    return eventResponse(await eventRecord(env));
  }
  if (route === '/api/event/manage' && request.method === 'PUT') {
    let body, content;
    try {
      body = await eventBody(request);
      content = validateEventContent(body.content);
      if (!Number.isSafeInteger(body.revision) || body.revision < 0) throw new Error('Invalid revision.');
    } catch (error) {
      return eventResponse({error: error.message}, 400);
    }
    const current = await eventRecord(env);
    if (current.content.branches.some(branch => !content.branches.some(next => next.id === branch.id))) {
      return eventResponse({error: 'Existing branch identifiers must be preserved.'}, 400);
    }
    const changed = await env.DB.prepare(`
      INSERT INTO event_site (id, revision, content, updated)
      SELECT 1, ? + 1, ?, ?
      WHERE ? = 0 OR EXISTS (SELECT 1 FROM event_site WHERE id = 1)
      ON CONFLICT (id) DO UPDATE SET revision = excluded.revision,
        content = excluded.content, updated = excluded.updated
      WHERE event_site.revision = ?
    `).bind(body.revision, JSON.stringify(content), new Date().toISOString(), body.revision, body.revision).run();
    if (!changed.meta.changes) return eventResponse({error: 'A newer version is published. Reload before saving.'}, 409);
    return eventResponse({revision: body.revision + 1, content});
  }
  if (route === '/api/event/operators' && request.method === 'GET') {
    const grants = await env.DB.prepare('SELECT branch_id, email FROM event_branch_operators ORDER BY branch_id, email').all();
    return eventResponse({grants: grants.results});
  }
  if (route === '/api/event/operators' && request.method === 'POST') {
    let body;
    try { body = await eventBody(request); } catch { return eventResponse({error: 'Invalid operator update.'}, 400); }
    const target = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (target.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)
        || !['grant','revoke'].includes(body.action)) {
      return eventResponse({error: 'Provide a Google email address and a valid action.'}, 400);
    }
    const {content} = await eventRecord(env);
    if (!['*','announcements'].includes(body.branch) && !content.branches.some(branch => branch.id === body.branch)) {
      return eventResponse({error: 'Select an event branch. Research access is managed in the Research dashboard.'}, 400);
    }
    if (body.action === 'grant') {
      await env.DB.prepare('INSERT INTO event_branch_operators (branch_id, email, created) VALUES (?, ?, ?) ON CONFLICT DO NOTHING')
        .bind(body.branch, target, new Date().toISOString()).run();
    } else {
      await env.DB.prepare('DELETE FROM event_branch_operators WHERE branch_id = ? AND email = ?')
        .bind(body.branch, target).run();
    }
    return eventResponse({ok: true});
  }
  return eventResponse({error: 'Event endpoint not found.'}, 404);
}
