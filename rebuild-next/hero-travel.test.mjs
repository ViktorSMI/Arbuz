import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createGame,tick,STEP} from './src/combat.js';
import {createHero} from './src/hero.js';
import {terrainHeight} from './src/world.js';
import {DISTRICT_HOUSES,LODGE_FOOTING_SCALE} from './src/environment/north-district.js';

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
