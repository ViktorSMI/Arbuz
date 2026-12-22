import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createGame,tick,STEP} from './src/combat.js';
import {createHero,heroTravelWeight} from './src/hero.js';
import {createWorld,terrainHeight} from './src/world.js';
import {createTerrainContactShadow} from './src/terrain-contact-shadow.js';
import {DISTRICT_HOUSES,LODGE_FOOTING_SCALE,ORCHARD_SEAM_Z} from './src/environment/north-district.js';

function fixture(){
  const hero=createHero(T),soles=[];
  hero.root.traverse(o=>{
    if(o.isMesh&&o.geometry.attributes.position.count===174&&o.geometry.attributes.position.getY(0)<-.4)
      soles.push(o);
  });
  assert.equal(soles.length,2);
  return {hero,soles};
}
const p95=a=>a.slice().sort((x,y)=>x-y)[Math.floor(.95*a.length)];
const p05=a=>a.slice().sort((x,y)=>x-y)[Math.floor(.05*a.length)];
function sampleRoute({hz,start,destinations,ground}){
  const {hero,soles}=fixture(),point=new T.Vector3(),s=createGame('explore');
  const p=s.player; s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  [p.x,p.z]=start;
  const slips=[],clearances=[],previous=[null,null];
  let time=0,frames=0;
  for(const [x,z] of destinations){
    for(let i=0;i<440&&Math.hypot(x-p.x,z-p.z)>.48;i++){
      const dx=x-p.x,dz=z-p.z;
      const input={dx:Math.abs(dx)>Math.max(.13,Math.abs(dz)*.48)?Math.sign(dx):0,
        dz:Math.abs(dz)>Math.max(.13,Math.abs(dx)*.48)?Math.sign(dz):0};
      for(let j=0;j<120/hz;j++)tick(s,input,STEP);
      hero.root.position.set(p.x,ground(p.x,p.z),p.z);
      hero.root.rotation.y=p.face;
      hero.update({time:time+=1/hz,dt:1/hz,move:Math.min(1,Math.hypot(p.vx,p.vz)/5.3),ground,distance:p.distance});
      hero.root.updateMatrixWorld(true);frames++;
      for(let k=0;k<soles.length;k++){
        const mesh=soles[k];
        if(!mesh.userData.travelSupport){previous[k]=null;continue;}
        const geom=mesh.geometry.attributes.position;
        point.fromBufferAttribute(geom,0).applyMatrix4(mesh.matrixWorld);
        if(previous[k])slips.push(Math.hypot(point.x-previous[k][0],point.z-previous[k][1]));
        previous[k]=[point.x,point.z];
        let min=Infinity;
        for(let v=0;v<geom.count;v++){
          if(geom.getY(v)>-.346)continue;
          point.fromBufferAttribute(geom,v).applyMatrix4(mesh.matrixWorld);
          min=Math.min(min,point.y-ground(point.x,point.z));
        }
        clearances.push(min);
      }
    }
    assert(Math.hypot(x-p.x,z-p.z)<=.48);
  }
  assert(slips.length>frames*.22,'sustained contacts must actually be present');
  return {slip:p95(slips),lower:p05(clearances),upper:p95(clearances)};
}

test('exploration keeps planted boots in place across flat, fork, and a steep reversal at 24/30/60 Hz',()=>{
  for(const hz of [24,30,60]){
    const cases=[
      [{start:[0,38],destinations:[[0,54.2]],ground:()=>0},.004],
      [{start:[0,51],destinations:[[0,60],[3.8,65.3],[10,73],[16.5,79.4],[25,90]],ground:terrainHeight},.018],
      [{start:[16.5,79.4],destinations:[[25,90],[31,92],[27,88],[18,82]],ground:terrainHeight},.057]
    ];
    for(const [input,maxSlip] of cases){
      const m=sampleRoute({...input,hz});
      assert(m.slip<maxSlip&&m.lower>-.012&&m.upper<.054,JSON.stringify({hz,maxSlip,...m}));
    }
  }
});

test('displacement drives the pace: a blocked traveler settles even if the movement input stays held',()=>{
  const {hero,soles}=fixture();
  const simple=(x,z,t,move)=>{hero.root.position.set(x,0,z);hero.update({time:t/60,dt:1/60,move,ground:()=>0});hero.root.updateMatrixWorld(true);};
  for(let i=0;i<40;i++)simple(0,40+i*.085,i,1);
  for(let i=40;i<90;i++)simple(0,43.315,i,1);
  const before=soles.map(o=>o.matrixWorld.elements.map((value,i)=>i===12||i===14?value:0));
  for(let i=90;i<120;i++)simple(0,43.315,i,1);
  const after=soles.map(o=>o.matrixWorld.elements.map((value,i)=>i===12||i===14?value:0));
  assert(before.every((basis,j)=>basis.every((v,k)=>Math.abs(v-after[j][k])<.0025)),JSON.stringify({before,after}));
  assert(soles.every(o=>!o.userData.travelSupport));
});

function sampleUnfold(start,input,ground){
  const {hero,soles}=fixture(),s=createGame('explore'),p=s.player,point=new T.Vector3();
  s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  [p.x,p.z]=start;
  let old=null,pre=null,first=null,bottom=Infinity,recovery=0,span=0,sawRoll=false;
  for(let frame=0;frame<58;frame++){
    for(let sub=0;sub<2;sub++)tick(s,frame===0&&sub===0?{...input,roll:true}:{},STEP);
    hero.root.position.set(p.x,ground(p.x,p.z),p.z);hero.root.rotation.y=p.face;
    hero.update({time:frame/60,dt:1/60,move:Math.min(1,Math.hypot(p.vx,p.vz)/5.3),ground,dodge:p.roll,rollAngle:p.rollAngle,distance:p.distance});
    hero.root.updateMatrixWorld(true);
    const now=soles.map(mesh=>point.fromBufferAttribute(mesh.geometry.attributes.position,0).applyMatrix4(mesh.matrixWorld).sub(hero.root.position).clone());
    if(p.roll>=0){sawRoll=true;pre=now;span=Math.hypot(p.x-start[0],p.z-start[1]);}
    else if(sawRoll&&recovery<9){
      if(!first)first=now.map((v,i)=>v.distanceTo(pre[i]));
      if(old&&recovery>0){
        // The initial fix must not simply defer a new large jump by a frame.
        assert(Math.max(...now.map((v,i)=>v.distanceTo(old[i])))<.28);
      }
      for(const mesh of soles){
        const pos=mesh.geometry.attributes.position;
        for(let k=0;k<pos.count;k++)if(pos.getY(k)<=-.346){
          point.fromBufferAttribute(pos,k).applyMatrix4(mesh.matrixWorld);
          bottom=Math.min(bottom,point.y-ground(point.x,point.z));
        }
      }
      recovery++;
    }
    old=now;
  }
  assert.equal(recovery,9);
  return {first,bottom,span};
}

