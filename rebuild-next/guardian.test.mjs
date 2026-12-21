import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from 'three';
import {createGuardian,createKeeperGroundArc} from './src/guardian.js';
import {PATTERNS,createGame,tick,STEP,bossPose} from './src/combat.js';

const fixture=()=>{
  const g=createGuardian(THREE);
  const claws=[g.root.getObjectByName('Left scythe'),g.root.getObjectByName('Right scythe')];
  assert(claws.every(Boolean));
  return {...g,claws,rig:g.root.getObjectByName('Cephalothorax')};
};
test('all attacks lift, snap to impact on the combat clock, and ease out continuously',()=>{
  for(const pattern of PATTERNS){
    const {update,claws,rig}=fixture();
    update({phase:'idle'});
    const idleHeight=claws[0].position.y;
    update({phase:'windup',progress:1,pattern});
    const loaded=claws.map(claw=>claw.position.clone()),reared=rig.rotation.x;
    assert(loaded.every(p=>p.y>idleHeight+.25));
    assert(reared<-.24);
    update({phase:'strike',progress:0,pattern});
    claws.forEach((claw,i)=>assert(claw.position.distanceTo(loaded[i])<1e-10));
    update({phase:'strike',progress:.075/pattern.strike,pattern});
    assert(claws.every(claw=>Math.abs(claw.position.y-idleHeight)<1e-10));
    assert(rig.rotation.x>.30);
    update({phase:'strike',progress:1,pattern});
    const end=claws.map(claw=>claw.position.clone()),lean=rig.rotation.x;
    update({phase:'recover',progress:0,pattern});
    claws.forEach((claw,i)=>assert(claw.position.distanceTo(end[i])<1e-10));
    assert(Math.abs(rig.rotation.x-lean)<1e-10);
  }
});
test('sweep loads asymmetrically, slam loads higher, and hits do not recolor armor',()=>{
  const {root,update,claws}=fixture();
  const [rush,sweep,slam]=PATTERNS;
  const heights=pattern=>{
    update({phase:'windup',progress:.8,pattern});
    return claws.map(claw=>claw.position.y);
  };
  const [r0,r1]=heights(rush),[s0,s1]=heights(sweep),[m0,m1]=heights(slam);
  assert.equal(r0,r1);
  assert(s1-s0>.15);
  assert(Math.min(m0,m1)>r0+.30);
  const armor=new Set(),emissive=new Set();
  root.traverse(o=>{if(o.isMesh)(o.material.emissive.getHex()===0?armor:emissive).add(o.material);});
  assert(armor.size>=5 && emissive.size===2);
  const original=[...armor].map(m=>[m.color.getHex(),m.emissive.getHex(),m.emissiveIntensity]);
  update({hit:1});
  assert.deepEqual([...armor].map(m=>[m.color.getHex(),m.emissive.getHex(),m.emissiveIntensity]),original);
});

test('loaded scythes separate in silhouette and the brace has no strike-start jump',()=>{
  for(const pattern of PATTERNS){
    const {update,claws,rig}=fixture();
    update({phase:'idle'});
    const width=()=>claws[1].position.x-claws[0].position.x;
    const idle=width();
    update({phase:'windup',progress:.40,pattern});
    assert(width()>idle+.24);
    update({phase:'windup',progress:1,pattern});
    assert(width()>idle+.62);
    const brace=rig.position.clone();
    update({phase:'strike',progress:0,pattern});
    assert(rig.position.distanceTo(brace)<1e-10);
    update({phase:'strike',progress:.075/pattern.strike,pattern});
    assert(Math.abs(width()-idle)<1e-10);
    assert(Math.abs(rig.position.y+.055)<1e-10);
  }
});

function chaseFixture({x=0,z=24,bx=0,bz=28,windAt=40}={}){
  const g=fixture(),s=createGame('fight'),heels=[];
  Object.assign(s.player,{x,z});Object.assign(s.boss,{x:bx,z:bz,next:windAt});
  g.root.traverse(o=>{if(o.name==='Keeper heel')heels.push(o);});
  assert.equal(heels.length,6);
  function frame(input={}) {
    tick(s,input,STEP);tick(s,input,STEP);
    g.root.position.set(s.boss.x,0,s.boss.z);g.root.rotation.y=s.boss.face;
    g.update({...bossPose(s.boss),time:s.t,hit:s.boss.hit});
    g.root.updateMatrixWorld(true);
    return heels.map(h=>({local:h.position.clone(),world:h.getWorldPosition(new THREE.Vector3())}));
  }
  return {g,s,frame};
}

