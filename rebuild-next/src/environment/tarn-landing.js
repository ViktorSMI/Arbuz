import {TARN_SHELTER_SOLIDS,tarnLandingDistance} from './tarn-landing-layout.js';

export function createTarnLanding(T,group,{height,grain}){
  const box=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(.5,.5,1,5),round=new T.IcosahedronGeometry(.5,0);
  const timber=new T.MeshStandardMaterial({map:grain,roughness:.93}),slate=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.016,roughness:.93});
  const cord=new T.MeshStandardMaterial({color:0xffffff,roughness:.95}),plant=new T.MeshStandardMaterial({map:grain,roughness:.95,side:T.DoubleSide});
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),euler=new T.Euler(),m=new T.Matrix4();
  const v=new T.Vector3(),end=new T.Vector3(),direction=new T.Vector3(),up=new T.Vector3(0,1,0),col=new T.Color();
  const B=new Map();
  let seed=0x6c616e64;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  function keep(name,g,mat,matrix,color){
    if(!B.has(name))B.set(name,{g,mat,items:[]});
    B.get(name).items.push([matrix.clone(),new T.Color(color)]);
  }
  function part(name,g,mat,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    m.compose(p.set(x,y,z),q.setFromEuler(euler.set(rx,ry,rz,'YXZ')),s.set(w,h,d));keep(name,g,mat,m,tint);
  }
  function line(name,mat,A,F,w,color){
    v.fromArray(A);end.fromArray(F);direction.subVectors(end,v);const len=direction.length();
    m.compose(v.addScaledVector(direction,.5),q.setFromUnitVectors(up,direction.multiplyScalar(1/len)),s.set(w,len,w));
    keep(name,rod,mat,m,color);
  }
  const WOOD='Tarn shelter: split weathered timbers',STONE='Tarn shelter: buried pad stones';
  const wood=[0x655844,0x7a6950,0x54483c,0x887459,0x62584b,0x78664d,0x706151];
  const roof=[0x64584b,0x756650,0x696053,0x7d6c56,0x56574e,0x5d6054,0x766a57];
  const cx=-24.33,base=height(cx,224.70)+.026;
  const roofTop=z=>base+3.031+.216*(z-224.12);
  for(const F of TARN_SHELTER_SOLIDS.slice(1)){
    const foot=height(F.x,F.z);
    part(STONE,round,slate,0x6b6f65,F.x,foot+.034,F.z,.318,.224,.333,0,.05,0);
    const top=roofTop(F.z)-.09;
    part(WOOD,box,timber,F.x<cx?0x665745:0x7b6b51,F.x,(top+foot-.15)*.5,F.z,.157,top-foot+.15,.172,0,.035,0);
    part(WOOD,box,timber,0x4b473b,F.x,foot+.149,F.z,.202,.147,.211,0,-.08,0);
  }
  // Fixed back windbreak and the work ledge sit inside the same solid.
  const north=TARN_SHELTER_SOLIDS[0];
  for(let i=0;i<21;i++){
    const x=cx+(i-10)*.177,z=north.z+.029*Math.sin(i*3.6),floor=height(x,z)-.10;
    const top=roofTop(z)-.025-.09*(i%7===0);
    part(WOOD,box,timber,wood[(i*5+2)%wood.length],x,(top+floor)*.5,z,.172+.011*rnd(),top-floor,.109,
      .02*Math.sin(i*4.6),0,.012*Math.sin(i*2.8));
  }
  for(const x of [-25.96,-22.70]){
    const py=height(x,north.z)-.13,top=roofTop(north.z)-.04;
    part(WOOD,box,timber,0x5b503f,x,(py+top)*.5,north.z,.194,top-py,.192);
    part(STONE,round,slate,0x5c625c,x,py+.13,north.z,.298,.242,.322,0,.10);
  }
  for(const yy of [.49,1.35,2.06]){
    part(WOOD,box,timber,0x605643,cx,base+yy,225.348,3.65,.113,.128,0,0,.008*Math.sin(yy*7));
  }
  part(WOOD,box,timber,0x928269,cx+.45,base+.85,225.205,1.85,.105,.275,0,.03,-.014);
  for(const side of [-1,1])part(WOOD,box,timber,0x61553f,cx+.45+side*.71,base+.53,225.263,.102,.67,.149,0,.01,.16*side);
  // The cantilevered eave leaves the path to the water and the opening
  // between posts clear. Irregular alder shakes make one quiet horizontal
  // roof silhouette against the lake instead of a floating rectangular sign.
  const pitch=-Math.atan(.216);
  for(const z of [223.02,223.99,225.46]){
    part(WOOD,box,timber,0x564b3f,cx,roofTop(z)-.137,z,3.95,.135,.165,pitch,0,.008);
  }
  for(const a of [-1.81,-1.26,-.70,-.17,.34,.88,1.42,1.83]){
    part(WOOD,box,timber,0x635442,cx+a,roofTop(224.33)-.084,224.33,.083,.125,2.87,pitch,.017*Math.sin(a*3),0);
  }
  for(let row=0;row<7;row++){
    const z=222.98+row*.410;
    const n=12+(row%2),w=4.22/n;
    for(let i=0;i<n;i++){
      const x=cx-2.11+(i+.5)*w+.013*Math.sin(i*3.1+row);
      part('Tarn shelter: overlapping shake roof',box,slate,roof[(i*3+row*5+Math.floor(rnd()*3))%roof.length],
        x,roofTop(z)+.006*Math.sin(i*2.6+row),z,w*(.983+.045*rnd()),.054+.019*rnd(),.53+.08*rnd(),
        pitch+.026*Math.sin(i*4.8),.025*Math.sin(row*2.4+i*.8),.023*Math.cos(i*3.3));
    }
  }
  for(const side of [-1,1]){
    const x=cx+side*1.63;
    line('Tarn shelter: peg braces',timber,[x,roofTop(224.18)-.39,224.18],[x,roofTop(224.88)-.12,224.88],.105,0x655540);
    line('Tarn shelter: peg braces',timber,[x,roofTop(225.40)-.51,225.4],
      [x-side*.59,roofTop(225.4)-.12,225.40],.111,0x73624b);
  }
  const zNet=225.257;
  const dye=[0x9b8260,0x7f6d55,0x94846d,0xa78f6a];
  const knot=(i,j)=>{
    const u=i/12,v=j/8;
    return [cx-1.65+2.04*u+.063*Math.sin(j*.64+u*3.14),
      base+2.03-v*(.89+.17*Math.sin(Math.PI*u))-.12*Math.sin(Math.PI*u)+.028*Math.sin(u*17+j*.36),
      zNet-.12*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)];
  };
  // The slack diamond net and evenly worn cork floats face the water; the
  // lower lines sag and taper away rather than forming a grille.
  for(let j=0;j<8;j++)for(let i=0;i<12;i++){
    if(i>8&&j>5&&rnd()<.41)continue;
    line('Tarn shelter: slack mended net',cord,knot(i,j),knot(i+1,j+1),.013,dye[(i+j)%dye.length]);
    line('Tarn shelter: slack mended net',cord,knot(i+1,j),knot(i,j+1),.012,dye[(i+2*j)%dye.length]);
  }
  for(let i=0;i<12;i++){
    const [x,y,z]=knot(i,0);
    part('Tarn shelter: old cork floats',round,timber,[0x956848,0xb07d52,0x876647][i%3],x,y,z,.093,.074,.075,.09,0,.6*Math.sin(i));
  }

  // Upturned broken hull ribs beyond the end of the landing, not a platform
  // hidden under the water or a new impassable wall.
  const xh=-26.82,zh=223.61,a=.81,C=Math.cos(a),S=Math.sin(a);
  for(let j=0;j<9;j++){
    const t=(j-4)/4,edge=.52*(1-t*t*.86),dz=t*.83;
    for(let k=0;k<2;k++){
      const f=k?1:-1,x=xh+C*edge*f+S*dz,z=zh-S*edge*f+C*dz;
      part('Tarn shelter: broken boat ribs',box,timber,wood[(j+2*k)%wood.length],x,height(x,z)+.053,z,.38*(1-.6*t*t),.095,.063,0,a+f*.15,-f*.21);
    }
    const x=xh+S*dz,z=zh+C*dz;
    if(j<7)part('Tarn shelter: broken boat ribs',box,timber,0x605547,x,height(x,z)+.075,z,.08,.106,.239,0,a,0);
  }

  const pavers=[],suv=[],scol=[],tri=[];
  function dryingStone(x,z,r,d,k){
    const start=pavers.length/3,N=6+(k%3===0?1:0),top=.014+.027*rnd();
    col.setHex([0x7e7e6c,0x686d65,0x938873,0x867964,0x596561][k%5]);
    for(let i=0;i<N;i++){
      const a=(i+rnd()*.15)/N*6.283,px=x+Math.cos(a)*r*(.78+.17*rnd()),pz=z+Math.sin(a)*d*(.79+.18*rnd());
      pavers.push(px,height(px,pz)+top*.53,pz);suv.push(px*.92,pz*.92);scol.push(col.r,col.g,col.b);
    }
    pavers.push(x,height(x,z)+top,z);suv.push(x*.92,z*.92);scol.push(col.r*1.04,col.g*1.03,col.b*1.02);
    for(let i=0;i<N;i++)tri.push(start+N,start+(i+1)%N,start+i);
  }
  for(const [x,z,rx,rz,n,R] of [[-12.1,218.63,.88,.59,19,.17],[-17.31,220.45,1.26,.88,21,.18],[-21.20,222.47,1.24,.81,26,.17],[-24.95,222.89,1.35,.64,33,.20],[-24.36,223.89,1.30,.57,34,.19]]){
    for(let i=0;i<n;i++){
      const a=rnd()*6.283,r=Math.sqrt(rnd()),px=x+Math.cos(a)*r*rx,pz=z+Math.sin(a)*r*rz;
      if(height(px,pz)<2.27)continue;
      const w=(.58+.73*rnd())*R;dryingStone(px,pz,w,w*(.63+.7*rnd()),i);
    }
  }
  const setts=new T.BufferGeometry();
  setts.setAttribute('position',new T.Float32BufferAttribute(pavers,3));setts.setAttribute('uv',new T.Float32BufferAttribute(suv,2));
  setts.setAttribute('color',new T.Float32BufferAttribute(scol,3));setts.setIndex(tri);setts.computeVertexNormals();
  const path=new T.Mesh(setts,new T.MeshStandardMaterial({map:grain,roughness:.93,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  path.name='Tarn shelter: pebbled haul strip';path.receiveShadow=true;group.add(path);
  // A sparse discontinuous band, with actual spacing across the dry entry.
  const G=new T.BufferGeometry(),vertices=[],uv=[],I=[];
  for(let j=0;j<5;j++){
    const a=j*2.39,x=Math.cos(a),z=Math.sin(a),w=.065+.027*Math.sin(j*4.2)**2,at=vertices.length/3;
    vertices.push(0,0,0,x*.24-z*w,.62,z*.24+x*w,x*.39+z*w,.58,z*.39-x*w,x*.57,1-.071*j,z*.57);
    uv.push(.5,0,0,.62,1,.58,.5,1);I.push(at,at+1,at+2,at+1,at+3,at+2);
  }
  G.setAttribute('position',new T.Float32BufferAttribute(vertices,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(I);G.computeVertexNormals();
  for(const [x,z,rx,rz,n] of [[-22.58,221.39,.87,.55,37],[-26.49,222.40,.39,.79,32],[-19.87,221.75,.98,.54,29],[-20.76,224.62,.62,.42,21]]){
    for(let i=0;i<n;i++){
      const a=rnd()*6.283,r=Math.sqrt(rnd()),px=x+Math.cos(a)*r*rx,pz=z+Math.sin(a)*r*rz;
      if(tarnLandingDistance(px,pz)<.95||height(px,pz)<2.10)continue;
      const w=.19+.28*rnd(),h=.31+.49*rnd();
      part('Tarn shelter: reeds on the margin',G,plant,[0x81804e,0x6e784d,0x687447,0x988757][i%4],px,height(px,pz)-.034,pz,w,h,w,0,rnd()*6.283);
    }
  }
  for(const [name,{g,mat,items}] of B){
    const o=new T.InstancedMesh(g,mat,items.length);o.name=name;o.receiveShadow=true;
    items.forEach(([M,C],i)=>{o.setMatrixAt(i,M);o.setColorAt(i,C);});group.add(o);
  }
  return path.material;
}
