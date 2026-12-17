import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame,tick,STEP,PATTERNS } from './src/combat.js';

function play(interval=8){
  const s=createGame('approach');let roll1=false,roll2=false,locked=false,sawW=false,evades=0;
  const marks=[];
  for(let it=0;it<1500&&s.mode!=='explore';it++){
    const i={dx:0,dz:0,roll:false,attackHeld:false,guard:false};
    if(s.mode==='death')break;
    if(s.mode==='approach'){i.dz=1;if(!roll1){i.roll=true;roll1=true;}}
    if(s.mode==='fight'){
      const p=s.player,b=s.boss,x=b.x-p.x,z=b.z-p.z,dist=Math.hypot(x,z),left=PATTERNS[b.pattern].wind-b.age;
      const steer=()=>{if(Math.abs(x)>Math.abs(z))i.dx=Math.sign(x);else i.dz=Math.sign(z);};
      if(locked){if(b.phase==='recover'||b.phase==='idle')locked=false;}
      else if(!roll2){
        if(dist>2.2&&b.phase!=='strike')steer();
        if((b.phase==='windup'&&left<=.14)||b.phase==='strike'){i.dx=i.dz=0;roll2=true;locked=true;i.roll=true;}
      } else if(b.phase==='strike'||(b.phase==='windup'&&left<=.045))i.guard=true;
      else if(['recover','stagger','idle'].includes(b.phase)){if(dist>2.2)steer();else if(p.stamina>=40)i.attackHeld=true;}
    }
    if(s.mode==='won'){sawW=true;if(Math.abs(s.player.x)>.80)i.dx=-Math.sign(s.player.x);else i.dz=1;}
    for(let j=0;j<interval;j++){
      tick(s,i,STEP);i.roll=false;
      for(const e of s.events){if(e.id==='evade')evades++;marks.push(e.id);}
    }
  }
  return {s,sawW,evades,marks};
}
test('normal controls can evade, parry, defeat the keeper and exit', ()=>{
  for(const interval of [4,5,8,12,16]){
    const {s,sawW,evades,marks}=play(interval);
    assert.equal(s.mode,'explore',JSON.stringify({s,interval,evades,marks}));
    assert(sawW&&evades>=1&&s.parries>=1&&s.attacks>=1);assert.equal(s.boss.hp,0);assert(s.gateOpen&&s.player.z>=35.85);
  }
});
test('walking cannot pass through the closed gate',()=>{
  const s=createGame('approach');
  for(let j=0;j<1800;j++)tick(s,{dz:1},STEP);
  assert.equal(s.gateOpen,false);
  assert(s.player.z<=33.05);
  assert.notEqual(s.mode,'explore');
});
test('standing in reach of a charged hit can lose the fight',()=>{
  const s=createGame('fight');s.player.z=25.5;s.player.hp=18;
  for(let i=0;i<540;i++)tick(s,{},STEP);
  assert.equal(s.mode,'death');assert(s.damageTaken>=18);
});
test('running a roll into the gate consumes stamina without free passage',()=>{
  const s=createGame('fight');s.player.x=0;s.player.z=32.85;s.boss.x=4;s.boss.z=25;
  tick(s,{dz:1,roll:true},STEP);
  for(let j=0;j<34;j++)tick(s,{dz:1},STEP);
  assert.equal(s.rolls,1);assert(s.player.z<=33.05);assert(s.player.rollGround<1.1);assert(s.player.stamina<100);
});

test('the open gate is passable both ways through the opening but not beside it',()=>{
  const s=createGame('won');s.boss.hp=0;s.boss.phase='dead';s.gateOpen=true;
  const p=s.player;p.x=4;p.z=35;
  for(let i=0;i<80;i++)tick(s,{dz:1},STEP);
  assert(p.z<35.85);
  for(let i=0;i<85;i++)tick(s,{dx:-1},STEP);
  for(let i=0;i<125;i++)tick(s,{dz:1},STEP);
  assert.equal(s.mode,'explore');assert(p.z>40);
  for(let i=0;i<155;i++)tick(s,{dz:-1},STEP);
  assert(p.z<35.85);assert(s.gateOpen&&s.boss.hp===0);
});