test('during a straight accepted chase each planted Keeper tripod holds the floor',()=>{
  const {s,frame}=chaseFixture();let previous=null,lastZ=s.boss.z;
  const steps=[];
  for(let i=0;i<128;i++){
    const now=frame({dz:-1});
    if(i>35&&s.boss.phase==='idle'&&lastZ-s.boss.z>.033)
      for(let j=0;j<now.length;j++)
        if(now[j].local.y<.071001&&previous[j].local.y<.071001)
          steps.push(now[j].world.distanceTo(previous[j].world));
    previous=now;lastZ=s.boss.z;
  }
  assert.ok(steps.length>190,steps.length);
  assert.ok(Math.max(...steps)<.003,Math.max(...steps));
});

test('the clamped Keeper stops stepping and the first windup keeps the last chase pose',()=>{
  const boundary=chaseFixture({x:10.9,z:33,bx:8.45,bz:32});
  const a=boundary.frame();let b;for(let i=0;i<40;i++)b=boundary.frame();
  assert.ok(Math.hypot(boundary.s.boss.x-10.9,boundary.s.boss.z-33)>2.1);
  for(let i=0;i<6;i++)assert.ok(a[i].world.distanceTo(b[i].world)<1e-9);
  const chase=chaseFixture({windAt:.27});let prev=null,advance=0,observed=false;
  for(let i=0;i<120;i++){
    const oldPhase=chase.s.boss.phase,oldZ=chase.s.boss.z,feet=chase.frame({dz:-1});
    advance+=oldZ-chase.s.boss.z;
    if(oldPhase==='idle'&&chase.s.boss.phase==='windup'){
      assert.ok(advance>.45);
      assert.ok(Math.max(...feet.map((f,j)=>f.world.distanceTo(prev[j].world)))<.045);
      observed=true;
    }
    if(chase.s.boss.phase==='windup'&&chase.s.boss.age>.15){
      const staticPose=fixture(),opt={...bossPose(chase.s.boss),time:chase.s.t};
      staticPose.update(opt);
      for(let j=0;j<2;j++)assert.deepEqual(chase.g.claws[j].position.toArray(),staticPose.claws[j].position.toArray());
      break;
    }
    prev=feet;
  }
  assert.ok(observed);
});

test('confirmed parry pulls the Keeper shell back without moving the six feet',()=>{
  const {root,rig,update}=fixture(),heels=[];
  root.traverse(o=>{if(o.name==='Keeper heel')heels.push(o);});
  assert.equal(heels.length,6);
  update({phase:'idle',time:9});
  const contacts=heels.map(h=>h.position.toArray());
  const idleChest=rig.position.z;
  update({phase:'stagger',progress:0,time:9});
  assert.ok(rig.position.z<idleChest-.29&&rig.rotation.x<-.20);
  assert.deepEqual(heels.map(h=>h.position.toArray()),contacts);
  update({phase:'stagger',progress:.32,time:9.342});
  assert.deepEqual(heels.map(h=>h.position.toArray()),contacts);
  assert.ok(rig.position.z>idleChest-.13);
});

test('a clean close block recoils the shell only after contact, with all six feet and both scythes fixed',()=>{
  const a=fixture(),b=fixture(),args={phase:'strike',progress:.52,time:4,pattern:PATTERNS[0]};
  for(const age of [0,.033,.083,.117,.225,.325]){
    a.update(args);b.update({...args,blockedAge:age});
    a.root.updateMatrixWorld(true);b.root.updateMatrixWorld(true);
    for(let i=0;i<2;i++)assert.deepEqual(a.claws[i].matrixWorld.elements,b.claws[i].matrixWorld.elements);
    const heels=g=>{
      const list=[];g.root.traverse(o=>{if(o.name==='Keeper heel')list.push(o.matrixWorld.elements);});return list;
    };
    assert.deepEqual(heels(a),heels(b));
    if(age===0||age===.325)assert.deepEqual(a.rig.matrix.elements,b.rig.matrix.elements);
    if(age===.083)assert.ok(b.rig.position.z<a.rig.position.z-.39&&b.rig.rotation.x<a.rig.rotation.x-.21);
  }
  for(const phase of ['idle','windup','stagger','dead']){
    a.update({...args,phase});b.update({...args,phase,blockedAge:.083});
    assert.deepEqual(a.rig.matrix.elements,b.rig.matrix.elements);
  }
});

