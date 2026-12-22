import test from 'node:test';
import {createHash} from 'node:crypto';
import {createArenaWater} from './src/environment/arena-water.js';
import {MARKET_WELL,MARKET_STALLS} from './src/environment/village-market.js';
import {valleyLinkDistance} from './src/environment/valley-link-layout.js';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createWorld,terrainHeight} from './src/world.js';
import {createRoadIndex} from './src/environment/road-index.js';
import {createMeridianScreeShade} from './src/environment/meridian-scree-color.js';
import {createTerrainTiles} from './src/environment/district-terrain-tiles.js';
import {createRidgeMicrotexture} from './src/environment/ridge-ground-material.js';
import {createTerrainContactShadow} from './src/terrain-contact-shadow.js';
import {TARN_LANDING_TRAIL,TARN_LANDING_INTERIOR,TARN_SHELTER_SOLIDS,gradeTarnLanding,tarnLandingCover} from './src/environment/tarn-landing-layout.js';
import {SLATE_TARN} from './src/environment/slate-tarn.js';
import {CHARCOAL_SPUR,CHARCOAL_KILN_WALLS,charcoalCover,gradeCharcoalSpur} from './src/environment/charcoal-kiln-layout.js';
import {VILLAGE_SHORTCUT,VILLAGE_YARDS,VILLAGE_WORKBENCH,gradeShortcut,shortcutDistance,yardCover} from './src/environment/village-yard-layout.js';
import {createRidgeScree} from './src/environment/ridge-scree.js';
import {ORCHARD_SEAM_Z,PASS_EXTENSION,SADDLE_EXTENSION,TARN_EXTENSION,CAIRN_EXTENSION,WINDFALL_TRACK,WATCH_POST_TRACK,RIDGE_LOOP,VILLAGE_PATH,MARKET_APPROACH,MARKET_RETURN,DISTRICT_HOUSES,DISTRICT_BOUNDS,districtRoadDistance} from './src/environment/north-district.js';
test('wet arena mask stays byte-exact with empty and irregular paver fields',()=>{
  const tiles=[];
  for(let row=-12;row<=12;row++)for(let col=-11;col<=11;col++){
    const yaw=.23*Math.sin(col*1.98+row*.72);
    tiles.push({row,col,x:col*.98+(row%2?.46:0),z:25+row*.86,c:Math.cos(yaw),s:Math.sin(yaw),
      sx:.72+.23*Math.sin(row*.8+col*.72)**2,sz:.72+.12*Math.cos(col*.9-row*.31)**2,
      top:-.017+.083*Math.sin(row*.70+col*.46)});
  }
  for(const [grid,expected] of [
    [[],'c80e627a114ca3d936e6fe82e57584e49a755e6448b13825c62565d314e16dc9'],
    [tiles,'8232d8af37e378878229620eb8cf591b7c122c9b942b797230c30658c44ad691']
  ]){
    const material=new T.MeshStandardMaterial(),shader={uniforms:{},vertexShader:'',fragmentShader:''};
    createArenaWater(T,material,grid);material.onBeforeCompile(shader);
    const image=shader.uniforms.rainMask.value.image;
    assert.equal(image.width,320);assert.equal(image.height,320);
    assert.equal(createHash('sha256').update(image.data).digest('hex'),expected);
  }
});
test('the Meridian scree color stays on the shoulder and off the two travel lanes',()=>{
  const shade=createMeridianScreeShade(T),untouched=new T.Color(0x798476);
  const tint=(x,z)=>{const c=untouched.clone();shade(x,z,terrainHeight(x,z),c);return c;};
  for(const [x,z] of [[17,318.4],[15.9,327.3],[16.7,337.6],[22.62,346.3],
    [8.6,357.8],[-15,345],[55,347],[33,299],[32,389],[33,444]]){
    assert.ok(tint(x,z).equals(untouched), 'leave established paths and other slopes untouched');
  }
  const band=tint(35.0,330.0);
  assert.ok(!band.equals(untouched));
  assert.ok(band.equals(tint(35.0,330.0)), 'identical for both terrain LOD samples');
});

test('district support heights stay fixed across blend boundaries and active landmarks',()=>{
  // Legacy support samples: orchard splice, conservative stream band,
  // and active blends along both branches and the north route.
  const samples=[
    [2.7,54.78124999,.24727987229423437],
    [2.7,54.78125,.24727987309778712],
    [2.7,54.78125001,.2472798739013402],
    [-29.43,81.84,1.195634523911022],[-29.6,118.25,2.88646411627251],
    [17,148.649999,7.310864617404126],[17,148.650001,7.310864242505279],
    [17,152.8,6.95646044562011],[17,156.949999,6.648689227165438],
    [17,156.950001,6.6486888702515134],[-9,211,4.760861998677196],
    [5.3,244.2,5.1513310706201105],[4,302,10.851247471859175],
    [23,345,9.219398879834934],[3,402,12.31969503868912]
  ];
  for(const [x,z,height] of samples)assert.ok(Math.abs(terrainHeight(x,z)-height)<1e-10,{x,z,height});
});
test('terrain prefetch and return visits reuse exact vertices without retaining inactive GPU slots',()=>{
 const make=()=>createTerrainTiles(T,new T.Group(),{left:0,top:50,dx:1,dz:1,xSegments:54,zSegments:72,
   columns:9,rows:12,tilesXStep:6,tilesZStep:6,material:new T.MeshStandardMaterial(),
   height:(x,z)=>.2*Math.sin(x*.5+z*.6),shade:(x,z,y,c)=>c.setRGB(.2+y,.45+Math.sin(x)*.1,.6+Math.cos(z)*.07)});
 const cold=make(),warm=make(),p={x:24,z:66,vx:0,vz:4};
 const meshData=t=>t.detailMeshes.filter(m=>m.visible).map(({geometry:g})=>[g.name,...Object.keys(g.attributes).map(k=>g.attributes[k].array),g.index.array]);
 const before=warm.stats();
 while(warm.prepare(p)){}
 const prepared=warm.stats();
 assert.equal(prepared.activeDetail,0);
 assert.equal(prepared.residentDetailGeometries,0);
 assert.equal(prepared.far,before.far);
 assert.ok(prepared.cachedFineTiles>9&&prepared.cachedFineTiles<=25);
 cold.update(p);warm.update(p);
 assert.deepEqual(meshData(warm),meshData(cold));
 assert.equal(warm.stats().fineSamples,prepared.fineSamples);
 const old=warm.detailMeshes.find(m=>m.visible).geometry;
 let disposed=false;old.addEventListener('dispose',()=>{disposed=true;});
 warm.update({x:24,z:32});assert.ok(disposed);
 assert.equal(warm.stats().residentDetailGeometries,0);
 const count=warm.stats().fineSamples;
 warm.update(p);
 assert.equal(warm.stats().fineSamples,count);
 assert.deepEqual(meshData(warm),meshData(cold));
 for(let j=0;j<12;j++)for(let i=0;i<9;i++)warm.update({x:i*6,z:50+j*6});
 assert.ok(warm.stats().cachedFineTiles<=32);
});
test('adjacent coarse tiles use one vertex per shared rim point without dropping faces',()=>{
  const t=createTerrainTiles(T,new T.Group(),{left:0,top:0,dx:1,dz:1,xSegments:8,zSegments:8,
    columns:2,rows:2,tilesXStep:4,tilesZStep:4,material:new T.MeshStandardMaterial(),
    height:(x,z)=>.12*Math.sin(x*.4+z*.6),shade:(x,z,y,c)=>c.setRGB(.3+y,.45,.6)});
  const {position:p}=t.coarseMesh.geometry.attributes,g=t.coarseMesh.geometry,ids=g.index.array;
  assert.equal(g.drawRange.count,4*16*3);
  const seam=new Map();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    if(x!==4&&z!==4)continue;
    const key=x+':'+z;
    assert.ok(!seam.has(key),'duplicate boundary vertex '+key);
    seam.set(key,i);
  }
  assert.equal(seam.size,17);
  // The same centre corner really participates in every tile.
  const center=seam.get('4:4');
  for(let offset=0;offset<ids.length;offset+=16*3)
    assert.ok(ids.subarray(offset,offset+16*3).includes(center));
});
test('fine terrain reuses exact position, normal, tint and UV already computed by the coarse mesh',()=>{
  let calls=0;const dx=1,dz=1,left=0,top=0;
  const height=(x,z)=>Math.sin(x)*Math.cos(z)*.27;
  const shade=(x,z,y,c)=>c.setRGB(.3+y,.4+Math.cos(x)*.07,.25);
  const t=createTerrainTiles(T,new T.Group(),{left,top,dx,dz,xSegments:8,zSegments:8,
    columns:1,rows:1,tilesXStep:8,tilesZStep:8,material:new T.MeshStandardMaterial(),
    height:(x,z)=>{calls++;return height(x,z);},shade});
  calls=0;t.update({x:4,z:4});
  assert.ok(calls>0&&calls<9*9*5);
  const g=t.detailMeshes.find(m=>m.visible).geometry,c=new T.Color();
  for(let z=0;z<=8;z++)for(let x=0;x<=8;x++){
    const i=z*9+x,y=height(x,z),e=.07;
    const xh=(height(x+e,z)-height(x-e,z))/(2*e),zh=(height(x,z+e)-height(x,z-e))/(2*e);
    const n=1/Math.hypot(xh,1,zh);
    shade(x,z,y,c);
    assert.deepEqual([...g.attributes.position.array.subarray(i*3,i*3+3)],[x,y-.015,z].map(Math.fround));
    assert.deepEqual([...g.attributes.normal.array.subarray(i*3,i*3+3)],[-xh*n,n,-zh*n].map(Math.fround));
    assert.deepEqual([...g.attributes.color.array.subarray(i*3,i*3+3)],[c.r,c.g,c.b].map(Math.fround));
    assert.deepEqual([...g.attributes.uv.array.subarray(i*2,i*2+2)],[x*.26,z*.26].map(Math.fround));
  }
});
test('terrain tiles conserve coverage, share seams, and dispose fine geometry on return',()=>{
const S=new T.Scene(),world=createWorld({THREE:T,scene:S}),d=world.district,t=d.terrain;
const trace=[];
function area(mesh){
 const g=mesh.geometry,v=g.attributes.position,index=g.index,first=g.drawRange.start||0,last=Math.min(index.count,first+g.drawRange.count);
 let total=0;
 for(let j=first;j<last;j+=3){
  const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2),ax=v.getX(a),az=v.getZ(a);
  total+=.5*Math.abs((v.getX(b)-ax)*(v.getZ(c)-az)-(v.getX(c)-ax)*(v.getZ(b)-az));
 }
 return total;
}
const expected=171*(98/115)*408*.94;
let maxAreaError=0;
function at(x,z){
 world.update(1/60,8,{x,z});
 const stats=d.lodStats(),surfaces=[t.coarseMesh,...t.detailMeshes.filter(o=>o.visible)];
 let a=0;for(const m of surfaces)a+=area(m);
 const e=Math.abs(a-expected);maxAreaError=Math.max(maxAreaError,e);assert.ok(e<.003,{x,z,a,e});
 assert.ok(stats.activeDetail<=9);assert.equal(stats.createdMeshObjects,10);assert.equal(stats.activeDetail,stats.residentDetailGeometries);
 trace.push({at:[x,z],...stats});return surfaces;
}
const path=[[0,33],[0,49],[0,59],[12,73],[25,90],[44,112],[17,152.8],[9,169.1],[-54,173.99],[-31,111],[-24,86],[-12,70],[0,59],[0,33]];
for(let i=0;i<3;i++)for(const q of path)at(...q);
assert.equal(d.lodStats().activeDetail,0);
assert.equal(d.lodStats().builtDetailGeometries,d.lodStats().disposedDetailGeometries);

const seamSamples=[];
function rayY(objects,x,z){
 const hits=new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0)).intersectObjects(objects,false);
 return hits[0]?.point.y;
}
S.updateMatrixWorld(true);
const wings=world.group.getObjectByName('Orchard: grounded side strips');
at(0,56);
for(const x of [-54,-53.5,-50.1,-49.1,49.1,50.1,53.5,54])for(const z of [35.85,40,49,54.78]){
  const y=rayY([wings],x,z);
  assert.ok(Number.isFinite(y),{x,z,y});
  const e=Math.abs(y-(terrainHeight(x,z)-.015));assert.ok(e<.035,{x,z,y,e});
  seamSamples.push({x,z,e});
}
let noCracks=0,largestCrossDelta=0;
for(const [x0,z0] of [[0,59],[25,90],[-24,86]]) {
 const objects=at(x0,z0),lt=-49-28*(98/115),dx=19*(98/115),dz=17*.94;
 for(let ix=1;ix<9;ix++)for(let j=1;j<100;j+=3){
   const x=lt+ix*dx,z=ORCHARD_SEAM_Z+j*.94;
   const a=rayY(objects,x-1e-4,z),b=rayY(objects,x+1e-4,z);
   assert.ok(Number.isFinite(a)&&Number.isFinite(b),{x,z,a,b});
   const delta=Math.abs(a-b);largestCrossDelta=Math.max(largestCrossDelta,delta);
   assert.ok(delta<.0018,{x,z,a,b,delta});noCracks++;
 }
 for(let iz=1;iz<6;iz++)for(let i=1;i<170;i+=3){
   const x=lt+i*(98/115),z=ORCHARD_SEAM_Z+iz*dz;
   const a=rayY(objects,x,z-1e-4),b=rayY(objects,x,z+1e-4);
   assert.ok(Number.isFinite(a)&&Number.isFinite(b),{x,z,a,b});
   const delta=Math.abs(a-b);largestCrossDelta=Math.max(largestCrossDelta,delta);
   assert.ok(delta<.0018,{x,z,a,b,delta});noCracks++;
 }
}
at(0,33);
assert.equal(Math.max(...trace.map(row=>row.activeDetail)),9);
assert.equal(d.lodStats().residentDetailGeometries,0);
assert(noCracks>1000);
});

test('upper road props leave the default camera a clear sightline along the two forks',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene});
  world.update(1/60,8,{x:32,z:100});
  const blockers=['Layered pass crags','East pass: stepped road cut','Timber lodges','Steep slate roofs'].map(name=>world.district.group.getObjectByName(name));
  const [crags,cut]=blockers;
  assert.equal(crags.count,6);
  assert.equal(cut.material,world.district.terrain.coarseMesh.material);
  assert.ok(cut.geometry.index.count/3<6*crags.geometry.attributes.position.count/3);
  const vertices=cut.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++)assert.ok(districtRoadDistance(vertices.getX(i),vertices.getZ(i))>2.7);
  // Double-sided probes also catch cases where the follow camera starts
  // inside a face rather than merely looking through one.
  for(const m of blockers)m.material.side=T.DoubleSide;
  scene.updateMatrixWorld(true);
  for(const [ax,az,bx,bz] of [[25,90,31.4,99.2],[31.4,99.2,42,115],[-29.8,93.5,-32,107]]){
    const n=Math.ceil(Math.hypot(bx-ax,bz-az)*4);
    for(let i=0;i<=n;i++){
      const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,y=terrainHeight(x,z);
      const cx=x-.69,cz=z-5.75;
      const cam=new T.Vector3(cx,Math.max(y+3.04,terrainHeight(cx,cz)+1.3),cz);
      // Test the line to the hero, not beyond him; foreground silhouettes
      // behind the character are allowed to frame the road.
      const hero=new T.Vector3(x,y+1.03,z).sub(cam),len=hero.length();
      const hits=new T.Raycaster(cam,hero.normalize(),0,len).intersectObjects(blockers,false);
      assert.equal(hits.length,0,JSON.stringify({x,z,mesh:hits[0]?.object.name,instance:hits[0]?.instanceId}));
    }
  }
});

test('east-pass pine caps meet both terrain LODs without narrowing the road',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),terrain=world.district.terrain;
  const caps=[],local=new T.Matrix4(),worldMatrix=new T.Matrix4(),v=new T.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    if(mesh.name!=='Pine trunks'||!mesh.isInstancedMesh)return;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,local);worldMatrix.multiplyMatrices(mesh.matrixWorld,local);
      const center=v.set(0,-.5,0).applyMatrix4(worldMatrix);
      const distance=districtRoadDistance(center.x,center.z);
      if(center.x<=2||center.z<=83||center.z>=127||distance>=10)continue;
      const cap=[center.clone()];
      for(let j=0;j<7;j++){
        const a=j*Math.PI*2/7;
        cap.push(v.set(Math.sin(a),-.5,Math.cos(a)).applyMatrix4(worldMatrix).clone());
      }
      caps.push(cap);
    }
  });
  assert.equal(caps.length,24);
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
  for(const p of [{x:0,z:10},{x:29,z:100},{x:39,z:113}]){
    world.update(.016,0,{...p,vx:0,vz:0});scene.updateMatrixWorld(true);
    const ground=[terrain.coarseMesh,...terrain.detailMeshes.filter(m=>m.visible)];
    for(const cap of caps)for(const q of cap){
      assert.ok(districtRoadDistance(q.x,q.z)>4.4);
      ray.set(v.set(q.x,q.y+12,q.z),down);
      const hit=ray.intersectObjects(ground,false)[0];
      assert.ok(hit&&hit.point.y>q.y+.055,{p,q,height:hit?.point.y});
    }
  }
});

