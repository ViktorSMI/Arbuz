// The old basin floor and overlook are deliberately never regraded.
// The road goes around the surviving overlook coping before heading north.
const freezePoints=points=>Object.freeze(points.map(Object.freeze));
export const WIND_SADDLE_LOOKOUT=Object.freeze({x:3.1,z:411});
export const WIND_SADDLE_TRAIL=freezePoints([
  [8.6,357.8],[9.65,356.05],[12.8,355.3],[14.5,356.65],[15.2,361.65],
  [13.8,367],[11.8,374.4],[8.4,381.3],[4.5,389.2],[2.2,398],[3.2,405],[3.1,411],
]);
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const legs=WIND_SADDLE_TRAIL.slice(1).map(([bx,bz],i)=>{
  const [ax,az]=WIND_SADDLE_TRAIL[i],dx=bx-ax,dz=bz-az;
  return [ax,az,dx,dz,1/(dx*dx+dz*dz)];
});
function road(x,z){
  let near=Infinity;
  for(const [a,b,dx,dz,inv] of legs){
    const u=x-a,v=z-b,t=Math.max(0,Math.min(1,(u*dx+v*dz)*inv));
    near=Math.min(near,(u-t*dx)**2+(v-t*dz)**2);
  }
  return Math.sqrt(near);
}
function axis(z){
  // Monotone in station, and C1 at each centerline waypoint. Only used
  // for the broad shoulders, never to grade the narrow lane itself.
  for(let i=5;i<WIND_SADDLE_TRAIL.length-1;i++){
    const [ax,az]=WIND_SADDLE_TRAIL[i],[bx,bz]=WIND_SADDLE_TRAIL[i+1];
    if(z<=bz)return ax+(bx-ax)*smooth(az,bz,z);
  }
  return WIND_SADDLE_LOOKOUT.x;
}
export function windSaddleCover(x,z){
  if(x<-2||x>19.4||z<353.4||z>415.7)return 0;
  // Do not repaint the terrace itself. Wear becomes legible after its exit.
  const start=smooth(.42,2.6,Math.hypot(x-8.6,z-357.8));
  const finish=1-smooth(411,415.1,z);
  return (1-smooth(.81,2.65,road(x,z)))*start*finish;
}
export function gradeWindSaddle(x,z,old){
  if(z<=367||x<-45||x>49)return old;
  const center=axis(z),side=x-center;
  const lane=8.60+.49*smooth(367,376,z)+2.92*smooth(375,398,z)+.70*smooth(396,409,z)
    -.31*smooth(410,419,z);
  const bankOn=smooth(369,385,z),slope=1-smooth(24,45,Math.abs(side));
  const fadeWidth=smooth(-45,-37,x)*(1-smooth(41,49,x));
  const rubble=.79*Math.sin(x*.153+z*.11)+.37*Math.cos(x*.31-z*.18);
  // Asymmetric weathered shoulders: taller windward swell across the
  // east, broken low west ledge, and a genuine saddle opening between them.
  const east=(3.15+1.65*smooth(391,408,z)+.42*Math.cos(z*.35))*Math.exp(-(((side-13.0)/5.0)**2));
  const west=(1.85+.84*Math.sin(z*.133+x*.23))*Math.exp(-(((side+11.8)/5.6)**2));
  const edge=old+(lane+rubble+east+west-old)*bankOn*.85*slope*fadeWidth;
  const laneMask=(1-smooth(1.24,7.2,road(x,z)))*smooth(367,374.7,z)
    *(1-smooth(413,419,z));
  return edge+(lane-edge)*laneMask;
}