test('free roll recovery blends local boot poses into travel without changing the blocked control',()=>{
  const free=sampleUnfold([0,48],{dz:1},()=>0);
  // Align the same input against the normal of the first rotated lodge.
  const [x,z,,depth,,,yaw]=DISTRICT_HOUSES[0],dx=Math.sin(yaw),dz=Math.cos(yaw);
  const offset=-(depth*LODGE_FOOTING_SCALE[1]*.5+.58);
  const blocked=sampleUnfold([x+offset*dx,z+offset*dz],{dx,dz},()=>0);
  assert(free.span>4&&blocked.span<.8,JSON.stringify({free,blocked}));
  assert(Math.max(...free.first)<.10&&free.bottom>-.015,JSON.stringify(free));
  assert(Math.max(...blocked.first)<.09&&blocked.bottom>-.015,JSON.stringify(blocked));
});

test('the coiled rind rests on the terrain footprint without changing roll angle or travel',()=>{
  const point=new T.Vector3();
  // Use the actual uneven renders under gameplay displacement, including a
  // cross-bank roll and the edge of the playable road, not just a flat plane.
  const cases=[
    {start:[0,48],input:{dz:1},ground:()=>0,flat:true},
    {start:[25.8,88.9],input:{dx:1,dz:1},ground:terrainHeight},
    {start:[5.3,244.2],input:{dx:1},ground:terrainHeight},
    {start:[-16,219],input:{dx:-1},ground:terrainHeight},
    {start:[-20.25,219],input:{dx:1},ground:terrainHeight}
  ];
  for(const hz of [30,60])for(const {start,input,ground,flat} of cases){
    const player=createGame('explore'),p=player.player;
    player.gateOpen=true;player.boss.hp=0;player.boss.phase='dead';
    [p.x,p.z]=start;
    const corrected=createHero(T),reference=createHero(T),rind=corrected.root.getObjectByName('Rolling rind');
    const ref=reference.root.getObjectByName('Rolling rind'),hull=rind.children[0],verts=hull.geometry.attributes.position;
    let coiled=0;
    for(let i=0;i<hz;i++){
      for(let j=0;j<120/hz;j++)tick(player,i===0&&j===0?{...input,roll:true}:{},STEP);
      const options={time:i/hz,dt:1/hz,move:Math.min(1,Math.hypot(p.vx,p.vz)/5.3),dodge:p.roll,rollAngle:p.rollAngle,distance:p.distance};
      for(const hero of [corrected,reference]){
        hero.root.position.set(p.x,ground(p.x,p.z),p.z);hero.root.rotation.y=p.face;
        hero.update(hero===corrected?{...options,ground}:options);
        hero.root.updateMatrixWorld(true);
      }
      assert.equal(rind.visible,ref.visible);
      if(!rind.visible)continue;
      assert.equal(rind.rotation.x,ref.rotation.x);
      assert.equal(rind.scale.x,ref.scale.x);
      if(rind.scale.x<.97)continue;
      coiled++;
      let min=Infinity;
      for(let k=0;k<verts.count;k++){
        point.fromBufferAttribute(verts,k).applyMatrix4(hull.matrixWorld);
        min=Math.min(min,point.y-ground(point.x,point.z));
      }
      assert(min>=.004&&min<=.024,JSON.stringify({hz,start,frame:i,min}));
      if(flat)assert(Math.abs(rind.position.y-ref.position.y)<1e-9);
    }
    assert(coiled>=5,{start,hz,coiled});
    assert(player.rolls===1&&Math.hypot(p.x-start[0],p.z-start[1])>4);
  }
});

test('hero contact uses both rendered district receivers and fades beyond the orchard seam',()=>{
  const world=createWorld({THREE:T,scene:new T.Scene()}),d=world.district;
  const materials=d.contactReceivers;
  assert.equal(materials[0],d.terrain.coarseMesh.material);
  assert.ok(d.terrain.detailMeshes.every(mesh=>mesh.material===materials[0]));
  assert.notEqual(materials[0],materials[1]);assert.equal(materials[1].transparent,true);
  const contact=createTerrainContactShadow(T,materials);
  const shaders=materials.map(material=>{
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    material.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/modelMatrix \* vec4\(transformed, 1.0\)/);
    assert.match(shader.fragmentShader,/gl_FragColor\.rgb \*=/);
    assert.match(shader.fragmentShader,/vHeroGroundXZ - heroContact\.xy/);
    return shader;
  });
  assert.equal(shaders[0].uniforms.heroContact,shaders[1].uniforms.heroContact);
  const state=shaders[0].uniforms.heroContact.value;
  assert.equal(contact.place(0,25),0);assert.equal(state.z,0);
  assert.equal(contact.place(0,ORCHARD_SEAM_Z+.82),0);
  assert.ok(Math.abs(contact.place(-3,ORCHARD_SEAM_Z+1.38)-.5)<1e-10);
  assert.equal(contact.place(-18,219),1);
  assert.deepEqual(state.toArray(),[-18,219,1]);
  assert.equal(contact.place(0,33),0);
});

test('both soles settle onto a cross-slope when the gait stops mid-swing',()=>{
  const scene=new T.Scene(),world=createWorld({THREE:T,scene});
  const point=new T.Vector3(),down=new T.Vector3(0,-1,0);
  for(const [x,z,yaw] of [[21.6,91.4,1.57],[-19,277.2,-.78],[25,90,.64],[6,302,-.75]]){
    const {hero,soles}=fixture(),previous=[NaN,NaN];
    for(let i=0;i<95;i++){
      const offset=Math.max(45-i,0)*.028,px=x-offset*Math.sin(yaw),pz=z-offset*Math.cos(yaw);
      hero.root.position.set(px,terrainHeight(px,pz),pz);hero.root.rotation.y=yaw;
      hero.update({time:(i+1)/60,dt:1/60,move:i<45?.32:0,ground:terrainHeight,distance:.028*Math.min(i,45)});
      hero.root.updateMatrixWorld(true);
      for(let k=0;k<2;k++){
        const mesh=soles[k],pos=mesh.geometry.attributes.position;
        // Watch the heel through the stop, not only the eventual static pose.
        point.fromBufferAttribute(pos,0).applyMatrix4(mesh.matrixWorld);
        // The stock gait already shifts the support heel by 36.7 mm as
        // it releases the old anchor. The new swing-to-rest phase is gentler.
        if(i>46){
          const delta=Math.abs(point.y-previous[k]);
          assert.ok(delta<(i<=48?.039:.032),JSON.stringify({x,z,i,k,delta}));
        }
        previous[k]=point.y;
      }
    }
    world.update(1/60,1,{x,z});scene.updateMatrixWorld(true);
    const road=world.district.group.getObjectByName('District: road ribbons');
    const physical=[...world.district.terrain.detailMeshes.filter(o=>o.visible),road];
    for(const mesh of soles){
      const pos=mesh.geometry.attributes.position;
      let clearance=Infinity;
      for(let i=0;i<pos.count;i++){
        if(pos.getY(i)>-.346)continue;
        point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        const ray=new T.Raycaster(new T.Vector3(point.x,point.y+2,point.z),down,0,4);
        const hit=ray.intersectObjects(physical,false)[0];
        if(hit)clearance=Math.min(clearance,point.y-hit.point.y);
      }
      assert.ok(clearance>-.006&&clearance<.035,JSON.stringify({x,z,clearance}));
    }
  }
});