test('the upper pass leads to a traversable overlook rather than ending against the hillside',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),terrain=world.district.terrain;
  const points=[[42,115],...PASS_EXTENSION],b=DISTRICT_BOUNDS;
  assert.ok(points.length>=5);
  const end=points.at(-1);
  assert.ok(Math.hypot(end[0]-42,end[1]-115)>10);
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i];
    const len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len*10);
    let last=terrainHeight(ax,az);
    for(let j=0;j<=n;j++){
      const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n,h=terrainHeight(x,z);
      assert.ok(x>b.minX+1&&x<b.maxX-1&&z>b.minZ+1&&z<b.maxZ-1,{x,z});
      assert.ok(districtRoadDistance(x,z)<.001,{x,z});
      assert.ok(Math.abs(h-last)/(len/n)<.31,{x,z,h,last});
      last=h;
    }
  }
  // The same gameplay camera geometry at the old crest and overlook must
  // see past the foreground hill. Probe the actual near and far meshes.
  for(const [x,z,yaw] of [[41.54,114.30,.20],[31.12,120.92,-.20]]){
    world.update(1/60,8,{x,z});scene.updateMatrixWorld(true);
    const cx=x-Math.sin(yaw)*5.75-Math.cos(yaw)*.69;
    const cz=z-Math.cos(yaw)*5.75+Math.sin(yaw)*.69;
    const cy=Math.max(terrainHeight(x,z)+3.04,terrainHeight(cx,cz)+1.3);
    const meshes=[terrain.coarseMesh,...terrain.detailMeshes.filter(o=>o.visible)];
    const from=new T.Vector3(cx,cy,cz);
    for(const offset of [-.20,0,.20])for(const pitch of [10,14,18,22]){
      const a=yaw+offset,dir=new T.Vector3(Math.sin(a),Math.tan(pitch*Math.PI/180),Math.cos(a)).normalize();
      const ray=new T.Raycaster(from,dir,2,38);
      assert.equal(ray.intersectObjects(meshes,false).length,0,JSON.stringify({x,z,offset,pitch}));
    }
  }
});

test('the wooded sector and its wet crossing cover the new play space with the same terrain pool',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),d=world.district,t=d.terrain;
  const a=[PASS_EXTENSION.at(-1),...SADDLE_EXTENSION];
  const starts=a[0],ends=a.at(-1);
  assert.ok(starts[1]<124&&ends[1]>=168&&ends[1]<=DISTRICT_BOUNDS.maxZ-1);
  assert.deepEqual(DISTRICT_BOUNDS,{minX:-54,maxX:54,minZ:35.85,maxZ:420});
  let totalLength=0,maxGrade=0;
  for(let i=1;i<a.length;i++){
    const [x,z]=a[i-1],dx=a[i][0]-x,dz=a[i][1]-z,L=Math.hypot(dx,dz),n=Math.ceil(L*12);
    let before=terrainHeight(x,z);
    totalLength+=L;
    for(let j=1;j<=n;j++){
      const X=x+dx*j/n,Z=z+dz*j/n,h=terrainHeight(X,Z);
      assert.ok(districtRoadDistance(X,Z)<.001,{X,Z});
      maxGrade=Math.max(maxGrade,Math.abs(h-before)*n/L);
      before=h;
    }
  }
  assert.ok(totalLength>=48&&totalLength<=65,totalLength);
  assert.ok(maxGrade<.31,maxGrade);
  for(const [x,z] of [[30,124],[17,152.8],[9,169.1],[-54,173.99],[54,173.99],[0,33]]){
    world.update(1/60,8,{x,z});scene.updateMatrixWorld(true);
    const stats=d.lodStats();
    assert.equal(stats.createdMeshObjects,10);assert.equal(stats.totalTiles,216);
    assert.ok(stats.activeDetail<=9);
    if(z<40)continue;
    const ground=[t.coarseMesh,...t.detailMeshes.filter(o=>o.visible)];
    const check=(X,Z)=>{
      const ray=new T.Raycaster(new T.Vector3(X,100,Z),new T.Vector3(0,-1,0));
      const hit=ray.intersectObjects(ground,false)[0];
      assert.ok(hit,{X,Z});return hit.point.y;
    };
    assert.ok(Math.abs(check(x,z)-(terrainHeight(x,z)-.015))<.085,{x,z});
    // Hit both sides of the fine door around the new mesh rows; no skirts,
    // gaps or abrupt elevation jumps at the shared row edge.
    for(let i=4;i<=8;i++){
      const Z=ORCHARD_SEAM_Z+(i*17)*.94;
      for(const X of [-54,-39.3,-17.9,0,9,17,19.8,25.5,36.2,54])
        assert.ok(Math.abs(check(X,Z-1e-4)-check(X,Z+1e-4))<.002,{X,Z});
    }
  }
  const deck=world.district.group.getObjectByName('Wooded saddle: dressed stone ford');
  assert.ok(deck.count>=60);
  assert.equal(d.lodStats().residentDetailGeometries,0);
  assert.equal(d.lodStats().builtDetailGeometries,d.lodStats().disposedDetailGeometries);
});

test('reversing across the creek detail boundary does not rebuild the same tiles on every frame',()=>{
  const world=createWorld({THREE:T,scene:new T.Scene()}),district=world.district;
  const z=ORCHARD_SEAM_Z+6*17*.94,x=17.6,index=district.terrain.coarseMesh.geometry.index;
  const update=p=>world.update(1/60,12,p);
  update({x,z:z-.1});
  const start=district.lodStats(),repacks=index.version;
  for(let i=0;i<120;i++)update({x,z:z+(i%2?.03:-.03)});
  const near=district.lodStats();
  assert.equal(near.builtDetailGeometries,start.builtDetailGeometries);
  assert.equal(near.disposedDetailGeometries,start.disposedDetailGeometries);
  assert.equal(index.version,repacks);
  assert.equal(near.activeDetail,9);
  update({x,z:z+.95});
  const north=district.lodStats();
  assert.equal(north.builtDetailGeometries-near.builtDetailGeometries,3);
  assert.equal(north.disposedDetailGeometries-near.disposedDetailGeometries,3);
  assert.equal(index.version,repacks+1);
  update({x,z:z-.95});
  const south=district.lodStats();
  assert.equal(south.builtDetailGeometries-north.builtDetailGeometries,3);
  assert.equal(south.disposedDetailGeometries-north.disposedDetailGeometries,3);
  assert.equal(index.version,repacks+2);
  update({x:0,z:33});
  assert.equal(district.lodStats().residentDetailGeometries,0);
});

const OLD_CLIMB=[[0,60],[3.8,65.3],[10,73],[16.5,79.4],[25,90],[31.4,99.2],[42,115]];
const ROAD_FIXTURE=[
  [[0,35],[-.12,42],[.15,49],[0,60]],
  [...VILLAGE_PATH,...MARKET_APPROACH],
  [...OLD_CLIMB,...PASS_EXTENSION,...SADDLE_EXTENSION,...TARN_EXTENSION,...CAIRN_EXTENSION],
  MARKET_RETURN,WINDFALL_TRACK,WATCH_POST_TRACK,RIDGE_LOOP,
];
const roadTags={
  isExtension:(i,j)=>(i===2&&j>=OLD_CLIMB.length+PASS_EXTENSION.length)||i>=4,
  isLegacy:(i,j)=>i===0||(i===1&&j<VILLAGE_PATH.length)||(i===2&&j<OLD_CLIMB.length)
};
function bruteRoad(routes,x,z,legacy=false,limit=Infinity,tags=roadTags){
  let best=Infinity,xNear=0,zNear=0,extension=false;
  for(let i=0;i<routes.length;i++)for(let j=1;j<routes[i].length;j++){
    if(legacy&&!tags.isLegacy(i,j))continue;
    const [ax,az]=routes[i][j-1],[bx,bz]=routes[i][j],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    const u=ax+dx*t,v=az+dz*t,d=Math.hypot(x-u,z-v);
    if(d<=limit&&d<best){best=d;xNear=u;zNear=v;extension=tags.isExtension(i,j);}
  }
  return {d:best,x:xNear,z:zNear,extension};
}
test('ordered road index preserves projection, old-climb mask, ties and full distance outside the cut',()=>{
  const idx=createRoadIndex(ROAD_FIXTURE,roadTags);
  let seed=66845429;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const q=[[0,60],[17,152.8],[30.6,120.8],[42,115],[-54,174],[54,174],[70.01,4906]];
  for(let i=0;i<3000;i++)q.push([(rng()-.5)*185,28+rng()*181]);
  // Probe each side of signed cell corners with the normal finite difference
  // samples too. The current sample, not its vertex's centre, owns the cell.
  for(let i=-5;i<=5;i++)for(let j=2;j<=12;j++)for(const delta of [-.07,-1e-10,0,1e-10,.07]){
    q.push([i*16+delta,j*16+delta],[i*16-delta,j*16+delta]);
  }
  for(const [x,z] of q){
    assert.deepEqual(idx.near(x,z),bruteRoad(ROAD_FIXTURE,x,z,false,8));
    assert.deepEqual(idx.near(x,z,true),bruteRoad(ROAD_FIXTURE,x,z,true,8));
    const expected=bruteRoad(ROAD_FIXTURE,x,z);
    assert.deepEqual(idx.exact(x,z),expected);
    assert.equal(districtRoadDistance(x,z),expected.d);
  }
  // Two exactly equal distances in different roads must keep insertion order.
  const ties=[[[0,4],[0,12]],[[16,4],[16,12]]];
  const order={isExtension:i=>i===1,isLegacy:i=>i===1};
  const tieIdx=createRoadIndex(ties,order);
  assert.deepEqual(tieIdx.near(8,8),{d:8,x:0,z:8,extension:false});
  assert.deepEqual(tieIdx.near(8,8,true),{d:8,x:16,z:8,extension:true});
  assert.equal(tieIdx.near(8,8.0-1e-10).x,0);
  assert.equal(tieIdx.near(8,12.1).d,Infinity);
});

test('adding thousands of remote road segments does not increase local terrain projections',()=>{
  const baseline=createRoadIndex(ROAD_FIXTURE,roadTags);
  const far=Array.from({length:160},(_,r)=>Array.from({length:101},(_,k)=>[640+(r%16)*80+k*3,640+Math.floor(r/16)*80+k*6]));
  // A long diagonal uses only a narrow row corridor, not its bounding box.
  const large=createRoadIndex([...ROAD_FIXTURE,...far,[[-9000,7000],[9000,25000]]],roadTags);
  assert.equal(large.segmentCount-baseline.segmentCount,16001);
  let visits=0,projections=0;
  for(let i=-55;i<=55;i+=2)for(let j=33;j<177;j+=2)for(const [ox,oz] of [[0,0],[-.07,0],[.07,0],[0,-.07],[0,.07]]){
    const x=i+ox,z=j+oz,n=baseline.candidateCount(x,z);
    assert.equal(large.candidateCount(x,z),n);
    assert.deepEqual(large.near(x,z),baseline.near(x,z));
    visits++;projections+=n;
  }
  assert.ok(projections<visits*baseline.segmentCount/4,{projections,visits});
  assert.equal(large.candidateCount(8400,7110),0);
  assert.ok(large.candidateCount(0,16000)>=1);
});

test('the old saddle opens to a grounded, traversable slate arch with bounded detailed terrain',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),d=world.district;
  const arch=d.group.getObjectByName('Slate tarn: aqueduct masonry');
  assert.ok(arch.count>=40);
  const water=d.group.getObjectByName('Slate tarn: water under the banks');
  assert.ok(water.geometry.index.count>1000);
  const points=[SADDLE_EXTENSION.at(-1),...TARN_EXTENSION];
  let length=0,peak=0;
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L*12);
    let y=terrainHeight(ax,az);length+=L;
    for(let k=1;k<=n;k++){
      const x=ax+dx*k/n,z=az+dz*k/n,h=terrainHeight(x,z);
      assert.ok(districtRoadDistance(x,z)<.001);
      peak=Math.max(peak,Math.abs(h-y)*n/L);y=h;
    }
  }
  assert.ok(length>=40&&length<=65,length);
  assert.ok(peak<.30,peak);
  let previous;
  for(const [x,z] of [[9,169.1],[6,175],[-4.2,195.1],[-10.10,210.40],[-8,216.7],[54,221.99],[-54,221.99],[-8,216.7],[6,175],[0,33]]){
    world.update(1/60,9,{x,z});scene.updateMatrixWorld(true);
    const stats=d.lodStats();assert.equal(stats.createdMeshObjects,10);assert.ok(stats.activeDetail<=9);
    assert.equal(stats.residentDetailGeometries,stats.activeDetail);
    if(z>=169){
      const shapes=[d.terrain.coarseMesh,...d.terrain.detailMeshes.filter(o=>o.visible)];
      const roadHit=new T.Raycaster(new T.Vector3(x,35,z),new T.Vector3(0,-1,0)).intersectObjects(shapes,false)[0];
      assert.ok(roadHit,{x,z});
      assert.ok(Math.abs(roadHit.point.y-(terrainHeight(x,z)-.015))<.06,{x,z,roadHit:roadHit.point.y});
    }
    previous=stats;
  }
  assert.equal(previous.residentDetailGeometries,0);
  assert.equal(previous.builtDetailGeometries,previous.disposedDetailGeometries);
  world.update(1/60,9,{x:-10.1,z:210.4});scene.updateMatrixWorld(true);
  const floor=terrainHeight(-10.10,210.40);
  // Clear lane one metre either side of the controller center and from the
  // feet to above the head. The rock overhead is actual geometry.
  for(const x of [-11.1,-10.1,-9.1])for(const h of [.2,1.1,2.2]){
    const ray=new T.Raycaster(new T.Vector3(x,floor+h,208),new T.Vector3(0,0,1),0,5);
    assert.equal(ray.intersectObject(arch,false).length,0,{x,h});
  }
  const overhead=new T.Raycaster(new T.Vector3(-10.10,floor+2.4,210.4),new T.Vector3(0,1,0),0,6);
  arch.material.side=T.DoubleSide;
  assert.ok(overhead.intersectObject(arch,false).length>0);
  const Y=water.geometry.attributes.position.getY(0);
  assert.ok(terrainHeight(-23.7,213.6)<Y-.65);
  for(const [x,z] of [[-32.6,213.6],[-14.8,213.6],[-23.7,201.4],[-23.7,225.8]])
    assert.ok(terrainHeight(x,z)>Y,{x,z,Y});
});

test('the well market forms a loop with both lanes graded and clear of existing lodges and new props',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  const loop=[...VILLAGE_PATH.slice(4),...MARKET_APPROACH,...MARKET_RETURN.slice(1)];
  assert.deepEqual(loop[0],loop.at(-1));
  const group=scene.getObjectByName('Village: Well Market Square');
  const apron=group.getObjectByName('Market: wet apron');
  assert.ok(apron?.isMesh&&apron.receiveShadow&&!apron.castShadow);
  const paving=apron.geometry.attributes.position;
  assert.ok(paving.count<118*36);
  const tile=[new T.Vector3(),new T.Vector3(),new T.Vector3()],u=new T.Vector3(),v=new T.Vector3();
  for(let j=0;j<paving.count;j+=3){
    tile.forEach((p,i)=>p.fromBufferAttribute(paving,j+i));
    u.subVectors(tile[1],tile[0]);v.subVectors(tile[2],tile[0]);
    if(u.cross(v).normalize().y<.6)continue; // only the walking surface
    for(const {x,y,z} of tile){
      const rise=y-terrainHeight(x,z);
      assert.ok(rise>0&&rise<.040,{x,y,z,rise});
      assert.ok(districtRoadDistance(x,z)>=1.51,{x,z});
      assert.ok(Math.hypot(x-MARKET_WELL.x,z-MARKET_WELL.z)>MARKET_WELL.radius,{x,z});
    }
  }
  const blockers=[];
  group.traverse(o=>{if(o.isMesh&&!/apron|still well water/i.test(o.name))blockers.push(o);});
  assert.ok(blockers.length>=5);
  const ring=group.getObjectByName('Market: dressed well masonry');
  const timber=group.getObjectByName('Market: well timber');
  const roof=group.getObjectByName('Market: roof');
  const water=group.getObjectByName('Market: still well water');
  for(const m of [ring,timber,roof,water])assert.ok(m?.isMesh&&m.parent===group);
  for(const m of [timber,roof])assert.ok(m.isInstancedMesh&&m.count===1);
  const y0=terrainHeight(MARKET_WELL.x,MARKET_WELL.z);
  assert.deepEqual(water.position.toArray(),[MARKET_WELL.x,y0+.345,MARKET_WELL.z]);
  assert.equal(water.geometry.parameters.radius,.99);
  w.update(1/60,10,{x:-35,z:116});scene.updateMatrixWorld(true);
  assert.equal(group.visible,true);
  const point=new T.Vector3(),model=new T.Matrix4();
  let ringRadius=0;
  for(const [piece,limit] of [[ring,MARKET_WELL.radius],[timber,1.70],[roof,1.88]]){
    const positions=piece.geometry.attributes.position;
    model.identity();
    if(piece.isInstancedMesh)piece.getMatrixAt(0,model);
    model.premultiply(piece.matrixWorld);
    for(let v=0;v<positions.count;v++){
      point.fromBufferAttribute(positions,v).applyMatrix4(model);
      const r=Math.hypot(point.x-MARKET_WELL.x,point.z-MARKET_WELL.z);
      assert.ok(r<=(piece===timber&&point.y<y0+2.3?MARKET_WELL.radius:limit),JSON.stringify({piece:piece.name,r}));
      assert.ok(point.y<=y0+3.37,{piece:piece.name,y:point.y-y0});
      if(piece===ring)ringRadius=Math.max(ringRadius,r);
    }
  }
  assert(MARKET_WELL.radius>=ringRadius&&MARKET_WELL.radius-ringRadius<.03,{ringRadius});
  let routeLength=0,steepest=0,stripGrade=0,minHouseClearance=Infinity;
  for(let i=1;i<loop.length;i++){
    const [ax,az]=loop[i-1],[bx,bz]=loop[i],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L*8);
    routeLength+=L;
    let last=terrainHeight(ax,az),sampleCount=0;
    const offsets=[-.90,-.55,.55,.90], previous=offsets.map(s=>terrainHeight(ax+dz/L*s,az-dx/L*s));
    for(let j=1;j<=n;j++){
      const x=ax+dx*j/n,z=az+dz*j/n,y=terrainHeight(x,z);
      assert.ok(districtRoadDistance(x,z)<.001,{x,z});
      assert.ok(x>DISTRICT_BOUNDS.minX+2&&z<DISTRICT_BOUNDS.maxZ-2);
      steepest=Math.max(steepest,Math.abs(y-last)/(L/n));last=y;
      if(z>107)offsets.forEach((s,k)=>{
        const h=terrainHeight(x+dz/L*s,z-dx/L*s);
        stripGrade=Math.max(stripGrade,Math.abs(h-previous[k])/(L/n));previous[k]=h;
      });
      else offsets.forEach((s,k)=>{previous[k]=terrainHeight(x+dz/L*s,z-dx/L*s);});
      for(const [hx,hz,w,d,,,yaw] of DISTRICT_HOUSES){
        const xx=(x-hx)*Math.cos(yaw)-(z-hz)*Math.sin(yaw);
        const zz=(x-hx)*Math.sin(yaw)+(z-hz)*Math.cos(yaw);
        minHouseClearance=Math.min(minHouseClearance,Math.hypot(Math.max(0,Math.abs(xx)-w*1.05/2),Math.max(0,Math.abs(zz)-d*1.03/2)));
      }
      if(z<108||sampleCount++%4!==0)continue;
      // Paired downward traces include near edges of the walking strip.
      // The intentionally shallow paving is not treated as a blocker.
      for(const lateral of [-.82,0,.82]){
        const ray=new T.Raycaster(new T.Vector3(x+dz/L*lateral,y+3.15,z-dx/L*lateral),new T.Vector3(0,-1,0),0,3.13);
        assert.equal(ray.intersectObjects(blockers,false).length,0,{x,z,lateral});
      }
    }
  }
  assert.ok(routeLength>91&&routeLength<95,routeLength);
  assert.ok(steepest<.12,steepest);
  assert.ok(stripGrade<.31,stripGrade);
  assert.ok(minHouseClearance>1.2,minHouseClearance);
  for(const [x,z] of loop){
    w.update(1/60,10,{x,z});
    assert.ok(d.lodStats().activeDetail<=9);
    assert.equal(d.lodStats().createdMeshObjects,10);
  }
  w.update(1/60,10,{x:0,z:33});
  assert.equal(group.visible,false);
  assert.equal(d.lodStats().residentDetailGeometries,0);
  assert.equal(d.lodStats().builtDetailGeometries,d.lodStats().disposedDetailGeometries);
});

