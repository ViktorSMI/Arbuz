import {cryptMeleeOpen,cryptHeight} from './crypt.js';

// Margins around the eye, not a minimum arm length. A forced short arm
// can still put the eye into a wall when the player turns at an edge.
const LENS=[[0,0],[.13,0],[-.13,0],[0,.13],[0,-.13],[.09,.09],[.09,-.09],[-.09,.09],[-.09,-.09]];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function placeCryptEye(focus,want,out,gateOpen=true){
  const dx=want.x-focus.x,dz=want.z-focus.z;
  const fits=t=>{
    const x=focus.x+t*dx,z=focus.z+t*dz;
    return LENS.every(([u,v])=>cryptMeleeOpen(focus.x+u,focus.z+v,x+u,z+v,gateOpen));
  };
  let t=1;
  if(!fits(1)){
    let lo=0,hi=1;
    for(let i=0;i<12;i++){
      const m=(lo+hi)*.5;
      if(fits(m))lo=m;else hi=m;
    }
    t=lo;
  }
  out.copy(focus).lerp(want,t);
  const tile=cryptHeight(out.x,out.z);
  out.y=clamp(out.y,tile+.61,tile+3.43);
  return t;
}

export function cryptKnightCoverage(eye,focus){
  const d=Math.hypot(eye.x-focus.x,eye.y-focus.y,eye.z-focus.z);
  const q=clamp((d-.52)/1.06,0,1);
  return q*q*(3-2*q);
}

// Only the visible knight dissolves at the near end of a cramped chase
// arm. Screen-stable cutout leaves the wall opaque, keeps the same depth
// ordering and casts the original shadow; gameplay meshes do not move.
export function createCryptKnightReveal(hero){
  const coverage={value:1},materials=new Map();
  hero.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const replace=stock=>{
      if(materials.has(stock))return materials.get(stock);
      const m=stock.clone();
      m.onBeforeCompile=function(shader,renderer){
        stock.onBeforeCompile.call(this,shader,renderer);
        shader.uniforms.arbuzCryptKnightCoverage=coverage;
        shader.fragmentShader='uniform float arbuzCryptKnightCoverage;\n'+shader.fragmentShader.replace(
          '#include <alphatest_fragment>',
          `#include <alphatest_fragment>
          if (arbuzCryptKnightCoverage < 0.9999) {
            float noise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
            if (noise >= arbuzCryptKnightCoverage) discard;
          }`);
      };
      m.customProgramCacheKey=()=>stock.customProgramCacheKey()+'|arbuz-crypt-knight-v1';
      materials.set(stock,m);return m;
    };
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(replace):replace(mesh.material);
  });
  return {update(active,eye,focus,dt){
    if(!active){coverage.value=1;return 1;}
    const end=cryptKnightCoverage(eye,focus);
    if(end<coverage.value)coverage.value=end;
    else coverage.value+=(end-coverage.value)*(1-Math.exp(-Math.min(dt,.065)*18));
    if(Math.abs(end-coverage.value)<.003)coverage.value=end;
    return coverage.value;
  }};
}
