import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
const r=await build({entryPoints:['game.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'none',target:'es2020'});
let page=await readFile('index.template.html','utf8');
const script=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await writeFile('../index.html',page.replace('/*__BUNDLE__*/',()=>script));
await writeFile('../THREE-LICENSE.txt',await readFile('node_modules/three/LICENSE','utf8'));