test('the village waylamp lights the return bend without entering travel or follow-camera space',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene});
  const group=world.district.group.getObjectByName('Village: Well Market Square');
  world.update(1/60,9,{x:-27.4,z:121.4});scene.updateMatrixWorld(true);
  const solids=group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('Waylamp:'));
  const light=group.getObjectByName('Waylamp: local spill');
  assert.equal(solids.length,5);
  assert.ok(light?.isPointLight&&!light.castShadow);
  assert.ok(light.intensity>0&&light.distance<12);
  assert.equal(group.children.filter(o=>o.isLight).length,1);
  // Use the full vertices of every stone, trim and glass instance, not just
  // the lamp origin, to bound the footprint away from the actual road.
  const mat=new T.Matrix4(),v=new T.Vector3();
  let clearance=Infinity;
  for(const o of solids){
    const positions=o.geometry.attributes.position;
    o.material.side=T.DoubleSide;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,mat);
      for(let j=0;j<positions.count;j++){
        v.fromBufferAttribute(positions,j).applyMatrix4(mat);
        clearance=Math.min(clearance,districtRoadDistance(v.x,v.z));
      }
    }
  }
  assert.ok(clearance>2.30,{clearance});
  // Follow camera, both directions, across the entire close bend and small
  // yaw adjustments a player can make when scanning the return lane.
  const nearLoop=[...MARKET_APPROACH.slice(-2),...MARKET_RETURN.slice(1,3)];
  for(let i=1;i<nearLoop.length;i++){
    const [ax,az]=nearLoop[i-1],[bx,bz]=nearLoop[i],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    const count=Math.ceil(length*6);
    for(let j=0;j<=count;j++)for(const a of [-.29,0,.29,Math.PI-.29,Math.PI,Math.PI+.29]){
      const x=ax+dx*j/count,z=az+dz*j/count,y=terrainHeight(x,z),yaw=Math.atan2(dx,dz)+a;
      const cx=x-Math.sin(yaw)*5.75-Math.cos(yaw)*.69,cz=z-Math.cos(yaw)*5.75+Math.sin(yaw)*.69;
      const camera=new T.Vector3(cx,Math.max(y+3.04,terrainHeight(cx,cz)+1.3),cz);
      const look=new T.Vector3(x,y+1.03,z).sub(camera),distance=look.length();
      const sightline=new T.Raycaster(camera,look.normalize(),0,distance);
      assert.equal(sightline.intersectObjects(solids,false).length,0,{x,z,yaw});
    }
  }
  world.update(1/60,9,{x:0,z:33});
  assert.equal(group.visible,false);
});

test('fork pines keep their instanced batches and leave the low travel lane clear',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene});
  const changed=[],stock=[],trunks=[];
  const grove=world.district.group.getObjectByName('Slate tarn: wind-shaped shoreline grove');
  const basin=world.district.group.getObjectByName('Seventh sector: north meridian basin');
  const ford=world.district.group.getObjectByName('Ford: open layered bank crowns');
  const pass=world.district.group.getObjectByName('Village approach: feathered fir canopy');
  assert.ok(pass?.children.length===3);
  const feeder=world.district.group.getObjectByName('North tarn road: feathered fir crowns');
  assert.equal(feeder?.children.length,3);
  const feathered=feeder.children.reduce((count,mesh)=>count+mesh.count,0);
  assert.equal(feathered,10);
  const converted=pass.children.reduce((count,mesh)=>count+mesh.count,0);
  const market=world.district.group.getObjectByName('Market north: windswept fir frame');
  assert.ok(market?.parent===pass.parent);
  assert.ok(market.children.length>1&&market.children.length<=3);
  const marketCount=market.children.reduce((count,mesh)=>count+mesh.count,0);
  assert.equal(marketCount,14);
  world.district.group.traverse(o=>{
    if(!o.isInstancedMesh||o.userData.lodgeCrownSubset)return;
    // The shoreline grove has its own batching and path-visibility contract.
    for(let parent=o.parent;parent;parent=parent.parent)if(parent===grove||parent===basin||parent===ford||parent===pass||parent===feeder||parent===market)return;
    if(o.name==='Pine trunks')trunks.push(o);
    if(o.name==='Pine branches')(o.geometry.name==='Seven folded needle boughs'?changed:stock).push(o);
  });
  assert.equal(trunks.length,7);
  assert.equal(changed.length,6);
  assert.equal(stock.length,2);
  const kiln=changed.find(o=>o.parent.name==='Charcoal spur: retained pine crowns');
  assert.ok(kiln&&kiln.count>0&&kiln.count<=32);
  const saddle=stock.find(o=>o.parent===kiln.parent.parent);
  const saddleStem=trunks.find(o=>o.parent===saddle.parent);
  const replaced=ford.children.reduce((count,mesh)=>count+mesh.count,0);
  assert.equal(saddle.count+kiln.count+replaced*4,saddleStem.count*4);
  for(const branches of [...changed,...stock].filter(o=>o!==kiln&&o!==saddle)){
    const stem=trunks.find(o=>o.parent===branches.parent);
    const swapped=branches.parent===pass.parent?converted+marketCount:branches.parent===feeder.parent?feathered:0;
    assert.equal(branches.count+swapped*4,stem.count*4);
  }
  assert.ok(stock.every(o=>o.geometry.index.count/3===33));
  const {geometry,material}=changed[0];
  assert.ok(changed.every(o=>o.geometry===geometry&&o.material===material));
  assert.ok(geometry.index.count/3<=42);
  const pos=geometry.attributes.position;
  for(let j=0;j<pos.count;j++){
    assert.ok(Math.hypot(pos.getX(j),pos.getZ(j))<1.06);
    assert.ok(pos.getY(j)>-.06&&pos.getY(j)<1.06);
  }
  // Keep the new profiles on the same cutout material and budget the extra
  // triangles within this small band, not across every tree in the world.
  let feederTris=0;
  const knownStems=new Set();
  const feederStem=feeder.parent.children.find(o=>o.name==='Pine trunks');
  const M=new T.Matrix4(),v=new T.Vector3(),tag=()=>v.x.toFixed(3)+':'+v.z.toFixed(3),paired=new Set();
  for(let i=0;i<feederStem.count;i++){
    feederStem.getMatrixAt(i,M);v.setFromMatrixPosition(M);knownStems.add(tag());
  }
  for(const o of feeder.children){
    assert.ok(o.isInstancedMesh&&o.name==='Pine branches'&&o.material===material);
    feederTris+=o.geometry.index.count/3*o.count;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,M);v.setFromMatrixPosition(M);
      assert.ok(knownStems.has(tag())&&!paired.has(tag()));
      paired.add(tag());
      assert.ok(Math.abs(v.y-terrainHeight(v.x,v.z))<.0001);
      const pts=o.geometry.attributes.position;
      for(let j=0;j<pts.count;j++){
        v.fromBufferAttribute(pts,j).applyMatrix4(M);
        if(v.y-terrainHeight(v.x,v.z)<1.70)
          assert.ok(districtRoadDistance(v.x,v.z)>2.05);
      }
    }
  }
  assert.equal(paired.size,feathered);
  assert.ok(feederTris<=4200);
  // The market profiles share the original cutout and every rooted stem.
  const marketStem=trunks.find(o=>o.parent===market.parent);
  const marketRoots=new Set();
  const marketPaired=new Set();
  let marketTris=0;
  for(let i=0;i<marketStem.count;i++){
    marketStem.getMatrixAt(i,M);v.setFromMatrixPosition(M);marketRoots.add(tag());
  }
  for(const o of market.children){
    assert.ok(o.isInstancedMesh&&o.name==='Pine branches'&&o.material===material);
    marketTris+=o.geometry.index.count/3*o.count;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,M);v.setFromMatrixPosition(M);
      assert.ok(marketRoots.has(tag())&&!marketPaired.has(tag()));
      marketPaired.add(tag());
      assert.ok(v.z>=123.35&&v.z<=131.7&&districtRoadDistance(v.x,v.z)>=4.8);
      assert.ok(Math.abs(v.y-terrainHeight(v.x,v.z))<.0001);
      const pts=o.geometry.attributes.position;
      for(let j=0;j<pts.count;j++){
        v.fromBufferAttribute(pts,j).applyMatrix4(M);
        if(v.y-terrainHeight(v.x,v.z)<1.70)assert.ok(districtRoadDistance(v.x,v.z)>2.05);
      }
    }
  }
  assert.equal(marketPaired.size,marketCount);
  assert.ok(marketTris<=4500);

  assert.equal(material.transparent,false);
  assert.equal(material.depthWrite,true);
  assert.ok(material.alphaTest>0&&material.map.isDataTexture);
  assert.deepEqual([material.map.image.width,material.map.image.height],[96,96]);
  // Lots of actual masked space between the needle branches, not an opaque
  // textured cone. Mipmap attenuation still leaves a meaningful solid core.
  const rgba=material.map.image.data;
  let clear=0,opaque=0;
  for(let j=3;j<rgba.length;j+=4){clear+=rgba[j]===0;opaque+=rgba[j]>=192;}
  assert.ok(clear>4800&&opaque>2000,{clear,opaque});
  const matrix=new T.Matrix4(),p=new T.Vector3();
  let nearGround=0,minimum=Infinity;
  for(const branch of changed)for(let i=0;i<branch.count;i++){
    branch.getMatrixAt(i,matrix);
    for(let j=0;j<pos.count;j++){
      p.fromBufferAttribute(pos,j).applyMatrix4(matrix);
      if(p.z<52||p.z>94||p.y-terrainHeight(p.x,p.z)>=1.70)continue;
      nearGround++;minimum=Math.min(minimum,districtRoadDistance(p.x,p.z));
    }
  }
  assert.ok(nearGround>500&&minimum>2.05,{nearGround,minimum});
});

test('north of the tarn the cairn route has a clear graded strip and bounded streamed tiles',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),d=world.district;
  const h=terrainHeight,group=d.group.getObjectByName('Fourth sector: north slate cut');
  const obstacles=group.children.filter(o=>o.isInstancedMesh);
  obstacles.push(d.group.getObjectByName('Slate tarn: shore outcrops'));
  assert.ok(obstacles.length>=5);
  for(const o of obstacles)o.material.side=T.DoubleSide;
  world.update(1/60,12,{x:5.6,z:251.5});scene.updateMatrixWorld(true);
  const points=[TARN_EXTENSION.at(-2),TARN_EXTENSION.at(-1),...CAIRN_EXTENSION];
  let routeLength=0,peakGrade=0,hits=0;
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),n=Math.ceil(len*15);
    if(i>=2)routeLength+=len;
    for(const o of [-.55,0,.55]){
      let y=h(ax+dz/len*o,az-dx/len*o);
      for(let j=1;j<=n;j++){
        const x=ax+dx*j/n+dz/len*o,z=az+dz*j/n-dx/len*o,Y=h(x,z);
        peakGrade=Math.max(peakGrade,Math.abs(Y-y)*n/len);y=Y;
        if(o===0)assert.ok(districtRoadDistance(x,z)<.001,{x,z});
        if(j%4!==0)continue;
        const ray=new T.Raycaster(new T.Vector3(x,y+1.9,z),new T.Vector3(0,-1,0),0,1.91);
        hits+=ray.intersectObjects(obstacles,false).length;
      }
    }
  }
  assert.ok(routeLength>43&&routeLength<46,routeLength);
  assert.ok(peakGrade<.30,peakGrade);
  // Old water one side, new shoulder on the other: both blend boundaries
  // are in reachable dry terrain, so enforce continuity as well as road grade.
  for(let i=0;i<=220;i++){
    const z=198+i*.14;
    for(const x of [-13.8,-10.6])assert.ok(Math.abs(h(x-.0001,z)-h(x+.0001,z))<.001,{x,z});
  }
  assert.equal(hits,0);
  for(const [x,z] of [[-8,216.7],[-5.6,223],[-3.3,231],[5.3,244.2],[5.6,251.5],[4.4,257.3],[-54,263.99],[54,263.99],[4.4,257.3],[-8,216.7],[0,33]]){
    world.update(1/60,12,{x,z});scene.updateMatrixWorld(true);
    const stats=d.lodStats();assert.equal(stats.totalTiles,216);
    assert.equal(stats.createdMeshObjects,10);assert.ok(stats.activeDetail<=9);
    if(z<40)continue;
    const terrain=[d.terrain.coarseMesh,...d.terrain.detailMeshes.filter(m=>m.visible)];
    const ray=new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));
    const top=ray.intersectObjects(terrain,false)[0];
    assert.ok(top&&Math.abs(top.point.y-(h(x,z)-.015))<.09,{x,z});
  }
  assert.equal(group.visible,false);
  assert.equal(d.lodStats().residentDetailGeometries,0);
  assert.equal(d.lodStats().builtDetailGeometries,d.lodStats().disposedDetailGeometries);
});

