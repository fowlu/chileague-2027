import {organizerRole} from './organizer-access.js';
const protectedPages = new Set(['/registration','/submissions','/rules','/timeline','/about','/map','/organizer']);
export function competitionPdfAsset(path, assets) {
 const match = /^\/downloads\/competition\/(CHiLeague_2027_[A-Za-z_]+\.pdf)$/.exec(path);
 const asset = match && assets['/assets/' + match[1]];
 return asset?.type === 'application/pdf' ? {asset, filename: match[1]} : null;
}
export async function serveSite(request, env, assets) {
 const url = new URL(request.url), path = url.pathname.replace(/\/$/, '') || '/';
 const pdf = competitionPdfAsset(path, assets);
 const page = protectedPages.has(path), restricted = page || path === '/rules.json' || (path.startsWith('/downloads/') && !pdf);
 const uid = request.headers.get('oai-authenticated-user-id'), email = request.headers.get('oai-authenticated-user-email');
 const privateHeaders = {'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'};
 if (restricted && (!uid || !email)) {
  if (path === '/rules.json') return new Response(JSON.stringify({error:'Sign in to read the rulebook.'}), {status:401,headers:{...privateHeaders,'Content-Type':'application/json'}});
  return new Response(null,{status:302,headers:{...privateHeaders,Location:'/auth/google?return_to='+encodeURIComponent(path+url.search)}});
 }
 if (path === '/organizer' && !(await organizerRole(env,email)).admin) return new Response('Organizer access is restricted to the authorized coordinator.',{status:403,headers:privateHeaders});
 const asset = pdf?.asset ?? assets[page || path === '/overview' || path === '/research' ? '/' :
  path === '/' && env.LOCAL_EVENT_HUB ? '/event' : path];
 if (!asset) return new Response('Not found',{status:404,headers:privateHeaders});
 if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:privateHeaders});
 return new Response(request.method==='HEAD'?null:asset.base64?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':restricted?'private, no-store':'no-cache',...(pdf && {'Content-Disposition':'attachment; filename="'+pdf.filename+'"'}),'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"}});
}
