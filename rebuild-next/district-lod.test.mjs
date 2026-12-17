import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createWorld,terrainHeight} from './src/world.js';
import {ORCHARD_SEAM_Z} from './src/environment/north-district.js';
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
const expected=171*(98/115)*101*.94;
let maxAreaError=0;
function at(x,z){
 world.update(1/60,8,{x,z});
 const stats=d.lodStats(),surfaces=[t.coarseMesh,...t.detailMeshes.filter(o=>o.visible)];
 let a=0;for(const m of surfaces)a+=area(m);
 const e=Math.abs(a-expected);maxAreaError=Math.max(maxAreaError,e);assert.ok(e<.003,{x,z,a,e});
 assert.ok(stats.activeDetail<=9);assert.equal(stats.createdMeshObjects,10);assert.equal(stats.activeDetail,stats.residentDetailGeometries);
 trace.push({at:[x,z],...stats});return surfaces;
}
const path=[[0,33],[0,49],[0,59],[12,73],[25,90],[44,112],[-31,111],[-24,86],[-12,70],[0,59],[0,33]];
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
  const blockers=['Layered pass crags','Timber lodges','Steep slate roofs'].map(name=>world.district.group.getObjectByName(name));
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