test('both new north arms connect to different landmarks on a clear dry grade and share the tile pool',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),d=world.district;
  const sector=d.group.getObjectByName('Fifth sector: windfall and watch post');
  const wood=sector.getObjectByName('Windfall: silver driftwood'), earth=sector.getObjectByName('Windfall: exposed root plate');
  assert.equal(sector.children.filter(m=>m.name.startsWith('Windfall:')).length,2);
  for(const m of [wood,earth])assert.ok(m.isInstancedMesh&&m.count===1&&m.receiveShadow&&!m.castShadow);
  assert.ok((wood.geometry.index.count+earth.geometry.index.count)/3<2424);
  for(const m of [wood,earth]){
    const a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++)assert.ok(districtRoadDistance(a.getX(i),a.getZ(i))>3.80);
  }
  const court=sector.getObjectByName('Watch post: roofless lantern court');
  const limestone=court.getObjectByName('Watch post: chipped coursed limestone');
  const lantern=court.getObjectByName('Watch post: amber slit recess');
  assert.ok(limestone.isMesh&&lantern.isMesh&&court.children.length===2);
  assert.ok(limestone.geometry.attributes.position.count>=250&&limestone.geometry.attributes.position.count<9600);
  assert.ok(lantern.material.isMeshBasicMaterial&&lantern.material.vertexColors&&lantern.geometry.attributes.position.count<=120);
  assert.deepEqual(WINDFALL_TRACK[0],WATCH_POST_TRACK[0]);
  assert.deepEqual(WINDFALL_TRACK[0],CAIRN_EXTENSION.at(-1));
  assert.ok(terrainHeight(...WATCH_POST_TRACK.at(-1))-terrainHeight(...WINDFALL_TRACK.at(-1))>2.7);
  const solids=[...sector.children.filter(o=>o.isInstancedMesh),limestone];
  solids.push(d.group.getObjectByName('North cut: broken bedrock'),d.group.getObjectByName('North cut: fractured survey cairn'));
  for(const o of solids)o.material.side=T.DoubleSide;
  world.update(1/60,10,{x:4.4,z:257.3});scene.updateMatrixWorld(true);
  for(const track of [WINDFALL_TRACK,WATCH_POST_TRACK]){
    let length=0,steepest=0,side=0,probes=0;
    for(let k=1;k<track.length;k++){
      const [ax,az]=track[k-1],[bx,bz]=track[k],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),n=Math.ceil(len*19);
      length+=len;
      const nx=dz/len,nz=-dx/len,offsets=[-.55,0,.55],before=offsets.map(o=>terrainHeight(ax+nx*o,az+nz*o));
      for(let j=1;j<=n;j++){
        const x=ax+dx*j/n,z=az+dz*j/n,y=terrainHeight(x,z);
        assert.ok(districtRoadDistance(x,z)<.001,{x,z});
        offsets.forEach((o,i)=>{
          const v=terrainHeight(x+nx*o,z+nz*o);
          steepest=Math.max(steepest,Math.abs(v-before[i])*n/len);before[i]=v;
        });
        side=Math.max(side,Math.abs(before[0]-before[2])/1.1);
        if(j%6!==0)continue;
        for(const o of [-1,0,1]){
          const X=x+nx*o,Z=z+nz*o,y=terrainHeight(X,Z);
          const ray=new T.Raycaster(new T.Vector3(X,y+1.9,Z),new T.Vector3(0,-1,0),0,1.9);
          assert.equal(ray.intersectObjects(solids,false).length,0,{x,z,o});probes++;
        }
        for(const yaw of [Math.atan2(dx,dz),Math.atan2(dx,dz)+Math.PI]){
          const cx=x-Math.sin(yaw)*5.75-Math.cos(yaw)*.69,cz=z-Math.cos(yaw)*5.75+Math.sin(yaw)*.69;
          const camera=new T.Vector3(cx,Math.max(y+3.04,terrainHeight(cx,cz)+1.3),cz);
          const target=new T.Vector3(x,y+1.03,z).sub(camera),d=target.length();
          const ray=new T.Raycaster(camera,target.normalize(),0,d);
          assert.equal(ray.intersectObjects(solids,false).length,0,{x,z,yaw});
        }
      }
    }
    assert.ok(length>29&&length<34,length);
    assert.ok(steepest<.22,steepest);
    assert.ok(side<.12,side);
    assert.ok(probes>250);
  }
  const trace=[...WINDFALL_TRACK,...WINDFALL_TRACK.slice().reverse(),...WATCH_POST_TRACK,...WATCH_POST_TRACK.slice().reverse(),[-54,285.99],[54,285.99],[0,33]];
  for(const [x,z] of trace){
    world.update(1/60,9,{x,z});scene.updateMatrixWorld(true);
    const info=d.lodStats();
    assert.equal(info.totalTiles,216);assert.equal(info.createdMeshObjects,10);assert.ok(info.activeDetail<=9);
    if(z<100)continue;
    const surfaces=[d.terrain.coarseMesh,...d.terrain.detailMeshes.filter(o=>o.visible)];
    const ray=new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));
    const ground=ray.intersectObjects(surfaces,false)[0];
    assert.ok(ground&&Math.abs(ground.point.y-(terrainHeight(x,z)-.015))<.09,{x,z});
  }
  assert.equal(sector.visible,false);
  assert.equal(d.lodStats().residentDetailGeometries,0);
  assert.equal(d.lodStats().builtDetailGeometries,d.lodStats().disposedDetailGeometries);
});

test('the raised meridian road closes both north tracks without a new terrain pool',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),d=world.district;
  const region=d.group.getObjectByName('Sixth sector: high meridian road');
  const arch=region.getObjectByName('Ridge: fractured meridian arch');
  assert.ok(arch?.isMesh&&arch.receiveShadow&&!arch.castShadow);
  const shape=arch.geometry;
  shape.computeBoundingBox();
  const hull=shape.boundingBox;
  assert.ok(hull.max.y-hull.min.y>3.4);
  assert.equal(shape.attributes.position.count,shape.attributes.color.count);
  // The lower span stays open and both ends are seated in real piers.
  // Probe the actual masonry rather than its tessellation or instance count.
  const X=1.20,Z=309.50;
  arch.material.side=T.DoubleSide;
  for(const dx of [-1.57,0,1.57]){
    const Y=terrainHeight(X+dx,Z)+.73;
    const ray=new T.Raycaster(new T.Vector3(X+dx,Y,Z-2),new T.Vector3(0,0,1),0,4);
    assert.equal(ray.intersectObject(arch,false).length>0,dx!==0,{dx,Y});
  }
  const crown=new T.Raycaster(new T.Vector3(X,hull.max.y+.20,Z),new T.Vector3(0,-1,0),0,1.20);
  assert.ok(crown.intersectObject(arch,false).length>0);
  assert.deepEqual(RIDGE_LOOP[0],WINDFALL_TRACK.at(-1));
  assert.deepEqual(RIDGE_LOOP.at(-1),WATCH_POST_TRACK.at(-1));
  const ribbon=d.group.getObjectByName('District: road ribbons');
  assert.ok(d.contactReceivers.includes(ribbon.material));
  const {position,color}=ribbon.geometry.attributes;
  for(const [x,z] of [RIDGE_LOOP[0],RIDGE_LOOP.at(-1)]){
    const endpoints=[],ramps=[];
    for(let i=3;i<position.count;i+=7){
      const distance=Math.hypot(position.getX(i)-x,position.getZ(i)-z);
      if(distance<.0001)endpoints.push(color.getW(i));
      else if(distance<1.80)ramps.push(color.getW(i));
    }
    assert.deepEqual(endpoints,[0,0]);
    assert.ok(ramps.length>=4&&ramps.every(a=>a>0&&a<.79),{x,z,ramps});
  }
  const heights=RIDGE_LOOP.map(([x,z])=>terrainHeight(x,z));
  assert.ok(Math.max(...heights)-Math.max(heights[0],heights.at(-1))>2.3);
  const blockers=[...region.children,...d.group.getObjectByName('Fifth sector: windfall and watch post').children].filter(o=>o.isInstancedMesh||o===arch);
  for(const o of blockers)o.material.side=T.DoubleSide;
  world.update(1/60,12,{x:6,z:302});scene.updateMatrixWorld(true);
  const route=[WINDFALL_TRACK.at(-2),...RIDGE_LOOP,WATCH_POST_TRACK.at(-2)];
  let length=0,worst=0,cross=0;
  for(let i=1;i<route.length;i++){
    const [ax,az]=route[i-1],[bx,bz]=route[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),n=Math.ceil(len*24);
    if(i>1&&i<route.length-1)length+=len;
    const nx=dz/len,nz=-dx/len,offsets=[-.55,0,.55],previous=offsets.map(o=>terrainHeight(ax+nx*o,az+nz*o));
    for(let j=1;j<=n;j++){
      const x=ax+dx*j/n,z=az+dz*j/n,y=terrainHeight(x,z);
      assert.ok(districtRoadDistance(x,z)<.001);
      offsets.forEach((o,k)=>{const h=terrainHeight(x+nx*o,z+nz*o);worst=Math.max(worst,Math.abs(h-previous[k])*n/len);previous[k]=h;});
      cross=Math.max(cross,Math.abs(previous[2]-previous[0])/1.1);
      if(j%8)continue;
      for(const o of [-1,0,1]){
        const X=x+nx*o,Z=z+nz*o,h=terrainHeight(X,Z);
        const ray=new T.Raycaster(new T.Vector3(X,h+1.9,Z),new T.Vector3(0,-1,0),0,1.9);
        assert.equal(ray.intersectObjects(blockers,false).length,0,{x,z,o});
      }
      for(const yaw of [Math.atan2(dx,dz),Math.atan2(dx,dz)+Math.PI]){
        const cx=x-Math.sin(yaw)*5.75-Math.cos(yaw)*.69,cz=z-Math.cos(yaw)*5.75+Math.sin(yaw)*.69;
        const eye=new T.Vector3(cx,Math.max(y+3.04,terrainHeight(cx,cz)+1.3),cz);
        const target=new T.Vector3(x,y+1.03,z).sub(eye),len=target.length();
        assert.equal(new T.Raycaster(eye,target.normalize(),0,len).intersectObjects(blockers,false).length,0,{x,z,yaw});
      }
    }
  }
  assert.ok(length>60&&length<69,length);
  assert.ok(worst<.27,worst);assert.ok(cross<.30,cross);
  for(const [x,z] of [...RIDGE_LOOP,[-54,307.99],[54,307.99],...RIDGE_LOOP.slice().reverse(),[0,33]]){
    world.update(1/60,12,{x,z});scene.updateMatrixWorld(true);
    const stats=d.lodStats();assert.equal(stats.totalTiles,216);
    assert.equal(stats.createdMeshObjects,10);assert.ok(stats.activeDetail<=9);
    if(z<40)continue;
    const ray=new T.Raycaster(new T.Vector3(x,90,z),new T.Vector3(0,-1,0));
    const hit=ray.intersectObjects([d.terrain.coarseMesh,...d.terrain.detailMeshes.filter(m=>m.visible)],false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-(terrainHeight(x,z)-.015))<.09,{x,z});
  }
  assert.equal(region.visible,false);
  assert.equal(d.lodStats().builtDetailGeometries,d.lodStats().disposedDetailGeometries);
});

test('ridge surface dressing is deterministic, bounded, and does not enter the travel strip',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  const g=d.group.getObjectByName('Sixth sector: high meridian road');
  const meshes=g.children.filter(o=>o.name.startsWith('Ridge surface: '));
  assert.equal(meshes.length,3);
  const repeated=new T.Group(),grain=meshes[0].material.map;
  createRidgeScree(T,repeated,{height:terrainHeight,grain,distance:districtRoadDistance,route:RIDGE_LOOP});
  // The production distance query is capped outside 8m. Both versions give
  // identical local placement because all acceptance tests are within it.
  for(let i=0;i<meshes.length;i++){
    assert.deepEqual(repeated.children[i].instanceMatrix.array,meshes[i].instanceMatrix.array);
    assert.deepEqual(repeated.children[i].instanceColor.array,meshes[i].instanceColor.array);
  }
  let total=0,count=0,min=Infinity;
  const m=new T.Matrix4(),p=new T.Vector3();
  for(const o of meshes){
    const pos=o.geometry.attributes.position;
    assert.ok(o.isInstancedMesh&&o.count>30&&o.count<220);
    total+=o.count*o.geometry.index.count/3;count+=o.count;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      for(let j=0;j<pos.count;j++){
        p.fromBufferAttribute(pos,j).applyMatrix4(m);
        min=Math.min(min,districtRoadDistance(p.x,p.z));
      }
    }
  }
  assert.ok(total<15000&&count>300,{total,count});
  assert.ok(min>1.55,{min});
  w.update(1/60,10,{x:-16,z:288});
  assert.equal(g.visible,true);
  assert.equal(d.lodStats().totalTiles,216);
  assert.ok(d.lodStats().activeDetail<=9);
  w.update(1/60,10,{x:0,z:33});
  assert.equal(g.visible,false);
  assert.equal(d.lodStats().residentDetailGeometries,0);
});

test('the offline ridge rock material and hero contact share the existing terrain/ribbon draws',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),d=world.district;
  const ground=d.terrain.coarseMesh,road=d.group.getObjectByName('District: road ribbons');
  const receiv=[ground.material,road.material];
  assert.deepEqual(d.contactReceivers,receiv);
  const existing=new Set();d.group.traverse(o=>{if(o.isMesh)existing.add(o);});
  const core=world.district.terrain.detailMeshes;
  assert.ok(core.every(o=>o.material===ground.material));
  const chain=createTerrainContactShadow(T,receiv);
  const at=chain.place(3.74,301.5);
  const key=receiv.map(m=>m.customProgramCacheKey());
  assert.notEqual(key[0],key[1]);
  assert.match(key[0],/arbuz-ridge-surface-v1-ground/);
  assert.match(key[1],/arbuz-ridge-surface-v1-road/);
  let texture;
  for(const m of receiv){
    const shader={
      uniforms:{},vertexShader:'#include <common>\n#include <worldpos_vertex>',
      fragmentShader:'#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>\n#include <opaque_fragment>'
    };
    m.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/varying vec2 vArbuzRidgeXZ/);
    assert.match(shader.vertexShader,/varying vec2 vHeroGroundXZ/);
    assert.match(shader.fragmentShader,/smoothstep\(278\.50, 287\.10/);
    assert.match(shader.fragmentShader,/roughnessFactor = mix\(roughnessFactor/);
    assert.match(shader.fragmentShader,/normal = normalize\(normal \+ ridgeTangent/);
    assert.match(shader.fragmentShader,/gl_FragColor\.rgb \*= 1\.0 - 0\.60 \* softContact/);
    const {arbuzRidgeMicro,heroContact}=shader.uniforms;
    assert.ok(arbuzRidgeMicro.value.isDataTexture);
    assert.equal(heroContact.value.z,at);
    if(texture)assert.equal(arbuzRidgeMicro.value,texture);
    else texture=arbuzRidgeMicro.value;
  }
  const recreated=createRidgeMicrotexture(T);
  assert.equal(texture.image.data.length,128*128*4);
  assert.deepEqual(texture.image.data,recreated.image.data);
  world.update(1/60,9,{x:6,z:302});
  d.group.traverse(o=>{if(o.isMesh)assert.ok(existing.has(o));});
  assert.equal(d.lodStats().createdMeshObjects,10);
  assert.ok(d.lodStats().activeDetail<=9);
});

test('the northern vista is one connected, non-playable horizon sewn to the exact terrain rim',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),d=world.district;
  const vista=d.group.getObjectByName('North: joined distant mountain terrain');
  assert.ok(vista?.isMesh&&!vista.isInstancedMesh);
  assert.equal(vista.material,d.terrain.coarseMesh.material);
  const g=vista.geometry,old=d.terrain.coarseMesh.geometry,which=g.userData.seamVertices;
  assert.equal(g.userData.terrainSeamVertices,172);
  assert.ok(g.index.count/3<4500);
  const position=g.attributes.position,seamZ=position.getZ(0);
  assert.ok(seamZ>DISTRICT_BOUNDS.maxZ+7.3);
  const sceneEdge=new Map();
  for(let i=0;i<old.attributes.position.count;i++)if(old.attributes.position.getZ(i)===seamZ)
    sceneEdge.set(old.attributes.position.getX(i),i);
  let exact=0;
  for(let i=0;i<which;i++){
    const key=position.getX(i),k=sceneEdge.get(key);
    assert.equal(position.getZ(i),seamZ);
    if(k===undefined)continue;
    exact++;
    for(const name of ['position','normal','uv','color']){
      const a=g.attributes[name],b=old.attributes[name];
      for(let j=0;j<a.itemSize;j++)assert.equal(a.array[i*a.itemSize+j],b.array[k*b.itemSize+j],{i,k,name,j});
    }
  }
  assert.equal(exact,172);
  const edgeCounts=new Map(),I=g.index.array;
  const E=(a,b)=>{const key=a<b?a+':'+b:b+':'+a;edgeCounts.set(key,(edgeCounts.get(key)??0)+1);};
  for(let i=0;i<I.length;i+=3){
    const a=I[i],b=I[i+1],c=I[i+2];
    E(a,b);E(b,c);E(c,a);
    // An upward orientable surface, no stacked walls or inverted triangles.
    const nx=(position.getZ(b)-position.getZ(a))*(position.getX(c)-position.getX(a))
      -(position.getX(b)-position.getX(a))*(position.getZ(c)-position.getZ(a));
    assert.ok(nx>.001,{a,b,c,nx});
  }
  for(const n of edgeCounts.values())assert.ok(n===1||n===2);
  for(let k=0;k<which-1;k++)assert.equal(edgeCounts.get(k+':'+(k+1)),1);
  const heights=Array.from({length:position.count},(_,i)=>position.getY(i));
  assert.ok(Math.max(...heights)-Math.min(...heights)>28);
  for(const [x,z] of [[-32,107],[25,90],[-16,288],[6,302],[0,33]]){
    world.update(1/60,9,{x,z});
    assert.equal(vista.visible,true);
    assert.ok(d.lodStats().activeDetail<=9);
    assert.equal(d.lodStats().createdMeshObjects,10);
  }
});