test('only a successful close block triggers the Keeper recoil clock',()=>{
  const s=createGame('approach'),p=s.player;
  while(p.z<22.90)tick(s,{dz:1},STEP);
  const marks=[];
  for(let i=0;i<2400&&p.hp===100;i++){
    tick(s,{guard:true},STEP);
    for(const {id} of s.events)if(id==='block'||id==='hurt')
      marks.push([id,s.boss.closeBlockAt===s.t]);
  }
  assert.deepEqual(marks,[['block',true],['block',true],['block',true],['block',true],['hurt',false]]);
  const open=createGame('approach');while(open.player.z<22.90)tick(open,{dz:1},STEP);
  for(let i=0;i<2400&&open.player.hp===100;i++)tick(open,{},STEP);
  assert.ok(open.player.hp<100);
  assert.equal(open.boss.closeBlockAt,-1);
});

test('keeper leg batches preserve pose matrices, normals orientation and shadow material in every phase',()=>{
  const {root,update}=fixture(),groups=[];
  root.traverse(o=>{if(o.name.startsWith('Keeper leg batch: '))groups.push(o);});
  assert.deepEqual(groups.map(o=>o.count),[6,2,4,6,6]);
  const M=new THREE.Matrix4(),v=new THREE.Vector3();
  for(const pattern of PATTERNS)for(const phase of ['idle','windup','strike','recover','stagger','dead']){
    for(const progress of [0,.13,.25,.5,.77,1]){
      update({time:progress,phase,progress,pattern,blockedAge:.083});
      for(const batch of groups){
        const parts=batch.parent.children.filter(o=>o!==batch&&!o.isInstancedMesh&&o.geometry===batch.geometry&&o.material===batch.material);
        assert.equal(parts.length,batch.count);
        parts.forEach((part,i)=>{
          assert.equal(part.visible,false);
          assert.equal(batch.castShadow,part.castShadow);
          assert.equal(batch.receiveShadow,part.receiveShadow);
          batch.getMatrixAt(i,M);
          assert.deepEqual(M.elements,part.matrix.elements.map(Math.fround));
          assert(M.determinant()>0);
          const attr=batch.geometry.attributes.position;
          for(let j=0;j<attr.count;j++){
            v.fromBufferAttribute(attr,j).applyMatrix4(M);
            assert(batch.boundingSphere.containsPoint(v),'animated leg must not clip at frustum edge');
          }
        });
      }
    }
  }
});

test('Keeper hardware and leg joints share exact indexed rivet triangles',()=>{
  const {root}=createGuardian(THREE),stock=new THREE.IcosahedronGeometry(1,1);
  const joint=root.getObjectByName('Keeper leg batch: Joints');
  const g=joint.geometry;
  const batches=[];root.traverseVisible(o=>{if(o.isInstancedMesh&&o.geometry===g)batches.push(o);});
  assert.deepEqual(batches.map(o=>o.count).sort((a,b)=>a-b),[6,16]);
  assert.equal(g.attributes.position.count,57);
  assert.equal(g.index.count,stock.attributes.position.count);
  assert.deepEqual(g.groups,stock.groups);
  assert.deepEqual(g.drawRange,stock.drawRange);
  for(const name of Object.keys(stock.attributes)){
    const old=stock.attributes[name],packed=g.attributes[name],n=old.itemSize;
    const bits=a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length);
    const expected=bits(old),actual=bits(packed);
    for(let i=0;i<g.index.count;i++)for(let j=0;j<n;j++)
      assert.equal(actual[g.index.getX(i)*n+j],expected[i*n+j],name+' at original corner '+i);
  }
  stock.computeBoundingBox();g.computeBoundingBox();
  stock.computeBoundingSphere();g.computeBoundingSphere();
  assert.ok(stock.boundingBox.equals(g.boundingBox));
  assert.ok(stock.boundingSphere.equals(g.boundingSphere));
});


