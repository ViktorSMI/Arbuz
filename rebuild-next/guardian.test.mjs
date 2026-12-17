import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from 'three';
import {createGuardian} from './src/guardian.js';
import {PATTERNS} from './src/combat.js';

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
