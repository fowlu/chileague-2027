import {readFile,writeFile,mkdir,cp,readdir} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();const assets={};
for(const [url,name,mime] of [['/','index.html','text/html; charset=utf-8'],['/app.js','app.js','text/javascript; charset=utf-8'],['/cheetahbot.js','cheetahbot.js','text/javascript; charset=utf-8'],['/map.js','map.js','text/javascript; charset=utf-8'],['/vendor/leaflet.js','vendor/leaflet.js','text/javascript; charset=utf-8'],['/vendor/leaflet.css','vendor/leaflet.css','text/css; charset=utf-8'],['/application-policy.js','application-policy.js','text/javascript; charset=utf-8'],['/style.css','style.css','text/css; charset=utf-8'],['/modern.css','modern.css','text/css; charset=utf-8'],['/research.css','research.css','text/css; charset=utf-8']])assets[url]={body:await readFile(path.join(root,'portal',name),'utf8'),type:mime};
assets['/logo.png']={body:(await readFile('portal/logo.png')).toString('base64'),type:'image/png',base64:true};
for(const folder of ['assets','downloads'])for(const file of await readdir('portal/'+folder)){const ext=file.split('.').pop();const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',woff2:'font/woff2',txt:'text/plain; charset=utf-8'};if(!types[ext])continue;assets['/'+folder+'/'+file]={body:(await readFile('portal/'+folder+'/'+file)).toString('base64'),type:types[ext],base64:true};}
assets['/rules.json']={body:await readFile('rulebook.json','utf8'),type:'application/json'};
const policy=(await readFile('portal/application-policy.js','utf8')).replaceAll('export ','');
const guidebook=(await readFile('portal/research-guidebook.js','utf8')).replaceAll('export ','');
const knowledge=(await readFile('portal/cheetahbot-knowledge.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
for (const [url, file, type] of [
 ['/event','event.html','text/html; charset=utf-8'],
 ['/api/event/application-page','application-page.html','text/html; charset=utf-8'],
 ['/api/event/application-ui.js','application-ui.js','text/javascript; charset=utf-8'],
 ['/api/event/tournaments','tournaments.html','text/html; charset=utf-8'],
 ['/api/event/tournaments.js','tournaments.js','text/javascript; charset=utf-8'],
 ['/api/event/esports-bracket.js','esports-bracket.js','text/javascript; charset=utf-8'],
 ['/api/event/futsal-bracket.js','futsal-bracket.js','text/javascript; charset=utf-8'],
 ['/api/community','community.html','text/html; charset=utf-8'],
 ['/api/community/ui.js','community-ui.js','text/javascript; charset=utf-8'],
 ['/api/community/style.css','community.css','text/css; charset=utf-8'],
 ['/api/community/team-draws.js','team-draws.js','text/javascript; charset=utf-8'],
 ['/api/event/tournaments.css','tournaments.css','text/css; charset=utf-8'],
 ['/api/event/tournament-fixtures.json','tournament-fixtures.json','application/json; charset=utf-8'],
 ['/api/event/event-bot.js','event-bot.js','text/javascript; charset=utf-8'],
 ['/api/event/event-bot.css','event-bot.css','text/css; charset=utf-8'],
 ['/research-guidebook.js','research-guidebook.js','text/javascript; charset=utf-8'],
 ['/design-system.css','design-system.css','text/css; charset=utf-8'],
 ['/branch-experiences.css','branch-experiences.css','text/css; charset=utf-8'],
 ['/branch-media.js','branch-media.js','text/javascript; charset=utf-8'],
 ['/branch-experiences.js','branch-experiences.js','text/javascript; charset=utf-8'],
 ['/site-navigation.js','site-navigation.js','text/javascript; charset=utf-8'],
 ['/event.css','event.css','text/css; charset=utf-8'],
 ['/timetable.css','timetable.css','text/css; charset=utf-8'],
 ['/event-design.css','event-design.css','text/css; charset=utf-8'],
 ...['updated-branches.js','event-app.js','event-content.js','event-legacy.js','registration-details.js','editorial-ui.js','swiss-ui.js','timetable-ui.js'].map(file=>['/'+file,file,'text/javascript; charset=utf-8'])
]) assets[url]={body:await readFile('portal/'+file,'utf8'),type};
assets['/'].body=assets['/'].body.replace('</nav>', '<a href="/#competitions">← <span>All CHiLeague branches</span></a></nav>');
const registrationDetails=(await readFile('portal/registration-details.js','utf8')).replaceAll('export ','');
const updatedBranches=(await readFile('portal/updated-branches.js','utf8')).replaceAll('export ','');
const eventContent=(await readFile('portal/event-content.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const branchApplications=(await readFile('portal/branch-applications.js','utf8')).replaceAll('export ','');
const photo=(await readFile('portal/registration-photo.js','utf8')).replaceAll('export ','');
const tournaments=(await readFile('portal/tournament-api.js','utf8')).replaceAll('export ','');
const eventRules=(await readFile('portal/event-rule-search.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const swiss=(await readFile('portal/swiss.js','utf8')).replaceAll('export ','');
const timetablePolicy=(await readFile('portal/timetable-policy.js','utf8')).replaceAll('export ','');
const announcementMedia=(await readFile('portal/announcement-media.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const editorial=(await readFile('portal/event-editorial.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const eventApi=(await readFile('portal/event-api.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const server=(await readFile('portal/server.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const roles=(await readFile('portal/organizer-access.js','utf8')).replaceAll('export ','');
const googleAuth=(await readFile('portal/google-auth.js','utf8')).replaceAll('export ','');
const teamPolicy=(await readFile('portal/team-policy.js','utf8')).replaceAll('export ','');
const teamApi=(await readFile('portal/team-api.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const handler=(await readFile('portal/site-handler.js','utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const code=`const assets=${JSON.stringify(assets)};
${policy}
${guidebook}
${knowledge}
${roles}
${googleAuth}
${registrationDetails}
${updatedBranches}
${eventContent}
${branchApplications}
${photo}
${tournaments}
${eventRules}
${swiss}
${timetablePolicy}
${announcementMedia}
${editorial}
${eventApi}
${teamPolicy}
${teamApi}
${server}
${handler}
export default {
 async fetch(request, env) {
  try {
   const path = new URL(request.url).pathname;
   if (path === researchGuidebookUrl && ['GET','HEAD'].includes(request.method)) {
    return Response.redirect('https://chl-citahati-2027.netlify.app' + researchGuidebookUrl, 302);
   }
   if (path.startsWith('/auth/')) return googleAuthRoute(request, env);
   if ((path.startsWith('/api/event/')||path.startsWith('/api/community')) && Object.hasOwn(assets,path)) return serveSite(request, env, assets);
   if (request.method === 'GET' && ['/api/event/leaderboard','/api/event/leaderboard-photo'].includes(path)) return await publicTournamentApi(request, env);
   if (path === '/api/event/rule-search' && request.method === 'POST') {
    if (Number(request.headers.get('content-length')) > 4000) return eventResponse({error:'Question is too long.'},413);
    const body = await request.text();
    if (body.length > 4000) return eventResponse({error:'Question is too long.'},413);
    let query;
    try { query = JSON.parse(body); } catch { return eventResponse({error:'Enter a question.'},400); }
    return eventResponse(answerEventRule(query?.question, query?.branch, eventDefaults.branches));
   }
   if (['GET','HEAD'].includes(request.method) && (['/api/event/news','/api/event/chess','/api/event/timetable'].includes(path)||path.startsWith('/api/event/files/'))) return await eventEditorialApi(request,env);
   if (['GET','HEAD'].includes(request.method) && path.startsWith('/api/event/news-files/')) {
    let mediaSession;try{mediaSession=await authenticatedRequest(request,env);}catch{}
    const result=await eventEditorialApi(mediaSession?.request||request,env,mediaSession?.request.headers.get('oai-authenticated-user-email')||'');
    return withAuthCookies(result,mediaSession?.cookies||[]);
   }
   const publicEvent = path === '/api/event' && request.method === 'GET';
   const protectedPage = ['/registration','/submissions','/rules','/timeline','/about','/map','/organizer','/rules.json']
    .includes(path.replace(/\\/$/, '') || '/');
   const secure = (path.startsWith('/api/') && !publicEvent) || protectedPage
    || (path.startsWith('/downloads/') && !competitionPdfAsset(path, assets));
   const session = secure ? await authenticatedRequest(request, env) : {request, cookies: []};
   const response = path.startsWith('/api/') ? await api(session.request, env) : await serveSite(session.request, env, assets);
   return withAuthCookies(response, session.cookies);
  } catch {
   return new Response(JSON.stringify({error: 'The site service is temporarily unavailable. Please retry.'}),
    {status: 503, headers: {'Content-Type': 'application/json', 'Cache-Control': 'private, no-store'}});
  }
 }
};\n`;
await mkdir('dist/server',{recursive:true});
await mkdir('dist/deployment',{recursive:true});
await writeFile('dist/server/index.js',code);
await cp('deployment/bindings.json','dist/deployment/bindings.json');
await cp('drizzle','dist/deployment/drizzle',{recursive:true});
await import('node:url').then(({pathToFileURL})=>import(pathToFileURL(path.join(root,'dist/server/index.js')).href));
console.log('Built self-contained Worker; database migrations and binding requirements included.');
