// Same offline aggregate texture, but dark wet silt in village low spots.
// The receiving material keeps its original shader and program identity;
// limited to the settled valley, so the old pass and ridge stay unchanged.
export function installVillageGround(material,texture,road=false){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.uniforms.arbuzVillageLoam={value:texture};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 vArbuzVillageGround;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvArbuzVillageGround = (modelMatrix * vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec2 vArbuzVillageGround;
        uniform sampler2D arbuzVillageLoam;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 village = vArbuzVillageGround;
        float vCover = smoothstep(-46.0,-36.0,village.x) * (1.0-smoothstep(-19.0,-9.0,village.x))
          * smoothstep(78.0,85.0,village.y) * (1.0-smoothstep(117.0,128.5,village.y));
        float vWet = 0.0;
        vec4 loamRelief=vec4(0.5,0.5,0.5,0.0);
        if (vCover>0.0) {
          vec2 bias = mat2(0.92,0.39,-0.39,0.92) * village;
          // One world map at broad and fine scales with differing orientation.
          vec4 wideLoam = texture2D(arbuzVillageLoam, bias * 0.26);
          loamRelief = texture2D(arbuzVillageLoam, bias * 0.62 + vec2(0.02,0.39));
          vWet = smoothstep(0.27,0.62,wideLoam.b) *
            (0.63 + 0.37 * sin(village.x*0.81 + 1.7*sin(village.y*0.82)));
          float grit = (loamRelief.b-0.49)*0.69 + wideLoam.a*0.22;
          vec3 wetTint=mix(vec3(1.12,1.105,1.025),vec3(0.54,0.61,0.59),vWet);
          diffuseColor.rgb *= mix(vec3(1.0),wetTint*(1.0+grit), vCover * ${road?'0.82':'1.0'});
        }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor,0.91-vWet*0.24,vCover);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        if (vCover > 0.0) {
          vec3 vs = mat3(viewMatrix)*vec3(loamRelief.r-0.5,0.0,loamRelief.g-0.5);
          normal = normalize(normal + (vs-dot(vs,normal)*normal)*vCover*${road?'0.31':'0.73'});
        }`);
  };
  material.customProgramCacheKey=()=>key+'|arbuz-village-loam-v1-'+(road?'road':'ground');
  return material;
}