test('only the rear-leg and forearm plates use the closed-plate finish',()=>{
  const {root}=createHero(T),plates=[],all=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    all.push(o);
    if(o.name==='Steel greave'||o.name==='Steel vambrace')plates.push(o);
  });
  assert.equal(plates.length,4);
  const finish=plates[0].material;
  assert.ok(plates.every(mesh=>mesh.material===finish));
  assert.equal(finish.map.image.width,128);
  assert.notEqual(finish.map,finish.bumpMap);
  assert.equal(finish.emissive.getHex(),0);
  assert.equal(all.filter(o=>Array.isArray(o.material)?o.material.includes(finish):o.material===finish).length,4);
  root.getObjectByName('Rolling rind').traverse(o=>assert.notEqual(o.material,finish));
});

test('hero contact keeps the receiver material shader and its program identity',()=>{
  const material=new T.MeshStandardMaterial();
  const upstream={value:.7},renderer={id:'test-renderer'};
  material.customProgramCacheKey=()=> 'ridge-surface-test';
  material.onBeforeCompile=function(shader,activeRenderer){
    assert.equal(this,material);assert.equal(activeRenderer,renderer);
    shader.uniforms.upstream=upstream;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n/* ridge surface */');
  };
  const contact=createTerrainContactShadow(T,[material]);
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  material.onBeforeCompile(shader,renderer);
  contact.place(6,302);
  assert.equal(shader.uniforms.upstream,upstream);
  assert.deepEqual(shader.uniforms.heroContact.value.toArray(),[6,302,1]);
  assert.match(shader.fragmentShader,/ridge surface/);
  assert.match(shader.fragmentShader,/vHeroGroundXZ - heroContact\.xy/);
  assert.equal(material.customProgramCacheKey(),'ridge-surface-test|arbuz-hero-contact-v1');
});

test('the cape hem trails real turns without moving the shoulder seam or the rolling shell',()=>{
  const ground=()=>0;
  function follow(hz,turn,rollAtTurn=false){
    const s=createGame('explore'),p=s.player;p.z=70;s.gateOpen=true;
    const hero=createHero(T),cape=hero.root.getObjectByName('Knight cape'),cp=cape.geometry.attributes.position,frame=[];
    const seam=Array.from({length:19},(_,i)=>[cp.getX(i),cp.getY(i),cp.getZ(i)]);
    for(let i=0;i<hz;i++){
      const t=i/hz,turning=t>=.55,dx=turning&&turn!==2?turn:0,dz=turning&&turn===2?-1:dx?0:1;
      for(let j=0;j<120/hz;j++)tick(s,{dx,dz,roll:rollAtTurn&&t>=.60&&t<.60+1/hz&&j===0},STEP);
      hero.root.position.set(p.x,0,p.z);hero.root.rotation.y=p.face;
      hero.update({time:(i+1)/hz,dt:1/hz,move:Math.min(1,Math.hypot(p.vx,p.vz)/5.3),ground,distance:p.distance,dodge:p.roll,rollAngle:p.rollAngle});
      for(let j=0;j<19;j++)assert.deepEqual([cp.getX(j),cp.getY(j),cp.getZ(j)],seam[j]);
      frame.push({x:cp.getX(20*19+9),rolled:p.roll,shell:hero.root.getObjectByName('Rolling rind').visible});
    }
    return frame;
  }
  for(const hz of [30,60]){
    const straight=follow(hz,0),right=follow(hz,1),left=follow(hz,-1),reverse=follow(hz,2),roll=follow(hz,1,true);
    const drift=a=>a.map((v,i)=>v.x-straight[i].x);
    const a=drift(right),b=drift(left),c=drift(reverse),d=drift(roll);
    assert.ok(Math.max(...a)>.10&&Math.max(...a)<.19);
    assert.ok(a.every((v,i)=>Math.abs(v+b[i])<1e-6));
    assert.ok(Math.abs(a.at(-1))<.035);
    assert.ok(Math.max(...c.map(Math.abs))>.16&&Math.max(...c.map(Math.abs))<.23);
    const i=roll.findIndex(v=>v.rolled>=.14);
    assert.ok(i>0&&roll[i].shell&&Math.abs(d[i])<.014);
    assert.ok(Math.abs(d.at(-1))<.004);
  }
});
function startRoll(input, {hz=60,x=0,z=55,face=0}={}){
  const game=createGame('explore'), hero=createHero(T), p=game.player;
  const suit=hero.root.getObjectByName('Knight suit'), rind=hero.root.getObjectByName('Rolling rind');
  game.gateOpen=true;game.boss.hp=0;game.boss.phase='dead';
  Object.assign(p,{x,z,face});
  let blade;
  suit.traverse(mesh=>{if(mesh.isMesh&&Array.isArray(mesh.material))blade=mesh});
  assert.ok(blade);
  function render(){
    hero.root.rotation.y=p.face;
    hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);
    hero.update({time:game.t,dt:1/hz,move:Math.min(1,Math.hypot(p.vx,p.vz)/5.3),
      distance:p.distance,ground:terrainHeight,dodge:p.roll,rollAngle:p.rollAngle});
    hero.root.updateMatrixWorld(true);
    const tip=blade.localToWorld(new T.Vector3(.045,1.12,0)).sub(hero.root.position);
    const up=new T.Vector3(0,0,1).applyQuaternion(suit.getWorldQuaternion(new T.Quaternion()));
    return {tip,yaw:Math.atan2(up.x,up.z),phase:p.roll};
  }
  const before=render(), frames=[];
  for(let i=0;i<Math.ceil(hz*.25);i++){
    for(let j=0;j<120/hz;j++)tick(game,{...input,roll:i===0&&j===0},STEP);
    frames.push({...render(),face:p.face,rindVisible:rind.visible});
  }
  return {before,frames,game};
}
const arc=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

test('directional dodge moves at once without teleporting the visible blade across the body',()=>{
  for(const hz of [30,60,120])for(const [input,heading] of [[{dx:1},Math.PI/2],[{dz:-1},Math.PI]]){
    const {before,frames,game}=startRoll(input,{hz}), first=frames[0];
    assert.equal(game.rolls,1);
    assert.ok(arc(first.face,heading)<1e-10);
    assert.ok(first.tip.distanceTo(before.tip)<(hz===30?.95:hz===60?.50:.20),`${hz}Hz ${heading}: ${first.tip.distanceTo(before.tip)} m`);
    assert.ok(arc(first.yaw,heading)>1.0);
    const folded=frames.find(f=>f.phase>=.215);
    assert.ok(folded.rindVisible&&arc(folded.yaw,heading)<1e-10);
  }
});

