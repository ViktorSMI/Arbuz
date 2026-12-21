import {shaderReuse} from './renderer-output-build.mjs';
import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
const bundle=await build({entryPoints:['src/game.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'none',target:'es2020',plugins:[shaderReuse]});
const html=await readFile('index.template.html','utf8');
await writeFile('index.html',html.replace('/*__SCRIPT__*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
await writeFile('THREE-LICENSE.txt',await readFile('node_modules/three/LICENSE','utf8'));
