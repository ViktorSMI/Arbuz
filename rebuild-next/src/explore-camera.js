// Keep the actual chase camera and input intact. Only the portions of the
// nearest named pine geometry that would engulf it dissolve; distant trees
// still write depth normally, and no sorting/alpha-blend pass is added.
const PINES=new Set(['Pine branches','Pine trunks']);
const CLEAR_RADIUS=2.62, FADE_RADIUS=3.48;
export function createExploreCamera(T,roots){
  const enabled={value:0}, eye={value:new T.Vector3()}, subject={value:new T.Vector3()};
  const materials=new Map();
  function cover(material){
    let clone=materials.get(material);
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
          float coverage = smoothstep(${CLEAR_RADIUS.toFixed(2)}, ${FADE_RADIUS.toFixed(2)}, distanceToChaseEye);
          // A narrow sight tube opens only pine fragments between the eye
          // and the knight's silhouette. Branches beyond the knight remain
          // intact, as do branches just off the line of sight.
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
    clone.customProgramCacheKey=()=>material.customProgramCacheKey()+'|arbuz-near-pine-v2';
    materials.set(material,clone);
    return clone;
  }
  for(const root of roots)root.traverse(mesh=>{
    if(mesh.isInstancedMesh&&PINES.has(mesh.name))
      mesh.material=Array.isArray(mesh.material)?mesh.material.map(cover):cover(mesh.material);
  });
  return {place(mode,focus,base,_dt,out){
    enabled.value=mode==='explore'?1:0;
    if(enabled.value){eye.value.copy(base);subject.value.copy(focus);}
    return out.copy(base);
  }};
}