test('forward dodge and wrapped facing keep their immediate short heading',()=>{
  const straight=startRoll({dz:1}).frames;
  assert.ok(straight.every(f=>arc(f.yaw,f.face)<1e-10));
  const crossing=startRoll({dx:-.044,dz:-1},{face:Math.PI-.044});
  assert.ok(crossing.frames.every(f=>arc(f.yaw,f.face)<.09));
  assert.ok(crossing.frames[0].tip.distanceTo(crossing.before.tip)<.30);
});

test('cancelling a forward slash flows into the tuck while the strike is already over',()=>{
  for(const [x,z] of [[0,55],[25.8,88.9],[-24,84.7]])for(const input of [{dz:1},{dx:1},{dz:-1}]){
    const {hero}=fixture(),game=createGame('explore'),p=game.player;
    game.gateOpen=true;game.boss.hp=0;game.boss.phase='dead';
    Object.assign(p,{x,z,face:0});
    const suit=hero.root.getObjectByName('Knight suit');
    let blade;
    suit.traverse(o=>{if(o.isMesh&&Array.isArray(o.material))blade=o;});
    const pos=blade.geometry.attributes.position;
    function frame(keys){
      for(let j=0;j<2;j++)tick(game,keys,STEP);
      hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);
      hero.root.rotation.y=p.face;
      hero.update({time:game.t,dt:1/60,move:Math.min(1,Math.hypot(p.vx,p.vz)/5.3),distance:p.distance,
        ground:terrainHeight,dodge:p.roll,rollAngle:p.rollAngle,attack:p.attack});
      hero.root.updateMatrixWorld(true);
      const tip=blade.localToWorld(new T.Vector3(.045,1.12,0)).sub(hero.root.position);
      return tip;
    }
    for(let j=0;j<14;j++)frame({});
    let before;
    for(let j=0;j<11;j++)before=frame(j===0?{attack:true}:{});
    assert.ok(p.attack>.39&&p.attack<.41);
    const after=frame({...input,roll:true});
    assert.equal(game.rolls,1);assert.equal(game.attacks,1);assert.equal(p.attack,-1);
    assert.ok(p.roll>0&&p.roll<.05);
    assert.ok(after.distanceTo(before)<(input.dz<0?1.06:.90),JSON.stringify({x,z,input,gap:after.distanceTo(before)}));
    for(let f=0;f<4;f++){
      for(let k=0;k<pos.count;k++){
        const v=blade.localToWorld(new T.Vector3().fromBufferAttribute(pos,k));
        assert.ok(v.y>terrainHeight(v.x,v.z)+.025,JSON.stringify({x,z,input,f,min:v.y-terrainHeight(v.x,v.z)}));
      }
      frame({});
    }
  }
});

test('a free roll reads the slope before changing back to ground locomotion',()=>{
  for(const hz of [60,120])for(const [x,z,face,input] of [[25,90,0,{dz:1}],[25.8,88.9,Math.PI/2,{dx:1}],[5.9,302,0,{dz:1}]]){
    const {hero}=fixture(),game=createGame('explore'),p=game.player;
    const chest=hero.root.getObjectByName('Tempered-steel cuirass');
    Object.assign(p,{x,z,face});game.gateOpen=true;game.boss.phase='dead';game.boss.hp=0;
    function frame(keys){
      for(let j=0;j<120/hz;j++)tick(game,keys,STEP);
      hero.root.rotation.y=p.face;
      hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);
      hero.update({time:game.t,dt:1/hz,move:Math.min(1,Math.hypot(p.vx,p.vz)/5.3),distance:p.distance,
        ground:terrainHeight,dodge:p.roll,rollAngle:p.rollAngle});
      hero.root.updateMatrixWorld(true);
      return chest.getWorldPosition(new T.Vector3()).sub(hero.root.position);
    }
    for(let i=0;i<9;i++)frame({});
    let from=frame({...input,roll:true}),to;
    for(let i=0;i<hz&&p.roll>=0;i++){
      to=frame({});
      if(p.roll<0)break;
      from=to;
    }
    assert.equal(game.rolls,1);
    assert.equal(p.roll,-1);
    const jump=to.distanceTo(from);
    assert.ok(jump<.06,JSON.stringify({hz,x,z,jump}));
  }
});

test('holding guard raises a forward diagonal blade and smoothly returns to the idle pose',()=>{
  const hero=createHero(T),suit=hero.root.getObjectByName('Knight suit');
  let sword;suit.traverse(o=>{if(o.isMesh&&Array.isArray(o.material))sword=o;});
  assert.ok(sword);
  const measure=()=>{
    hero.root.updateMatrixWorld(true);
    return [sword.localToWorld(new T.Vector3()),sword.localToWorld(new T.Vector3(.045,1.12,0))];
  };
  const stock=measure();
  hero.update({guard:true,time:0,dt:1/60});
  const first=measure();
  for(let i=0;i<39;i++)hero.update({guard:true,time:0,dt:1/60});
  const held=measure();
  assert.ok(held[0].y>stock[0].y+.19&&held[0].z>.29);
  assert.ok(held[1].x<-.47&&held[1].y>1.70&&held[1].z>.57);
  assert.ok(first[1].distanceTo(stock[1])<.65&&first[1].distanceTo(held[1])>.50);
  hero.update({time:0,dt:1/60});const releasing=measure();
  assert.ok(releasing[1].distanceTo(held[1])>.08&&releasing[1].distanceTo(stock[1])>.6);
  for(let i=0;i<31;i++)hero.update({time:0,dt:1/60});
  assert.ok(measure()[1].distanceTo(stock[1])<.003);
});

test('the visual guard yields to active strikes, jumps, backsteps and rolls without moving their blade pose',()=>{
  const sample=(arm,action)=>{
    const hero=createHero(T);let sword;
    hero.root.getObjectByName('Knight suit').traverse(o=>{if(o.isMesh&&Array.isArray(o.material))sword=o;});
    for(let i=0;i<30;i++)hero.update({guard:arm,dt:1/60,time:0});
    hero.update({guard:arm,dt:1/60,time:0,...action});
    hero.root.updateMatrixWorld(true);
    return sword.localToWorld(new T.Vector3(.045,1.12,0));
  };
  for(const action of [{attack:.43},{dodge:.08,rollAngle:.11},{jump:.2,verticalSpeed:1},{backstep:.24}]){
    assert.ok(sample(true,action).distanceTo(sample(false,action))<1e-7,JSON.stringify(action));
  }
});

