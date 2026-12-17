// Weathered meridian arch on the far side of the dry crest. The broken
// stone circle frames sky; the playable loop runs south of its footings.
export const RIDGE_LOOKOUT=Object.freeze({x:2.30,z:306.0});
export function createRidgeLookout(T,group,{height,grain}){
  const {x,z}=RIDGE_LOOKOUT,y=height(x,z);
  const ash=new T.MeshStandardMaterial({map:grain,roughness:.95,emissive:0x2a261f,emissiveIntensity:.16});
  const pale=new T.MeshStandardMaterial({map:grain,roughness:.89,emissive:0x313025,emissiveIntensity:.23});
  const rock=new T.IcosahedronGeometry(1,1);
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),m=new T.Matrix4(),e=new T.Euler(),batches=new Map();
  const face=[[-.49,-.40],[.28,-.48],[.47,-.31],[.46,.25],[.32,.49],[-.31,.41],[-.49,.20]];
  const shape=new T.Shape();face.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();
  const chip=new T.ExtrudeGeometry(shape,{depth:.84,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:1,steps:1,curveSegments:1});
  chip.translate(0,0,-.42);
  function prop(name,g,mat,a,b,c,w,h,d,tint,roll=0,yaw=0,pitch=0){
    if(!batches.has(name))batches.set(name,{g,mat,arr:[]});
    m.compose(p.set(a,b,c),q.setFromEuler(e.set(pitch,yaw,roll)),s.set(w,h,d));
    batches.get(name).arr.push([m.clone(),new T.Color(tint)]);
  }
  const TINT=[0xb4a993,0xc9bdab,0x9e9f90,0xa9ab9e,0xd2c3ac];
  const A=.12,ca=Math.cos(A),sa=Math.sin(A);
  const pt=(u,v)=>[x+ca*u+sa*v,z-sa*u+ca*v];
  for(const side of [-1,1]){
    const [a,b]=pt(side*1.55,0);
    const ground=height(a,b);
    for(const [i,h,w,dy,d] of [[0,.55,1.08,.05,1.25],[1,.49,.91,.46,1.0],[2,.49,.73,.88,.91],[3,.48,.70,1.31,.84],[4,.44,.67,1.71,.82]]){
      prop('Ridge: weathered buttress',chip,ash,a+side*.016*Math.sin(i*2.1),ground+dy,b,w,h,d,TINT[(i*3+(side+1))%5],side*.028*Math.sin(i*2.19),A,.033*Math.cos(i));
    }
    const [ax,bz]=pt(side*2.54,.34),hy=height(ax,bz);
    prop('Ridge: waystone debris',rock,ash,ax,hy+.08,bz,1.07,.72,.94,0x828d76,side*.29,side*.7,.13);
  }
  // Narrow blocks follow the circle but leave a lost section on its high
  // east edge. Rotated bevels catch the cool sky rather than a second lamp.
  const ringR=1.63,ringCY=y+2.42;
  const list=[-.97,-.66,-.35,-.04,.27,.58,.89,1.90,2.20,2.51,2.82,3.13,3.44,3.75,4.06];
  for(let i=0;i<list.length;i++){
    const t=list[i],u=Math.cos(t)*(ringR+.022*Math.sin(i*3.41)),[ax,bz]=pt(u,.024*Math.cos(i*3.23));
    prop('Ridge: broken meridian ring',chip,pale,ax,ringCY+Math.sin(t)*ringR,bz,.60,.45+.04*Math.sin(i*1.9),.73,TINT[(i*2+1)%5],t+Math.PI/2,A,.021*Math.cos(i*2.2));
  }
  for(let i=0;i<19;i++){
    const a=i*2.39,r=1.9+i*.17,xp=x+Math.sin(a)*r,zp=307.0+.63*Math.cos(a)*r;
    if(zp<304.6)continue;
    const h=.18+.19*Math.sin(i*2.8)**2,yp=height(xp,zp);
    prop('Ridge: waystone debris',rock,ash,xp,yp+h*.11,zp,h*1.55,h,h*1.4,TINT[i%5],.28*Math.cos(i*1.27),a,.24*Math.sin(i*2.31));
  }
  for(const [name,{g,mat,arr}] of batches){
    const o=new T.InstancedMesh(g,mat,arr.length);o.name=name;o.receiveShadow=true;
    arr.forEach(([M,C],i)=>{o.setMatrixAt(i,M);o.setColorAt(i,C);});group.add(o);
  }
}
