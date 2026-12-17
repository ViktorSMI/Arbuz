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
  // The outcrop is one connected bed on the sheltered shoulder, with
  // split plates parallel to its dip and disconnected low west offcuts.
  // Bottom rings follow the true ground, so packets cannot float.
  const outPosition=[],outUV=[],outColor=[],bandColor=new T.Color();
  const fissure=[
    [-.50,-.22],[-.33,-.47],[.175,-.53],[.46,-.23],
    [.52,.287],[.21,.51],[-.35,.43],[-.54,.11],
  ];
  function packet(x,z,w,d,az,h,key,base,shade){
    const C=Math.cos(az),S=Math.sin(az),land=height(x,z),points=[];
    const N=fissure.length;
    for(let ring=0;ring<4;ring++){
      const k=[1,.96,.88,.74][ring],up=[-.25,.035,.70,1][ring],shift=[-.006,0,.065,.14][ring];
      for(let i=0;i<N;i++){
        const [u,v]=fissure[i],j=1+.12*Math.sin(i*4.473+key*2.31+ring*.5);
        const a=(u*k*j+shift)*w,b=(v*k*j+shift*.30)*d;
        const X=x+C*a+S*b,Z=z-S*a+C*b,H=height(X,Z);
        const hBed=land+base+h*up+.17*a-.089*b+.062*Math.sin(i*3.23+key);
        // Carry fracture faces below both mesh LODs, without making the
        // upper beds track/smear every small terrain undulation.
        const y=ring===0?Math.min(hBed,H-.21):ring===1?Math.max(hBed,H-.07):hBed;
        points.push([X,y,Z]);
      }
    }
    function face(indices,tint,brightness){
      bandColor.setHex(tint).multiplyScalar(brightness);
      for(const i of indices){
        const [X,y,Z]=points[i];outPosition.push(X,y,Z);
        outUV.push(.72*X+.21*y,.70*Z+.58*y);
        outColor.push(bandColor.r,bandColor.g,bandColor.b);
      }
    }
    const t=[0x575d57,0x787e76,shade],edge=[.66,.88,1];
    for(let ring=0;ring<3;ring++)for(let i=0;i<N;i++){
      const j=(i+1)%N,a=ring*N+i,b=ring*N+j,c=(ring+1)*N+i,d=(ring+1)*N+j;
      const fleck=edge[ring]*(.86+.14*Math.sin(i*2.725+key*.63));
      face([a,c,b],t[ring],fleck);
      face([b,c,d],t[ring],fleck*.98);
    }
    for(let i=1;i<N-1;i++)face([3*N,3*N+i+1,3*N+i],shade,1.03+.09*Math.sin(i*2.6+key));
  }
  // One exposed bed, traced in section from buried road-side toe up
  // through its fractured bedding planes into the living shoulder.
  // At each station the planes taper, flare, or lose a piece, rather than
  // laying separate equally spaced objects over the terrain.
  const section=[
    [0,-.22],[.08,.032],[.25,.17],[.35,.162],[.34,.235],
    [.48,.40],[.57,.373],[.58,.447],[.67,.56],[.75,.549],
    [.73,.624],[1.01,.78],[1.38,.885],[1.65,.846],[1.92,.756],
    [2.22,.584],[2.48,.398],[2.69,.079],[2.81,-.26],
  ];
  const bands=[0x737b75,0x818982,0x878b81,0x69716b,0x8f9589,
    0x9ca194,0x6f776d,0xa4a69a,0x8d988c,0x777e74,0x9a9d8e,
    0xa9ad9f,0x9ba193,0x949c8d,0x959b8d,0x9a9b8e,0x858d81,0x788074];
  const jitter=(i,j)=>Math.sin(1.776+i*13.317+j*8.792)*.57+Math.sin(4.72+i*8.37-j*3.91)*.43;
  const edge=[];
  const stations=38;
  for(let i=0;i<=stations;i++){
    const t=i/stations,bz=402.75+7.78*t+.063*jitter(i,1);
    const pin=Math.sin(Math.PI*t)**.57;
    const bite=.13*Math.exp(-(((t-.37)/.09)**2))+.11*Math.exp(-(((t-.74)/.072)**2));
    const rim=6.35+.55*t+.23*Math.sin(t*11.7)+.10*jitter(i,2)+bite;
    const thickness=(.34+.60*pin)*(1-.18*Math.sin(t*15.5)-bite);
    const length=(.44+.73*pin)*(.94+.12*Math.sin(t*7.13));
    const db=height(rim,bz);
    for(let j=0;j<section.length;j++){
      const [u,v]=section[j],crest=1-smooth(1.65,2.8,u),bury=j===0||j===section.length-1;
      const X=rim+u*length+.13*pin*jitter(i,j+5)*crest;
      const Z=bz+.16*u+.048*pin*jitter(i+8,j);
      const dr=height(X,Z),cv=dr+(db-dr)*(.25+.13*crest);
      const Y=bury?Math.min(cv+v,dr-.16):cv+v*thickness+.052*jitter(i,j+9)*pin;
      edge.push([X,Y,Z]);
    }
  }
  const N=section.length;
  function plane(points,band,shade){
    bandColor.setHex(band);
    points.forEach(([X,Y,Z],i)=>{
      const mineral=shade+.045*Math.sin(7.1*X+9.9*Y-2.39*Z)+.032*Math.cos(12.83*Z-5.12*X);
      outPosition.push(X,Y,Z);outUV.push(.87*X+.49*Y,.89*Z-.23*Y);
      outColor.push(bandColor.r*mineral,bandColor.g*mineral,bandColor.b*mineral);
    });
  }
  for(let i=0;i<stations;i++)for(let j=0;j<N-1;j++){
    const a=edge[i*N+j],b=edge[(i+1)*N+j],c=edge[i*N+j+1],d=edge[(i+1)*N+j+1];
    const shade=.96+.102*jitter(i>>1,j),v=bands[j];
    if((i+j)%2){plane([a,b,c],v,shade);plane([b,d,c],v,shade*.978);}
    else {plane([a,b,d],v,shade);plane([a,d,c],v,shade*.980);}
  }
  // The west shoulder only has fallen chips, lower and with distinctly
  // different footprints. Avoid a second parallel row.
  for(const a of [
    [-.43,405.32,1.28,1.87,-.21,.25,8,.035,0x9b9d91],
    [-.74,406.17,.89,1.35,-.43,.212,9,.021,0xa4a695],
    [.23,408.11,.69,.97,-.55,.140,10,.001,0x969b92],
    [-.31,409.73,.45,.73,.59,.146,11,.015,0x8e9387],
    [6.10,404.68,.60,1.23,-.09,.13,12,.029,0x999d91],
    [6.28,407.31,.71,.96,-.43,.153,13,.02,0xa2a296],
  ])packet(...a);
  const strata=new T.BufferGeometry();
  strata.setAttribute('position',new T.Float32BufferAttribute(outPosition,3));
  strata.setAttribute('uv',new T.Float32BufferAttribute(outUV,2));
  strata.setAttribute('color',new T.Float32BufferAttribute(outColor,3));strata.computeVertexNormals();
  const outcrop=new T.Mesh(strata,new T.MeshStandardMaterial({
    map:grain,bumpMap:grain,bumpScale:.059,roughness:.98,vertexColors:true,
  }));
  outcrop.name='Wind saddle: broken dip of layered stone';outcrop.receiveShadow=true;group.add(outcrop);

  // Preserve the already reviewed sedge distribution; the once shared
  // stream is now independent from the authored stone sections above.
  seed=-254884745;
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
