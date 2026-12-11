import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import worker from '../dist/server/index.js';
await mkdir('.local/files',{recursive:true});
const sqlite=new DatabaseSync('.local/database.sqlite');
sqlite.exec('CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)');
for(const name of (await readdir('drizzle')).filter(n=>n.endsWith('.sql')).sort()){if(sqlite.prepare('SELECT 1 FROM local_migrations WHERE name=?').get(name))continue;sqlite.exec('BEGIN');try{sqlite.exec(await readFile('drizzle/'+name,'utf8'));sqlite.prepare('INSERT INTO local_migrations VALUES(?)').run(name);sqlite.exec('COMMIT')}catch(e){sqlite.exec('ROLLBACK');throw e}}
const DB={prepare(sql){let args=[];return{bind(...values){args=values;return this},async first(){return sqlite.prepare(sql).get(...args)||null},async all(){return{results:sqlite.prepare(sql).all(...args)}},async run(){const result=sqlite.prepare(sql).run(...args);return{meta:{changes:result.changes}}}}}};
const BUCKET={async put(key,bytes){await writeFile('.local/files/'+encodeURIComponent(key),bytes)},async get(key){try{return{body:new Uint8Array(await readFile('.local/files/'+encodeURIComponent(key)))}}catch{return null}},async delete(key){try{await (await import('node:fs/promises')).unlink('.local/files/'+encodeURIComponent(key))}catch{}}};
const port=Number(process.env.PORT||5173),origin='http://127.0.0.1:'+port;
http.createServer(async(req,res)=>{try{const headers=new Headers();for(const[k,v]of Object.entries(req.headers))if(v)headers.set(k,String(v));headers.delete('oai-authenticated-user-id');headers.delete('oai-authenticated-user-email');const chunks=[];for await(const chunk of req)chunks.push(chunk);const result=await worker.fetch(new Request(new URL(req.url,origin),{method:req.method,headers,...chunks.length?{body:Buffer.concat(chunks)}:{}}),{...process.env,DB,BUCKET,PUBLIC_ORIGIN:process.env.PUBLIC_ORIGIN||origin,LOCAL_EVENT_HUB:true});res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()))}catch{res.writeHead(500);res.end('Service unavailable')}}).listen(port,'127.0.0.1',()=>console.log(origin));