test('the inhabited roadside facade sits outside the timber, off the road and behind the original camera silhouette',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  w.update(1/60,8,{x:-24,z:86});scene.updateMatrixWorld(true);
  const parts=[];
  d.group.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Farmstead entry:'))parts.push(o);});
  const stock=['Timber lodges','Steep slate roofs'].map(n=>d.group.getObjectByName(n));
  assert.equal(stock[0].count,DISTRICT_HOUSES.length);
  assert.equal(d.group.getObjectByName('Farmstead footings').count,DISTRICT_HOUSES.length);
  for(const o of [...parts,...stock])o.material.side=T.DoubleSide;
  const [x0,z0,width,depth,,,turn]=DISTRICT_HOUSES[0],C=Math.cos(turn),S=Math.sin(turn),m=new T.Matrix4(),p=new T.Vector3();
  const windows=parts.find(o=>o.name==='Farmstead entry: window glow');
  assert.equal(windows.count,16);
  let front=0,roadFace=0;
  const pos=windows.geometry.attributes.position;
  for(let i=0;i<windows.count;i++){
    windows.getMatrixAt(i,m);
    let nearU=Infinity,nearV=Infinity;
    for(let j=0;j<pos.count;j++){
      p.fromBufferAttribute(pos,j).applyMatrix4(m);
      nearU=Math.min(nearU,(p.x-x0)*C-(p.z-z0)*S);
      nearV=Math.min(nearV,-(p.z-z0)*C-(p.x-x0)*S);
    }
    if(nearU>width*.5+.030)roadFace++;
    else if(nearV>depth*.5+.030)front++;
  }
  assert.equal(front,8);assert.equal(roadFace,8);
  let min=Infinity,triangles=0;
  for(const o of parts){
    const v=o.geometry.attributes.position;
    triangles+=o.count*(o.geometry.index?.count??v.count)/3;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      for(let j=0;j<v.count;j++){
        p.fromBufferAttribute(v,j).applyMatrix4(m);
        min=Math.min(min,districtRoadDistance(p.x,p.z));
      }
    }
  }
  assert.equal(parts.length,8);assert.ok(triangles<=1500);assert.ok(min>1.25,min);
  const pts=VILLAGE_PATH.slice(3,6);
  for(let k=1;k<pts.length;k++){
    const [ax,az]=pts[k-1],[bx,bz]=pts[k],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L*8);
    for(let i=0;i<=n;i++){
      const x=ax+dx*i/n,z=az+dz*i/n,y=terrainHeight(x,z);
      for(const o of [-1,0,1]){
        const X=x+dz/L*o,Z=z-dx/L*o,Y=terrainHeight(X,Z);
        const body=new T.Raycaster(new T.Vector3(X,Y+1.9,Z),new T.Vector3(0,-1,0),0,1.9);
        assert.equal(body.intersectObjects(parts,false).length,0,{x,z,o});
      }
      for(const a of [-.24,0,.24,Math.PI-.24,Math.PI,Math.PI+.24]){
        const yaw=Math.atan2(dx,dz)+a,cx=x-Math.sin(yaw)*5.75-Math.cos(yaw)*.69,cz=z-Math.cos(yaw)*5.75+Math.sin(yaw)*.69;
        const eye=new T.Vector3(cx,Math.max(y+3.04,terrainHeight(cx,cz)+1.3),cz);
        const v=new T.Vector3(x,y+1.03,z).sub(eye),distance=v.length(),ray=new T.Raycaster(eye,v.normalize(),0,distance);
        const cover=ray.intersectObjects(parts,false)[0];
        if(cover){
          const base=ray.intersectObjects(stock,false)[0];
          assert.ok(base&&base.distance<=cover.distance,{x,z,yaw});
        }
      }
    }
  }
});

test('laid garden rubble occupies the old boundary, seats into terrain and leaves the village road clear',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  w.update(1/60,8,{x:-22,z:82});scene.updateMatrixWorld(true);
  const pieces=[];
  d.group.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Garden boundary:'))pieces.push(o);});
  assert.equal(d.group.getObjectByName('Mossy garden wall'),undefined);
  assert.equal(pieces.length,4);
  let count=0,triangles=0,lo=Infinity,hi=-Infinity,road=Infinity,top=0,grounded=0,raised=0;
  const M=new T.Matrix4(),p=new T.Vector3(),step=Math.hypot(.61,.30),dx=-.61/step,dz=.30/step;
  for(const o of pieces){
    assert.equal(o.geometry.attributes.normal.count,o.geometry.attributes.position.count);
    assert.ok(o.geometry.attributes.color.count>0&&o.material.vertexColors);
    const a=o.geometry.attributes.position;
    triangles+=a.count*o.count/3;count+=o.count;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,M);
      let bottom=Infinity,peak=-Infinity;
      for(let j=0;j<a.count;j++){
        p.fromBufferAttribute(a,j).applyMatrix4(M);
        const dd=p.x+22.6,dz0=p.z-78.9,t=dd*dx+dz0*dz;
        assert.ok(Math.abs(dd*dz-dz0*dx)<.46,{x:p.x,z:p.z});
        lo=Math.min(lo,t);hi=Math.max(hi,t);
        road=Math.min(road,districtRoadDistance(p.x,p.z));
        const dy=p.y-terrainHeight(p.x,p.z);
        bottom=Math.min(bottom,dy);peak=Math.max(peak,dy);top=Math.max(top,dy);
      }
      if(bottom<-.012)grounded++;
      if(peak>.53)raised++;
    }
  }
  assert.ok(count>=27&&count<=44&&triangles<=2450,{count,triangles});
  assert.ok(lo>-.48&&lo<0&&hi>6.9&&hi<7.9,{lo,hi});
  assert.ok(road>2.82&&top<.76&&grounded>=11&&raised>=4,JSON.stringify({road,top,grounded,raised}));
  // Low straight-through camera sightline: behind and looking both ways.
  // No changes to collision/terrain; test the actual transformed new meshes.
  const pts=VILLAGE_PATH.slice(3,6);
  for(let k=1;k<pts.length;k++){
    const [ax,az]=pts[k-1],[bx,bz]=pts[k],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L*8);
    for(let i=0;i<=n;i++){
      const x=ax+dx*i/n,z=az+dz*i/n,y=terrainHeight(x,z);
      for(const a of [-.25,0,.25,Math.PI-.25,Math.PI,Math.PI+.25]){
        const yaw=Math.atan2(dx,dz)+a,cx=x-Math.sin(yaw)*5.75-Math.cos(yaw)*.69,cz=z-Math.cos(yaw)*5.75+Math.sin(yaw)*.69;
        const eye=new T.Vector3(cx,Math.max(y+3.04,terrainHeight(cx,cz)+1.3),cz);
        const v=new T.Vector3(x,y+1.03,z).sub(eye),distance=v.length(),ray=new T.Raycaster(eye,v.normalize(),0,distance);
        assert.equal(ray.intersectObjects(pieces,false).length,0,{x,z,yaw});
      }
    }
  }
});

test('produce stall has a real hanging valance and remains entirely on the old market island',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  w.update(1/60,8,{x:-33.1,z:110.3});scene.updateMatrixWorld(true);
  const parts=[];
  d.group.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Produce stall:'))parts.push(o);});
  assert.equal(parts.length,6);
  const produce=parts.find(o=>o.name==='Produce stall: apples and roots');
  assert.equal(produce.count,17);
  const fabric=parts.find(o=>o.name==='Produce stall: tailored linen');
  const hanging=parts.find(o=>o.name==='Produce stall: folded valance');
  assert.notEqual(fabric.geometry,hanging.geometry);
  assert.equal(fabric.material,hanging.material);
  assert.ok(fabric.material.map.isDataTexture);
  assert.equal(d.group.getObjectByName('Market: faded linen').count,8);
  let triangles=0,instances=0,min=Infinity;
  const S=MARKET_STALLS[0],C=Math.cos(S.yaw),Q=Math.sin(S.yaw),m=new T.Matrix4(),p=new T.Vector3();
  for(const o of parts){
    const a=o.geometry.attributes.position;instances+=o.count;triangles+=(o.geometry.index?.count??a.count)*o.count/3;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      for(let j=0;j<a.count;j++){
        p.fromBufferAttribute(a,j).applyMatrix4(m);
        const X=p.x-S.x,Z=p.z-S.z;
        assert.ok(Math.abs(X*C-Z*Q)<S.w*.571&&Math.abs(X*Q+Z*C)<S.d*.536,{X,Z});
        min=Math.min(min,districtRoadDistance(p.x,p.z));
      }
    }
  }
  assert.equal(instances,67);assert.ok(triangles<=2700,triangles);assert.ok(min>2.40,min);
  for(const [x,z,yaw] of [[-34.4,111.8,.70],[-35.6,116.3,.2],[-27.4,121.4,2.33],[-24.1,116.4,3.27],[-23.7,111,-.06]]){
    const y=terrainHeight(x,z),cx=x-Math.sin(yaw)*5.75-Math.cos(yaw)*.69,cz=z-Math.cos(yaw)*5.75+Math.sin(yaw)*.69;
    const eye=new T.Vector3(cx,Math.max(y+3.04,terrainHeight(cx,cz)+1.3),cz);
    const aim=new T.Vector3(x,y+1.03,z).sub(eye),dist=aim.length();
    assert.equal(new T.Raycaster(eye,aim.normalize(),.12,dist).intersectObjects(parts,false).length,0,{x,z,yaw});
  }
});

test('working yards connect the two village lanes without reshaping their intact road strips',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  const yard=d.group.getObjectByName('Village: connected working yards'),B=VILLAGE_WORKBENCH;
  assert.ok(yard);
  assert.ok(VILLAGE_YARDS.every(q=>yardCover(q.x,q.z)>.95));
  assert.equal(yardCover(25,90),0);
  const objects=yard.children,names=objects.map(o=>o.name);
  assert.ok(names.includes('Village yards: fitted garden furrows'));
  assert.ok(names.includes('Village yards: chipped drain and sett remnants'));
  assert.ok(names.includes('Village yards: edge grasses'));
  assert.ok(names.includes('Village yards: braced workbench'));
  assert.ok(objects.length<=8);
  const bench=yard.getObjectByName('Village yards: braced workbench');
  assert.ok(bench.count>=18);
  const M=new T.Matrix4(),p=new T.Vector3(),u=new T.Vector3(),frame=new T.Vector3();
  const b=bench.geometry.attributes.position,C=Math.cos(B.yaw),S=Math.sin(B.yaw);
  let raised=0,low=0,minD=Infinity;
  for(let i=0;i<bench.count;i++){
    bench.getMatrixAt(i,M);let bottom=Infinity,top=-Infinity;
    for(let j=0;j<b.count;j++){
      p.fromBufferAttribute(b,j).applyMatrix4(M).applyMatrix4(bench.matrixWorld);
      const X=p.x-B.x,Z=p.z-B.z,Y=p.y-terrainHeight(p.x,p.z);
      assert.ok(Math.abs(X*C-Z*S)<=B.width*.5+1e-5,{X,Z});
      assert.ok(Math.abs(X*S+Z*C)<=B.depth*.5+1e-5,{X,Z});
      minD=Math.min(minD,shortcutDistance(p.x,p.z));
      assert.ok(districtRoadDistance(p.x,p.z)>3.8);
      bottom=Math.min(bottom,Y);top=Math.max(top,Y);
    }
    if(bottom<0)low++;
    if(top>.64)raised++;
  }
  assert.ok(low>=4&&raised>=5);assert.ok(minD>1.32,minD);
  let grade=0,cross=0,threeYardRays=0;
  w.update(1/60,4,{x:-27.25,z:94.7});scene.updateMatrixWorld(true);
  const walk=VILLAGE_SHORTCUT;
  for(let i=1;i<walk.length;i++){
    const [x0,z0]=walk[i-1],[x1,z1]=walk[i],dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),N=Math.ceil(L*18);
    for(let j=0;j<N;j++){
      const t=j/N,x=x0+dx*t,z=z0+dz*t;
      for(const side of [-1,-.70,0,.70,1]){
        const X=x+side*dz/L,Z=z-side*dx/L,y=terrainHeight(X,Z),next=terrainHeight(X+dx/N,Z+dz/N);
        grade=Math.max(grade,Math.abs(next-y)*N/L);
        if(j%2===0&&Math.abs(side)<=.70){
          const r=new T.Raycaster(frame.set(X,y+1.8,Z),u.set(0,-1,0),0,1.72);
          assert.equal(r.intersectObjects(objects,false).length,0,{X,Z,side});
          threeYardRays++;
        }
      }
      cross=Math.max(cross,Math.abs(terrainHeight(x+dz/L,z-dx/L)-terrainHeight(x-dz/L,z+dx/L))*.5);
    }
  }
  assert.ok(grade<.10&&cross<.07&&threeYardRays>350,{grade,cross,threeYardRays});
  for(const [x,z] of [[-27.65,90.75],[-22.05,103.5],[-35.6,116.3]]){
    assert.equal(gradeShortcut(x,z,12,districtRoadDistance(x,z)),12);
    w.update(1/60,5,{x,z});
    assert.ok(d.lodStats().activeDetail<=9);
  }
});

test('the creek slate replacements remain seated in one small instance batch',()=>{
  const world=createWorld({THREE:T,scene:new T.Scene()});
  const rock=world.district.group.getObjectByName('Creek-bank glacial scars');
  assert.ok(rock.isInstancedMesh&&rock.count===7);
  const pos=rock.geometry.attributes.position,tex=rock.material.map.image;
  assert.equal(pos.count/3,76);
  assert.equal(tex.data.length,128*128*4);
  const vertex=new T.Vector3(),model=new T.Matrix4();
  for(let i=0;i<rock.count;i++){
    rock.getMatrixAt(i,model);
    let bottom=Infinity,top=-Infinity;
    for(let j=0;j<pos.count;j++){
      vertex.fromBufferAttribute(pos,j).applyMatrix4(model);
      const clearance=vertex.y-terrainHeight(vertex.x,vertex.z);
      bottom=Math.min(bottom,clearance);top=Math.max(top,clearance);
    }
    assert.ok(bottom<-.055&&top>.1,'the stone crosses the real terrain rather than floating');
  }
});

test('the wooded saddle trail meets a grounded, open-throat charcoal kiln inside the existing district',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  w.update(1/60,4,{x:5.65,z:165.1});scene.updateMatrixWorld(true);
  const group=d.group.getObjectByName('Wooded saddle: abandoned charcoal kiln');
  assert.ok(group&&group.visible);assert.ok(group.children.length<=7);
  assert.equal(gradeCharcoalSpur(14.3,160,25,0),25);
  assert.equal(charcoalCover(-32,107),0);
  assert.ok(charcoalCover(4.0,165.1)>.94);
  const M=new T.Matrix4(),v=new T.Vector3();
  let masonry=0,roots=0,tri=0;
  for(const o of group.children){
    const a=o.geometry.attributes.position,N=o.isInstancedMesh?o.count:1;
    tri+=(o.geometry.index?.count??a.count)*N/3;
    if(!o.name.startsWith('Charcoal kiln: chipped masonry '))continue;
    for(let j=0;j<N;j++){
      o.getMatrixAt(j,M);const p=new T.Vector3().setFromMatrixPosition(M);
      const pts=Array.from({length:a.count},(_,i)=>new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(M));
      if(!CHARCOAL_KILN_WALLS.some(b=>Math.abs(p.x-b.x)<=b.width*.5&&Math.abs(p.z-b.z)<=b.depth*.5)){
        assert.ok(Math.max(...pts.map(q=>q.y-terrainHeight(q.x,q.z)))<.145);
        continue;
      }
      const accepted=CHARCOAL_KILN_WALLS.find(b=>pts.every(q=>Math.abs(q.x-b.x)<=b.width*.5+.001&&Math.abs(q.z-b.z)<=b.depth*.5+.001));
      assert.ok(accepted,{name:o.name,p});masonry++;
      if(pts.some(q=>q.y<terrainHeight(q.x,q.z)))roots++;
    }
  }
  assert.ok(tri<=7000&&masonry>=70&&roots>=12,{tri,masonry,roots});
  let grade=0,bodyRays=0;
  for(let i=1;i<CHARCOAL_SPUR.length;i++){
    const [ax,az]=CHARCOAL_SPUR[i-1],[bx,bz]=CHARCOAL_SPUR[i],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),N=Math.ceil(L*22);
    for(let j=0;j<N;j++){
      const x=ax+dx*j/N,z=az+dz*j/N;
      for(const side of [-.68,0,.68]){
        const X=x+side*dz/L,Z=z-side*dx/L,y=terrainHeight(X,Z),next=terrainHeight(X+dx/N,Z+dz/N);
        grade=Math.max(grade,Math.abs(next-y)*N/L);
        if(j%2===0){
          const ray=new T.Raycaster(v.set(X,y+1.75,Z),new T.Vector3(0,-1,0),0,1.59);
          assert.equal(ray.intersectObjects(group.children,false).length,0,{X,Z,side});bodyRays++;
        }
      }
    }
  }
  assert.ok(grade<.21&&bodyRays>=300,{grade,bodyRays});
  assert.ok(d.lodStats().activeDetail<=9);
});

test('the slate tarn footpath and shelter mouth stay on the dry bank',async()=>{
  const {TARN_LANDING_TRAIL,TARN_LANDING_INTERIOR,gradeTarnLanding}=await import('./src/environment/tarn-landing-layout.js');
  const {SLATE_TARN}=await import('./src/environment/slate-tarn.js');
  assert.deepEqual(TARN_LANDING_TRAIL[0],TARN_EXTENSION.at(-1));
  for(const path of [TARN_LANDING_TRAIL,TARN_LANDING_INTERIOR]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz);
      const n=Math.ceil(len/.09);
      for(const w of [-.55,0,.55]){
        let prev=null;
        for(let j=0;j<=n;j++){
          const X=x+dx*j/n-dz/len*w,Z=z+dz*j/n+dx/len*w,h=terrainHeight(X,Z);
          assert.ok(h>SLATE_TARN.level+.28,{X,Z,h});
          if(prev!==null)assert.ok(Math.abs(h-prev)/(len/n)<.37,{X,Z,h,prev});
          prev=h;
        }
      }
    }
  }
  for(const h of [.98,1.8,SLATE_TARN.level])assert.equal(gradeTarnLanding(-24.5,223.1,h,10),h);
  for(const x of [-8.3,-8,-7.7])assert.equal(gradeTarnLanding(x,216.7,4.88,.95),4.88);
});

