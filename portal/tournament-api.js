export async function tournamentPhotoRecord(env, branch, id) {
  const linked=await env.DB.prepare(`SELECT te.status, CASE WHEN te.status='accepted' AND t.visibility='public' AND p.public_profile=1 THEN p.avatar_key ELSE NULL END AS photo_key,
    (te.status='accepted' AND t.visibility='public' AND p.public_profile=1) AS photo_consent FROM team_entries te JOIN member_teams t ON t.id=te.team_id JOIN member_profiles p ON p.user_id=t.leader_id WHERE (te.id=? OR te.legacy_entry=?) AND te.branch_id=?`).bind(id,id,branch).first();
  if(linked||id.startsWith('TM27-'))return id.startsWith('TM27-')&&linked?.status!=='accepted'?null:linked;
  return branch === 'research'
    ? env.DB.prepare("SELECT photo_key, photo_consent FROM entries WHERE id = ? AND status <> 'draft'").bind(id).first()
    : env.DB.prepare('SELECT photo_key, photo_consent FROM event_applications WHERE branch_id = ? AND id = ?').bind(branch, id).first();
}

export async function publicTournamentApi(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/api/event/leaderboard') {
    const rows = await env.DB.prepare(`
      SELECT l.branch_id, l.division, l.rank, CASE WHEN te.id IS NOT NULL THEN CASE WHEN t.visibility='public' THEN t.name ELSE 'Private team' END ELSE l.display_name END AS display_name, l.result,
        CASE WHEN t.visibility='public' THEN '/api/community#team='||t.id ELSE NULL END AS team_url,
        CASE WHEN te.id IS NOT NULL THEN t.visibility='public' AND p.public_profile=1 AND p.avatar_key IS NOT NULL
             WHEN a.id IS NOT NULL THEN a.photo_consent=1 AND a.photo_key IS NOT NULL
             WHEN e.id IS NOT NULL THEN e.photo_consent=1 AND e.photo_key IS NOT NULL
             ELSE 0 END AS has_photo
      FROM tournament_leaderboard l
      LEFT JOIN event_applications a ON a.id = l.application_id AND a.branch_id = l.branch_id
      LEFT JOIN entries e ON l.branch_id = 'research' AND e.id = l.application_id AND e.status <> 'draft'
      LEFT JOIN team_entries te ON (te.id=l.application_id OR te.legacy_entry=l.application_id) AND te.branch_id=l.branch_id
      LEFT JOIN member_teams t ON t.id=te.team_id
      LEFT JOIN member_profiles p ON p.user_id=t.leader_id
      WHERE te.id IS NULL OR te.status='accepted'
      ORDER BY l.branch_id, l.division, l.rank
    `).all();
    return eventResponse({rows: rows.results});
  }

  const branch = url.searchParams.get('branch');
  const division = url.searchParams.get('division');
  const rank = Number(url.searchParams.get('rank'));
  const entry = await env.DB.prepare('SELECT application_id FROM tournament_leaderboard WHERE branch_id = ? AND division = ? AND rank = ?').bind(branch || '', division || '', rank || 0).first();
  const photo = entry && await tournamentPhotoRecord(env, branch, entry.application_id);
  if (!photo?.photo_consent || !photo.photo_key) return new Response(null, {status:404, headers:{'Cache-Control':'no-store'}});
  const object = await env.BUCKET.get(photo.photo_key);
  if (!object) return new Response(null, {status:404, headers:{'Cache-Control':'no-store'}});
  return new Response(object.body, {headers:{
    'Content-Type': photo.photo_key.endsWith('.png') ? 'image/png' : 'image/jpeg',
    'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff',
  }});
}

export async function manageTournamentApi(request, env, content, owner) {
  if (!owner) return eventResponse({error:'Only the site owner can publish leaderboard entries.'}, 403);
  let body;
  try { body = await eventBody(request); } catch { return eventResponse({error:'Enter valid leaderboard details.'}, 400); }
  if (!body || !content.branches.some(branch => branch.id === body.branch) || !Number.isInteger(body.rank)
      || body.rank < 1 || body.rank > 1000 || typeof body.division !== 'string'
      || !body.division.trim() || body.division.trim().length > 90) {
    return eventResponse({error:'Choose a branch, division, and positive rank.'}, 400);
  }
  const division = body.division.trim();
  if (body.action === 'remove') {
    await env.DB.prepare('DELETE FROM tournament_leaderboard WHERE branch_id = ? AND division = ? AND rank = ?').bind(body.branch, division, body.rank).run();
    return eventResponse({ok:true});
  }
  if (body.action !== 'publish' || typeof body.entry !== 'string' || body.entry.length > 80
      || typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 150
      || typeof body.result !== 'string' || !body.result.trim() || body.result.trim().length > 100) {
    return eventResponse({error:'Enter an application reference, display name, and result.'}, 400);
  }
  if (!await tournamentPhotoRecord(env, body.branch, body.entry.trim())) {
    return eventResponse({error:'This reference does not match a submitted application in the selected branch.'}, 404);
  }
  const entry = await env.DB.prepare('SELECT rank FROM tournament_leaderboard WHERE branch_id = ? AND division = ? AND application_id = ?')
    .bind(body.branch, division, body.entry.trim()).first();
  if (entry && entry.rank !== body.rank) return eventResponse({error:'Remove the previous ranking before publishing the same application at a different rank.'}, 409);
  await env.DB.prepare(`
    INSERT INTO tournament_leaderboard (branch_id, division, rank, application_id, display_name, result)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(branch_id, division, rank) DO UPDATE
    SET application_id=excluded.application_id, display_name=excluded.display_name, result=excluded.result
  `).bind(body.branch, division, body.rank, body.entry.trim(), body.name.trim(), body.result.trim()).run();
  return eventResponse({ok:true});
}
