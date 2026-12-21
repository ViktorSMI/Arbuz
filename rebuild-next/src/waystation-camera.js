// Preserve the chase transform. Only structural masonry between the
// existing eye and the knight can dissolve; the hearth and floor stay solid.
export function createWaystationCameraClear(T,station){
  const strength={value:0},eye={value:new T.Vector3()},subject={value:new T.Vector3()},clones=new Map();
  const soft=(a,b,v)=>{
    const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k);
  };
  station?.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.geometry.getAttribute('arbuzWaystationWall'))return;
    const base=mesh.material;
    if(!clones.has(base)){
      const material=base.clone(),prior=base.onBeforeCompile,key=base.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer){
        prior.call(this,shader,renderer);
        shader.uniforms.waystationClear=strength;
        shader.uniforms.waystationEye=eye;
        shader.uniforms.waystationSubject=subject;
        // Share the authored masonry world position where it is present.
        const reuse=shader.vertexShader.includes('varying vec3 vMeridianAshlar;')
          &&shader.fragmentShader.includes('varying vec3 vMeridianAshlar;');
        shader.vertexShader=`attribute float arbuzWaystationWall;
          varying float vWaystationWall;
          ${reuse?'':'varying vec3 vWaystationWorld;'}
`+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
          vWaystationWall=arbuzWaystationWall;
          ${reuse?'':`vec4 stationPoint=vec4(transformed,1.0);
          #ifdef USE_INSTANCING
            stationPoint=instanceMatrix*stationPoint;
          #endif
          vWaystationWorld=(modelMatrix*stationPoint).xyz;`}`);
        const worldPos=reuse?'vMeridianAshlar':'vWaystationWorld';
        shader.fragmentShader=`varying float vWaystationWall;
          ${reuse?'':'varying vec3 vWaystationWorld;'}
          uniform float waystationClear;
          uniform vec3 waystationEye;
          uniform vec3 waystationSubject;
`+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
          if(vWaystationWall>.5 && waystationClear>.001){
            vec3 axis=waystationSubject-waystationEye;
            vec3 wallPointDelta=${worldPos}-waystationEye;
            float depth=dot(wallPointDelta.xz,axis.xz)/max(dot(axis.xz,axis.xz),.01);
            if(depth>0.0 && depth<.72){
              vec3 deviation=wallPointDelta-depth*axis;
              float width=mix(.27,.53,depth);
              float height=deviation.y<0.0?mix(.39,.79,depth):mix(.30,.58,depth);
              float outline=smoothstep(.78,1.18,length(vec2(length(deviation.xz)/width,deviation.y/height)));
              float mouth=smoothstep(.49,.72,depth);
              float cover=1.0-(1.0-outline)*(1.0-mouth)*waystationClear;
              float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              if(cover<=grain)discard;
            }
          }`);
      };
      material.customProgramCacheKey=()=>key+'|arbuz-waystation-camera-clear-v1';
      clones.set(base,material);
    }
    mesh.material=clones.get(base);
  });
  return {update(mode,from,focus){
    strength.value=mode==='explore'
      ?soft(18.0,19.3,focus.x)*(1-soft(25.0,26.7,focus.x))
        *soft(339.3,341.0,focus.z)*(1-soft(346.7,348.4,focus.z)):0;
    if(strength.value){eye.value.copy(from);subject.value.copy(focus);}
    return strength.value;
  }};
}