test('Keeper ground cues point along the actual rush and sweep damage arc',()=>{
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  for(const [i,pattern] of PATTERNS.entries()){
    const cue=new THREE.Mesh(createKeeperGroundArc(THREE,pattern),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
    cue.rotation.x=-Math.PI*.5;
    const root=new THREE.Group();root.add(cue);
    for(const yaw of [0,Math.PI*.5,Math.PI,-Math.PI*.5]){
      root.rotation.y=yaw;root.updateMatrixWorld(true);
      for(const sign of [1,-1]){
        const x=Math.sin(yaw)*sign,z=Math.cos(yaw)*sign,radius=pattern.reach-.07;
        ray.set(new THREE.Vector3(Math.sin(yaw+.012)*sign*radius,2,Math.cos(yaw+.012)*sign*radius),down);
        const warned=ray.intersectObject(cue,false).length>0;
        const game=createGame('fight'),{boss,player}=game;
        Object.assign(boss,{x:0,z:26,phase:'windup',pattern:i,age:pattern.wind-STEP*.5,windAim:yaw,face:yaw});
        Object.assign(player,{x:x*1.65,z:26+z*1.65,face:yaw+Math.PI});
        for(let tickIndex=0;tickIndex<24;tickIndex++)tick(game,{},STEP);
        const damaging=game.damageTaken===pattern.damage;
        assert.equal(damaging,warningExpected(pattern,sign),`${pattern.id} ${yaw} ${sign}: combat`);
        assert.equal(warned,damaging,`${pattern.id} ${yaw} ${sign}: ground direction`);
      }
    }
    cue.geometry.dispose();cue.material.dispose();
  }
});
function warningExpected(pattern,sign){return sign===1||pattern.arc===Math.PI;}

test('the full slam ring retains its exact stock tessellation and seam',()=>{
  const pattern=PATTERNS.find(p=>p.id==='slam');
  const actual=createKeeperGroundArc(THREE,pattern);
  const stock=new THREE.RingGeometry(pattern.reach-.14,pattern.reach,48,1,Math.PI*.5-pattern.arc,2*pattern.arc);
  assert.deepEqual(actual.index.array,stock.index.array);
  for(const name of ['position','normal','uv'])assert.deepEqual(actual.getAttribute(name).array,stock.getAttribute(name).array);
  actual.dispose();stock.dispose();
});

test('the rush folds low over planted heels only after aim lock and releases into contact',()=>{
  const {root,update,rig,claws}=fixture(),pattern=PATTERNS[0],heels=[];
  root.traverse(o=>{if(o.name==='Keeper heel')heels.push(o);});
  const pose=(phase,progress)=>{
    update({phase,progress,pattern,time:9});root.updateMatrixWorld(true);
    return {height:rig.position.y,depth:rig.position.z,
      heels:heels.map(o=>o.getWorldPosition(new THREE.Vector3()).toArray()),
      claws:claws.map(o=>o.position.toArray())};
  };
  const lock=pose('windup',.55),loaded=pose('windup',1),start=pose('strike',0);
  assert.ok(loaded.height<lock.height-.20&&loaded.depth<lock.depth-.30);
  assert.deepEqual(start,loaded);
  const floor=frame=>frame.heels.filter((_,i)=>i%3!==0);
  assert.ok([lock,loaded].every(frame=>floor(frame).every(([,y])=>y===.071)));
  const contact=pose('strike',.075/pattern.strike);
  assert.deepEqual(floor(contact).map(([x,y])=>[x,y]),floor(loaded).map(([x,y])=>[x,y]));
  assert.ok(Math.abs(contact.height+.055)<1e-12);
  assert.ok(Math.abs(contact.depth-.14)<1e-12);
});

test('hidden Keeper keeps travel history without solving legs and resumes its exact visible pose',()=>{
  const a=fixture(), b=fixture();
  const shot=g=>{
    g.root.updateMatrixWorld(true);
    const words=[];
    g.root.traverse(o=>{
      words.push(...o.matrixWorld.elements);
      if(o.isInstancedMesh)words.push(...o.instanceMatrix.array);
      if(o.material)words.push(o.material.emissiveIntensity);
    });
    return words;
  };
  const [rush,sweep]=PATTERNS;
  let held;
  const localPose=g=>{
    g.root.updateMatrixWorld(true);
    const words=[];
    g.root.traverse(o=>{
      if(o!==g.root)words.push(...o.matrix.elements);
      if(o.material)words.push(o.material.emissiveIntensity);
      if(o.isInstancedMesh)words.push(...o.instanceMatrix.array);
    });
    return words;
  };
  function frame({time,phase='idle',progress=0,z=27.5,pattern=rush,show=true}){
    b.root.visible=show;
    for(const g of [a,b]){
      g.root.position.z=z;
      g.update({time,phase,progress,pattern});
    }
    if(show){assert.deepEqual(shot(a),shot(b));held=localPose(b);}
    else assert.deepEqual(localPose(b),held);
  }
  frame({time:0});frame({time:.10,z:27.4});
  // Crypt-like interruption mid-stride, then return at a different boss phase.
  frame({time:.13,z:27.34,show:false});
  frame({time:.17,z:27.28,show:false});
  frame({time:.18,z:27.28,phase:'windup',progress:.04,pattern:sweep,show:false});
  frame({time:.20,z:27.28,phase:'windup',progress:.07,pattern:sweep});
  frame({time:8,phase:'dead',progress:1});
  frame({time:8.03,phase:'dead',progress:1,show:false});
  frame({time:32,phase:'dead',progress:1,show:false});
  frame({time:0}); // New game resets the clock and makes the Keeper visible.
  frame({time:.025,z:27.47});
});