test('a block released by a directional roll folds the blade without extending the block',()=>{
  for(const hz of [30,60,120])for(const input of [{dz:1},{dx:1}]){
    const game=createGame('explore'),p=game.player,{hero}=fixture();
    p.x=0;p.z=48;p.face=0;game.gateOpen=true;game.boss.hp=0;game.boss.phase='dead';
    let blade;hero.root.getObjectByName('Knight suit').traverse(o=>{if(o.isMesh&&Array.isArray(o.material))blade=o;});
    const point=new T.Vector3(),contact=new T.Vector3();
    const frame=(keys)=>{
      for(let j=0;j<120/hz;j++)tick(game,j===0?keys:{guard:keys.guard},STEP);
      hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);
      hero.root.rotation.y=p.face;
      hero.update({time:game.t,dt:1/hz,move:heroTravelWeight(game.mode,p),distance:p.distance,ground:terrainHeight,
        guard:p.block,dodge:p.roll,rollAngle:p.rollAngle});
      hero.root.updateMatrixWorld(true);
      return blade.localToWorld(point.set(.045,1.12,.001)).sub(hero.root.position).clone();
    };
    let before;
    for(let j=0;j<Math.ceil(.68*hz);j++)before=frame({guard:true});
    assert.equal(p.block,true);
    assert.ok(hero.guardContact(contact));
    const after=frame({...input,guard:true,roll:true});
    assert.equal(game.rolls,1);
    assert.equal(p.block,false);
    assert.equal(hero.guardContact(contact),null);
    assert.ok(after.distanceTo(before)<(hz===30?1.12:hz===60?.42:.18),JSON.stringify({hz,input,gap:after.distanceTo(before)}));
    for(let j=0;j<Math.ceil(.10*hz);j++){
      frame({});
      assert.equal(p.block,false);
      assert.equal(hero.guardContact(contact),null);
    }
  }
});
test('a ground cut eases out of a released guard before its hit frame',()=>{
  const simulate=(hz,guard)=>{
    const s=createGame('fight'),p=s.player,{hero}=fixture();
    p.z=22.86;s.boss.z=25.15;s.boss.next=9;
    let blade;hero.root.traverse(o=>{if(o.isMesh&&Array.isArray(o.material))blade=o;});
    const contact=new T.Vector3(),dt=1/hz;
    const frame=input=>{
      for(let j=0;j<120/hz;j++)tick(s,j===0?input:{guard:input.guard},STEP);
      hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);hero.root.rotation.y=p.face;
      hero.update({time:s.t,dt,move:heroTravelWeight(s.mode,p),attack:p.attack,guard:p.block,hit:p.hit>0?1-p.hit:-1});
      hero.root.updateMatrixWorld(true);
      return {tip:blade.localToWorld(new T.Vector3(.045,1.12,.001)).sub(hero.root.position),a:p.attack,
        hp:s.boss.hp,stamina:p.stamina,block:p.block,contact:!!hero.guardContact(contact),attacks:s.attacks};
    };
    let before;
    for(let i=0;i<Math.ceil(.55*hz);i++)before=frame({guard});
    const samples=[];
    for(let i=0;i<Math.ceil(.48*hz);i++)samples.push(frame(i===0?{attack:true,guard:false}:{}));
    return {before,samples};
  };
  for(const hz of [30,60,120]){
    const a=simulate(hz,true),b=simulate(hz,false),first=a.samples[0];
    assert.ok(a.before.block&&a.before.contact);
    assert.ok(first.tip.distanceTo(a.before.tip)<(hz===30?1.25:hz===60?.56:.25));
    assert.ok(first.tip.distanceTo(b.samples[0].tip)>.55);
    let hit=false;
    for(let i=0;i<a.samples.length;i++){
      const q=a.samples[i],r=b.samples[i];
      assert.deepEqual([q.a,q.hp,q.stamina,q.attacks],[r.a,r.hp,r.stamina,r.attacks]);
      assert.equal(q.block||q.contact,false);
      if(q.a>=.18||q.a<0)assert.ok(q.tip.distanceTo(r.tip)<1e-7);
      if(q.hp<174)hit=true;
    }
    assert.ok(hit);
  }
});
test('forward sprint changes the upper silhouette without changing planted boots',()=>{
  const a=fixture(),b=fixture();
  const find=({hero})=>{
    let blade;hero.root.getObjectByName('Knight suit').traverse(o=>{if(o.isMesh&&Array.isArray(o.material))blade=o;});
    return {blade,rib:hero.root.getObjectByName('Tempered-steel cuirass').parent};
  };
  const av=find(a),bv=find(b),deck=(x,z)=>.028*z+.019*x;
  let lowest=Infinity,nearest=Infinity,raised=0,tipGain=0;
  for(let i=0;i<100;i++){
    const x=.22,z=i*7.55/60,q={time:i/60,dt:1/60,ground:deck,move:1};
    for(const [f,sprint] of [[a,false],[b,true]]){
      f.hero.root.position.set(x,deck(x,z),z);f.hero.update({...q,sprint});
      f.hero.root.updateMatrixWorld(true);
    }
    for(let j=0;j<2;j++){
      assert.deepEqual(a.soles[j].matrixWorld.elements,b.soles[j].matrixWorld.elements);
      assert.equal(a.soles[j].userData.travelSupport,b.soles[j].userData.travelSupport);
    }
    if(i<35)continue;
    const pos=bv.blade.geometry.attributes.position;
    for(let j=0;j<pos.count;j++){
      const v=bv.blade.localToWorld(new T.Vector3().fromBufferAttribute(pos,j));
      lowest=Math.min(lowest,v.y-deck(v.x,v.z));nearest=Math.min(nearest,v.x-x);
    }
    raised=Math.max(raised,bv.rib.rotation.x-av.rib.rotation.x);
    const v=bv.blade.localToWorld(new T.Vector3(.045,1.12,0));
    const u=av.blade.localToWorld(new T.Vector3(.045,1.12,0));
    tipGain+=u.z-v.z;
  }
  assert.ok(raised>.16&&lowest>.58&&nearest>.23&&tipGain/65>.11,JSON.stringify({raised,lowest,nearest,avgTrailing:tipGain/65}));
  const pose=bv.rib.rotation.x;
  b.hero.update({sprint:false,dt:1/60,move:1,ground:deck,time:100/60});
  assert.ok(pose-bv.rib.rotation.x<.055,'release should ease, not snap');
});

test('a ready sprint cannot override a cut, guard, jump, hurt, roll or backstep',()=>{
  const states=[{attack:.22},{attack:.37,runCut:true},{guard:true},{jump:.16},{land:0},{hit:.42},{dodge:.28},{backstep:.36},{dead:true}];
  for(const action of states){
    const result=sprint=>{
      const {hero}=fixture();
      for(let i=0;i<45;i++)hero.update({move:1,dt:1/60,time:i/60,sprint});
      hero.update({move:1,dt:1/60,time:.75,sprint,...action});hero.root.updateMatrixWorld(true);
      const x=hero.root.getObjectByName('Tempered-steel cuirass').matrixWorld.elements;
      const h=hero.root.getObjectByName('Whole striped watermelon').matrixWorld.elements;
      let sword;hero.root.getObjectByName('Knight suit').traverse(o=>{if(o.isMesh&&Array.isArray(o.material))sword=o;});
      return [...x,...h,...sword.matrixWorld.elements];
    };
    assert.deepEqual(result(true),result(false),JSON.stringify(action));
  }
});

