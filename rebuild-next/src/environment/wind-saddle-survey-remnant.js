// The old survey markers stand on the far flank, north of playable z=420.
// Nothing is added to the route, lee shelter, flags, or exposed gravel.
export function createWindSaddleSurveyRemnant(T,parent,{height,grain}){
  const P=[],UV=[],RGB=[],C=new T.Color();
  let seed=0x4adf7139;const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function tri(a,b,c,tint,k){
    C.setHex(tint).multiplyScalar(k);
    for(const v of [a,b,c]){
      P.push(...v);UV.push(v[0]*.72+v[2]*.39,v[1]*.83-v[2]*.21);
      RGB.push(C.r,C.g,C.b);
    }
  }
  function quad(a,b,c,d,t,k){tri(a,b,c,t,k);tri(c,d,a,t,k*(.94+.09*r()));}
  const rim=[[-.57,-.39],[-.28,-.56],[.34,-.52],[.52,-.28],[.55,.21],[.24,.47],[-.41,.43],[-.56,.18]];
  const palettes=[
    [0x5d6057,0x6e7568,0x7b8174,0x899080,0x9b9888,0x8e8e81],
    [0x596159,0x687064,0x818476,0x918b79,0x888777,0x838579]
  ];
  const bandNorth=4.4; // beyond maximum camera-arm reach from the playable cap.
  function brokenShaft({x,z,w,d,h,a,lean,fracture,index}){
    z+=bandNorth;
    const p=palettes[index],Y=height(x,z),ca=Math.cos(a),sa=Math.sin(a),n=rim.length;
    // Traces of the squared base remain; drift and a snapped diagonally
    // cleaved crown distinguish two separate, fallen-out-of-use markers.
    const L=[[-.19,1.22,0],[.034,1.17,0],[.205,.96,.028],[.49,.93,.06],
      [.78,.86,.10],[1,.78,.13]];
    const R=L.map(([t,k,edge],j)=>rim.map(([u,v],i)=>{
      const U=k*u*w+(j>=2?lean*t*t:0)+(r()-.5)*w*.10,
        V=v*d*k+(r()-.5)*d*.11+.14*edge;
      const X=x+ca*U+sa*V,Z=z-sa*U+ca*V,H=height(X,Z);
      let y=Y+h*t+.064*Math.sin(i*2.21+j*.89);
      if(j===0)y=Math.min(H-.25,y);
      if(j===1)y=H+.10+.061*Math.sin(i*2.1);
      if(j===5)y+=fracture*(.61*Math.sin(i*.91+.38)+.49*u-.28*v);
      return [X,y,Z];
    }));
    for(let j=1;j<R.length;j++)for(let i=0;i<n;i++){
      const q=(i+1)%n,a=R[j-1][i],b=R[j-1][q],c=R[j][q],d=R[j][i];
      const k=.77+.17*Math.cos(i*.88+index*.46)+.11*r();
      quad(a,b,c,d,i===5&&j>=3?0x777b6a:p[j],k);
    }
    const cap=R.at(-1),top=[x+lean*.61,Y+h-fracture*.105,z+.05];
    for(let i=0;i<n;i++)tri(top,cap[(i+1)%n],cap[i],p.at(-1),.84+.19*r());
  }
  function chip(x,z,w,d,h,a,tone){
    z+=bandNorth;
    const ca=Math.cos(a),sa=Math.sin(a);
    const points=rim.map(([u,v])=>{const X=x+u*w*ca+v*d*sa,Z=z-u*w*sa+v*d*ca,Y=height(X,Z);
      return [[X,Y-.116,Z],[X+(x-X)*.12,Y+h*(.65+.36*r()),Z+(z-Z)*.15]];});
    const N=points.length,center=[x,height(x,z)+h*.94,z];
    for(let i=0;i<N;i++){
      const j=(i+1)%N,a=points[i],b=points[j];
      quad(a[0],b[0],b[1],a[1],tone,.58+.20*r());tri(center,b[1],a[1],tone,.87+.14*r());
    }
  }
  brokenShaft({x:-5.94,z:423.57,w:1.19,d:1.18,h:3.19,a:-.24,lean:.31,fracture:.40,index:0});
  brokenShaft({x:-8.07,z:424.82,w:1.08,d:1.21,h:2.13,a:.38,lean:-.25,fracture:.52,index:1});
  // Settled plinth fragments never form an arch, bridge, or inviting path.
  chip(-6.61,423.18,2.87,1.16,.24,-.25,0x777867);
  chip(-7.88,424.47,2.23,1.60,.26,.33,0x838273);
  chip(-9.19,424.32,1.33,.78,.25,-.29,0x696f64);
  chip(-5.34,424.72,.98,.94,.19,.41,0x8b8978);
  chip(-9.33,425.37,.97,.69,.21,-.67,0x888778);
  chip(-6.38,424.29,.93,.69,.19,-.39,0x7b7e71);

  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));
  g.setAttribute('color',new T.Float32BufferAttribute(RGB,3));g.computeVertexNormals();g.computeBoundingSphere();
  const material=new T.MeshStandardMaterial({map:grain??null,bumpMap:grain??null,bumpScale:.049,side:T.DoubleSide,vertexColors:true,roughness:.95});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vRidgeSurvey;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvRidgeSurvey=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vRidgeSurvey;
        float rsHash(vec2 g){return fract(sin(dot(g,vec2(11.47,43.94)))*32181.219);}
        float rsNoise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
          return mix(mix(rsHash(i),rsHash(i+vec2(1,0)),f.x),mix(rsHash(i+vec2(0,1)),rsHash(i+1.0),f.x),f.y);
        }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 rs=vRidgeSurvey-vec3(-7.,14.,428.4);
        vec2 bedding=vec2(rs.x*.83+rs.z*.64,rs.y+rs.x*.15-rs.z*.12);
        float seams=rsNoise(bedding*vec2(2.5,3.8)), patina=rsNoise(bedding*vec2(5.6,3.7)+vec2(4.3,7.1));
        float fracture=bedding.y*2.17 + .21*seams + .19*sin(bedding.x*1.48);
        float fiss=(1.-smoothstep(.035,.135+min(.20,fwidth(fracture)*.5),abs(fract(fracture)-.62))) *
          smoothstep(.34,.72,patina+.16*seams);
        float lime=smoothstep(.53,.81,seams)*(.46+.54*patina);
        diffuseColor.rgb *= mix(vec3(.72,.79,.73),vec3(1.25,1.20,1.10),seams)*(.84+.30*patina)*(1.-fiss*.39);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.294,.237),lime*.53);
      `);
  };
  material.customProgramCacheKey=()=> 'arbuz-wind-saddle-survey-v2';
  const survey=new T.Mesh(g,material);survey.name='Wind saddle: distant survey shafts and weathered plinth';survey.receiveShadow=true;
  parent.add(survey);return survey;
}