export function createWindSaddle(T,group,{height,grain}){
  const rock=new T.DodecahedronGeometry(.53,0);
  const stone=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.027,roughness:.97});
  const leafMat=new T.MeshStandardMaterial({map:grain,roughness:.98,side:T.DoubleSide,vertexColors:true});
  const p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3(),m=new T.Matrix4();
  const leaf=new T.BufferGeometry(),a=[],uv=[],c=[],ix=[];
  const slate=[0x9a9c95,0xa8a694,0x878e8a,0x92948a,0xb0a992,0x777d78];
  const bunches=new Map();
  let seed=0x53414444;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  function add(name,g,mat,x,z,dy,w,h,d,color,rot,lean=0,tilt=0){
    if(!bunches.has(name))bunches.set(name,{g,mat,parts:[]});
    m.compose(p.set(x,height(x,z)+dy,z),q.setFromEuler(e.set(tilt,rot,lean,'YXZ')),s.set(w,h,d));
    bunches.get(name).parts.push([m.clone(),new T.Color(color)]);
  }
  for(const [x,z,rx,rz,n] of [[16.0,374.1,.6,1.5,21],[6.2,383.1,.6,2.1,19],
    [9.1,386.0,1.35,2.1,14],[.9,394.4,1.45,2.65,21],[6.0,400.8,1.2,2.5,22],
    [-.9,408.9,1.8,1.7,23],[7.1,412.1,1.55,2.2,24]]){
    for(let i=0;i<n;i++){
      const u=rand()*6.283185307,v=Math.sqrt(rand()),X=x+Math.cos(u)*v*rx,Z=z+Math.sin(u)*v*rz;
      if(road(X,Z)<1.49)continue;
      const w=.095+.29*rand();
      add('Wind saddle: ice-cleaved surface slate',rock,stone,X,Z,-.019,w,.08+.11*rand(),w*(.63+.53*rand()),
        slate[i%slate.length],u,.19*Math.sin(i*2.56),.14*Math.cos(u));
    }
  }
  // Two low and intentionally asymmetric seams mark the real pass.
  // The old track stays open: no lintel, fence, or fake closing gate.
  for(const [cx,cz,dx,dz,n,high] of [[-1.24,405.6,.224,.55,9,.61],[6.75,403.8,.10,.61,11,.97]]){
    for(let i=0;i<n;i++){
      const x=cx+dx*i+.15*Math.sin(i*2.28),z=cz+dz*i+.19*Math.cos(i*1.17),r=i/(n-1);
      const w=(.75+.55*rand())*(.88+.14*Math.sin(i*.91)),h=(.48+.37*Math.sin(r*Math.PI))*high;
      if(road(x,z)<1.52+w*.65)continue;
      add('Wind saddle: broken dip of layered stone',rock,stone,x,z,h*.10,w,h,.58+.31*rand(),
        slate[(i+3)%slate.length],.66+.20*Math.sin(i*1.45),-.21+.08*Math.sin(i),.14);
      if(i%3!==2){
        add('Wind saddle: broken dip of layered stone',rock,stone,x-.11,z+.099,h*.34,w*.54,h*.52,.43,
          slate[(i+4)%slate.length],.61,-.25,.09);
      }
    }
  }
  for(let i=0;i<7;i++){
    const theta=i*2.399963,dx=Math.cos(theta),dz=Math.sin(theta),j=a.length/3;
    const H=.46+.39*Math.sin(i*1.21)**2,W=.027+.027*Math.cos(i*2.03)**2;
    a.push(0,0,0,dx*.30-dz*W,H*.59,dz*.30+dx*W,dx*.32+dz*W,H*.64,dz*.32-dx*W,dx*.53,H,dz*.53);
    uv.push(0,0,0,.6,1,.6,1,1);ix.push(j,j+1,j+2,j+1,j+3,j+2);
    for(const v of [.57,.81,.83,1])c.push(v,v*.95,v*.85);
  }
  leaf.setAttribute('position',new T.Float32BufferAttribute(a,3));
  leaf.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  leaf.setAttribute('color',new T.Float32BufferAttribute(c,3));leaf.setIndex(ix);leaf.computeVertexNormals();
  for(const [x,z,rx,rz,n] of [[9.5,374.3,1.2,2.2,30],[6.5,384.4,.9,2.1,29],[.1,393.4,1.4,2.8,32],[6.4,395.9,2.1,2.8,30],
    [7.4,404.7,.9,3.2,38],[-1.2,407.7,1.4,2.3,37],[6.5,411.6,1.3,1.9,27]]){
    for(let i=0;i<n;i++){
      const theta=rand()*6.283185307,r=Math.sqrt(rand()),X=x+Math.cos(theta)*r*rx,Z=z+Math.sin(theta)*r*rz;
      if(road(X,Z)<1.38)continue;
      const w=.29+.45*rand(),h=.24+.48*rand();
      add('Wind saddle: low leeward sedge',leaf,leafMat,X,Z,-.028,w,h,w,
        [0x777d5e,0x7e8263,0x88866a,0x827d5b,0x77795c][i%5],theta,.13*Math.sin(i*2.08));
    }
  }
  for(const [name,{g,mat,parts}] of bunches){
    const mesh=new T.InstancedMesh(g,mat,parts.length);mesh.name=name;mesh.receiveShadow=true;
    parts.forEach(([a,b],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,b);});group.add(mesh);
  }
}
