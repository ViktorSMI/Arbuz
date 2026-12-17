import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createGame,tick,STEP} from './src/combat.js';
import {terrainHeight} from './src/world.js';
import {SLATE_TARN} from "./src/environment/slate-tarn.js";
import {createTarnContacts,createTarnSampler,shallowTarn} from './src/tarn-contact.js';

test('only solved motion on the drawn shallow shore emits water contacts',()=>{
  const hits=[];
  const sampler=createTarnSampler(terrainHeight,(x,z,rolling)=>hits.push({x,z,rolling}));
  const p=createGame('explore');
  p.gateOpen=true;p.boss.hp=0;p.boss.phase='dead';p.player.x=-17;p.player.z=219;
  const take=dx=>{
    tick(p,{dx},STEP);
    sampler.update(p.player.x,p.player.z,p.player.roll>=0);
  };
  for(let i=0;i<90;i++)take(-1);
  assert(hits.length>=2);
  assert(hits.every(({x,z})=>shallowTarn(x,z,terrainHeight)));
  for(let i=0;i<70;i++)take(0);
  const count=hits.length;
  for(let i=0;i<170;i++)take(0);
  assert.equal(hits.length,count);
  sampler.reset();
  for(const [x,z] of [[16.4,152.8],[16.6,152.8],[16.8,152.8],[17,152.8],[17.2,152.8],[-10,210.4],[-10.4,210.4],[-11,210.4]])sampler.update(x,z,false);
  sampler.update(-20,219,false); // reposition, not a simulated contact
  assert.equal(hits.length,count);
  sampler.update(-20.08,219,true);
  assert.equal(hits.length,count+1);
  assert(hits.at(-1).rolling);
});

test('ripple render pool is fixed, stationary water expires and reset clears replay state',()=>{
  const scene=new T.Scene(),ripples=createTarnContacts(T,scene,()=>1.62);
  const mesh=scene.getObjectByName('Shallow-water contact wakes');
  assert.equal(mesh.instanceMatrix.count,12);
  for(let rep=0;rep<8;rep++)for(let i=0;i<=40;i++)ripples.sample(-23+i*.10,216,rep%2!==0);
  ripples.update(1/60);
  assert(ripples.stats().emitted>12);
  assert.equal(ripples.stats().active,12);
  assert.equal(mesh.visible,true);
  const emitted=ripples.stats().emitted;
  for(let i=0;i<40;i++){ripples.sample(-19,216,true);ripples.update(1/60);}
  assert.deepEqual(ripples.stats(),{active:0,emitted});
  assert.equal(mesh.visible,false);
  ripples.reset();
  assert.deepEqual(ripples.stats(),{active:0,emitted:0});
});

test('an airborne sample rebases the trail rather than drawing a chord on landing',()=>{
  const hits=[];
  const tarn=createTarnSampler(()=>SLATE_TARN.level-.20,(...event)=>hits.push(event));
  const {x,z}=SLATE_TARN;
  tarn.update(x,z,false);
  tarn.update(x+.30,z,false,true);
  tarn.update(x+.85,z,false,true);
  tarn.update(x+.85,z,false);
  assert.deepEqual(hits,[]);
  tarn.update(x+.94,z,false);
  assert.equal(hits.length,1);
  assert.ok(hits[0][0]>x+.85);
});
