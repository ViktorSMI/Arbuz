// One continuous bedding treatment for the existing east bluff and its
// immediate skirt, leaving original instancing, terrain and roads intact.
import {FORK_PORTAGE} from './fork-portage.js';
const legs=[[[4.4,257.3],[8.5,264.4]],[[8.5,264.4],[13.5,270]],...FORK_PORTAGE.slice(1).map((b,i)=>[FORK_PORTAGE[i],b])];
const bounds={minX:10.35,maxX:19.2,minZ:255.1,maxZ:264.5};
const sat=n=>Math.max(0,Math.min(1,n));
const sm=(a,b,n)=>{const t=sat((n-a)/(b-a));return t*t*(3-2*t);};
function distance(x,z){
  return Math.min(...legs.map(([[a,c],[b,d]])=>{
    const u=b-a,v=d-c,t=sat(((x-a)*u+(z-c)*v)/(u*u+v*v));
    return Math.hypot(x-a-u*t,z-c-v*t);
  }));
}
export function northForkFaceMask(x,z){
  if(x<=bounds.minX||x>=bounds.maxX||z<=bounds.minZ||z>=bounds.maxZ)return 0;
  const u=x-13.9,v=z-260.7,q=.82*u+.57*v,w=.82*v-.57*u;
  const edge=Math.hypot(q/3.66,w/3.17)+.10*Math.sin(v*2.19-u*.96)+.047*Math.sin(u*3.1+v*1.6);
  return (1-sm(.49,.98,edge))*sm(3.15,4.35,distance(x,z))*.47;
}
const gln=n=>n.toFixed(4);
const pt=([x,z])=>`vec2(${gln(x)},${gln(z)})`;
const distanceGL=legs.map(([a,b])=>`clear=min(clear,nfDist(nfP,${pt(a)},${pt(b)}));`).join('\n');
function install(material,bedrock){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    const reuse=!bedrock&&shader.vertexShader.includes('varying vec3 vArbuzGroundPos;')
      &&shader.fragmentShader.includes('varying vec3 vArbuzGroundPos;');
    const xyz=reuse?'vArbuzGroundPos':'vNorthForkBedding';
    if(!reuse){
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>',`#include <common>
          varying vec3 vNorthForkBedding;
          ${bedrock?'varying float vNorthForkBedrock;':''}`)
        .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
          vec4 nfWorld=vec4(transformed,1.0);
          ${bedrock?`vNorthForkBedrock=0.0;
            #ifdef USE_INSTANCING
              nfWorld=instanceMatrix*nfWorld;
              vec2 nfOrigin=(modelMatrix*instanceMatrix[3]).xz;
              vNorthForkBedrock=1.0-step(.02,length(nfOrigin-vec2(13.9,260.7)));
            #endif`:''}
          vNorthForkBedding=(modelMatrix*nfWorld).xyz;`);
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      ${reuse?'':'varying vec3 vNorthForkBedding;'}
      ${bedrock?'varying float vNorthForkBedrock;':''}
      float nfDist(vec2 q,vec2 a,vec2 b){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.0,1.0));}
      float nfHash(vec2 q){return fract(sin(dot(q,vec2(12.971,41.197)))*20431.833);}
      float nfNoise(vec2 q){
        vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);
        return mix(mix(nfHash(i),nfHash(i+vec2(1,0)),f.x),mix(nfHash(i+vec2(0,1)),nfHash(i+vec2(1,1)),f.x),f.y);
      }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 nfP=${xyz}.xz;
      float nfFace=0.0,nfSeam=0.0,nfGrain=0.5;
      vec2 nfSlope=vec2(0.0);
      ${bedrock?`nfFace=vNorthForkBedrock;`:`
      if(nfP.x>${gln(bounds.minX)}&&nfP.x<${gln(bounds.maxX)}&&nfP.y>${gln(bounds.minZ)}&&nfP.y<${gln(bounds.maxZ)}){
        vec2 leg=nfP-vec2(13.9,260.7);
        float q=dot(leg,vec2(.82,.57)),w=dot(leg,vec2(-.57,.82));
        float e=length(vec2(q/3.66,w/3.17))+.10*sin(leg.y*2.19-leg.x*.96)+.047*sin(leg.x*3.1+leg.y*1.6);
        float clear=50.0;
        ${distanceGL}
        nfFace=(1.0-smoothstep(.49,.98,e))*smoothstep(3.15,4.35,clear)*.47;
      }`}
      if(nfFace>0.0){
        vec2 xy=nfP-vec2(13.9,260.7);
        float side=dot(xy,vec2(.71,.705));
        float bow=nfNoise(vec2(side*1.26,${xyz}.y*.64));
        float seam=${xyz}.y*1.23 + xy.x*.222 - xy.y*.36+.39*(bow-.5)+.16*sin(side*.88);
        float rib=fract(seam);
        float fractureBand=(1.0-smoothstep(.026,.140,abs(rib-.23)))*(.17+.83*nfNoise(vec2(side*.89,floor(seam)*1.06)));
        float crossed=(1.0-smoothstep(.028,.127,abs(fract(side*.73+seam*.31+.24*bow)-.62)))
          *smoothstep(.36,.75,bow)*.81;
        nfSeam=max(fractureBand,crossed);
        nfGrain=nfNoise(vec2(side*11.7,seam*9.4));
        float reach=1.0-smoothstep(23.0,51.0,length(cameraPosition-${xyz}));
        float calcite=(1.0-smoothstep(.07,.25,abs(rib-.47)))*smoothstep(.48,.81,bow);
        float moss=smoothstep(.51,.77,nfNoise(vec2(xy.x*.89,xy.y*1.12+${xyz}.y*.34)));
        vec3 slate=mix(vec3(.085,.102,.101),vec3(.219,.222,.184),.31+.58*bow);
        slate=mix(slate,vec3(.36,.335,.255),calcite*.68);
        slate=mix(slate,slate*vec3(.72,.92,.70),moss*.77);
        slate*=(.87+.26*nfGrain*reach+.15*bow)*(1.0-.66*nfSeam);
        diffuseColor.rgb=mix(diffuseColor.rgb,slate,nfFace*.92);
        nfSlope=vec2(.65,-.76)*(.19*cos(seam*6.28318)-.16*nfSeam)*reach;
      }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(nfFace>0.0)roughnessFactor=mix(roughnessFactor,.90-.11*nfGrain+.041*nfSeam,nfFace*.79);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        if(nfFace>0.0){
          vec3 bump=mat3(viewMatrix)*vec3(nfSlope.x,0.0,nfSlope.y);
          normal=normalize(normal+nfFace*(bump-normal*dot(normal,bump)));
        }`);
  };
  material.customProgramCacheKey=()=>key+'|arbuz-north-fork-bedding-v2-'+(bedrock?'bedrock':'terrain');
  material.needsUpdate=true;
  return material;
}
export function installNorthForkMineralFace(material){return install(material,false);}
export function installNorthForkBedrock(cairn){
  const batch=cairn.getObjectByName('North cut: broken bedrock');
  if(!batch?.isInstancedMesh)return;
  // Other cairn batches share the base material and remain exact.
  const before=batch.material,copy=before.clone();
  copy.onBeforeCompile=before.onBeforeCompile;
  copy.customProgramCacheKey=before.customProgramCacheKey.bind(before);
  batch.material=install(copy,true);
}