test('the dry tarn landing skirts the old shore rocks and has a walkable shelter entrance',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  w.update(1/60,4,{x:-23.65,z:223.2});scene.updateMatrixWorld(true);
  const landing=d.group.getObjectByName('Slate tarn: north-bank landing');
  assert.ok(landing&&landing.parent.visible);
  assert.ok(tarnLandingCover(-23.65,223.2)>.95);
  assert.equal(gradeTarnLanding(-24.6,222.8,SLATE_TARN.level,9),SLATE_TARN.level);
  assert.equal(gradeTarnLanding(-8,216.7,9,0),9);
  assert.ok(landing.children.length<=9);
  const roof=landing.getObjectByName('Tarn shelter: overlapping shake roof');
  const wood=landing.getObjectByName('Tarn shelter: split weathered timbers');
  assert.ok(roof?.isInstancedMesh&&wood?.isInstancedMesh);
  assert.ok(landing.getObjectByName('Tarn shelter: slack mended net')?.count>=140);
  const M=new T.Matrix4(),v=new T.Vector3(),start=new T.Vector3();
  const clearance=(x,z)=>Math.min(...TARN_SHELTER_SOLIDS.map(R=>Math.hypot(
    Math.max(0,Math.abs(x-R.x)-R.width*.5),Math.max(0,Math.abs(z-R.z)-R.depth*.5))));
  let triangles=0,foot=0;
  for(const o of landing.children){
    const a=o.geometry.attributes.position,n=o.isInstancedMesh?o.count:1;
    triangles+=n*(o.geometry.index?.count??a.count)/3;
    if(o===roof||o===wood)for(let i=0;i<n;i++){
      o.getMatrixAt(i,M);
      for(let j=0;j<a.count;j++){
        v.fromBufferAttribute(a,j).applyMatrix4(M);
        const y=v.y-terrainHeight(v.x,v.z);
        if(o===roof)assert.ok(y>2.34,{x:v.x,z:v.z,y});
        else if(y<1.85&&y>.21){
          foot++;assert.ok(clearance(v.x,v.z)<.018,{x:v.x,z:v.z});
        }
      }
    }
  }
  assert.ok(triangles<8000&&foot>=120,{triangles,foot});
  const nearby=[...landing.children,d.group.getObjectByName('Slate tarn: shore outcrops'),d.group.getObjectByName('Slate tarn: water under the banks')];
  let g=0,n=0;
  for(const path of [TARN_LANDING_TRAIL,TARN_LANDING_INTERIOR]){
    for(let i=1;i<path.length;i++){
      const [ax,az]=path[i-1],[bx,bz]=path[i],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),parts=Math.ceil(L*22);
      for(let k=0;k<parts;k++)for(const side of [-.58,0,.58]){
        const x=ax+dx*k/parts+dz/L*side,z=az+dz*k/parts-dx/L*side,y=terrainHeight(x,z);
        const slope=Math.abs(y-terrainHeight(x+dx/parts,z+dz/parts))*parts/L;
        g=Math.max(g,slope);assert.ok(y>SLATE_TARN.level+.40,{x,z,y});
        if(k%2!==0)continue;
        const ray=new T.Raycaster(start.set(x,y+2.17,z),v.set(0,-1,0),0,2.03);
        assert.equal(ray.intersectObjects(nearby,false).length,0,{x,z,side});n++;
      }
    }
  }
  assert.ok(g<.275&&n>=620,{g,n});
  assert.ok(d.lodStats().activeDetail<=9);
});

test('the wind-shaped tarn grove keeps an instanced canopy away from the traveled shore',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  const grove=d.group.getObjectByName('Slate tarn: wind-shaped shoreline grove');
  assert.ok(grove);
  const draws=[];
  grove.traverse(o=>{if(o.isMesh)draws.push(o);});
  assert.ok(draws.length>=2&&draws.length<=8);
  assert.ok(draws.every(o=>o.isInstancedMesh&&o.count>0));
  assert.ok(draws.every(o=>o.geometry.getAttribute('position').array.every(Number.isFinite)),
    'Shoreline pine vertices must stay finite, including the tip ring');
  const crowns=draws.filter(o=>o.name==='Pine branches'),stems=draws.filter(o=>o.name==='Pine trunks');
  const treeCount=stems.reduce((s,o)=>s+o.count,0);
  assert.ok(treeCount>=8&&treeCount<=35,treeCount);
  assert.ok(crowns.length&&crowns.every(o=>o.material.alphaTest>0&&!o.material.transparent));
  const tris=draws.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)*o.count/3,0);
  assert.ok(tris<=24000,tris);
  w.update(1/60,4,{x:17,z:153});
  assert.equal(grove.parent.visible,false);
  w.update(1/60,4,{x:-20,z:221});
  assert.equal(grove.parent.visible,true);
  scene.updateMatrixWorld(true);
  let checked=0;
  for(const path of [TARN_EXTENSION,TARN_LANDING_TRAIL,TARN_LANDING_INTERIOR,[TARN_EXTENSION.at(-1),...CAIRN_EXTENSION.slice(0,3)]]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz),step=Math.ceil(len*4);
      for(let j=0;j<=step;j++)for(const off of [-.57,0,.57]){
        const X=x+dx*j/step+dz/len*off,Z=z+dz*j/step-dx/len*off,h=terrainHeight(X,Z);
        const ray=new T.Raycaster(new T.Vector3(X,h+1.98,Z),new T.Vector3(0,-1,0),0,1.9);
        assert.equal(ray.intersectObjects(draws,false).length,0,JSON.stringify({X,Z}));
        checked++;
      }
    }
  }
  assert.ok(checked>500);
});

test('the valley alternative joins existing roads with a continuous dry grade',async()=>{
  const {VALLEY_LINK,gradeValleyLink,valleyLinkCover}=await import('./src/environment/valley-link-layout.js');
  const h=terrainHeight,end=VALLEY_LINK.at(-1),west=VALLEY_LINK[0];
  assert.deepEqual(end,SADDLE_EXTENSION[4]);
  assert.ok(districtRoadDistance(west[0],west[1])<.07);
  assert.ok(valleyLinkCover(...VALLEY_LINK[7])>.95);
  assert.equal(gradeValleyLink(0,151,17,12),17);
  for(const point of [west,end,...VALLEY_LINK]){
    assert.equal(gradeValleyLink(...point,19.75,.95),19.75);
  }
  let length=0,peak=0,transverse=0;
  for(let i=1;i<VALLEY_LINK.length;i++){
    const [ax,az]=VALLEY_LINK[i-1],[bx,bz]=VALLEY_LINK[i];
    const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L*14);
    length+=L;
    for(const off of [-.8,0,.8]){
      let last=null;
      for(let j=0;j<=n;j++){
        const x=ax+dx*j/n+dz/L*off,z=az+dz*j/n-dx/L*off,y=h(x,z);
        assert.ok(Number.isFinite(y)&&z<149&&x>DISTRICT_BOUNDS.minX&&x<DISTRICT_BOUNDS.maxX);
        if(last!==null)peak=Math.max(peak,Math.abs(y-last)*n/L);
        transverse=Math.max(transverse,Math.abs(y-h(x+dz/L*.08,z-dx/L*.08))/.08);
        last=y;
      }
    }
  }
  assert.ok(length>50&&length<65,length);
  assert.ok(peak<.31&&transverse<.33,JSON.stringify({peak,transverse}));
});

test('north of the old terrain seam the walker still stands on fine tiles from the same bounded pool',()=>{
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  const horizon=d.group.getObjectByName('North: joined distant mountain terrain');
  assert.ok(horizon.geometry.getAttribute('position').getZ(0)>438.30);
  const points=[[6,302],[10,308],[12,317],[15,326.44125],[15,326.44135],[16,338],[13,348],[8.5,358],[8,366.98],[8,367.02],[6,374.38],[6,374.40],[8,399.0],[-53.9,419.98],[53.9,419.98],[6,302]];
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const [x,z] of points){
    w.update(1/60,4,{x,z});scene.updateMatrixWorld(true);
    const y=terrainHeight(x,z);ray.ray.origin.set(x,100,z);
    const stats=d.lodStats(),fine=d.terrain.detailMeshes.filter(o=>o.visible);
    assert.equal(stats.totalTiles,216);
    assert.equal(stats.createdMeshObjects,10);assert.equal(stats.farMeshObjects,1);
    assert.equal(stats.activeDetail,fine.length);assert.ok(stats.activeDetail>0&&stats.activeDetail<=9);
    const hit=ray.intersectObjects(fine,false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-(y-.015))<.12,JSON.stringify({x,z,y,meshY:hit?.point.y}));
    assert.equal(ray.intersectObject(horizon,false).length,0);
  }
  w.update(1/60,4,{x:0,z:33});
  assert.equal(d.lodStats().residentDetailGeometries,0);
});

test('the ridge descent follows one continuous grade from the old loop to the new overlook',async()=>{
  const {MERIDIAN_BASIN_TRAIL,MERIDIAN_BASIN_MAX_Z}=await import('./src/environment/meridian-basin.js');
  const route=MERIDIAN_BASIN_TRAIL;
  assert.deepEqual(route[0],[6,302]);
  assert.ok(route.at(-1)[1]>354&&route.at(-1)[1]<MERIDIAN_BASIN_MAX_Z-5);
  let length=0,long=0,cross=0;
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z,L=Math.hypot(dx,dz),n=Math.ceil(L*15);
    length+=L;
    const slopes=[-.65,0,.65];
    let prev=null;
    for(let j=0;j<=n;j++){
      const ys=slopes.map(o=>terrainHeight(x+j*dx/n+o*dz/L,z+j*dz/n-o*dx/L));
      assert.ok(ys.every(Number.isFinite));
      if(prev)long=Math.max(long,...ys.map((y,k)=>Math.abs(y-prev[k])*n/L));
      cross=Math.max(cross,Math.abs(ys.at(-1)-ys[0])/1.30);
      prev=ys;
    }
  }
  assert.ok(length>=58&&length<69,length);
  assert.ok(long<.33&&cross<.32,JSON.stringify({long,cross}));
  const heights=route.map(p=>terrainHeight(...p));
  assert.ok(Math.max(...heights)-Math.min(...heights)>4.0,heights);
  assert.ok(heights.at(-1)>Math.min(...heights)+.50,heights);
});

test('first northern seam keeps the running lane clear of new pines and old ridge stones',async()=>{
  const {MERIDIAN_BASIN_TRAIL:route}=await import('./src/environment/meridian-basin.js');
  const scene=new T.Scene(),w=createWorld({THREE:T,scene}),d=w.district;
  const basin=d.group.getObjectByName('Seventh sector: north meridian basin'),ridge=d.group.getObjectByName('Sixth sector: high meridian road');
  assert.ok(basin&&ridge);
  const pines=basin.getObjectByName('Meridian basin: sparse ridge pines'),solid=[];
  assert.ok(pines.children.length>=2&&pines.children.length<=4);
  for(const o of pines.children)assert.ok(o.isInstancedMesh&&o.geometry.attributes.position.array.every(Number.isFinite));
  basin.traverse(o=>{
    if(o.isInstancedMesh&&(o.name==='Pine trunks'||/slate|coping/.test(o.name)))solid.push(o);
  });
  const foliage=ridge.getObjectByName('Ridge surface: leeward dry grasses');
  assert.ok(foliage?.isInstancedMesh);
  ridge.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Ridge surface:')&&o!==foliage)solid.push(o);});
  w.update(1/60,4,{x:15.9,z:327.3});scene.updateMatrixWorld(true);
  for(const o of solid)o.material.side=T.DoubleSide;
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.68);
  for(let i=1;i<route.length;i++){
    const [ax,az]=route[i-1],[bx,bz]=route[i],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L*13);
    for(let j=0;j<=n;j++)for(const o of [-.64,0,.64]){
      const x=ax+j*dx/n+o*dz/L,z=az+j*dz/n-o*dx/L,y=terrainHeight(x,z);
      ray.ray.origin.set(x,y+1.83,z);
      assert.equal(ray.intersectObjects(solid,false).length,0,JSON.stringify({x,z}));
      // Soft painted grass may brush the boots; it cannot screen the walk.
      for(const hit of ray.intersectObject(foliage,false))assert.ok(hit.point.y-y<.46,JSON.stringify({x,z,y:hit.point.y-y}));
    }
  }
  w.update(1/60,4,{x:0,z:33});assert.equal(basin.visible,false);
});

test('wind saddle is a continuous, bounded playable extension beyond the old render seam',async()=>{
  const {WIND_SADDLE_TRAIL:route,WIND_SADDLE_LOOKOUT:lookout}=await import('./src/environment/wind-saddle.js');
  assert.deepEqual(route[0],[8.6,357.8]);
  assert.deepEqual(route.at(-1),[lookout.x,lookout.z]);
  assert.ok(lookout.z>407&&lookout.z<DISTRICT_BOUNDS.maxZ-4);
  let length=0,grade=0,cross=0;
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z,len=Math.hypot(dx,dz),n=Math.ceil(len*15);
    length+=len;
    let last;
    for(let k=0;k<=n;k++){
      const px=x+k/n*dx,pz=z+k/n*dz;
      const vals=[-.65,0,.65].map(o=>terrainHeight(px+dz/len*o,pz-dx/len*o));
      assert.ok(vals.every(Number.isFinite));
      if(pz>367.8){
        if(last)grade=Math.max(grade,...vals.map((y,i)=>Math.abs(y-last[i])*n/len));
        cross=Math.max(cross,Math.abs(vals[2]-vals[0])/1.3);
      }
      last=vals;
    }
  }
  assert.ok(length>46&&length<72,{length});
  assert.ok(grade<.34&&cross<.35,{grade,cross});
});

test('wind saddle fades into both old side slopes without a height step',()=>{
  let jump=0;
  for(const x of [-45,49])for(let z=367;z<=438;z+=.25){
    jump=Math.max(jump,Math.abs(terrainHeight(x-.0001,z)-terrainHeight(x+.0001,z)));
  }
  assert.ok(jump<.001,jump);
});

test('the forest seep is an animated rock-fed spill with a dry approach',async()=>{
  const {createForestSeep,forestSeepCover,FOREST_SEEP_TRAIL}=await import('./src/environment/forest-seep.js');
  const {terrainHeight}=await import('./src/world.js');
  const root=new T.Group(),site=createForestSeep(T,root,{height:terrainHeight,grain:null});
  const water=site.group.children.find(m=>m.isMesh&&m.material.isShaderMaterial);
  assert.ok(water&&site.group.children.length<=3);
  const pos=water.geometry.attributes.position;
  assert.ok(pos.count<500&&water.geometry.index.count<=2400&&!water.material.depthWrite);
  const before=Array.from(pos.array),uv=water.geometry.attributes.uv;
  let lifted=0,crest=0;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const relief=y-terrainHeight(x,z);
    if(uv.getY(i)<.75)assert.ok(Math.abs(relief-.031)<.004,[x,y,z]);
    else {assert.ok(relief>0&&relief<.96,[x,y,z,relief]);if(relief>.15)lifted++;crest=Math.max(crest,relief);}
    for(const [u,v] of FOREST_SEEP_TRAIL)assert.ok(Math.hypot(x-u,z-v)>.59,[x,z,u,v]);
  }
  assert.equal(water.geometry.index.count,2016);
  assert.ok(lifted>=50&&crest>.85&&crest<.95);
  site.update(32.5);assert.equal(water.material.uniforms.uTime.value,32.5);
  assert.deepEqual(before,Array.from(pos.array));
  assert.equal(forestSeepCover(0,60),0);
  assert.equal(forestSeepCover(-20,84),0);
});

test('ford crowns are local needle batches and keep the existing rooted placements',async()=>{
  const {fitsFordPines}=await import('./src/environment/ford-pines.js');
  const {createNorthDistrict,northDistrictHeight}=await import('./src/environment/north-district.js');
  const district=createNorthDistrict({THREE:T,scene:new T.Scene(),height:northDistrictHeight,grain:null});
  const sector=district.group.getObjectByName('Second sector: wooded saddle');
  const stand=sector.getObjectByName('Ford: open layered bank crowns');
  const trunks=sector.getObjectByName('Pine trunks'),seeded=new Map(),v=new T.Vector3(),m=new T.Matrix4();
  assert.ok(trunks?.isInstancedMesh&&stand?.children.length===3);
  const key=({x,z})=>x.toFixed(4)+':'+z.toFixed(4);
  for(let i=0;i<trunks.count;i++){
    trunks.getMatrixAt(i,m);v.setFromMatrixPosition(m);
    const retainedKiln=v.x>-.4&&v.x<10.5&&v.z>156.8&&v.z<168.7;
    if(!retainedKiln&&fitsFordPines(v.x,v.z))seeded.set(key(v),[v.x,v.z]);
  }
  assert.ok(seeded.size>5&&seeded.size<=12);
  const seen=new Set();
  for(const mesh of stand.children){
    assert.ok(mesh.isInstancedMesh&&mesh.name==='Pine branches'&&mesh.material.alphaTest>.2);
    assert.ok(mesh.geometry.groups.length===0&&mesh.geometry.index.count<=840);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);
      assert.ok(Math.abs(v.y-northDistrictHeight(v.x,v.z))<.0001);
      assert.ok(seeded.has(key(v))&&!seen.has(key(v)));
      seen.add(key(v));
    }
  }
  assert.equal(seen.size,seeded.size);
  assert.equal(fitsFordPines(21,336),false);
});

test('ford runoff advances through the normal world clock without moving the river or the crossing',()=>{
  const world=createWorld({THREE:T,scene:new T.Scene()});
  const {group}=world.district;
  const water=group.getObjectByName('Wooded saddle: shallow creek');
  const ford=group.getObjectByName('Wooded saddle: dressed stone ford');
  assert.ok(water?.material.isShaderMaterial&&water.material.transparent&&!water.material.depthWrite&&water.material.fog);
  assert.equal(water.geometry.index.count,728*3);
  const pos=water.geometry.attributes.position,profile=water.geometry.attributes.creekProfile;
  assert.equal(profile.count,pos.count);
  let deepest=0;
  for(let i=0;i<pos.count;i++){
    const depth=profile.getY(i);
    assert.ok(depth>=0&&profile.getX(i)>=-1&&profile.getX(i)<=1);
    deepest=Math.max(deepest,depth);
  }
  assert.ok(deepest>.10&&deepest<1);
  const bank=Array.from(pos.array),deck=Array.from(ford.instanceMatrix.array);
  const clock=water.material.uniforms.uCreekTime;
  world.update(1/60,12.3,{x:17,z:152.8});
  assert.equal(clock.value,12.3);
  world.update(1/60,12.65,{x:17,z:152.8});
  assert.equal(clock.value,12.65);
  world.update(1/60,50,{x:0,z:45});
  assert.equal(clock.value,12.65);
  assert.deepEqual(Array.from(pos.array),bank);
  assert.deepEqual(Array.from(ford.instanceMatrix.array),deck);
});

