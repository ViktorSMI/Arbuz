// Keep the actual chase camera and input intact. Only the portions of the
// near-eye pines, the well canopy and the crypt portal that occlude it dissolve.
// Untagged props keep their regular opaque render and depth behavior.
const PINES=new Set(['Pine branches','Pine trunks']);
const CANOPY=new Set(['Market: roof','Market: well timber']);
const PROFILES={pine:{start:2.62,end:3.48},well:{start:1.80,end:2.90},portal:{start:.34,end:.70}};
export function createExploreCamera(T,roots,fightSeal,cryptPortal){
  const enabled={value:0}, fight={value:0}, eye={value:new T.Vector3()}, subject={value:new T.Vector3()};
  const materials={pine:new Map(),well:new Map(),seal:new Map(),portal:new Map()};
  function cover(material,kind){
    const profile=PROFILES[kind],cache=materials[kind],seal=kind==='seal',portal=kind==='portal';
    const plane=seal||portal?'.xz':'';
    const initial=seal?'1.0':`smoothstep(${profile.start.toFixed(2)}, ${profile.end.toFixed(2)}, length(eyeToFragment))`;
    let clone=cache.get(material);
    if(clone)return clone;
    clone=material.clone();
    const compile=material.onBeforeCompile;
    clone.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.arbuzPineClear=seal?fight:enabled;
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
          float coverage = ${initial};
          // Open a narrow sight tube between the eye and the knight.
          // Outside the near-eye fade, geometry remains opaque off axis.
          vec3 axis = arbuzPineSubject - arbuzPineEye;
          float depth = dot(eyeToFragment${plane}, axis${plane}) / max(dot(axis${plane}, axis${plane}), 0.01);
          if (depth > 0.02 && depth < ${seal?"1.00":"1.04"}) {
            vec3 deviation = eyeToFragment - depth * axis;
            float sideRadius = mix(${portal?"0.36":"0.24"}, ${portal?"0.70":seal?"0.77":"0.58"}, depth);
            float endRadius = deviation.y < 0.0 ? mix(${portal?"0.64":"0.39"}, ${portal?"1.84":seal?"1.72":"1.11"}, depth) : mix(${portal?"0.49":"0.29"}, ${portal?"1.02":"0.61"}, depth);
            vec2 keyhole = vec2(length(deviation.xz) / sideRadius, deviation.y / endRadius);
            float outline = smoothstep(0.87, 1.25, length(keyhole));
            float throughKnight = ${seal?"smoothstep(0.97, 1.00, depth)":"smoothstep(0.95, 1.04, depth)"};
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
  // The rear battle barrier shares standard materials with the exit. Clone
  // just this group's surfaces; leave its mesh transforms and shadow pass.
  fightSeal?.traverse(mesh=>{
    if(mesh.isMesh)mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>cover(m,'seal')):cover(mesh.material,'seal');
  });
  // Exterior only: a doorway behind the eye may sit across the whole
  // knight when exiting. Keep both the camera and its input axis intact;
  // cut only the intersecting part of this portal, not the whole prop.
  cryptPortal?.traverse(mesh=>{
    if(mesh.isMesh)mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>cover(m,'portal')):cover(mesh.material,'portal');
  });
  return {place(mode,focus,base,_dt,out){
    enabled.value=mode==='explore'?1:0;
    fight.value=mode==='fight'&&fightSeal&&base.z<fightSeal.position.z&&focus.z>fightSeal.position.z?1:0;
    if(enabled.value||fight.value){eye.value.copy(base);subject.value.copy(focus);}
    return out.copy(base);
  }};
}

// At lock-on melee distance the knight can hide the guardian's cue.
// Lift only the eye; keep the horizontal arm, aim, FOV and input axes.
export function fightLockRise(distance,tracking){
  if(!tracking||distance>=4.4)return 0;
  const t=Math.max(0,(distance-2.35)/(4.4-2.35));
  return 1.25*(1-t*t*(3-2*t));
}
