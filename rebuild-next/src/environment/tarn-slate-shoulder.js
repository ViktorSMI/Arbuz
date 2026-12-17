// The old road follows a dry glacial scrape on the approach to the tarn.
// No terrain cuts: plates sink into the existing rise; heather takes fractures.
const smooth=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);};
const drift=z=>-13.80-.395*(z-200.3)+.12*Math.sin((z-198)*1.13);
export function tarnSlateShoulderCover(x,z,d){
  if(z<195.2||z>205.4||x< -19.4||x>-8.8)return 0;
  const u=x-drift(z);
  const reach=smooth(195.2,197.8,z)*(1-smooth(202.0,205.4,z));
  return (1-smooth(1.06,4.12,Math.abs(u)))*reach*smooth(1.4,2.66,d);
}
export function createTarnSlateShoulder(T,group,{height,grain,distance}){
  const root=new T.Group();root.name='Tarn approach: scraped slate and bruised heath';group.add(root);
  const slate=new T.MeshStandardMaterial({vertexColors:true,map:grain??null,bumpMap:grain??null,bumpScale:.022,roughness:.84});
  slate.customProgramCacheKey=()=> 'tarn-schist-cleavage-v2';
  slate.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vTarnCleavage;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvTarnCleavage=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`varying vec3 vTarnCleavage;
float tarnMicaHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float tarnMicaNoise(vec2 p) {
  vec2 r=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(tarnMicaHash(r),tarnMicaHash(r+vec2(1,0)),f.x),
    mix(tarnMicaHash(r+vec2(0,1)),tarnMicaHash(r+vec2(1)),f.x),f.y);
}
`+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=vTarnCleavage;
      vec2 lay=vec2(p.x*.79+p.z*.61,p.z*.79-p.x*.61+p.y*.38);
      float run=tarnMicaNoise(lay*vec2(1.51,2.8)), grit=tarnMicaNoise(lay*vec2(7.7,10.8));
      float bed=lay.y*2.98+.29*(run-.5)+.074*sin(lay.x*4.3+lay.y*8.5);
      float seamW=clamp(fwidth(bed)*.58,.023,.26);
      float cut=(1.-smoothstep(.027,.044+seamW,abs(fract(bed+.5)-.5)))*smoothstep(.20,.65,run*.81+grit*.19);
      float mica=(1.-smoothstep(.012,.021+seamW,abs(fract(bed+.64)-.5)))*smoothstep(.41,.72,run*.54+grit*.46);
      float crossLane=lay.x*1.86+.19*sin(lay.y*6.8)+.22*(grit-.50);
      float notch=(1.-smoothstep(.013,.028+clamp(fwidth(crossLane)*.72,0.,.29),abs(fract(crossLane+.5)-.5)))*
        smoothstep(.44,.76,grit);
      float steel=sin(bed*3.13)*.075+sin(bed*6.27)*.054+(run-.5)*.25+(grit-.5)*.157;
      float ruin=.11*cut+.20*notch;
      diffuseColor.rgb=diffuseColor.rgb*(.915+steel-ruin)+vec3(.122,.092,.060)*mica*.55;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.20,.93,.74),smoothstep(.61,.80,run)*.32);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.08*mica+.10*notch,.72,.99);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      #ifdef USE_BUMPMAP
      float relief=steel*.042+mica*.018-ruin*.096;
      normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(relief),dFdy(relief)),faceDirection);
      #endif
    `);
  };
  const herb=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.99});
  const model=[{name:'Tarn scrape: continuous cleavage slabs',mat:slate,p:[],uv:[],c:[]},
    {name:'Tarn scrape: old copper-bronze heather',mat:herb,p:[],uv:[],c:[]}];
  let seed=0x9e421a60;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const color=new T.Color(),pal=[0x68736c,0x77796f,0x839187,0x969686,0x6b7874,0x838a7f,0x6b7369];
  function tri(k,a,b,d,hex,v=1){
    const m=model[k];color.setHex(hex).multiplyScalar(v);
    for(const p of [a,b,d]){m.p.push(...p);m.uv.push(p[0]*.91+p[2]*.45,p[1]*2.0+p[2]*.89);m.c.push(color.r,color.g,color.b);}
  }
  function quad(k,a,b,c,d,h,t){tri(k,a,b,c,h,t);tri(k,a,c,d,h,t*.956);}
  // Each low sheet is fitted at all corners to the same terrain function,
  // with different cleavage break angles rather than isolated rock shapes.
  function plate(x,z,w,l,h,a,i){
    const rim=[[-.48,-.27],[-.34,-.472],[-.05,-.43],[.20,-.50],[.43,-.307],[.51,-.090],[.39,-.012],
      [.476,.217],[.22,.45],[-.19,.485],[-.38,.33],[-.49,.06]];
    const field=i<12;
    const low=[],top=[],C=Math.cos(a),S=Math.sin(a);
    for(const [j,[u,v]] of rim.entries()){
      const irregular=field?.119:.076;
      const px=x+u*w*C-v*l*S+(r()-.5)*w*irregular,pz=z+u*w*S+v*l*C+(r()-.5)*l*irregular;
      const y=height(px,pz),edge=(.65+.15*Math.sin(j*.84+i*1.51)+.16*Math.cos(j*2.21+i*3.4));
      const H=field?Math.min(.215,Math.max(-.012,h*edge+.021*Math.sin(j*4.88+i))):h*(.75+.17*r()+.14*u)+.023*Math.sin(i*.73+j*4.72);
      low.push([px,y-.065,pz]);top.push([px,y+H,pz]);
    }
    if(top.some(([x,y,z])=>distance(x,z)<2.05))return;
    const hub=[x+.067*l*Math.cos(i),height(x,z)+h*.82+.018,z+.05*w*Math.sin(i)],m=pal[i%pal.length];
    for(let j=0;j<rim.length;j++){
      const k=(j+1)%rim.length;
      quad(0,low[j],top[j],top[k],low[k],m,.74+.131*r());
      tri(0,hub,top[k],top[j],m,.875+.16*r());
    }
  }
  // Broad skived outcrop, longest coherent fronts facing the footpath,
  // naturally thinning into grit at both ends.
  for(const [i,[x,z,w,l,h,a]] of [
    [-14.84,197.7,2.2,1.22,.112,.38],[-15.72,199.02,2.6,1.21,.147,.34],
    [-13.78,198.95,2.88,1.35,.168,.40],[-12.57,199.66,2.82,1.29,.190,.36],
    [-15.87,200.07,3.05,1.25,.119,.35],[-14.08,200.76,3.28,1.29,.214,.40],
    [-11.90,201.06,1.54,1.03,.143,.45],[-15.49,201.90,3.4,1.39,.199,.36],
    [-13.22,202.17,2.54,1.10,.217,.44],[-16.24,203.20,2.61,1.16,.131,.54],
    [-14.49,203.64,2.36,1.20,.154,.38],[-13.08,204.70,1.47,.82,.094,.49],
  ].entries())plate(x,z,w,l,h,a,i);
  for(let i=0;i<90;i++){
    const z=196.15+r()*9.1,x=drift(z)+(r()-.56)*6.78,w=.095+.57*r()**2;
    if(distance(x,z)<1.94||tarnSlateShoulderCover(x,z,distance(x,z))<.16)continue;
    plate(x,z,w,w*(.38+.59*r()),.021+w*.119,r()*6.28,i+18);
  }
  // Low sprigs grow from select fracture bands, not in uniform rows.
  for(const [x,z,s] of [[-12.47,197.94,.42],[-13.05,198.88,.51],[-14.36,200.25,.52],[-12.38,200.68,.40],
    [-15.00,201.56,.54],[-13.01,201.82,.49],[-15.62,202.65,.63],[-13.32,203.04,.58],[-13.30,204.31,.38]]){
    for(let i=0;i<16;i++){
      const X=x+(r()-.5)*s*1.78,Z=z+(r()-.5)*s*1.32,a=r()*6.28,dd=distance(X,Z);
      if(dd<1.87)continue;
      const y=height(X,Z)-.014,h=.117+r()*.21,ss=Math.sin(a),cc=Math.cos(a),len=.11+r()*.105;
      const stem=[X,y,Z],end=[X+ss*len,y+h,Z+cc*len],b=[X+cc*.016,y+.002,Z-ss*.016];
      tri(1,stem,b,end,0x645847,.93);
      for(let k=1;k<=5;k++){
        const t=.18+.13*k,px=X+ss*len*t,pz=Z+cc*len*t,py=y+h*t,w=(.048+.024*r())*(1.17-t),side=k%2?-1:1;
        tri(1,[px,py,pz],[px+cc*w*side,py+.032,pz-ss*w*side],[px+ss*w*.84,py+.068,pz+cc*w*.84],
          [0x796e4d,0x78664b,0x8c7954,0x9b8a5d,0x857b56][k-1],.81+r()*.18);
      }
    }
  }
  for(const m of model){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(m.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(m.c,3));g.computeVertexNormals();
    const o=new T.Mesh(g,m.mat);o.name=m.name;o.receiveShadow=true;root.add(o);
  }
  return root;
}