test('western village crown profiles reuse only their existing rooted trees',async()=>{
  const {fitsVillageCanopy}=await import('./src/environment/village-canopy.js');
  const d=createWorld({THREE:T,scene:new T.Scene()}).district;
  const roots=d.group.getObjectByName('Village approach: feathered fir canopy');
  const trunk=roots.parent.children.find(o=>o.name==='Pine trunks');
  const v=new T.Vector3(),m=new T.Matrix4(),want=new Set(),seen=new Set();
  const tag=()=>v.x.toFixed(3)+':'+v.z.toFixed(3);
  // The setback tree kept its original crown even after its root moved
  // beyond the generator's 8m selection horizon. Pin both sites so the
  // membership check still rejects any unrelated tree with this profile.
  const setback='-8.550:84.600',original=[-12.101,81.475];
  let moved=0;
  for(let i=0;i<trunk.count;i++){
    trunk.getMatrixAt(i,m);v.setFromMatrixPosition(m);
    const isSetback=tag()===setback;
    if(isSetback){moved++;assert.ok(districtRoadDistance(v.x,v.z)>8);}
    const [x,z]=isSetback?original:[v.x,v.z];
    const d=districtRoadDistance(x,z);
    if(d<=8&&fitsVillageCanopy(x,z,d))want.add(tag());
  }
  assert.equal(moved,1);
  assert.equal(want.size,19);
  assert.equal(roots.children.length,3);
  for(const mesh of roots.children){
    assert.ok(mesh.isInstancedMesh&&mesh.material.alphaTest>.2&&!mesh.material.transparent);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);
      assert.ok(Math.abs(v.y-terrainHeight(v.x,v.z))<.0001);
      assert.ok(want.has(tag())&&!seen.has(tag()));seen.add(tag());
    }
  }
  assert.deepEqual(seen,want);
});

test('mineral bedding stays off both northern roads and their playable connectors',async()=>{
  const {northForkFaceMask}=await import('./src/environment/north-fork-mineral-face.js');
  const {FORK_PORTAGE}=await import('./src/environment/fork-portage.js');
  const {FORK_CUT}=await import('./src/environment/fork-breach.js');
  for(const road of [CAIRN_EXTENSION,WINDFALL_TRACK,WATCH_POST_TRACK,FORK_PORTAGE,FORK_CUT])for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],[a,b]=road[i],dx=a-x,dz=b-z,n=Math.hypot(dx,dz),samples=Math.ceil(n*12);
    for(let j=0;j<=samples;j++)for(const offset of [-2.1,-1.05,0,1.05,2.1]){
      const px=x+dx*j/samples+dz*offset/n,pz=z+dz*j/samples-dx*offset/n;
      assert.equal(northForkFaceMask(px,pz),0,{px,pz});
    }
  }
  let strength=0;
  for(let x=10;x<=21;x+=.25)for(let z=252;z<=267;z+=.25)strength=Math.max(strength,northForkFaceMask(x,z));
  assert.ok(strength>.38,'the bedding should still show in at least part of its intended rock footprint');
  assert.equal(northForkFaceMask(-31.3,106),0);
});

test('broken fork branches give with the impact and settle on the same footprint',async()=>{
  const {createForkBreach}=await import('./src/environment/fork-breach.js');
  const base=new T.Group(),fx=createForkBreach(T,base,{height:terrainHeight,grain:null});
  const sticks=base.children[0].children.filter(o=>o.isGroup);
  assert.equal(sticks.length,7);
  const pose=(age,dir)=>{
    fx.update(10+age,true,10,dir);
    return sticks.map(o=>[...o.position.toArray(),...o.rotation.toArray()]);
  };
  assert.deepEqual(pose(0,1),pose(0,-1));
  const left=pose(.1,1),right=pose(.1,-1),unbiased=pose(.1,0);
  for(let j=0;j<sticks.length;j++){
    assert.ok(left[j][0]-unbiased[j][0]>.23);
    assert.ok(unbiased[j][0]-right[j][0]>.23);
    assert.equal(left[j][2],right[j][2]);
  }
  assert.deepEqual(pose(.30,1),pose(.30,-1));
  assert.deepEqual(pose(.60,1),pose(.60,-1));
});

test('waystation weathering changes only its three masonry batches',async()=>{
  const {createMeridianWaystation}=await import('./src/environment/meridian-waystation.js');
  const {installMeridianMasonryWeathering}=await import('./src/environment/meridian-masonry-weathering.js');
  const root=new T.Group();createMeridianWaystation(T,root,{height:terrainHeight,grain:null});
  const before=new Map();
  root.traverse(o=>{
    if(o.isMesh)before.set(o,{material:o.material,geometry:o.geometry,matrix:o.isInstancedMesh?Array.from(o.instanceMatrix.array):null});
  });
  installMeridianMasonryWeathering(root);
  const altered=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    const old=before.get(o);
    assert.ok(old);assert.equal(o.geometry,old.geometry);
    if(o.isInstancedMesh)assert.deepEqual(Array.from(o.instanceMatrix.array),old.matrix);
    if(o.material!==old.material){
      assert.match(o.material.customProgramCacheKey(),/meridian-masonry-weathering/);
      assert.equal(o.material.depthWrite,old.material.depthWrite);
      altered.push(o.name);
    }
  });
  assert.deepEqual(altered.sort(),['A','B','C'].map(id=>'Waystation: fractured masonry '+id));
});

test('coarse terrain submits only potentially visible rows and resets the shared draw range',()=>{
 const scene=new T.Scene(),material=new T.MeshStandardMaterial();
 const t=createTerrainTiles(T,scene,{left:-48,top:0,dx:1,dz:1,xSegments:96,zSegments:204,
   columns:8,rows:12,tilesXStep:12,tilesZStep:17,material,
   height:(x,z)=>3*Math.sin(x*.12)+4*Math.cos(z*.049),shade:(x,z,y,c)=>c.setRGB(.3,.42,.47)});
 const mesh=t.coarseMesh,g=mesh.geometry,list=g.index.array,p=g.attributes.position;
 const clip=new T.Matrix4(),f=new T.Frustum(),box=new T.Box3(),pt=new T.Vector3();
 const cam=new T.PerspectiveCamera(48,1.6,.12,76);
 let excluded=0,retained=0;
 for(const [x,z] of [[0,7],[6,74],[-10,182]]){
   t.update({x,z});scene.updateMatrixWorld(true);
   const entire=g.drawRange.count, version=g.index.version;
   for(const aspect of [1,2.4,3.2])for(const [yaw,pitch] of [[0,0],[.93,.25],[2.4,-.33],[-2.7,.48]]){
     cam.position.set(x+3,12,z);cam.aspect=aspect;
     cam.lookAt(x+3+Math.sin(yaw)*10,12+Math.sin(pitch)*10,z+Math.cos(yaw)*10);
     cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
     clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mesh.matrixWorld);
     f.setFromProjectionMatrix(clip,cam.coordinateSystem,cam.reversedDepth);
     mesh.onBeforeRender({},scene,cam,g,material,null);
     const {start,count}=g.drawRange;
     assert.ok(start>=0&&count>=0&&count+start<=entire);
     assert.equal(g.index.version,version);
     retained+=count;
     for(let i=0;i<entire;i+=3){
       if(i>=start&&i<start+count)continue;
       box.makeEmpty();
       for(let k=0;k<3;k++)box.expandByPoint(pt.fromBufferAttribute(p,list[i+k]));
       assert.equal(f.intersectsBox(box),false,{x,z,aspect,yaw,pitch,i});
       excluded+=3;
     }
     mesh.onAfterRender({},scene,cam,g,material,null);
     assert.equal(g.drawRange.start,0);assert.equal(g.drawRange.count,entire);
   }
 }
 assert.ok(excluded>1000&&retained>1000);
});

test('lodge crown variants keep one exact instance subset in the main view and use full data offscreen',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene}),terrain=world.district;
  const lodge=terrain.group.getObjectByName('Market north: windswept fir frame').parent;
  const crowns=lodge.children.filter(o=>o.isInstancedMesh&&o.name==='Pine branches');
  const base=crowns.find(o=>!o.userData.lodgeCrownSubset);
  assert.equal(base.count,540);
  assert.deepEqual(crowns.map(o=>o.count),[540,250,316,353,426,467]);
  const matrix=new T.Matrix4(),color=new T.Color();
  const tag=(o,i)=>{
    o.getMatrixAt(i,matrix);o.getColorAt(i,color);
    return matrix.elements.join(',')+';'+color.toArray().join(',');
  };
  const index=new Map(Array.from({length:base.count},(_,i)=>[tag(base,i),i]));
  assert.equal(index.size,base.count);
  for(const o of crowns){
    assert.equal(o.geometry,base.geometry);
    assert.equal(o.material,base.material);
    assert.equal(o.castShadow,false);
    assert.equal(o.receiveShadow,true);
    let prev=-1;
    for(let i=0;i<o.count;i++){
      const k=index.get(tag(o,i));
      assert.ok(k>prev,'unchanged original matrices/colors and draw order');
      prev=k;
    }
  }
  const camera=new T.PerspectiveCamera(48,3440/1440,.12,145);
  const frustum=new T.Frustum(),clip=new T.Matrix4(),box=new T.Box3();
  if(!base.geometry.boundingBox)base.geometry.computeBoundingBox();
  const r={xr:{isPresenting:false}};
  world.update(0,0,{x:-35,z:119});scene.updateMatrixWorld(true);
  let reduced=0;
  for(const [x,z] of [[-35,119],[-28,122],[-32,95],[-17,75]])for(let i=0;i<24;i++){
    const theta=i*Math.PI/12;
    camera.position.set(x,terrainHeight(x,z)+3.8,z);
    camera.lookAt(x+Math.sin(theta)*5,camera.position.y-.8,z+Math.cos(theta)*5);
    camera.updateMatrixWorld();
    scene.onBeforeRender(r,scene,camera,null);
    const active=crowns.filter(o=>o.visible);
    assert.ok(active.length<=1);
    const retained=new Set();
    if(active[0])for(let k=0;k<active[0].count;k++)retained.add(tag(active[0],k));
    reduced+=retained.size<base.count?1:0;
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let k=0;k<base.count;k++)if(!retained.has(tag(base,k))){
      base.getMatrixAt(k,matrix);matrix.premultiply(base.matrixWorld);
      box.copy(base.geometry.boundingBox).applyMatrix4(matrix);
      assert.equal(frustum.intersectsBox(box),false,'omitted bough is entirely outside the actual view');
    }
    scene.onBeforeRender(r,scene,camera,{});
    assert.deepEqual(crowns.filter(o=>o.visible),[base],'auxiliary target never relies on the main camera');
  }
  assert.ok(reduced>0);
});

test('the valley link retains its flanking pines but clears the central bends',()=>{
  const world=createWorld({THREE:T,scene:new T.Scene()});
  const m=new T.Matrix4();
  let shoulders=0;
  world.district.group.traverse(o=>{
    if(!o.isInstancedMesh||o.name!=='Pine trunks')return;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      const x=m.elements[12],z=m.elements[14];
      if(x<=-15||x>=14.2||z<=120.1||z>=144)continue;
      const d=valleyLinkDistance(x,z);
      assert.ok(d>=2.5,'no trunk inside either valley bend');
      if(d<4.6)shoulders++;
    }
  });
  assert.ok(shoulders>=4,'retain trees at both shoulders rather than clearing the woods');
});

test('road ribbons only trim original index ends outside each camera frustum',()=>{
 const scene=new T.Scene(),world=createWorld({THREE:T,scene});
 const road=world.district.group.getObjectByName('District: road ribbons'),g=road.geometry;
 const {array:index,version}=g.index,pos=g.attributes.position;
 const full={...g.drawRange},clip=new T.Matrix4(),f=new T.Frustum();
 const box=new T.Box3(),point=new T.Vector3();
 const camera=new T.PerspectiveCamera(48,1.6,.12,145);
 const probes=[[0,35,0,0],[-34.4,115,.13,0],[18,144,-.59,0],[5,230,.5,-.12],[20,342,0,.22],[15,401,Math.PI,-.2]];
 const imageIndex=index.slice();let skipped=0,kept=0;
 scene.updateMatrixWorld(true);
 for(const [x,z,yaw,pitch] of probes)for(const aspect of [1.6,3440/1440])for(const mirror of [false,true]){
   const y=terrainHeight(x,z)+4;
   camera.position.set(x,mirror?-y:y,z);
   camera.lookAt(x+Math.sin(yaw)*10,(mirror?-y:y)+Math.sin(pitch)*10,z+Math.cos(yaw)*10);
   camera.aspect=aspect;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   if(mirror){
     // An oblique near plane changes only the third projection row.
     const m=camera.projectionMatrix.elements;m[2]+=.12;m[6]-=.23;
   }
   clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(road.matrixWorld);
   f.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
   road.onBeforeRender({},scene,camera,g,road.material,null);
   const {start,count}=g.drawRange;
   assert.equal(start%3,0);assert.equal(count%3,0);assert.ok(start>=0&&count>=0&&start+count<=index.length);
   kept+=count;
   for(let i=0;i<index.length;i+=3){
     if(i>=start&&i<start+count)continue;
     box.makeEmpty();
     for(let k=0;k<3;k++)box.expandByPoint(point.fromBufferAttribute(pos,index[i+k]));
     assert.equal(f.intersectsBox(box),false,{x,z,aspect,mirror,i});
     skipped+=3;
   }
   // Both transparent face passes use the same range before it is restored.
   assert.equal(g.index.version,version);
   road.onAfterRender({},scene,camera,g,road.material,null);
   assert.deepEqual(g.drawRange,full);
 }
 assert.deepEqual(index,imageIndex);
 assert.ok(skipped>10000&&kept>1000);
});

test('tight static world bounds preserve visibility across nested passes and changing input',async()=>{
 const {installDistrictStaticBounds}=await import('./src/environment/district-static-bounds.js');
 const scene=new T.Scene(),parent=new T.Group();
 scene.add(parent);
 const g=new T.BoxGeometry(1,1,1),m=new T.MeshStandardMaterial();
 const mesh=(x,instanced=false)=>{
   const o=instanced?new T.InstancedMesh(g,m,1):new T.Mesh(g,m);
   o.position.set(x,0,0);
   parent.add(o);return o;
 };
 const tight=mesh(100,true),inFrame=mesh(0),nativeOff=mesh(100),caster=mesh(100);
 nativeOff.visible=false;caster.castShadow=true;
 const render={xr:{isPresenting:false}},main=new T.PerspectiveCamera(48,1.8,.12,145),
       auxiliary=new T.PerspectiveCamera(48,1.8,.12,145);
 main.position.set(0,0,3);main.lookAt(0,0,0);main.updateMatrixWorld();
 auxiliary.position.set(100,0,3);auxiliary.lookAt(100,0,0);auxiliary.updateMatrixWorld();
 const visible=()=>[tight,inFrame,nativeOff,caster].map(o=>o.visible);
 installDistrictStaticBounds(T,scene,[tight,inFrame,nativeOff,caster]);
 scene.updateMatrixWorld(true);
 scene.onBeforeRender(render,scene,main,null);
 assert.deepEqual(visible(),[false,true,false,true]);
 scene.onBeforeRender(render,scene,auxiliary,{});
 assert.deepEqual(visible(),[true,true,false,true]);
 scene.onAfterRender(render,scene,auxiliary);
 assert.deepEqual(visible(),[false,true,false,true]);
 scene.onAfterRender(render,scene,main);
 assert.deepEqual(visible(),[true,true,false,true]);
 // Renderers and future changing instance data fall back to native culling.
 render.xr.isPresenting=true;
 scene.onBeforeRender(render,scene,main,null);
 assert.deepEqual(visible(),[true,true,false,true]);
 scene.onAfterRender(render,scene,main);
 render.xr.isPresenting=false;tight.instanceMatrix.needsUpdate=true;
 scene.onBeforeRender(render,scene,main,null);
 assert.deepEqual(visible(),[true,true,false,true]);
 scene.onAfterRender(render,scene,main);
});

test('saddle gusts are dormant in the gate reflection and activate only in explore range',async()=>{
  const {createWindGusts}=await import('./src/environment/wind-gusts.js');
  const parent=new T.Group();
  const gusts=createWindGusts(T,parent,{height:()=>12,grain:null});
  const cloth=gusts.root.getObjectByName('Wind saddle: slack lee cloth').geometry.attributes.position;
  assert.equal(gusts.root.visible,false,'initializing positions cannot expose a distant effect');
  const resting=new Float32Array(cloth.array);
  gusts.update(5,{z:31.322},false);
  assert.equal(gusts.root.visible,false);
  assert.deepEqual(cloth.array,resting);
  gusts.update(5,{z:365},true);
  assert.equal(gusts.root.visible,false);
  gusts.update(5,{z:400},true);
  assert.equal(gusts.root.visible,true);
  assert.notDeepEqual(cloth.array,resting,'cloth still moves in the saddle');
  const active=new Float32Array(cloth.array);
  gusts.update(10,{z:400},false);
  assert.equal(gusts.root.visible,false);
  assert.deepEqual(cloth.array,active);
  gusts.update(10,{z:400},true);
  assert.equal(gusts.root.visible,true);
  assert.notDeepEqual(cloth.array,active);
  gusts.update(10,{z:421.4},true);
  assert.equal(gusts.root.visible,false);
});

