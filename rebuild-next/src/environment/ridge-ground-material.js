// Shared offline strata/aggregate relief, only used by the existing terrain
// and ribbon receivers. RG stores slope, B stone albedo, A compacted grit.
const SIZE=128;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const wrap=(x,n)=>(x%n+n)%n;
function hash(x,y,k=0){
  let i=Math.imul(x+631,0x9e3779b1)^Math.imul(y+47,0x85ebca6b)^Math.imul(k+7,0xc2b2ae35);
  i=Math.imul(i^(i>>>15),0x2c1b3c6d);i=Math.imul(i^(i>>>12),0x297a2d39);
  return ((i^(i>>>15))>>>0)/4294967296;
}
function noise(u,v,n,k=0){
  const px=u*n,py=v*n,x=Math.floor(px),y=Math.floor(py);
  const a=smooth(0,1,px-x),b=smooth(0,1,py-y);
  const X=wrap(x,n),Y=wrap(y,n),U=wrap(x+1,n),V=wrap(y+1,n);
  return mix(mix(hash(X,Y,k),hash(U,Y,k),a),mix(hash(X,V,k),hash(U,V,k),a),b);
}
function aggregate(u,v,n){
  const X=u*n,Y=v*n,x=Math.floor(X),y=Math.floor(Y);
  let a=Infinity,b=Infinity,grain=.5;
  for(let oz=-1;oz<=1;oz++)for(let ox=-1;ox<=1;ox++){
    const ax=x+ox,ay=y+oz,ix=wrap(ax,n),iy=wrap(ay,n);
    const dx=ax+.19+hash(ix,iy,21)*.62-X,dz=ay+.19+hash(ix,iy,23)*.62-Y;
    const d=dx*dx+dz*dz;
    if(d<a){b=a;a=d;grain=hash(ix,iy,33);}else if(d<b)b=d;
  }
  return {edge:Math.sqrt(b)-Math.sqrt(a),grain,centre:Math.sqrt(a)};
}
export function createRidgeMicrotexture(T){
  const count=SIZE*SIZE,relief=new Float32Array(count),tones=new Float32Array(count),clasts=new Float32Array(count),data=new Uint8Array(count*4);
  for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
    const u=i/SIZE,v=j/SIZE,n=noise(u,v,8,2),p=noise(u,v,31,5),tiny=noise(u,v,64,14);
    const {edge,grain,centre}=aggregate(u+(n-.5)*.085,v+(noise(u,v,9,5)-.5)*.088,13);
    // Flat fractured chips in dusty aggregate with offset veins, rather than
    // uniform tile mortar or directional sinusoidal tread marks.
    const shardPatch=smooth(.31,.72,noise(u,v,6,16));
    const chip=smooth(.035,.27,edge)*(1-smooth(.31,.68,centre))
      *smooth(.44,.73,grain)*(.28+.72*shardPatch);
    const vein=1-smooth(.02,.16,Math.abs(noise(u+.063*noise(u,v,13,7),v,9,12)-.50));
    const fracture=vein*smooth(.38,.74,noise(u,v,11,25));
    const plate=chip*(.35+.35*n);
    const k=j*SIZE+i;
    relief[k]=plate*.58+.18*p+.042*tiny+fracture*.072+n*.085;
    tones[k]=.49+(chip-.16)*.34+(n-.5)*.46+(p-.5)*.23+(tiny-.5)*.10+fracture*.045;
    clasts[k]=chip;
  }
  const byte=v=>Math.round(255*Math.min(1,Math.max(0,v)));
  for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
    const k=j*SIZE+i,t=k*4;
    const du=relief[j*SIZE+wrap(i-1,SIZE)]-relief[j*SIZE+wrap(i+1,SIZE)];
    const dz=relief[wrap(j-1,SIZE)*SIZE+i]-relief[wrap(j+1,SIZE)*SIZE+i];
    data[t]=byte(.5+du*2.08);data[t+1]=byte(.5+dz*2.08);
    data[t+2]=byte(tones[k]);data[t+3]=byte(clasts[k]);
  }
  const t=new T.DataTexture(data,SIZE,SIZE,T.RGBAFormat);
  t.name='North ground: packed weathered limestone';t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;t.needsUpdate=true;
  return t;
}

export function installRidgeSurface(material,texture,isRoad=false){
  const type=isRoad?'road':'ground',normalStrength=isRoad?'0.42':'0.63',colorStrength=isRoad?'0.66':'0.77';
  material.onBeforeCompile=function(shader){
    shader.uniforms.arbuzRidgeMicro={value:texture};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 vArbuzRidgeXZ;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvArbuzRidgeXZ = (modelMatrix * vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec2 vArbuzRidgeXZ;\nuniform sampler2D arbuzRidgeMicro;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        float ridgeSurfaceMask = smoothstep(278.50, 287.10, vArbuzRidgeXZ.y) *
          (1.0 - smoothstep(24.0, 39.0, abs(vArbuzRidgeXZ.x - 1.5)));
        vec4 ridgeAggregate = vec4(0.5, 0.5, 0.5, 0.0);
        // Sample based on the unprojected world plane, not tile/ribbon UVs.
        // Stay outside the transition by one metre for fragment derivatives.
        if (vArbuzRidgeXZ.y > 277.50) {
          vec2 bed = mat2(0.943, 0.332, -0.332, 0.943) * vArbuzRidgeXZ;
          ridgeAggregate = texture2D(arbuzRidgeMicro, bed * ${isRoad?'0.485':'0.402'});
        }
        vec3 dustTint = ${isRoad?'vec3(1.105,1.060,0.978)':'vec3(1.078,1.044,0.990)'};
        float granularShade = (ridgeAggregate.b - 0.495) * ${colorStrength};
        diffuseColor.rgb *= mix(vec3(1.0), dustTint * (1.0 + granularShade), ridgeSurfaceMask);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, ${isRoad?'0.96':'0.92'} - 0.13 * ridgeAggregate.a, ridgeSurfaceMask);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 ridgeSlopeView = mat3(viewMatrix) * vec3((ridgeAggregate.rg - vec2(0.5)) * ${normalStrength},0.0).xzy;
        vec3 ridgeTangent = ridgeSlopeView - dot(ridgeSlopeView, normal) * normal;
        if (ridgeSurfaceMask > 0.0) normal = normalize(normal + ridgeTangent * ridgeSurfaceMask);`);
  };
  material.customProgramCacheKey=()=> 'arbuz-ridge-surface-v1-'+type;
  return material;
}
