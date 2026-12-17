// Keep the actual chase camera and input intact. Only the portions of the
// near-eye pine and well-canopy geometry that would engulf it dissolve.
// Untagged props keep their regular opaque render and depth behavior.
const PINES=new Set(['Pine branches','Pine trunks']);
const CANOPY=new Set(['Market: roof','Market: well timber']);
const PROFILES={pine:{start:2.62,end:3.48},well:{start:1.80,end:2.90}};
export function createExploreCamera(T,roots){
  const enabled={value:0}, eye={value:new T.Vector3()}, subject={value:new T.Vector3()};
  const materials={pine:new Map(),well:new Map()};
  function cover(material,kind){
    const profile=PROFILES[kind],cache=materials[kind];
    let clone=cache.get(material);
    if(clone)return clone;
    clone=material.clone();
    const compile=material.onBeforeCompile;
    clone.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.arbuzPineClear=enabled;
      shader.uniforms.arbuzPineEye=eye;
      shader.uniforms.arbuzPineSubject=subject;
      shader.vertexShader='varying vec3 vArbuzPineWorld;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
          vec4 arbuzPinePoint = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            arbuzPinePoint = instanceMatrix * arbuzPinePoint;
          #endif
          vArbuzPineWorld = (modelMatrix * arbuzPinePoint).xyz;`);
      shader.fragmentShader=`varying vec3 vArbuzPineWorld;
        uniform float arbuzPineClear;
        uniform vec3 arbuzPineEye;
        uniform vec3 arbuzPineSubject;
      `+shader.fragmentShader.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        if (arbuzPineClear > 0.5) {
          vec3 eyeToFragment = vArbuzPineWorld - arbuzPineEye;
          float distanceToChaseEye = length(eyeToFragment);
          float coverage = smoothstep(${profile.start.toFixed(2)}, ${profile.end.toFixed(2)}, distanceToChaseEye);
          // Open a narrow sight tube between the eye and the knight.
          // Outside the near-eye fade, geometry remains opaque off axis.
          vec3 axis = arbuzPineSubject - arbuzPineEye;
          float depth = dot(eyeToFragment, axis) / max(dot(axis, axis), 0.01);
          if (depth > 0.02 && depth < 1.04) {
            vec3 deviation = eyeToFragment - depth * axis;
            float sideRadius = mix(0.24, 0.58, depth);
            float endRadius = deviation.y < 0.0 ? mix(0.39, 1.11, depth) : mix(0.29, 0.61, depth);
            vec2 keyhole = vec2(length(deviation.xz) / sideRadius, deviation.y / endRadius);
            float outline = smoothstep(0.87, 1.25, length(keyhole));
            float throughKnight = smoothstep(0.95, 1.04, depth);
            coverage = min(coverage, mix(outline, 1.0, throughKnight));
          }
          // Screen-stable stipple avoids alpha sorting and is clipped out of
          // the main depth buffer along with the matching color fragment.
          float stipple = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (coverage <= stipple) discard;
        }`);
    };
    clone.customProgramCacheKey=()=>material.customProgramCacheKey()+'|arbuz-occlusion-v3-'+kind;
    cache.set(material,clone);
    return clone;
  }
  for(const root of roots)root.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    const kind=PINES.has(mesh.name)?'pine':CANOPY.has(mesh.name)?'well':null;
    if(kind)mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>cover(m,kind)):cover(mesh.material,kind);
  });
  return {place(mode,focus,base,_dt,out){
    enabled.value=mode==='explore'?1:0;
    if(enabled.value){eye.value.copy(base);subject.value.copy(focus);}
    return out.copy(base);
  }};
}