test('village slate courses stay inside the old chase hull and a single roof batch budget',async()=>{
 const {villageSlateRoof}=await import('./src/environment/village-slate-roofs.js');
 const roof=villageSlateRoof(T),{position:p,normal:n,uv}=roof.attributes;
 assert.equal(p.count%3,0);
 assert.ok(p.count/3>6&&p.count/3<=360);
 assert.equal(p.count,n.count);
 assert.equal(p.count,uv.count);
 const eps=1e-6;
 let recess=0;
 for(let i=0;i<p.count;i++){
  const x=Math.abs(p.getX(i)),y=p.getY(i),z=Math.abs(p.getZ(i)),cap=.46*(1-x/.57);
  assert.ok(x<=.57+eps&&z<=.55+eps&&y>=-eps&&y<=cap+eps);
  recess=Math.max(recess,cap-y);
  assert.ok(Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)+uv.getX(i)+uv.getY(i)));
 }
 assert.ok(recess>.015,'slate seams have depth without protruding into camera paths');
 // The two gables retain the original sky-facing corner normals.
 const stock=new T.BufferGeometry();
 stock.setAttribute('position',new T.Float32BufferAttribute([-.57,0,-.55,.57,0,-.55,0,.46,-.55,-.57,0,.55,.57,0,.55,0,.46,.55],3));
 stock.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4]);stock.computeVertexNormals();
 for(const [j,k] of [0,2,1,3,4,5].entries()){
  const a=new T.Vector3().fromBufferAttribute(n,p.count-6+j),b=new T.Vector3().fromBufferAttribute(stock.attributes.normal,k);
  assert.ok(a.distanceTo(b)<1e-6);
 }
});

test('village timber and stone relief stays inside the old shell and a compact shared atlas',async()=>{
 const {createVillageTimberShell}=await import('./src/environment/village-timber-shell.js');
 const {walls,footing,map}=createVillageTimberShell(T),eps=1e-6;
 assert.equal(map.image.width,128);
 assert.equal(map.image.height,64);
 assert.equal(map.image.data.byteLength,32768);
 assert.equal(map.magFilter,T.LinearFilter);
 assert.equal(map.minFilter,T.LinearMipmapLinearFilter);
 assert.equal(map.colorSpace,T.NoColorSpace);
 assert.ok(map.generateMipmaps);
 for(const [m,budget] of [[walls,240],[footing,110]]){
  const {position:p,normal:n,uv}=m.attributes;
  assert.equal(p.count%3,0);
  assert.ok(p.count/3>12&&p.count/3<=budget);
  assert.equal(p.count,n.count);
  assert.equal(p.count,uv.count);
  m.computeBoundingBox();
  assert.deepEqual(m.boundingBox.min.toArray(),[-.5,-.5,-.5]);
  assert.deepEqual(m.boundingBox.max.toArray(),[.5,.5,.5]);
  let inset=0;
  for(let i=0;i<p.count;i++){
   assert.ok(Math.max(Math.abs(p.getX(i)),Math.abs(p.getY(i)),Math.abs(p.getZ(i)))<=.5+eps);
   assert.ok(Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)));
   assert.ok(uv.getX(i)>.02&&uv.getX(i)<.99&&uv.getY(i)>.05&&uv.getY(i)<.95);
   if(Math.abs(p.getY(i))<.499&&Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)))<.498)inset++;
  }
  assert.ok(inset>0,'the joinery and stone courses are recessed, not a painted box');
 }
});

test('the owned wet reflection reuses main scene matrices only during its ordinary pass',async()=>{
 const {installWetReflectionWindow}=await import('./src/environment/reflection-window.js');
 const scene=new T.Scene(),main=new T.PerspectiveCamera(48,1,.1,50),mirror=new T.Object3D();
 const other=main.clone();
 for(const c of [main,other]){c.position.z=4;c.lookAt(0,0,0);c.updateMatrixWorld(true);}
 const target={scissorTest:false,scissor:new T.Vector4(0,0,32,32)};
 const mask={version:0,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping,anisotropy:1};
 mirror.material={uniforms:{rainMask:{value:mask},textureMatrix:{value:new T.Matrix4()}}};
 mirror.geometry=new T.PlaneGeometry(1,1);
 mirror.camera=main.clone();mirror.getRenderTarget=()=>target;
 const seen=[];
 let fail=false,selectedTarget=null;
 const r={xr:{isPresenting:false},getRenderTarget:()=>selectedTarget};
 mirror.onBeforeRender=(_r,s)=>{seen.push(s.matrixWorldAutoUpdate);if(fail)throw Error('render failed');};
 scene.add(mirror);scene.updateMatrixWorld(true);
 installWetReflectionWindow(T,scene,mirror,[new T.Box3(new T.Vector3(-.5,-.5,0),new T.Vector3(.5,.5,0))],main);
 mirror.onBeforeRender(r,scene,main);assert.equal(scene.matrixWorldAutoUpdate,true);
 mirror.onBeforeRender(r,scene,other);
 selectedTarget=target;mirror.onBeforeRender(r,scene,main);selectedTarget=null;
 r.xr.isPresenting=true;mirror.onBeforeRender(r,scene,main);r.xr.isPresenting=false;
 fail=true;assert.throws(()=>mirror.onBeforeRender(r,scene,main),/render failed/);fail=false;
 assert.equal(scene.matrixWorldAutoUpdate,true);
 assert.equal(target.scissorTest,false);
 assert.deepEqual(target.scissor.toArray(),[0,0,32,32]);
 mask.version++;mirror.onBeforeRender(r,scene,main);
 assert.deepEqual(seen,[false,true,true,true,false,true]);
});

test('east pass bedding is confined to the terrain receiver and reuses its slate sample',async()=>{
 const {installGroundSurface}=await import('./src/environment/ground-surface.js');
 const texture=new T.DataArrayTexture();
 for(const kind of ['terrain','road','orchard','arena','setts']){
  const material=installGroundSurface(new T.MeshStandardMaterial(),texture,kind);
  const shader={vertexShader:'#include <common>\n#include <worldpos_vertex>',
    fragmentShader:'#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>',uniforms:{}};
  material.onBeforeCompile(shader,{});
  assert.equal(shader.uniforms.arbuzGroundSurface.value,texture);
  const frag=shader.fragmentShader;
  assert.equal((frag.match(/texture\(arbuzGroundSurface,/g)||[]).length,kind==='arena'||kind==='setts'?1:2);
  assert.equal(frag.includes('Exposed pass bedding'),kind==='terrain');
  if(kind==='terrain'){
   // Texture reads and derivatives are outside the divergent regional block.
   assert.ok(frag.indexOf('dFdx(vArbuzGroundPos)')<frag.indexOf('if (arbuzGroundZ>98.6'));
   const locals=frag.slice(frag.indexOf('if (arbuzGroundZ>98.6'),frag.indexOf('float arbuzGroundTone='));
   assert.ok(!locals.includes('texture(')&&locals.includes('face=smoothstep'));
  }
 }
});

test('rigid detail skips the wet pixel window without changing the shadow pass',async()=>{
 const {installWetReflectionWindow}=await import('./src/environment/reflection-window.js');
 const scene=new T.Scene(),main=new T.PerspectiveCamera(48,1,.1,50),mirror=new T.Object3D();
 main.position.z=4;main.lookAt(0,0,0);main.updateMatrixWorld(true);
 mirror.camera=main.clone();mirror.camera.updateMatrixWorld(true);
 const target={width:100,height:100,viewport:new T.Vector4(0,0,100,100),
   scissorTest:false,scissor:new T.Vector4(0,0,100,100)};
 const mask={version:0,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping,anisotropy:1};
 const texMatrix=new T.Matrix4().makeScale(.1,.1,1);texMatrix.setPosition(.5,.5,0);
 mirror.material={uniforms:{rainMask:{value:mask},textureMatrix:{value:texMatrix}}};
 mirror.geometry=new T.PlaneGeometry(1,1);mirror.getRenderTarget=()=>target;
 scene.add(mirror);
 const group=new T.Group();group.name='Old kiln: ember refuge';scene.add(group);
 const rock=(parent,name,x,material=new T.MeshStandardMaterial())=>{
  const o=new T.Mesh(new T.BoxGeometry(.2,.2,.2),material);o.position.x=x;o.name=name;parent.add(o);return o;
 };
 const ridge=rock(scene,'East bend ironstone: laminated shelves, talus and bracken',1.3);
 const horizon=rock(scene,'North: joined distant mountain terrain',0);
 const coal=rock(group,'rigid coals',-1.3),sigil=rock(group,'animated signal',-1.3,new T.MeshBasicMaterial());
 const caster=rock(group,'caster',-1.3);caster.castShadow=true;
 const orchard=new T.Group();orchard.name='The drowned conservatory';scene.add(orchard);
 const limbs=new T.InstancedMesh(new T.BoxGeometry(.2,.2,.2),new T.MeshStandardMaterial(),1);
 limbs.name='Gnarled orchard limbs';limbs.castShadow=true;limbs.position.x=1.3;orchard.add(limbs);
 scene.updateMatrixWorld(true);
 const all=[ridge,horizon,coal,sigil,caster,limbs],seen=[];
 let fail=false;const r={xr:{isPresenting:false},shadowMap:{autoUpdate:false,needsUpdate:false},getRenderTarget:()=>null,setRenderTarget:()=>{}};
 mirror.onBeforeRender=()=>{
  scene.onBeforeRender(r,scene,mirror.camera,target);
  seen.push({visible:all.map(m=>m.visible),scissor:target.scissorTest});
  if(fail)throw Error('reflect failure');
  scene.onAfterRender(r,scene,mirror.camera);
 };
 installWetReflectionWindow(T,scene,mirror,[new T.Box3(new T.Vector3(-.5,-.5,0),new T.Vector3(.5,.5,0))],main);
 mirror.onBeforeRender(r,scene,main);
 assert.deepEqual(seen[0],{visible:[false,true,false,true,true,false],scissor:true});
 assert.ok(all.every(m=>m.visible));assert.equal(target.scissorTest,false);
 fail=true;assert.throws(()=>mirror.onBeforeRender(r,scene,main),/reflect failure/);
 assert.ok(all.every(m=>m.visible));assert.equal(target.scissorTest,false);
 fail=false;r.shadowMap.needsUpdate=true;
 mirror.onBeforeRender(r,scene,main);assert.equal(seen.at(-1).visible.at(-1),true);
 r.shadowMap.needsUpdate=false;r.shadowMap.autoUpdate=true;
 mirror.onBeforeRender(r,scene,main);assert.equal(seen.at(-1).visible.at(-1),true);
 mask.version++;mirror.onBeforeRender(r,scene,main);
 assert.deepEqual(seen.at(-1),{visible:[true,true,true,true,true,true],scissor:false});
});

test('tarn depth and sky sheen keep the original plane, topology and a map-free material',async()=>{
 const {SLATE_TARN,createSlateTarn}=await import('./src/environment/slate-tarn.js');
 const zone=new T.Group(),{x,z,rx,rz,level}=SLATE_TARN,n=34,m=42;
 const lake=createSlateTarn(T,zone,{height:terrainHeight,grain:null});
 const water=zone.getObjectByName('Slate tarn: water under the banks'),g=water.geometry;
 const P=g.attributes.position,C=g.attributes.color,N=g.attributes.normal,uv=g.attributes.uv;
 assert.equal(P.count,(n+1)*(m+1));
 assert.equal(g.index.count,6*n*m);
 const I=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const k=j*(n+1)+i,px=x+(2*i/n-1)*rx,pz=z+(2*j/m-1)*rz;
  assert.deepEqual([P.getX(k),P.getY(k),P.getZ(k)],[px,level+.009*Math.sin(px*2.71+pz*1.83),pz].map(Math.fround));
  assert.deepEqual([uv.getX(k),uv.getY(k)],[i/n,j/m].map(Math.fround));
  assert.ok([C.getX(k),C.getY(k),C.getZ(k)].every(v=>v>0&&v<1));
  assert.ok(N.getY(k)>.99&&Math.abs(Math.hypot(N.getX(k),N.getY(k),N.getZ(k))-1)<1e-6);
  if(i<n&&j<m){const b=k+n+1;I.push(k,b,k+1,k+1,b,b+1);}
 }
 assert.deepEqual(g.index.array,Uint16Array.from(I));
 assert.ok(water.material.isMeshStandardMaterial&&water.material.vertexColors&&!water.material.transparent);
 assert.equal(water.material.map,null);
 assert.equal(water.material.normalMap,null);
 assert.equal(water.material.customProgramCacheKey(),'arbuz-tarn-sky-sheen-1');
 const shader={uniforms:{},vertexShader:'#include <common>\n#include <worldpos_vertex>',
   fragmentShader:'#include <common>\n#include <opaque_fragment>'};
 water.material.onBeforeCompile(shader);
 assert.ok(shader.fragmentShader.includes('arbuzTarnTime')&&!/texture(?:2D)?\(/.test(shader.fragmentShader));
 const versions=[P,C,N,uv,g.index].map(a=>a.version);
 lake.update(3.125);
 assert.equal(shader.uniforms.arbuzTarnTime.value,3.125);
 assert.deepEqual([P,C,N,uv,g.index].map(a=>a.version),versions);
 assert.equal(water.receiveShadow,false);
 assert.equal(water.castShadow,false);
});

test('the back road sheet keeps the transparent draw order and the original front material inputs',()=>{
 const scene=new T.Scene(),w=createWorld({THREE:T,scene});
 const front=w.district.group.getObjectByName('District: road ribbons');
 const back=w.district.group.getObjectByName('District: road ribbon back faces');
 assert.ok(back&&back.id<front.id);
 assert.equal(back.renderOrder,front.renderOrder);
 assert.equal(back.material,front.material);
 assert.equal(back.material.side,T.FrontSide);
 assert.ok(back.material.transparent&&!back.material.depthWrite);
 assert.equal(back.receiveShadow,front.receiveShadow);
 assert.equal(back.castShadow,front.castShadow);
 const g=front.geometry,r=back.geometry;
 for(const key of ['position','color','uv'])assert.equal(r.attributes[key],g.attributes[key]);
 for(let i=0;i<g.attributes.normal.array.length;i++)assert.ok(Object.is(r.attributes.normal.array[i],-g.attributes.normal.array[i]));
 assert.equal(r.index.count,g.index.count);
 for(let i=0;i<g.index.count;i+=3){
  assert.equal(r.index.getX(i),g.index.getX(i));
  assert.equal(r.index.getX(i+1),g.index.getX(i+2));
  assert.equal(r.index.getX(i+2),g.index.getX(i+1));
 }
 const c=new T.PerspectiveCamera(48,2,.12,145);
 c.position.set(-.69,3.04,25.6);c.lookAt(0,1.03,33.5);c.updateMatrixWorld(true);
 scene.updateMatrixWorld(true);
 for(const m of [back,front])m.onBeforeRender({},scene,c,m.geometry,m.material,null);
 assert.deepEqual(r.drawRange,g.drawRange);
 for(const m of [back,front])m.onAfterRender({},scene,c,m.geometry,m.material,null);
 assert.deepEqual(r.drawRange,g.drawRange);
});

test('both lowered tarn shelves remain embedded inside their original rock volumes',()=>{
 const scene=new T.Scene(),world=createWorld({THREE:T,scene});
 const outcrops=world.district.group.getObjectByName('Slate tarn: shore outcrops');
 assert.ok(outcrops.isInstancedMesh);assert.equal(outcrops.count,14);
 const v=outcrops.geometry.attributes.position,p=new T.Vector3(),a=p.clone(),b=p.clone(),c=p.clone(),m=new T.Matrix4();
 const planes=[];
 for(let i=0;i<v.count;i+=3){
  a.fromBufferAttribute(v,i);b.fromBufferAttribute(v,i+1);c.fromBufferAttribute(v,i+2);
  const n=b.sub(a).cross(c.sub(a)).normalize();
  planes.push([n,n.dot(a)]);
 }
 for(const [i,x,z,w,h,d] of [[8,-36.5,214,5.7,3.8,4.7],[10,-14.3,227,6.9,4.2,4.6]]){
  const ground=terrainHeight(x,z);
  for(const secondary of [0,1]){
   const P=secondary?new T.Vector3(x+w*.27,ground+h*.05,z+d*.35):new T.Vector3(x,ground+h*.19,z);
   const S=secondary?new T.Vector3(w*.77,h*.53,d*.67):new T.Vector3(w,h,d);
   const Q=new T.Quaternion().setFromEuler(new T.Euler(secondary?.12:.29,z*(secondary?.15:.121),secondary?.13:-.26));
   const inverse=new T.Matrix4().compose(P,Q,S).invert();
   outcrops.getMatrixAt(i+secondary,m);
   let lo=Infinity,hi=-Infinity;
   for(let j=0;j<v.count;j++){
    p.fromBufferAttribute(v,j).applyMatrix4(m);
    const signed=p.y-terrainHeight(p.x,p.z);
    lo=Math.min(lo,signed);hi=Math.max(hi,signed);
    p.applyMatrix4(inverse);
    assert.ok(planes.every(([n,d])=>n.dot(p)<d-.02),{slot:i+secondary,j});
   }
   assert.ok(lo<-.5&&hi>.55&&hi<2.65,JSON.stringify({slot:i+secondary,lo,hi}));
  }
 }
});
