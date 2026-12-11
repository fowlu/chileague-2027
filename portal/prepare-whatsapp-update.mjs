import {readFile,writeFile} from 'node:fs/promises';
import {eventDefaults} from './event-content.js';
import {officialRegistration} from './registration-details.js';
const source=JSON.parse(await readFile('../chileague-whatsapp-public-sources.json','utf8'));
for(const [id,details] of Object.entries(officialRegistration)) {
 const key=id==='arm-wrestling'?'arm':id;
 if(source.forms[key].url !== 'https://docs.google.com/forms/d/e/'+details.form+'/viewform')throw Error('Registration URL differs from verified source: '+id);
}
const quote=value=>"'"+value.replaceAll("'","''")+"'";
let sql=`-- Reconcile public links once, preserving subsequent owner edits.\nCREATE TABLE IF NOT EXISTS event_content_updates (id TEXT PRIMARY KEY);\n--> statement-breakpoint\n`;
for(const branch of eventDefaults.branches.filter(b=>officialRegistration[b.id])) {
 const fields=['registration','participantNotes'];
 if(branch.id==='dance')fields.push('rulebook','format','schedule');
 // Existing nonempty owner registration links are preserved unless they are
 // the internal portal link superseded by the shared official Google Form.
 for(const field of fields){
  const value=branch[field];
  const path="'$.' || 'branches[' || j.key || ']."+field+"'";
  const condition=field==='registration'?" AND (COALESCE(json_extract(j.value,'$.registration'),'')='' OR json_extract(j.value,'$.registration') LIKE '%/api/event/application-page%')":field==='participantNotes'?" AND COALESCE(json_extract(j.value,'$.participantNotes'),'')=''":"";
  sql+=`UPDATE event_site SET content=json_set(content,(SELECT ${path} FROM json_each(content,'$.branches') j WHERE json_extract(j.value,'$.id')=${quote(branch.id)}),${quote(value)}) WHERE NOT EXISTS(SELECT 1 FROM event_content_updates WHERE id='2026-11-28-official-registration') AND EXISTS(SELECT 1 FROM json_each(content,'$.branches') j WHERE json_extract(j.value,'$.id')=${quote(branch.id)}${condition});\n--> statement-breakpoint\n`;
 }
 for(const resource of branch.resources){
  sql+=`UPDATE event_site SET content=json_insert(content,(SELECT '$.branches['||j.key||'].resources[#]' FROM json_each(content,'$.branches') j WHERE json_extract(j.value,'$.id')=${quote(branch.id)}),json(${quote(JSON.stringify(resource))})) WHERE NOT EXISTS(SELECT 1 FROM event_content_updates WHERE id='2026-11-28-official-registration') AND EXISTS(SELECT 1 FROM json_each(content,'$.branches') j WHERE json_extract(j.value,'$.id')=${quote(branch.id)} AND json_array_length(j.value,'$.resources')<8 AND NOT EXISTS(SELECT 1 FROM json_each(j.value,'$.resources') r WHERE json_extract(r.value,'$.url')=${quote(resource.url)}));\n--> statement-breakpoint\n`;
 }
}
sql+=`UPDATE event_site SET revision=revision+1,updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE NOT EXISTS(SELECT 1 FROM event_content_updates WHERE id='2026-11-28-official-registration');\n--> statement-breakpoint\nINSERT OR IGNORE INTO event_content_updates VALUES('2026-11-28-official-registration');\n`;
await writeFile('drizzle/0006_official_registration.sql',sql);
console.log('Verified seven canonical Google Forms and prepared one-time public content update.');
