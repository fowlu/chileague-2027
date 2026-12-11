const authCookies={access:'__Host-chl_access',refresh:'__Host-chl_refresh',verifier:'__Host-chl_pkce',returnTo:'__Host-chl_return'};
const privateAuthHeaders={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
function readCookies(request){const out={};for(const part of (request.headers.get('cookie')||'').split(';')){const n=part.indexOf('=');if(n>0){try{out[part.slice(0,n).trim()]=decodeURIComponent(part.slice(n+1))}catch{}}}return out}
function authCookie(name,value,age){return name+'='+encodeURIComponent(value)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age}
function base64url(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
function safeReturn(value){return typeof value==='string'&&value.startsWith('/')&&!value.startsWith('//')&&!/[\\\r\n]/.test(value)?value:'/#overview'}
function publicOrigin(env,request){const configured=new URL(env.PUBLIC_ORIGIN||new URL(request.url).origin);if(configured.protocol!=='https:')throw Error('HTTPS origin required');return configured.origin}
function authRedirect(location,cookies=[]){const headers=new Headers({...privateAuthHeaders,Location:location});for(const c of cookies)headers.append('Set-Cookie',c);return new Response(null,{status:302,headers})}
function validGoogleUser(user){const identity=user?.identities?.find(x=>x.provider==='google');return !!(user?.id&&user?.email_confirmed_at&&identity?.identity_data?.email_verified===true&&String(identity.identity_data.email||'').toLowerCase()===String(user.email||'').toLowerCase())}
async function authCall(env,path,options={}){const response=await fetch(env.SUPABASE_URL+path,{...options,headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(12000)});if(!response.ok)return null;return response.status===204?{}:response.json()}
export async function verifiedGoogleSession(request,env){
 const c=readCookies(request),cookies=[];let access=c[authCookies.access];
 let user=access?await authCall(env,'/auth/v1/user',{headers:{Authorization:'Bearer '+access}}):null;
 if(!user&&c[authCookies.refresh]){
  const token=await authCall(env,'/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:c[authCookies.refresh]})});
  if(token?.access_token&&token?.refresh_token){access=token.access_token;user=await authCall(env,'/auth/v1/user',{headers:{Authorization:'Bearer '+access}});if(validGoogleUser(user)){cookies.push(authCookie(authCookies.access,access,Math.min(token.expires_in||3600,3600)),authCookie(authCookies.refresh,token.refresh_token,2592000))}}
 }
 if(!validGoogleUser(user))return {user:null,cookies:[]};
 return {user:{id:'google:'+user.id,email:user.email.toLowerCase()},cookies};
}
export async function googleAuthRoute(request,env){
 const url=new URL(request.url),origin=publicOrigin(env,request),c=readCookies(request);
 if(!env.SUPABASE_URL||!env.SUPABASE_PUBLISHABLE_KEY)return new Response('Google sign-in is not configured.',{status:503,headers:privateAuthHeaders});
 if(url.pathname==='/auth/google'){
  const verifier=base64url(crypto.getRandomValues(new Uint8Array(48))),challenge=base64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const authorize=new URL(env.SUPABASE_URL+'/auth/v1/authorize');authorize.searchParams.set('provider','google');authorize.searchParams.set('redirect_to',origin+'/auth/callback');authorize.searchParams.set('code_challenge',challenge);authorize.searchParams.set('code_challenge_method','s256');
  return authRedirect(authorize.href,[authCookie(authCookies.verifier,verifier,600),authCookie(authCookies.returnTo,safeReturn(url.searchParams.get('return_to')),600)]);
 }
 if(url.pathname==='/auth/callback'){
  const clear=[authCookie(authCookies.verifier,'',0),authCookie(authCookies.returnTo,'',0)];
  if(!c[authCookies.verifier]||!url.searchParams.get('code'))return authRedirect(origin+'/#overview',clear);
  const tokens=await authCall(env,'/auth/v1/token?grant_type=pkce',{method:'POST',body:JSON.stringify({auth_code:url.searchParams.get('code'),code_verifier:c[authCookies.verifier]})});
  const user=tokens?.access_token?await authCall(env,'/auth/v1/user',{headers:{Authorization:'Bearer '+tokens.access_token}}):null;
  if(!validGoogleUser(user))return new Response('Google sign-in could not be verified. Return to the overview and try again.',{status:401,headers:privateAuthHeaders});
  // Link only a legacy entry with the same provider-verified Google email.
  if(env.DB){const uid='google:'+user.id;const existing=await env.DB.prepare('SELECT id FROM entries WHERE owner=?').bind(uid).first();if(!existing){const old=await env.DB.prepare("SELECT id FROM entries WHERE lower(email)=? AND owner NOT LIKE 'google:%'").bind(user.email.toLowerCase()).first();if(old){await env.DB.prepare('UPDATE entries SET owner=? WHERE id=?').bind(uid,old.id).run();await env.DB.prepare('INSERT INTO audit(id,actor,entry,action,created) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),uid,old.id,'Linked legacy entry after verified Google sign-in',new Date().toISOString()).run()}}}
  return authRedirect(origin+safeReturn(c[authCookies.returnTo]),[...clear,authCookie(authCookies.access,tokens.access_token,Math.min(tokens.expires_in||3600,3600)),authCookie(authCookies.refresh,tokens.refresh_token,2592000)]);
 }
 if(url.pathname==='/auth/signout'){
  if(request.headers.get('sec-fetch-site')==='cross-site')return new Response('Use the sign-out control on this website.',{status:403,headers:privateAuthHeaders});
  if(c[authCookies.access])await authCall(env,'/auth/v1/logout?scope=local',{method:'POST',headers:{Authorization:'Bearer '+c[authCookies.access]}});
  return authRedirect(origin+'/',Object.values(authCookies).map(n=>authCookie(n,'',0)));
 }
 return new Response('Not found',{status:404,headers:privateAuthHeaders});
}
export async function authenticatedRequest(request,env){
 if(env.AUTH_MODE!=='supabase')return {request,cookies:[]};
 const headers=new Headers(request.headers);headers.delete('oai-authenticated-user-id');headers.delete('oai-authenticated-user-email');
 const {user,cookies}=await verifiedGoogleSession(request,env);if(user){headers.set('oai-authenticated-user-id',user.id);headers.set('oai-authenticated-user-email',user.email)}
 return {request:new Request(request,{headers}),cookies};
}
export function withAuthCookies(response,cookies){if(!cookies.length)return response;const headers=new Headers(response.headers);for(const c of cookies)headers.append('Set-Cookie',c);return new Response(response.body,{status:response.status,headers})}
