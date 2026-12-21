import {basinTrailDistance} from './meridian-basin.js';

// Low seeding grasses clump on the two sheltered shoulders of the basin.
// Scattered wind-sheared tufts, not a strip, and never in the walkable tread.
export function createMeridianFeatherMeadow(T,group,{height}){
  let seed=0x68372b01;const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const pos=[],color=[],C=new T.Color(),V=new T.Vector3();
  function tri(a,b,c,tone,shine){
    C.setHex(tone).multiplyScalar(shine);
    for(const v of [a,b,c]){pos.push(...v);color.push(C.r,C.g,C.b);}
  }
  function ribbon(points,angles,widths,tones,shade){
    const sides=points.map(([x,y,z],i)=>{const angle=angles[i],w=widths[i];
      return [[x-w*Math.cos(angle),y,z-w*Math.sin(angle)],[x+w*Math.cos(angle),y,z+w*Math.sin(angle)]];
    });
    for(let i=1;i<sides.length;i++){
      const [a,b]=sides[i-1],[c,d]=sides[i],t=tones[i-1];
      tri(a,b,c,t,shade);
      if(widths[i]>0)tri(b,d,c,t,shade*.93);
    }
  }
  const ground=[0x565b3d,0x716d4c,0x73734c,0x81764b];
  const straw=[0xc4a56a,0xe7c689,0xcaaf77,0xdfc696,0xdaba80];
  for(let j=0;j<7;j++){
    const angle=(j+.40*r())*2.399963,dx=Math.cos(angle),dz=Math.sin(angle);
    const H=.68+.40*r(),seeding=j%3!==1,tip=seeding?H+.249+.066*r():H;
    const lean=.17+.21*r(),u=.050+.074*r();
    const A=[dx*u,-.034,dz*u],B=[dx*(u+lean*.21),H*.41,dz*(u+lean*.23)],E=[dx*(u+lean),H,dz*(u+lean)];
    const D=[dx*(u+lean*.59),H*.74,dz*(u+lean*.64)];
    const hue=ground[j%ground.length],seedHue=straw[j%straw.length];
    ribbon([A,B,D,E],[angle,angle+.35,angle+.46,angle+.55],[.008,.007,.005,.0029],[hue,0x77734c,0x8c7952],.89+.16*r());
    const h2=.27+.19*r(),l=.19+.136*r(),a=angle+1.37-.29*r();
    ribbon([A,[A[0]+Math.cos(a)*l*.26,h2*.66,A[2]+Math.sin(a)*l*.26],
       [A[0]+Math.cos(a)*l,h2*.95,A[2]+Math.sin(a)*l]],[a+1.5,a+1.4,a+1.2],[.009,.028,0],[hue,0x807852],.91+.13*r());
    if(!seeding)continue;
    const Q=[E[0]+dx*.064,H+(tip-H)*.53,E[2]+dz*.064],F=[E[0]+dx*.179,tip,E[2]+dz*.176];
    ribbon([E,Q,F],[angle+1.5,angle+1.4,angle+1.38],[.027,.064,0],[seedHue,0xe9d3a5],.88+.19*r());
    ribbon([E,Q,F],[angle,angle+.12,angle+.17],[.013,.046,0],[seedHue,0xe4c995],.95+.10*r());
    for(const k of [-1,1]){
      const Y=[Q[0]+.024*dz*k,Q[1]-.020,Q[2]-.023*dx*k],tipSide=[F[0]+.070*dz*k,F[1]-.058,F[2]-.063*dx*k];
      tri(E,Y,tipSide,0xdfc69a,.89+.16*r());
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.96});
  const elapsed={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uMeridianMeadowElapsed=elapsed;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform float uMeridianMeadowElapsed;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 meadowOffset=instanceMatrix[3].xyz;
        float meadowPhase=meadowOffset.x*.29+meadowOffset.z*.174;
        float meadowWind=(sin(uMeridianMeadowElapsed*1.95+meadowPhase)*.59+
          sin(uMeridianMeadowElapsed*.89-meadowPhase*.59)*.41);
        float meadowFlex=max(0.0,transformed.y);
        vec3 meadowDirection=vec3(-.78,0.0,.43);
        vec2 meadowLocal=vec2(dot(normalize(instanceMatrix[0].xyz),meadowDirection),
          dot(normalize(instanceMatrix[2].xyz),meadowDirection));
        transformed.xz+=meadowLocal*.13*meadowFlex*meadowFlex*(.30+meadowWind);
      #endif`);
  };
  mat.customProgramCacheKey=()=> 'arbuz-meridian-feather-meadow-v2';
  const tufts=[];
  const patches=[
    [20.88,320.25,1.42,1.35,15],[23.55,322.67,1.92,2.09,14],
    [20.51,325.53,1.13,2.2,17],[23.49,329.37,2.45,1.71,17],
    [21.75,335.08,1.66,1.74,14],
    [12.68,319.97,1.12,1.2,6],[10.60,325.24,1.28,1.69,9],
    [12.63,330.58,1.07,1.32,7],[11.0,335.49,1.48,1.27,9]
  ];
  const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),up=new T.Vector3(0,1,0);
  for(const [x,z,rx,rz,count] of patches)for(let i=0;i<count;i++){
    const a=r()*6.2831853,u=.11+.89*Math.sqrt(r()),X=x+Math.cos(a)*rx*u,Z=z+Math.sin(a)*rz*u;
    if(basinTrailDistance(X,Z)<3.08)continue;
    const angle=r()*6.2831853,f=.35+.39*r()*r(),w=.63+f*.41;
    const Y=height(X,Z)-.030-r()*.022;
    if(Math.max(Math.abs(height(X+.30,Z)-Y),Math.abs(height(X,Z+.30)-Y))>.235)continue;
    m.compose(V.set(X,Y,Z),q.setFromAxisAngle(up,angle),s.set(w,f,w));
    C.setHex([0xf3e7cb,0xe7d8b6,0xd5caaa,0xf1dbb5,0xc3c7a6][Math.floor(r()*5)]);
    tufts.push([m.clone(),C.clone()]);
  }
  const grass=new T.InstancedMesh(g,mat,tufts.length);
  grass.name='Meridian descent: seeding feather meadow';grass.receiveShadow=true;
  tufts.forEach(([m,c],i)=>{grass.setMatrixAt(i,m);grass.setColorAt(i,c);});
  grass.computeBoundingSphere(); grass.boundingSphere.radius+=.20;
  group.add(grass);
  return {mesh:grass,update(t){elapsed.value=t;}};
}
