import {stripPhotoMetadata} from './registration-photo.js';
export async function decorateNews(env,posts){
 if(!posts.length)return posts;
 const ids=posts.map(p=>p.id),slots=ids.map(()=>'?').join(',');
 const meta=(await env.DB.prepare('SELECT news_id,kind FROM event_news_metadata WHERE news_id IN ('+slots+')').bind(...ids).all()).results;
 const files=(await env.DB.prepare('SELECT id,news_id,name,mime,size,caption,position FROM event_news_media WHERE news_id IN ('+slots+') ORDER BY position,id').bind(...ids).all()).results;
 return posts.map(p=>({...p,kind:meta.find(m=>m.news_id===p.id)?.kind||(/(?:timetable|information) updated$/.test(p.title)&&/^The .+ (?:timetable|competition page) has been updated\./.test(p.body)?'update':'announcement'),attachments:files.filter(f=>f.news_id===p.id).map(({news_id,position,...f})=>({...f,url:'/api/event/news-files/'+f.id}))}));
}
export async function announcementMediaRoute(request,env,email,role){
 const url=new URL(request.url),path=url.pathname;
 if(path.startsWith('/api/event/news-files/')&&['GET','HEAD'].includes(request.method)){
  const row=await env.DB.prepare('SELECT f.*,n.published FROM event_news_media f LEFT JOIN event_news n ON n.id=f.news_id WHERE f.id=?').bind(path.split('/').pop()).first();
  if(!row||(!row.published&&!role.owner&&!role.news))return new Response('Not found',{status:404});
  const obj=await env.BUCKET.get(row.object_key);if(!obj)return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:obj.body,{headers:{'Content-Type':row.mime,'Content-Disposition':(row.mime.startsWith('image/')?'inline':'attachment')+'; filename="'+row.name+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }
 if(path!=='/api/event/news-upload')return null;
 if(!role.owner&&!role.news)return Response.json({error:'Announcement administrator access required.'},{status:403});
 if(request.method!=='POST')return new Response('Method not allowed',{status:405});
 if(Number(request.headers.get('content-length'))>11*1024*1024)return Response.json({error:'Maximum attachment size is 10 MB.'},{status:413});
 const data=await request.formData(),file=data.get('file');
 if(!(file instanceof File)||!file.size||file.size>10*1024*1024||data.get('public')!=='yes')throw Error('Select a JPEG, PNG, PDF or DOCX up to 10 MB and confirm public use.');
 let bytes=new Uint8Array(await file.arrayBuffer()),mime='';
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v),jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
 if((png&&/\.png$/i.test(file.name))||(jpeg&&/\.jpe?g$/i.test(file.name))){bytes=new Uint8Array(await (stripPhotoMetadata(bytes,jpeg)).arrayBuffer());mime=jpeg?'image/jpeg':'image/png';}
 else if(/\.pdf$/i.test(file.name)&&new TextDecoder().decode(bytes.slice(0,5))==='%PDF-')mime='application/pdf';
 else if(/\.docx$/i.test(file.name)&&bytes[0]===80&&bytes[1]===75)mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
 if(!mime)throw Error('This attachment is not a supported JPEG, PNG, PDF or DOCX file.');
 const id=crypto.randomUUID(),key='announcement-media/'+id,name=file.name.replace(/[^A-Za-z0-9._ -]/g,'_').slice(-150);
 await env.BUCKET.put(key,bytes);try{await env.DB.prepare('INSERT INTO event_news_media(id,news_id,name,mime,object_key,size,caption,position,author,created) VALUES(?,NULL,?,?,?,?,\'\',0,?,?)').bind(id,name,mime,key,bytes.length,email,new Date().toISOString()).run();}catch(e){await env.BUCKET.delete(key);throw e;}
 return Response.json({id,name,mime,size:bytes.length,caption:'',url:'/api/event/news-files/'+id},{headers:{'Cache-Control':'no-store'}});
}
export async function validateNewsAttachments(env,attachments,id,email){
 if(!Array.isArray(attachments)||attachments.length>6)throw Error('Use up to six attachments per post.');
 const seen=new Set();
 for(const f of attachments){if(!f||typeof f.id!=='string'||seen.has(f.id)||typeof f.caption!=='string'||f.caption.length>300)throw Error('Check attachment identifiers and captions (300 characters maximum).');seen.add(f.id);
 const row=await env.DB.prepare('SELECT news_id,author FROM event_news_media WHERE id=?').bind(f.id).first();
 if(!row||(row.news_id&&row.news_id!==id)||(!row.news_id&&row.author!==email))throw Error('This attachment is not available for this post.');}
}
export async function saveNewsMetadata(env,id,kind,attachments,revision){
 const current=await env.DB.prepare('SELECT revision FROM event_news WHERE id=?').bind(id).first();if(current?.revision!==revision)throw Error('This post changed. Reload before saving attachments.');
 await env.DB.prepare('INSERT INTO event_news_metadata(news_id,kind) VALUES(?,?) ON CONFLICT(news_id) DO UPDATE SET kind=excluded.kind').bind(id,kind).run();
 await env.DB.prepare('UPDATE event_news_media SET news_id=NULL WHERE news_id=?').bind(id).run();
 for(const [index,f]of attachments.entries())await env.DB.prepare('UPDATE event_news_media SET news_id=?,caption=?,position=? WHERE id=?').bind(id,f.caption.trim(),index,f.id).run();
}
