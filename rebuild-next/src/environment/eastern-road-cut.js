// A low iron-rich surface outcrop and bracken on the inside of the east bend.
// No solids or height edits: all of this lies beyond the old road shoulder.
export function createEasternRoadCut(T,parent,{height,grain,distance}){
  let seed=0x2e59b7ac;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const p=[],uv=[],rgb=[],rock=[],color=new T.Color();
  const root=new T.Group();
  root.name='East bend: ironstone and bracken';
  parent.add(root);
  function tri(a,b,c,tint,k,mineral=1){
    color.setHex(tint).multiplyScalar(k);
    for(const v of [a,b,c]){
      p.push(...v); uv.push(v[0]*.61+v[1]*.24,v[2]*.66-v[1]*.39);
      rgb.push(color.r,color.g,color.b);rock.push(mineral);
    }
  }
  const ore=[0x766757,0x804b37,0x94674a,0x62594d,0x86684d,0x705044];
  function bed(x,z,w,d,h,slant){
    const a=[],b=[],n=8;
    for(let j=0;j<n;j++){
      const theta=Math.PI*2*j/n, u=w*Math.cos(theta)*(.84+.20*r()),v=d*Math.sin(theta)*(.85+.23*r());
      const X=x+u*.78+v*.625,Z=z+v*.78-u*.625, y=height(X,Z);
      a.push([X,y-.095,Z]);
      const X2=x+(X-x)*(.71+.18*r()),Z2=z+(Z-z)*(.72+.16*r());
      b.push([X2,height(X2,Z2)+h*(.44+.24*r())+slant*Math.cos(theta),Z2]);
    }
    if(a.some(v=>distance(v[0],v[2])<2.94) || b.some(v=>distance(v[0],v[2])<2.94))return;
    const mid=[x+w*.10,height(x+w*.1,z)+h*.71,z];
    const tint=ore[Math.floor(r()*ore.length)];
    for(let j=0;j<n;j++){
      const i=(j+1)%n, tone=.84+.18*r();
      tri(a[j],b[j],a[i],tint,tone*.61);
      tri(b[j],b[i],a[i],tint,tone*.74);
      tri(mid,b[i],b[j],j===4?0x876e52:tint,tone);
    }
  }
  // Continuous low outcrop with a scalloped edge that disappears under soil
  // at both ends. Transverse cuts follow one dipping seam, not a row of props.
  const strips=[];
  for(let i=0;i<=36;i++){
    const t=i/36,z=70.25+10.1*t;
    const center=4.2+(z-72)*.96;
    const ridge=Math.sin(Math.PI*t)**.78;
    const vein=.19*Math.sin(z*1.7)+.28*Math.sin((z-71)*.62)+.15*Math.cos(z*3.19);
    const band=[];
    for(let j=0;j<=6;j++){
      const f=j/6,zj=z-.21*f*Math.sin(2.7*z),x=center+vein-(1.20+.68*ridge)*(1-f)+.09*r();
      const ruffle=.045*Math.sin(z*3.34+j*1.15)+.038*(r()-.45);
      const relief=[-.075,.15,.29,.19,.27,.13,-.064][j]*ridge+ruffle;
      band.push([x,height(x,zj)+relief,zj]);
    }
    strips.push(band);
  }
  for(let i=1;i<strips.length;i++)for(let j=0;j<6;j++){
    const a=strips[i-1][j],b=strips[i][j],c=strips[i-1][j+1],q=strips[i][j+1];
    if([a,b,c,q].some(v=>distance(v[0],v[2])<2.96))continue;
    const palette=[0x554331,0x77513b,0x82624b,0x705440,0x90694c,0x6f533a];
    const shade=.89+.14*r(),tone=palette[j];
    tri(a,b,c,tone,shade);tri(b,q,c,tone,shade*(.99+.06*r()));
  }
  for(let i=0;i<82;i++){
    const z=69.4+r()*12.5,x=4.5+(z-72)*.98+(r()-.64)*3.2;
    if(distance(x,z)<3.11)continue;
    const s=.037+r()**1.55*.245;
    bed(x,z,s,s*(.5+r()*.66),.025+s*.27,.013);
  }
  function fern(x,z,sz){
    if(distance(x,z)<3.56)return;
    const base=height(x,z)-.027;
    for(let blade=0;blade<5;blade++){
      const a=r()*6.28, dx=Math.cos(a),dz=Math.sin(a),reach=sz*(.62+r()*.48);
      const offset=[0x6e7441,0x7d804b,0x817047,0x596338,0x916e42][blade];
      const stem=t=>[x+dx*reach*t,base+sz*(.73*Math.sin(Math.PI*.63*t)),z+dz*reach*t];
      tri(stem(0),[x-dz*.024,base,z+dx*.024],stem(1),0x786a43,.74,0);
      for(let j=1;j<=5;j++){
        const t=.10+j*.142, l=reach*.24*Math.sin(Math.PI*t)**.8;
        const v=stem(t),next=stem(t+.14);
        for(const sign of [-1,1]){
          const tip=[v[0]-dz*l*sign+dx*l*.46,v[1]+l*.15,v[2]+dx*l*sign+dz*l*.46];
          tri(v,next,tip,offset,.78+r()*.25,0);
        }
      }
    }
  }
  for(let i=0;i<23;i++){
    const z=69.7+r()*11.8,x=4.5+(z-72)*.98+(r()-.63)*3.1;
    fern(x,z,.22+r()*.26);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:grain??null,bumpMap:grain??null,bumpScale:.018,side:T.DoubleSide,roughness:.89}));
  g.setAttribute('mineral',new T.Float32BufferAttribute(rock,1));
  m.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float mineral; varying float bedding; varying vec3 bedPoint;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbedding=mineral; bedPoint=position;');
    shader.fragmentShader=`varying float bedding; varying vec3 bedPoint;
float oreHash(vec2 p){return fract(sin(dot(p,vec2(13.127,45.761)))*46139.137);}
float oreNoise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(oreHash(i),oreHash(i+vec2(1,0)),f.x),mix(oreHash(i+vec2(0,1)),oreHash(i+1.),f.x),f.y);}
`+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec2 os=vec2(dot(bedPoint.xz,vec2(.61,.79)),dot(bedPoint.xz,vec2(-.79,.61)));
float split=(bedPoint.y-os.x*.17+os.y*.052+.14*oreNoise(os*1.6))*14.;
float layer=fract(split);
float fault=(1.-smoothstep(.06,.25,abs(layer-.24)))*smoothstep(.33,.73,oreNoise(vec2(os.x*2.,floor(split))));
float iron=smoothstep(.3,.70,oreNoise(os*4.1+bedPoint.y*2.));
float grit=oreNoise(os*31.);
vec3 stoneWash=mix(vec3(.84,.83,.80),vec3(1.18,.93,.75),iron)*(.86+.35*grit);
diffuseColor.rgb*=mix(vec3(1.),stoneWash*(1.-fault*.40),bedding);
`);
  };
  m.material.customProgramCacheKey=()=> 'Eastern ironstone seam v3';
  m.name='East bend ironstone: laminated shelves, talus and bracken';m.receiveShadow=true;root.add(m);
  return root;
}