test('normal travel crosses the pre-saddle cap and render seam and returns to the basin',async()=>{
  const {WIND_SADDLE_TRAIL:route}=await import('./src/environment/wind-saddle.js');
  const s=createGame('explore'),p=s.player;
  [p.x,p.z]=route[0];s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  let furthest=p.z;
  for(const [x,z] of [...route.slice(1),...route.slice(0,-1).reverse()]){
    for(let i=0;i<720&&Math.hypot(x-p.x,z-p.z)>.24;i++){
      const dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz);
      tick(s,{dx:dx/dist,dz:dz/dist},STEP);furthest=Math.max(furthest,p.z);
    }
    assert.ok(Math.hypot(x-p.x,z-p.z)<=.24,JSON.stringify({x,z,px:p.x,pz:p.z}));
  }
  assert.ok(furthest>407&&s.gateOpen&&s.mode==='explore'&&p.z<358.1);
});

test('at the orchard boundary the knight settles instead of stepping against a fixed position',()=>{
  for(const [mode,x,z,input,edge] of [
    ['approach',0,0,{dz:-1},(p)=>p.z===-2.2],
    ['fight',0,19.3,{dz:-1},(p)=>p.z===18.05]
  ]){
    const {hero,soles}=fixture(),s=createGame(mode),p=s.player;
    [p.x,p.z]=[x,z];s.boss.next=1e6; // leave the stop test free of boss hits
    const point=new T.Vector3();
    let pose=null,travel=0;
    for(let i=0;i<150;i++){
      for(let j=0;j<2;j++)tick(s,input,STEP);
      hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);hero.root.rotation.y=p.face;
      hero.update({time:s.t,dt:1/60,move:heroTravelWeight(s.mode,p)});
      hero.root.updateMatrixWorld(true);
      const feet=soles.map(m=>point.fromBufferAttribute(m.geometry.attributes.position,0).applyMatrix4(m.matrixWorld).clone());
      if(i>=120){
        assert.ok(edge(p));assert.ok(Math.hypot(p.vx,p.vz)>5.5);assert.equal(p.walkTravel,0);
        if(pose)travel+=feet.reduce((sum,n,j)=>sum+n.distanceTo(pose[j]),0);
        pose=feet;
      }
    }
    assert.ok(travel<.014,{mode,travel});
  }
});

test('free approach and guard strafe keep the old gait weight, along with non-walk action poses',()=>{
  for(const [mode,x,z,input] of [['approach',0,1,{dz:1}],['fight',0,22,{dx:1,guard:true}]]){
    const s=createGame(mode),p=s.player;[p.x,p.z]=[x,z];s.boss.next=1e6;
    for(let i=0;i<80;i++){
      tick(s,input,STEP);
      assert.ok(Math.abs(heroTravelWeight(s.mode,p)-Math.min(1,Math.hypot(p.vx,p.vz)/5.3))<1e-10,{i,mode});
    }
  }
  const p=createGame('fight').player;p.vx=4;p.walkTravel=0;
  for(const [mode,state] of [['title',{}],['explore',{}],['dungeon',{}],['fight',{airTime:.11}],
    ['fight',{roll:.1}],['fight',{attack:.1}],['fight',{hit:.4}]]){
    assert.equal(heroTravelWeight(mode,{...p,...state}),4/5.3,{mode,state});
  }
});

test('a confirmed guard contact lands on the current blade even when a fast tap has ended',()=>{
  const {hero}=fixture(),point=new T.Vector3(),world=new T.Vector3();
  const expected=new T.Vector3(.063,.63,.007);
  let swordBlade;
  hero.root.traverse(o=>{if(o.isMesh&&Array.isArray(o.material))swordBlade=o;});
  assert.ok(swordBlade);
  assert.equal(hero.guardContact(point),null);
  hero.root.position.set(1.6,.3,22.3);
  for(const yaw of [0,.92,Math.PI]){
    hero.root.rotation.y=yaw;
    assert.equal(hero.guardContact(point),null);
    hero.update({time:0,dt:1/120,guard:false,guardImpact:true});
    assert.equal(hero.guardContact(point),point);
    swordBlade.localToWorld(world.copy(expected));
    assert.ok(point.distanceTo(world)<1e-7);
    const inHero=hero.root.worldToLocal(point.clone());
    assert.ok(inHero.z>.25&&inHero.y>1.1,[...inHero]);
    assert.ok(inHero.distanceTo(new T.Vector3(0,1.1,0))>.3);
    for(let i=0;i<24;i++)hero.update({time:0,dt:1/60,guard:false});
  }
  for(const pose of [{attack:.5},{jump:.13},{dead:true},{dodge:.3},{backstep:.28}]){
    hero.update({dt:1/60,guard:true,guardImpact:true,...pose});
    assert.equal(hero.guardContact(point),null,JSON.stringify(pose));
  }
});

test('releasing sprint and movement does not snap a swinging boot into stance',()=>{
  for(const [hz,sprintFrames,x,z,limit] of [[60,24,25,90,.35],[30,28,5.9,302,.50]]){
    const {hero,soles}=fixture(),s=createGame('explore'),p=s.player;
    s.gateOpen=true;s.boss.hp=0;p.x=x;p.z=z;
    const heels=soles.map(()=>new T.Vector3());
    let peak=0;
    for(let i=-15;i<sprintFrames+20;i++){
      const sprint=i>=0&&i<sprintFrames;
      for(let j=0;j<120/hz;j++)tick(s,sprint?{dz:1,sprint:true}:{},STEP);
      hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);hero.root.rotation.y=p.face;
      hero.update({dt:1/hz,time:(i+15)/hz,move:heroTravelWeight('explore',p),
        ground:terrainHeight,distance:p.distance,sprint:p.sprinting&&p.sprintTravel>5.65});
      hero.root.updateMatrixWorld(true);
      for(let j=0;j<soles.length;j++){
        const heel=new T.Vector3().fromBufferAttribute(soles[j].geometry.attributes.position,0).applyMatrix4(soles[j].matrixWorld);
        if(i>=sprintFrames)peak=Math.max(peak,Math.hypot(heel.x-heels[j].x,heel.z-heels[j].z));
        heels[j].copy(heel);
      }
    }
    assert.ok(peak<limit,JSON.stringify({hz,x,z,peak,limit}));
  }
});

