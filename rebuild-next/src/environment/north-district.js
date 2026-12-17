/* North district: the first bounded stretch, not the eventual 50-km map.
   One deterministic height field supplies the rendered ground, road strips,
   prop bases and player/camera height via the exported world terrainHeight. */
export const DISTRICT_BOUNDS=Object.freeze({minX:-54,maxX:54,minZ:35.85,maxZ:124});
export const DISTRICT_LANDMARKS=Object.freeze({
  junction:Object.freeze({x:0,z:60}),village:Object.freeze({x:-24,z:86}),pass:Object.freeze({x:25,z:90})
});
export const ORCHARD_SEAM_Z=54.78125;
const STEP_X=98/115;
const ROUTES=[
  [[0,35],[-.12,42],[.15,49],[0,60]],
  [[0,60],[-4.2,65.2],[-10,70],[-16.8,76.5],[-24,86],[-29.8,93.5],[-32,107]],
  [[0,60],[3.8,65.3],[10,73],[16.5,79.4],[25,90],[31.4,99.2],[42,115]]
];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const n=clamp((x-a)/(b-a));return n*n*(3-2*n);};
function nearest(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));
  const u=a[0]+dx*t,v=a[1]+dz*t;
  return {d:Math.hypot(x-u,z-v),x:u,z:v};
}
function roadNear(x,z){
  let r={d:Infinity,x:0,z:0};
  for(const path of ROUTES)for(let j=1;j<path.length;j++){
    const n=nearest(x,z,path[j-1],path[j]);
    if(n.d<r.d)r=n;
  }
  return r;
}
export const districtRoadDistance=(x,z)=>roadNear(x,z).d;
export const orchardFeederCenter=z=>-.13*Math.sin((z-35)*.55);
const basin=(x,z)=>Math.sin(x*.107+z*.09)*.75+Math.cos(x*.21-z*.16)*.40+Math.sin(z*.156)*.53;
const highSlope=(x,z)=>smooth(1,42,x)*smooth(63,111,z)*20.5;
const profile=(x,z)=>.035*(z-43)+.55*Math.sin(z*.11)*smooth(42,53,z)+highSlope(x,z)*.62;
export function northDistrictHeight(x,z){
  const near=roadNear(x,z),cut=1-smooth(1.4,8.0,near.d);
  const w=smooth(51,80,z);
  const side=smooth(40,67,Math.abs(x));
  const hills=highSlope(x,z)+4.3*side*w*(.65+.35*Math.cos(z*.13-x*.2));
  // Flatten into the uphill track, but let the hillside resume beyond its shoulder.
  return (
    .035*(z-43)+basin(x,z)+hills
  )*(1-cut)+profile(near.x,near.z)*cut;
}
export function createNorthDistrict({THREE:T,scene,height,grain}){
  const root=new T.Group();root.name='First north district';scene.add(root);
  const statics=new T.Group();root.add(statics);
  const geom=new T.BufferGeometry(),positions=[],colors=[],coords=[],indices=[];
  const wide=171,deep=101,left=-49-28*STEP_X,top=ORCHARD_SEAM_Z,dz=.94;
  const c=new T.Color(),soil=new T.Color(0x334336),ridge=new T.Color(0x49575a),pebble=new T.Color(0x666455),sand=new T.Color(0x84735b);
  for(let j=0;j<=deep;j++)for(let i=0;i<=wide;i++){
    const x=left+i*STEP_X,z=top+j*dz, y=height(x,z),d=districtRoadDistance(x,z);
    const w=1-smooth(1.40,2.82,d),e=smooth(1.8,13.3,y),cut=.40+.25*Math.sin(x*.954+z*.632)+.21*Math.sin(z*1.69-x*.82);
    c.copy(soil).lerp(ridge,e*.84).lerp(pebble,cut*.28).lerp(sand,w*.86);
    c.multiplyScalar(.81+.22*cut+(1-smooth(1.1,3.8,d))*.05);
    positions.push(x,y-.015,z);colors.push(c.r,c.g,c.b);coords.push(x*.26,z*.26);
    if(i<wide&&j<deep){const a=j*(wide+1)+i,b=a+wide+1;indices.push(a,b,a+1,a+1,b,b+1);}
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  geom.setIndex(indices);geom.computeVertexNormals();
  const terrain=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.91}));terrain.receiveShadow=true;statics.add(terrain);

  // Road ribbons follow the exact same height function and fade into the
  // coarse terrain color. At the junction faded edges can overlap harmlessly.
  const rp=[],rc=[],ruv=[],ri=[];
  for(let arm=0;arm<ROUTES.length;arm++){
    const route=ROUTES[arm],samples=[];
    for(let j=0;j+1<route.length;j++){
      const a=route[j],b=route[j+1],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.69);
      for(let i=0;i<n;i++){const t=i/n;samples.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    }
    samples.push(route.at(-1));
    const n=samples.length,base=rp.length/3;
    for(let i=0;i<n;i++){
      const [x,z]=samples[i],a=samples[Math.max(0,i-1)],b=samples[Math.min(n-1,i+1)];
      const d=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/d,nz=-(b[0]-a[0])/d;
      const width=arm===0?2.6:2.37;
      for(let k=0;k<7;k++){
        const lateral=(k-3)/3,edge=1-smooth(.51,1,Math.abs(lateral));
        const qx=x+nx*lateral*(width+.14*Math.sin(z*.58+arm*2)),qz=z+nz*lateral*width;
        c.setHex(arm===2?0x82766a:0x8a765f).lerp(pebble,Math.abs(lateral)*.16);
        c.multiplyScalar(.84+.075*Math.sin(qx*.81+qz*1.66)+.07*Math.cos(qx*2.7-qz*1.1));
        rp.push(qx,height(qx,qz)+.008,qz);rc.push(c.r,c.g,c.b,edge*.79);ruv.push(qx*.91,qz*.91);
        if(i<n-1&&k<6){const a=base+i*7+k,b=a+7;ri.push(a,b,a+1,a+1,b,b+1);}
      }
    }
  }
  const roadG=new T.BufferGeometry();roadG.setAttribute('position',new T.Float32BufferAttribute(rp,3));roadG.setAttribute('color',new T.Float32BufferAttribute(rc,4));roadG.setAttribute('uv',new T.Float32BufferAttribute(ruv,2));roadG.setIndex(ri);roadG.computeVertexNormals();
  const road=new T.Mesh(roadG,new T.MeshStandardMaterial({vertexColors:true,map:grain,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1}));road.receiveShadow=true;road.renderOrder=1;statics.add(road);
  const box=new T.BoxGeometry(1,1,1),stem=new T.CylinderGeometry(.60,1,1,7),boulder=new T.IcosahedronGeometry(1,1);
  const sample=(seed)=>{let a=seed;return()=>((a=Math.imul(1664525,a)+1013904223|0)>>>0)/4294967296;};
  const plantRng=sample(0x462100);
  const q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),m=new T.Matrix4();
  const terrainMat=(props)=>new T.MeshStandardMaterial(props);
  const natural=terrainMat({color:0xffffff,map:grain,roughness:.94});
  const roofMat=terrainMat({color:0xffffff,map:grain,roughness:.85});
  const stone=terrainMat({color:0xffffff,map:grain,roughness:.94});
  const warmGlow=terrainMat({color:0xffb368,emissive:0xf99738,emissiveIntensity:.67,roughness:.69});
  const pineGeometry=(()=>{
    const xyz=[],idx=[];
    const n=11,tip=2*n;
    for(let j=0;j<2;j++)for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2,v=1+.13*Math.sin(i*5.74)+.09*Math.cos(i*2.33);
      xyz.push(Math.sin(a)*v*(j?.56:1),j?.50:.06*Math.sin(i*2.7),Math.cos(a)*v*(j?.56:1));
    }
    xyz.push(.08,1.06,-.09);
    for(let i=0;i<n;i++){const u=(i+1)%n,k=i+n,v=u+n;idx.push(i,u,k,k,u,v,k,v,tip);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();return g;
  })();
  const roofG=(()=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-.57,0,-.55,.57,0,-.55,0,.46,-.55,-.57,0,.55,.57,0,.55,0,.46,.55],3));
    g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4]);g.computeVertexNormals();return g;
  })();
  const zones={lodge:new T.Group(),ridge:new T.Group(),forest:new T.Group()};
  for(const z of Object.values(zones))root.add(z);
  const batches=new Map();
  function add(zone,key,g,mat,x,y,z,sx,sy,sz,color=0xffffff,ry=0,rx=0,rz=0){
    let k=zone+':'+key,b=batches.get(k);if(!b){b={zone,key,g,mat,a:[]};batches.set(k,b);}
    q.setFromEuler(new T.Euler(rx,ry,rz));m.compose(p.set(x,y,z),q,s.set(sx,sy,sz));
    b.a.push([m.clone(),new T.Color(color)]);
  }
  function frostPine(zone,x,z,H,index){
    const y=height(x,z),r=.12+H*.027,turn=plantRng()*6.28;
    add(zone,'Pine trunks',stem,natural,x,y+H*.43,z,r,H*.86,r,0x493d33,turn,.035*Math.sin(index));
    for(let i=0;i<4;i++){
      const f=i/4,rad=H*(.298-.172*f)*(1+plantRng()*.16),py=y+H*(.30+.162*i);
      add(zone,'Pine branches',pineGeometry,natural,x+Math.sin(i+index)*.095*H,py,z+Math.sin(i*2.1+index)*.06*H,rad,H*(.34-.083*f),rad, [0x324b42,0x40594c,0x47614f,0x527058][i],turn+i*.81);
    }
  }
  const nearestSettlement=(x,z)=>Math.hypot(x+25,z-87);
  for(let i=0;i<550;i++){
    const x=(plantRng()-.5)*126,z=49+plantRng()*92;
    if(z<50||districtRoadDistance(x,z)<3.6||nearestSettlement(x,z)<12||Math.hypot(x-25,z-90)<10)continue;
    const side=Math.floor(plantRng()*3),g=z<73?'forest':x>2?'ridge':'lodge',H=3.75+4.6*plantRng()+side*.28;
    frostPine(g,x,z,H,i);
    if(i%7===0){
      const h=height(x,z),rad=.24+plantRng()*1.1;
      add(g,'Glacial erratics',boulder,stone,x,h+.28*rad,z,rad,.59*rad,rad,0x4e5d5e,plantRng()*6.28,.1);
    }
  }
  for(const [x,z,H] of [[-.4,67,5.1],[-3.2,72,5.5],[4.7,61,4.4],[-6.5,58,5.6],[7.3,56,7.2],[16.5,71,6.0],[-16.4,69,6.2]])if(districtRoadDistance(x,z)>3)frostPine('forest',x,z,H,x+z);
  function house(x,z,w,d,h,col,turn=0){
    const y=height(x,z), V=(u,v)=>[x+Math.cos(turn)*u+Math.sin(turn)*v,z-Math.sin(turn)*u+Math.cos(turn)*v];
    const [X,Z]=V(0,-d*.5-.024);
    add('lodge','Farmstead footings',box,stone,x,y-.10,z,w*1.05,.58,d*1.03,0x585752,turn);
    add('lodge','Timber lodges',box,natural,x,y+h*.5,z,w,h,d,col,turn);
    add('lodge','Steep slate roofs',roofG,roofMat,x,y+h-.02,z,w,h*.88,d,0x3b4c55,turn);
    const [cx,cz]=V(w*.21,d*.18);
    add('lodge','Slate chimney stacks',box,stone,cx,y+h*1.24,cz,.54,1.45,.63,0x5a5650,turn);
    add('lodge','Timber braces',box,natural,X,y+h*.37,Z,w*.15,h*.75,.08,0x3c332e,turn);
    for(const k of [-1,1]){
      const [xx,zz]=V(k*w*.27,-d*.5-.043);
      add('lodge','Window hollows',box,natural,xx,y+h*.54,zz,w*.19,h*.27,.065,0x352e29,turn);
      add('lodge','Firelit windows',box,warmGlow,xx,y+h*.54,zz,w*.126,h*.195,.091,0xffffff,turn);
    }
    for(const k of [-1,1]){
      const [xx,zz]=V(k*w*.469,-d*.5-.063);
      add('lodge','Timber braces',box,natural,xx,y+h*.50,zz,.136,h,.14,0x3c342b,turn);
    }
  }
  house(-28.7,84.7,4.3,4.6,2.6,0x70624f,.25);
  house(-21.3,92.5,5.6,3.9,2.8,0x7b7162,-.27);
  house(-34.4,92.1,5.9,4.8,2.9,0x625249,.12);
  house(-34.3,100.1,4.5,4.1,2.3,0x6b6250,.62);
  for(let i=0;i<12;i++){
    const x=-22.6-i*.61,z=78.9+i*.30;if(districtRoadDistance(x,z)<2.58)continue;
    const y=height(x,z);
    add('lodge','Mossy garden wall',boulder,stone,x,y+.26,z,.41,.44,.41,0x627254,i);
  }
  // The pass has a different silhouette from the farm: layered grey faults,
  // a standing waystone and a clearly visible gap between the rocky flanks.
  for(const [x,z,w,h,l,face=-1] of [[31.0,90.7,2.78,5.15,2.2,1],[18.5,92.7,2.88,4.35,2.8],[29.1,95.2,2.2,6.4,3.3],[23.5,98.8,3.1,5.6,3.0],[38,103,5.9,10,5.5],[43,119,7.1,15,8.9],[49,109,8.4,17,9.4]]){
    const y=height(x,z);
    add('ridge','Layered pass crags',boulder,stone,x,y+h*.43,z,w,h*.62,l,0x536268,.35,.12,-.33);
    // The first eastern crag's split-off face opens outward; an inward
    // lean here would sit between the standard follow camera and the rider.
    const brokenFaceX=x+face*w*.53;
    add('ridge','Layered pass crags',boulder,stone,brokenFaceX,y+h*.17,z+l*.18,w*.63,h*.36,l*.72,0x47545a,-.63,-.31,.15);
  }
  for(const [x,z,h] of [[12.0,78.4,1.17],[18.3,86.15,1.30],[-2.5,62.0,1.03],[3.07,60.1,1.34]]){
    if(districtRoadDistance(x,z)<2.25)continue;
    add(z<70?'forest':'ridge','Standing waystones',boulder,stone,x,height(x,z)+h*.46,z,.28,h*.65,.31,0x88918b,.41,.08,.19);
  }
  for(const [x,z,w,h,l] of [[-53,137,14,22,15],[-35,148,15,25,13],[-12,155,18,29,14],[12,145,18,27,19],[53,139,15,33,14],[61,124,17,35,20]]){
    add('ridge','Distant mountain profiles',boulder,stone,x,height(x,z)-3+h*.34,z,w,h*.62,l,0x526877,x*.005,.11,-.30);
  }
  for(const b of batches.values()){
    const mesh=new T.InstancedMesh(b.g,b.mat,b.a.length);mesh.name=b.key;mesh.receiveShadow=true;
    for(let i=0;i<b.a.length;i++){mesh.setMatrixAt(i,b.a[i][0]);mesh.setColorAt(i,b.a[i][1]);}
    zones[b.zone].add(mesh);
  }
  // This milestone is a *fixed* district. Rendering batches are toggled at
  // coarse regional thresholds; no streamed kilometer-level world exists yet.
  function update(player){
    if(!player)return;
    const {x,z}=player;
    root.visible=z>=31.3;
    zones.forest.visible=z<=112;
    zones.lodge.visible=z>41&&x<24;
    zones.ridge.visible=z>43&&x>-45;
  }
  return {group:root,update};
}

