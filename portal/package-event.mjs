import {cp, mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {backendOrigin} from './deployment-config.js';

// The main event and Research share the same Netlify origin and existing
// authenticated backend. Build into a new folder so the previous release stays available.
const backend = backendOrigin(process.env.CHILEAGUE_BACKEND_ORIGIN);
const output = await mkdtemp(resolve('../chileague-event-release-'));
const research = join(output, 'research');
await mkdir(research);
for (const name of [
  'app.js','application-policy.js','cheetahbot.js','map.js','style.css','modern.css','research.css','logo.png',
  'design-system.css','branch-experiences.css','branch-experiences.js','site-navigation.js','timetable.css','event.css','event-design.css','event-app.js','event-content.js','event-legacy.js','editorial-ui.js','swiss-ui.js','timetable-ui.js',
  'updated-branches.js','research-guidebook.js','registration-details.js','guidebooks','assets','vendor'
]) await cp('portal/' + name, join(output, name), {recursive: true});
await cp('portal/event.html', join(output, 'index.html'));
const original = await readFile('portal/index.html', 'utf8');
await writeFile(join(research, 'index.html'), original.replace('</nav>',
  '<a href="/#competitions">← <span>All CHiLeague branches</span></a></nav>'));
const paths = ['registration','submissions','rules','timeline','about','map','organizer'];
const redirects = [
  '/api/* ' + backend + '/api/:splat 200!',
  '/auth/* ' + backend + '/auth/:splat 200!',
  '/rules.json ' + backend + '/rules.json 200!',
  '/downloads/* ' + backend + '/downloads/:splat 200!',
  ...paths.flatMap(path => ['/' + path + ' ' + backend + '/' + path + ' 200!',
    '/' + path + '/ ' + backend + '/' + path + ' 200!']),
  '/overview /research/ 302'
];
await writeFile(join(output, '_redirects'), redirects.join('\n') + '\n');
await writeFile(join(output, '_headers'), [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Cache-Control: no-cache',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  X-Frame-Options: DENY',
  "  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  '/api/*',
  '  Cache-Control: private, no-store',
  '/auth/*',
  '  Cache-Control: private, no-store',
  '/downloads/*',
  '  Cache-Control: private, no-store',
  '/rules.json',
  '  Cache-Control: private, no-store',
  ''
].join('\n'));
console.log(output);