test('a failed catch lowers the blade after contact but does not alter a confirmed catch',()=>{
  function sample(crushed,confirmed=false){
    const {hero}=fixture();let blade;
    hero.root.getObjectByName('Knight suit').traverse(obj=>{
      if(obj.isMesh&&Array.isArray(obj.material))blade=obj;
    });
    const tip=()=>blade.localToWorld(new T.Vector3(.045,1.12,0));
    for(let i=0;i<32;i++)hero.update({guard:true,time:0,dt:1/60});
    hero.update({guard:true,guardBreak:crushed?0:-1,time:0,dt:1/60});
    const contact=tip();
    for(let i=1;i<=2;i++)hero.update({guardBreak:crushed?i/60:-1,time:i/60,dt:1/60,hit:i*.075,guardImpact:confirmed});
    return {contact,reaction:tip()};
  }
  const old=sample(false),broken=sample(true);
  assert.ok(old.contact.distanceTo(broken.contact)<1e-7);
  assert.ok(old.reaction.y-broken.reaction.y>.23,[...old.reaction,...broken.reaction]);
  assert.ok(sample(true,true).reaction.distanceTo(sample(false,true).reaction)<1e-7);
});

test('cape grid normals match the standard indexed normal pass through wind and dodge',()=>{
  const {hero}=fixture(),cape=hero.root.getObjectByName('Knight cape').geometry;
  const reference=new T.BufferGeometry();
  reference.setAttribute('position',cape.attributes.position);
  reference.setIndex(cape.index);
  let poses=0;
  for(let i=0;i<150;i++){
    const d=i%50,j=i/60;
    hero.root.rotation.y=-1.5+.041*i;
    hero.update({time:j,dt:1/60,move:.8,wind:.6+.4*Math.sin(j),distance:i*.04,
      attack:d<15?d/15:-1,dodge:d>=25?((d-25)/25):-1,rollAngle:i*.19,guard:d>=15&&d<23});
    if(i%3!==0)continue;
    reference.computeVertexNormals();
    assert.deepEqual(cape.attributes.normal.array,reference.attributes.normal.array,{i});
    poses++;
  }
  assert.equal(poses,50);
});

test('saddle wind pulls only the cape hem toward world west while the knight braces',async()=>{
  const {saddleWind}=await import('./src/saddle-wind.js');
  const peak=5.77,exposed=saddleWind(peak,1.1,404.8),lee=saddleWind(peak,4.9,406.8);
  const before=saddleWind(peak,1.1,380);
  assert.ok(exposed>.9&&lee<exposed*.08&&before===0);
  function pose(yaw,wind,action={}){
    const {hero,soles}=fixture();
    hero.root.rotation.y=yaw;
    for(let i=0;i<20;i++)hero.update({time:peak,guard:true,wind,...action});
    hero.root.updateMatrixWorld(true);
    const cape=hero.root.getObjectByName('Knight cape'),p=cape.geometry.attributes.position;
    const world=i=>cape.localToWorld(new T.Vector3().fromBufferAttribute(p,i));
    return {fastened:Array.from({length:19},(_,i)=>world(i).toArray()),
      hem:world(p.count-10),feet:soles.map(s=>s.matrixWorld.toArray())};
  }
  for(const yaw of [0,Math.PI,Math.PI/2]){
    const calm=pose(yaw,0),shelter=pose(yaw,lee),wind=pose(yaw,exposed);
    assert.deepEqual(wind.fastened,calm.fastened);
    assert.deepEqual(wind.feet,calm.feet);
    const drift=wind.hem.x-calm.hem.x;
    assert.ok(drift<-.22&&Math.abs(shelter.hem.x-calm.hem.x)<.028,JSON.stringify({yaw,drift}));
    assert.deepEqual(pose(yaw,before),calm);
    assert.deepEqual(pose(yaw,exposed,{dead:true}),pose(yaw,0,{dead:true}));
  }
  // The head-on force cannot blow the tail forward into the torso.
  assert.ok(pose(-Math.PI/2,exposed).hem.distanceTo(pose(-Math.PI/2,0).hem)<1e-6);
});

test('a fast sprint reversal clears the crossing boot on the flat orchard road',()=>{
  const {hero,soles}=fixture(),s=createGame('explore'),p=s.player;
  p.z=48;s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  // Check literal intersections of the rendered boot triangles, not just
  // whether a heel lands on the opposite side of the pelvis during a pivot.
  const shapes=soles.map(mesh=>{
    const attr=mesh.geometry.attributes.position,V=[],E=[],F=[],seen=new Set();
    for(let i=0;i<attr.count;i++)V.push(new T.Vector3().fromBufferAttribute(attr,i));
    const ix=mesh.geometry.index.array;
    for(let i=0;i<ix.length;i+=3){
      const f=[ix[i],ix[i+1],ix[i+2]];
      F.push(f);
      for(let j=0;j<3;j++){
        const a=f[j],b=f[(j+1)%3],k=Math.min(a,b)*attr.count+Math.max(a,b);
        if(!seen.has(k)){seen.add(k);E.push([a,b]);}
      }
    }
    return {V,E,F};
  });
  const ray=new T.Ray(),hit=new T.Vector3();
  const overlaps=(edges,faces,a,b)=>edges.some(([i,j])=>{
    ray.origin.copy(a[i]);ray.direction.subVectors(a[j],a[i]);
    const length=ray.direction.length();if(length<1e-7)return false;
    ray.direction.multiplyScalar(1/length);
    return faces.some(([x,y,z])=>ray.intersectTriangle(b[x],b[y],b[z],false,hit)
      &&hit.distanceToSquared(ray.origin)<(length-1e-6)**2);
  });
  let movingForward=false,movingBack=false;
  for(let i=-15;i<78;i++){
    const input=i<0?{}:{dz:i<60?1:-1,sprint:true};
    for(let j=0;j<2;j++)tick(s,input,STEP);
    movingForward||=i<60&&p.vz>6.0;
    movingBack||=i>=60&&p.vz < -6.0;
    hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);
    hero.root.rotation.y=p.face;
    const sprint=p.sprinting&&p.sprintTravel>5.65
      &&p.sprintAxisX*Math.sin(p.face)+p.sprintAxisZ*Math.cos(p.face)>.70;
    hero.update({time:i/60,dt:1/60,move:heroTravelWeight(s.mode,p),distance:p.distance,ground:terrainHeight,sprint});
    if(i<60)continue;
    hero.root.updateMatrixWorld(true);
    const [a,b]=shapes.map(({V},k)=>V.map(v=>v.clone().applyMatrix4(soles[k].matrixWorld)));
    assert.ok(!overlaps(shapes[0].E,shapes[1].F,a,b)&&!overlaps(shapes[1].E,shapes[0].F,b,a),{frame:i});
  }
  assert.ok(movingForward&&movingBack);
});

test('rigid suit batches retain all triangles and original shadow flags',()=>{
  const {hero}=fixture();
  const suit=hero.root.getObjectByName('Knight suit');
  let draws=0,triangles=0;
  suit.traverse(mesh=>{
    if(!mesh.isMesh)return;
    assert.ok(mesh.castShadow&&mesh.receiveShadow);
    draws+=Array.isArray(mesh.material)?mesh.geometry.groups.length:1;
    triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
  });
  assert.equal(draws,45);
  assert.equal(triangles,11208);
});

