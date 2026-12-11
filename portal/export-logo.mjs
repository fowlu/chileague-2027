import sharp from 'sharp';
import {mkdir,copyFile,readFile} from 'node:fs/promises';
const out='../../outputs';await mkdir(out,{recursive:true});
await copyFile('portal/logo.svg',out+'/ChiLeague_Research_Logo.svg');await copyFile('portal/mark.svg',out+'/ChiLeague_Research_Mark.svg');
await sharp(await readFile('portal/logo.svg'),{density:300}).resize({width:2900}).png().toFile(out+'/ChiLeague_Research_Logo.png');
await sharp(await readFile('portal/mark.svg'),{density:300}).resize(1200).png().toFile(out+'/ChiLeague_Research_Mark.png');
await sharp(await readFile('portal/logo.svg'),{density:180}).resize({width:1450}).flatten({background:'#ffffff'}).png().toFile(out+'/ChiLeague_Research_Logo_Preview.png');
console.log('Exported editable SVG and transparent PNG research logo and mark.');
