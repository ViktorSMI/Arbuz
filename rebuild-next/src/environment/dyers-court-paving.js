// Warm kiln-fired setts in the worn center of the old dyers' yard.
// This is a world-space material change only. The two thresholds, old
// drain and flagstone meshes, lane heights, and all solids remain unchanged.
const area={x0:-46.88,x1:-41.44,z0:97.38,z1:106.18};
const s=(a,b,n)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t);};
export function dyersCourtPavingWeight(x,z){
  if(x<=area.x0||x>=area.x1||z<=area.z0||z>=area.z1)return 0;
  const q=x+44.37,u=z-101.40;
  const edge=Math.hypot((q-.23*Math.sin(u*.83))/2.07,(u+.08*q)/3.71);
  return 1-s(.69,1.06,edge+.087*Math.sin(q*1.83+u*1.51)+.034*Math.cos(q*4.16-u*2.71));
}
const n=x=>x.toFixed(4);
function setts(material,apron){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    const share=!apron&&shader.vertexShader.includes('varying vec3 vArbuzGroundPos;')
      &&shader.fragmentShader.includes('varying vec3 vArbuzGroundPos;');
    const xyz=share?'vArbuzGroundPos':'vDyersSetts';
    if(!share){
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 vDyersSetts;')
        .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvDyersSetts=(modelMatrix*vec4(transformed,1.0)).xyz;');
    }
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        ${share?'':'varying vec3 vDyersSetts;'}
        float dyerHash(vec2 p){vec3 g=fract(vec3(p.xyx)*.1031);g+=dot(g,g.yzx+33.33);return fract((g.x+g.y)*g.z);}
        float dyerNoise(vec2 p){
          vec2 c=floor(p),d=fract(p);
          d=d*d*(3.0-2.0*d);
          return mix(mix(dyerHash(c),dyerHash(c+vec2(1,0)),d.x),
            mix(dyerHash(c+vec2(0,1)),dyerHash(c+vec2(1,1)),d.x),d.y);
        }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 dyerXZ=${xyz}.xz;
        float dyerMask=0.0,dyerJoints=0.0,dyerGrit=0.5,dyerDepth=0.0;
        if(dyerXZ.x>${n(area.x0)}&&dyerXZ.x<${n(area.x1)}&&dyerXZ.y>${n(area.z0)}&&dyerXZ.y<${n(area.z1)}){
          vec2 yard=dyerXZ-vec2(-44.37,101.40);
          float edge=length(vec2((yard.x-.23*sin(yard.y*.83))/2.07,(yard.y+.08*yard.x)/3.71));
          dyerMask=1.0-smoothstep(.69,1.06,edge+.087*sin(yard.x*1.83+yard.y*1.51)+.034*cos(yard.x*4.16-yard.y*2.71));
          if(dyerMask>0.0){
            float warp=dyerNoise(yard*2.13);
            vec2 course=mat2(.883,.469,-.469,.883)*yard;
            course+=vec2(warp-.5,dyerNoise(yard*3.71+.66)-.50)*.109;
            float row=floor(course.y/.356);
            float u=course.x/.579 + mod(row,2.0)*.50 + .19*(dyerHash(vec2(row,3.1))-.5);
            vec2 lattice=vec2(u,course.y/.356), cell=floor(lattice), local=fract(lattice)-.50;
            // Missing/sunken blocks leave soft dirt gaps, not a regular grid.
            float fail=dyerHash(cell+vec2(7.2,3.1));
            float tone=dyerHash(cell), face=dyerNoise(course*8.15), marl=dyerNoise(yard*1.65+vec2(2.2,.14));
            float corner=length(max(abs(local)-vec2(.37,.385),0.0));
            float lip=min(.50-abs(local.x),.50-abs(local.y))-.043*face-.38*corner;
            float gravel=dyerNoise(course*22.35+.68);
            float gapWidth=.046+.043*(1.0-tone);
            float complete=smoothstep(.17,.43,fail+.30*marl);
            dyerJoints=(1.0-smoothstep(gapWidth-.02,gapWidth+.046,lip))*complete;
            dyerGrit=gravel;
            float blade=smoothstep(gapWidth+.01,gapWidth+.14,lip)*complete;
            dyerDepth=blade*.041 + face*.011 + gravel*.008;
            vec3 clay=mix(vec3(.142,.119,.088),vec3(.255,.162,.101),.33+.58*tone);
            vec3 lime=mix(clay,vec3(.266,.252,.201),smoothstep(.52,.81,marl)*.72);
            vec3 grout=vec3(.078,.071,.052)*(.88+.32*marl);
            vec3 faceColor=lime*(.74+.26*face+.28*gravel+.12*marl);
            vec3 paving=mix(grout,faceColor,smoothstep(gapWidth-.02,gapWidth+.052,lip));
            float wear=dyerMask*(.75+.19*marl)*complete;
            diffuseColor.rgb=mix(diffuseColor.rgb,paving,wear);
            ${apron?'diffuseColor.a *= 1.0-dyerMask*.82;':''}
          }
        }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(dyerMask>0.0)roughnessFactor=mix(roughnessFactor,.81+dyerJoints*.12-dyerGrit*.06,dyerMask*.72);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 dyerSlope=vec2(dFdx(dyerDepth),dFdy(dyerDepth));
        if(dyerMask>.003){
          vec3 dx=dFdx(-vViewPosition),dz=dFdy(-vViewPosition);
          vec3 A=cross(dz,normal),B=cross(normal,dx);
          float det=dot(dx,A);
          normal=normalize(abs(det)*normal-sign(det)*(dyerSlope.x*A+dyerSlope.y*B)*dyerMask*.66);
        }`);
  };
  material.customProgramCacheKey=()=>key+'|arbuz-dyers-court-v1-'+(apron?'old-setts':'terrain');
  material.needsUpdate=true;
  return material;
}
export function installDyersCourtPaving(terrainMaterial,terrace){
  setts(terrainMaterial,false);
  const apron=terrace.getObjectByName('West terrace: worn flagstone apron');
  if(apron?.isMesh)setts(apron.material,true);
}
