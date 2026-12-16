import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

const shader={
  name:'CampaignWater',
  uniforms:{
    color:{value:null},textureMatrix:{value:null},tDiffuse:{value:null},
    elapsed:{value:0},reflectivity:{value:0},sunDir:{value:new THREE.Vector3()},
  },
  vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 mirrorUV;
    varying vec3 surfaceWorld;
    #include <common>
    #include <fog_pars_vertex>
    void main() {
      surfaceWorld=(modelMatrix*vec4(position,1.)).xyz;
      mirrorUV=textureMatrix*vec4(position,1.);
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform vec3 color,sunDir;
    uniform float elapsed,reflectivity;
    varying vec4 mirrorUV;
    varying vec3 surfaceWorld;
    #include <common>
    #include <fog_pars_fragment>
    void main() {
      vec2 p=surfaceWorld.xz;
      vec3 view=normalize(cameraPosition-surfaceWorld);
      vec2 ripple=vec2(
        sin(dot(p,vec2(2.6,7.8))+elapsed*1.36)+.37*sin(dot(p,vec2(10.3,-13.4))-elapsed*2.14),
        cos(dot(p,vec2(-8.,3.3))-elapsed*1.05)+.44*sin(dot(p,vec2(15.3,17.9))+elapsed*1.87)
      );
      vec3 n=normalize(vec3(ripple.x*.038,1.,ripple.y*.043));
      float facing=clamp(dot(n,view),0.,1.);
      float fresnel=.16+.70*pow(1.-facing,3.);
      vec3 base=color*(.19+.075*ripple.x+.03*ripple.y);
      vec3 water=base+vec3(.045,.071,.072)*fresnel;
      if(reflectivity>.001) {
        vec2 uv=clamp(mirrorUV.xy/mirrorUV.w+ripple*.0025,vec2(.003),vec2(.997));
        vec3 reflection=texture2D(tDiffuse,uv).rgb;
        water=mix(water,reflection,fresnel*reflectivity);
      }
      float glint=pow(max(dot(n,normalize(view+sunDir)),0.),165.);
      water+=glint*vec3(.80,.62,.39)*.45;
      gl_FragColor=vec4(water,.85);
      #include <fog_fragment>
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function makeCampaignWater(size,level,hdr) {
  const water=new Reflector(new THREE.PlaneGeometry(size*2,size*2),{
    shader,color:0x70938f, multisample:0,clipBias:.002,
  });
  if (!hdr) water.getRenderTarget().texture.type=THREE.UnsignedByteType;
  water.name='campaign-water';
  water.position.y=level;water.rotation.x=-Math.PI/2;
  const m=water.material,u=m.uniforms;
  m.uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...u};
  m.color=u.color.value; // Same biome palette interface as the previous material.
  m.fog=true;m.transparent=true;m.depthWrite=false;
  let passes=0, active=false, scale=0, oldWidth=0, oldHeight=0;
  const onBeforeRender=water.onBeforeRender;
  water.onBeforeRender=function(renderer,scene,camera) {
    const drawReflection=active&&camera.position.y>level+.02;
    u.reflectivity.value=drawReflection?1:0;
    if(drawReflection){
      onBeforeRender.call(this,renderer,scene,camera);
      passes++;
    }
  };
  return { mesh:water, material:m, passes:()=>passes,
    update(time,sun,focus,quality,terrainHeight) {
      u.elapsed.value=time;
      u.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();
      const outer=quality==='high'?85:60;
      active=false;
      if(quality!=='low') outerLoop: for(let z=-outer;z<=outer;z+=12) for(let x=-outer;x<=outer;x+=12) {
        if(x*x+z*z>outer*outer)continue;
        if(terrainHeight(focus.x+x,focus.z+z)<level+.06){active=true;break outerLoop;}
      }
      if(active) {
        scale=quality==='high'?.64:.42;
        const w=Math.max(1,Math.min(960,Math.round(innerWidth*scale)));
        const h=Math.max(1,Math.min(540,Math.round(innerHeight*scale)));
        if(w!==oldWidth||h!==oldHeight) { water.getRenderTarget().setSize(w,h);oldWidth=w;oldHeight=h; }
      }
    },
  };
}
