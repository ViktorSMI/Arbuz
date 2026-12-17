import {ORCHARD_SEAM_Z} from './environment/north-district.js';

// Shade the terrain and its road ribbons at the same world XZ. The receiver's
// own fragments follow the visible slope, including the active terrain LOD.
export function createTerrainContactShadow(T,materials){
  const contact={value:new T.Vector3()};
  for(const material of new Set(materials)){
    const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.heroContact=contact;
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec2 vHeroGroundXZ;')
        .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvHeroGroundXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nvarying vec2 vHeroGroundXZ;\nuniform vec3 heroContact;')
        .replace('#include <opaque_fragment>',`#include <opaque_fragment>
          vec2 footprint = (vHeroGroundXZ - heroContact.xy) / vec2(1.0, 0.83);
          float softContact = 1.0 - smoothstep(0.08, 1.0, length(footprint));
          gl_FragColor.rgb *= 1.0 - 0.60 * softContact * heroContact.z;`);
    };
    material.customProgramCacheKey=()=> key+'|arbuz-hero-contact-v1';
  }
  return {place(x,z){
    // The district starts at a shared mesh edge. Fade once the entire old
    // shadow reaches the district, preserving the orchard and boss shadows.
    const q=Math.max(0,Math.min(1,(z-ORCHARD_SEAM_Z-.83)/1.1));
    const strength=q*q*(3-2*q);
    contact.value.set(x,z,strength);
    return strength;
  }};
}
