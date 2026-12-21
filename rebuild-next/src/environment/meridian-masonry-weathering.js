// One material pass over the existing waystation ashlar only. Southern
// raking faces are weathered ochre; damp north joints retain lime and moss.
// No wall, ruin fragment, hearth cavity, setts, lamp or cache is moved.
const names=new Set(['Waystation: fractured masonry A','Waystation: fractured masonry B','Waystation: fractured masonry C']);
export function installMeridianMasonryWeathering(group){
  const materials=new Map();
  group.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!names.has(mesh.name))return;
    const base=mesh.material;
    let material=materials.get(base);
    if(!material){
      material=base.clone();materials.set(base,material);
      const prior=base.onBeforeCompile,key=base.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer){
        prior.call(this,shader,renderer);
        shader.vertexShader=shader.vertexShader
          .replace('#include <common>','#include <common>\nvarying vec3 vMeridianAshlar;\nvarying vec3 vMeridianBlock;')
          .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
            vec4 meridianBlockPosition=vec4(transformed,1.0);
            #ifdef USE_INSTANCING
              meridianBlockPosition=instanceMatrix*meridianBlockPosition;
            #endif
            vMeridianAshlar=(modelMatrix*meridianBlockPosition).xyz;
            vMeridianBlock=position;`);
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
          varying vec3 vMeridianAshlar;
          varying vec3 vMeridianBlock;
          float mwHash(vec2 p){
            vec3 q=fract(vec3(p.xyx)*.1031);
            q+=dot(q,q.yzx+33.33);
            return fract((q.x+q.y)*q.z);
          }
          float mwNoise(vec2 f){
            vec2 i=floor(f),v=fract(f);v=v*v*(3.0-2.0*v);
            return mix(mix(mwHash(i),mwHash(i+vec2(1,0)),v.x),
              mix(mwHash(i+vec2(0,1)),mwHash(i+vec2(1,1)),v.x),v.y);
          }`)
          .replace('#include <color_fragment>',`#include <color_fragment>
            vec3 mw=vMeridianAshlar-vec3(22.2,9.15,343.2);
            float mwRelative=mw.y+0.04-0.212*mw.x-.085*mw.z;
            float mwNorth=smoothstep(.75,2.4,mw.z);
            float mwSouth=(1.0-smoothstep(-1.65,-.42,mw.z));
            vec2 masonryUV=vec2(mw.z*.812+mw.x*.663,mw.y+.14*mw.x-.117*mw.z);
            float mwImpact=mwNoise(masonryUV*vec2(2.0,2.75));
            float cereal=mwNoise(masonryUV*vec2(13.3,18.4)+mw.x*.91);
            float grainWeather=1.0-smoothstep(15.0,45.0,length(cameraPosition-vMeridianAshlar));
            float rain=pow(mwNoise(masonryUV*vec2(12.3,2.31)+vec2(5.2,2.1)),2.1);
            float wetDepth=smoothstep(-.30,.16,mwRelative)*(1.0-smoothstep(.29,1.02,mwRelative));
            float green=smoothstep(.36,.71,mwImpact*.76+cereal*.24)*wetDepth*(.39+.61*mwNorth);
            float salt=smoothstep(.50,.82,.72*mwImpact+.28*cereal)*(.18+.82*mwNorth)
              *(1.0-smoothstep(.61,1.43,mwRelative))*(.52+.48*rain);
            float soot=smoothstep(1.61,2.18,mw.x)*(1.0-smoothstep(.34,1.03,abs(mw.z-.12+(.51-mwImpact)*.45)))
              *smoothstep(.56,1.09,mwRelative)*(1.0-smoothstep(1.66,2.78,mwRelative));
            float pores=grainWeather*(cereal-.53);
            vec3 weather=mix(vec3(.85,.85,.81),vec3(1.25,1.21,1.10),mwImpact);
            weather*=1.0+.35*pores-.17*rain*wetDepth;
            vec3 ashlar=diffuseColor.rgb*weather;
            ashlar=mix(ashlar,ashlar*vec3(1.28,1.08,.81),mwSouth*(.31+.39*mwImpact));
            ashlar=mix(ashlar,ashlar*vec3(.63,.87,.66),green*.81);
            ashlar=mix(ashlar,vec3(.339,.325,.274),salt*.44);
            ashlar*=1.0-soot*(.38+.27*mwImpact);
            // Break chisel marks into stone-local edge flakes and diagonal
            // faults which die inside old ashlar rather than stripe the wall.
            float mwChipNoise=mwNoise(masonryUV*vec2(6.1,9.3)+vec2(mw.x*2.12,6.0));
            float mwSlab=mwNoise(masonryUV*vec2(3.5,5.1)+vec2(mw.x*1.12,2.8));
            float mwFracture=masonryUV.y*3.77 + masonryUV.x*.49 + (mwSlab-.50)*.82;
            float mwOpen=abs(fract(mwFracture)-.56);
            float mwFault=(1.0-smoothstep(.028,.12+min(.24,fwidth(mwFracture)*.45),mwOpen))
              *smoothstep(.42,.75,mwImpact+.12*mwSlab);
            float mwNearLip=smoothstep(.27,.49,abs(vMeridianBlock.y)) *
              smoothstep(.29,.53,mwChipNoise+.11*mwImpact);
            float mwFlake=smoothstep(.53,.81,mwChipNoise+.14*mwSlab) *
              (.35+.65*mwNearLip);
            vec3 mwCut=mix(vec3(.86,.89,.87),vec3(1.17,1.085,.91),mwSlab);
            ashlar*=mwCut*(.77+.43*mwSlab+.26*mwChipNoise)*(1.0-.43*mwFault);
            ashlar=mix(ashlar,vec3(.41,.375,.294),mwFlake*mwNearLip*.47*(1.0-soot*.67));
            diffuseColor.rgb=ashlar;`)
          .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            roughnessFactor=clamp(roughnessFactor+.045*salt-.19*green-.029*pores-.087*mwFlake+.061*mwFault,.65,1.0);`)
          .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
            #ifdef USE_BUMPMAP
              float mwRelief=(pores*.018+salt*.014-green*.022-rain*wetDepth*.009+mwChipNoise*.033+mwFlake*.013-mwFault*.029);
              vec2 newMasonrySlope=vec2(dFdx(mwRelief),dFdy(mwRelief));
              normal=perturbNormalArb(-vViewPosition,normal,newMasonrySlope,faceDirection);
            #endif`);
      };
      material.customProgramCacheKey=()=>key+'|arbuz-meridian-masonry-weathering-v2';
      material.needsUpdate=true;
    }
    mesh.material=material;
  });
}
