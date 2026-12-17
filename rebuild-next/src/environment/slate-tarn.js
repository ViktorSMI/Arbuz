// Analytic bowl and fitted water/masonry share district height, offline.
export const SLATE_TARN=Object.freeze({x:-23.7,z:213.6,rx:8.9,rz:12.2,level:2.17});
export const SLATE_ARCH=Object.freeze({x:-10.10,z:210.40,halfOpening:2.35});
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const tarnRadius=(x,z)=>Math.hypot((x-SLATE_TARN.x)/SLATE_TARN.rx,(z-SLATE_TARN.z)/SLATE_TARN.rz)+.024*Math.sin(x*1.02+z*.36)+.036*Math.sin(z*.58-x*.26);
export function tarnGround(x,z,h){
  const r=tarnRadius(x,z),weight=1-smooth(.48,1.28,r);
  const basin=SLATE_TARN.level-1.23+1.83*smooth(.47,1.01,r);
  return h+(basin-h)*weight;
}
export function createSlateTarn(T,zone,{height,grain}){
  const {x,z,rx,rz,level}=SLATE_TARN;
  const uv=[],v=[],col=[],id=[],n=34,m=42;
  const waterA=new T.Color(0x22383b),waterB=new T.Color(0x52736e);
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const px=x+(2*i/n-1)*rx,pz=z+(2*j/m-1)*rz;
    const r=tarnRadius(px,pz),glint=.09*Math.cos(px*1.77+pz*.58)+.12*Math.sin(pz*.93);
    const c=waterA.clone().lerp(waterB,.43+.21*smooth(.43,.99,r)+glint);
    v.push(px,level+.009*Math.sin(px*2.71+pz*1.83),pz);uv.push(i/n,j/m);col.push(c.r,c.g,c.b);
    if(i<n&&j<m){const a=j*(n+1)+i,b=a+n+1;id.push(a,b,a+1,a+1,b,b+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(id);geo.computeVertexNormals();
  // The continuous carved basin hides the mesh's rectangular rim below ground.
  const water=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.21,emissive:0x285352,emissiveIntensity:.21}));
  water.name='Slate tarn: water under the banks';zone.add(water);

  const box=new T.BoxGeometry(1,1,1),archStone=new T.MeshStandardMaterial({map:grain,roughness:.85}),pieces=[],coal=[];
  const p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),M=new T.Matrix4();
  const add=(array,x,y,z,w,h,d,color,roll=0,yaw=0)=>{
    M.compose(p.set(x,y,z),q.setFromEuler(e.set(0,yaw,roll)),s.set(w,h,d));
    array.push([M.clone(),new T.Color(color)]);
  };
  const A=SLATE_ARCH,Y=height(A.x,A.z),P=[0x505954,0x646d62,0x71776c,0x55615d,0x7c7d69];
  // Staggered ashlar piers and successive stone rings read like weathered
  // aqueduct masonry. Only the upper arch enters the centerline.
  for(const side of [-1,1]){
    const cx=A.x+side*3.10;
    for(let row=0;row<9;row++)for(const [offset,w] of (row%2?[[0,1.43]]:[[-.38,.66],[.36,.69]])){
      const f=row/8,px=cx+offset+(1-f)*side*.14;
      add(pieces,px,Y-.20+row*.42,A.z+.035*Math.sin(row*4.8+side),w+.25*(1-f),.403,1.21+.33*(1-f),P[(row*3+(side+1)+Math.round(offset*3)+6)%5],.016*Math.cos(row*2.4),.021*Math.sin(row+side));
    }
    for(let i=0;i<5;i++){
      const px=A.x+side*(4.01+i*.59),pz=A.z+.22+.45*Math.sin(i*.5);
      const py=height(px,pz),r=.32+.27*Math.cos(i*.7);
      add(pieces,px,py+Math.max(.12,r*.48),pz,.57+r*.38,.45+r*.52,.80,P[i%5],side*.12*Math.sin(i*.61),.10);
    }
    const px=A.x+side*3.07;
    add(pieces,px,Y+1.98,A.z-.69,.37,.59,.22,0x292c29,side*.09);
    add(coal,px,Y+2.00,A.z-.83,.132,.34,.08,0xffc175,side*.09);
  }
  for(let i=0;i<15;i++){
    const a=(i+.5)/15*Math.PI,rad=2.68,y=Y+3.10+Math.sin(a)*rad,px=A.x+Math.cos(a)*rad;
    add(pieces,px,y,A.z,.79,.55+(i===7?.1:0),1.18,P[(i*3)%5],a,.017*Math.sin(i*3.9));
    if(i!==2&&i!==12)add(pieces,A.x+Math.cos(a)*3.10,Y+3.10+Math.sin(a)*3.10,A.z+.02,.25,.56,1.04,P[(i+3)%5],a);
  }
  const mesh=(name,mat,items)=>{
    const o=new T.InstancedMesh(box,mat,items.length);o.name=name;o.receiveShadow=true;
    for(let i=0;i<items.length;i++){o.setMatrixAt(i,items[i][0]);o.setColorAt(i,items[i][1]);}
    zone.add(o);
  };
  mesh('Slate tarn: aqueduct masonry',archStone,pieces);
  mesh('Slate tarn: distant amber niches',new T.MeshStandardMaterial({color:0xffffff,emissive:0xff9d57,emissiveIntensity:.83}),coal);
}