test('the knight sword submits two opaque finishes without changing any blade face or normal',()=>{
  const {root}=createHero(T),blades=[];
  root.traverse(o=>{if(o.isMesh&&Array.isArray(o.material)&&o.geometry.attributes.position.count===24)blades.push(o);});
  assert.equal(blades.length,1);
  const blade=blades[0],g=blade.geometry,positions=g.attributes.position;
  assert.ok(blade.castShadow&&blade.receiveShadow);
  assert.ok(blade.material.every(m=>!m.transparent&&m.depthWrite));
  const original=[],faces=[[],[]];
  for(let row=1;row<positions.count/4;row++)for(let side=0;side<4;side++){
    const p=(row-1)*4+side,q=(row-1)*4+(side+1)%4;
    const face=[p,q,p+4,q,q+4,p+4];
    original.push(...face);faces[side%2].push(...face);
  }
  assert.deepEqual(g.groups,[{start:0,count:60,materialIndex:0},{start:60,count:60,materialIndex:1}]);
  assert.deepEqual(Array.from(g.index.array),faces.flat());
  const stock=new T.BufferGeometry();
  stock.setAttribute('position',positions);
  stock.setIndex(original);
  stock.computeVertexNormals();
  assert.deepEqual(g.attributes.normal.array,stock.attributes.normal.array);
  assert.equal(g.attributes.uv.count,positions.count);
});

test('held guard after dodge accelerates smoothly without delaying a confirmed catch',()=>{
  const simulate=(hz,blocked,catchNow)=>{
    const dt=1/hz,{hero}=fixture(),s=createGame('explore'),p=s.player;
    Object.assign(p,blocked?{x:-29.42959,z:81.84268,face:.25}:{x:0,z:48,face:0});
    s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
    const dx=Math.sin(p.face),dz=Math.cos(p.face),rows=[];
    let blade,prev=null,seenRoll=false,caught=false;
    hero.root.traverse(o=>{if(o.isMesh&&Array.isArray(o.material))blade=o;});
    for(let i=-5;i<Math.ceil(.9*hz);i++){
      for(let j=0;j<120/hz;j++)tick(s,i===0?{dx,dz,roll:j===0}:{guard:i>0},STEP);
      seenRoll||=p.roll>=0;
      const guardCatch=catchNow&&seenRoll&&p.block&&!caught;
      caught||=guardCatch;
      hero.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);
      hero.root.rotation.y=p.face;
      hero.update({time:s.t,dt,distance:p.distance,move:heroTravelWeight(s.mode,p),ground:terrainHeight,
        dodge:p.roll,rollAngle:p.rollAngle,guard:p.block,guardCatch});
      hero.root.updateMatrixWorld(true);
      const tip=blade.localToWorld(new T.Vector3(.045,1.12,.001)).sub(hero.root.position);
      if(seenRoll&&p.block&&prev)rows.push({step:tip.distanceTo(prev),guardCatch});
      prev=tip;
    }
    assert.equal(s.rolls,1);assert.equal(p.hp,100);
    assert.ok(rows.length>=.35*hz);
    assert.ok(hero.guardContact(new T.Vector3()));
    return {rows,x:p.x,z:p.z,stamina:p.stamina};
  };
  for(const hz of [30,60,120])for(const blocked of [false,true]){
    const eased=simulate(hz,blocked,false),catching=simulate(hz,blocked,true);
    assert.deepEqual([eased.x,eased.z,eased.stamina],[catching.x,catching.z,catching.stamina]);
    const first=eased.rows[0].step,max=Math.max(...eased.rows.map(q=>q.step));
    assert.ok(first<(hz===30?.23:hz===60?.09:.04),{hz,blocked,first});
    assert.ok(max<(hz===30?.57:hz===60?.29:.15),{hz,blocked,max});
    assert.ok(catching.rows[0].guardCatch);
    assert.ok(catching.rows[0].step>first*2);
  }
});

test('the closing rind stays above the dry uphill lip of the tarn',()=>{
  const point=new T.Vector3();
  for(const hz of [30,60,120]){
    const {hero}=fixture(),s=createGame('explore'),p=s.player,dt=1/hz;
    Object.assign(p,{x:-20.25,z:219,face:Math.PI*.5});
    s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
    const rind=hero.root.getObjectByName('Rolling rind'),hull=rind.children[0],verts=hull.geometry.attributes.position;
    let samples=0;
    for(let i=-5;i<.32*hz;i++){
      for(let j=0;j<120/hz;j++)tick(s,i===0?{dx:1,roll:j===0}:{},STEP);
      const y=terrainHeight(p.x,p.z);
      hero.root.position.set(p.x,y,p.z);hero.root.rotation.y=p.face;
      hero.update({time:s.t,dt,distance:p.distance,move:heroTravelWeight(s.mode,p),ground:terrainHeight,dodge:p.roll,rollAngle:p.rollAngle});
      if(!rind.visible||y<=2.17||p.roll<.13||p.roll>.18)continue;
      hero.root.updateMatrixWorld(true);
      let min=Infinity;
      for(let k=0;k<verts.count;k++){
        point.fromBufferAttribute(verts,k).applyMatrix4(hull.matrixWorld);
        min=Math.min(min,point.y-terrainHeight(point.x,point.z));
      }
      assert.ok(min>-.012&&min<.031,JSON.stringify({hz,roll:p.roll,clearance:min}));
      samples++;
    }
    assert.ok(samples>=1,{hz});
    assert.equal(s.rolls,1);
  }
});

test('Keeper recoil bends only the upper body away, with the same frontal and fallback pose',()=>{
  function pose(x,z,facing=0,hit=.29){
    const {hero,soles}=fixture();
    hero.root.rotation.y=facing;
    hero.update({hit,hurtSourceX:x,hurtSourceZ:z,time:3});
    const armor=hero.root.getObjectByName('Tempered-steel cuirass').parent;
    const leg=soles.map(m=>m.getWorldPosition(new T.Vector3()).toArray());
    return {rib:armor.rotation.toArray(),hips:armor.parent.rotation.toArray(),leg};
  }
  const old=pose(0,0),front=pose(0,1),east=pose(1,0),west=pose(-1,0),rear=pose(0,-1);
  assert.deepEqual(front,old);
  assert.equal(east.rib[2],-west.rib[2]);assert.ok(east.rib[2]>.12);
  assert.ok(rear.rib[0]>0);
  for(const s of [east,west,rear]){assert.deepEqual(s.hips,old.hips);assert.deepEqual(s.leg,old.leg);}
  assert.ok(pose(1,0,Math.PI/2).rib[2]<1e-12);
  assert.deepEqual(pose(0,0,0,-1),pose(-1,0,0,-1));
});
