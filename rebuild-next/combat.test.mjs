import test from 'node:test';
import {MARKET_WELL} from './src/environment/village-market.js';
import assert from 'node:assert/strict';
import { createGame,tick,STEP,PATTERNS } from './src/combat.js';
import { DISTRICT_HOUSES, LODGE_FOOTING_SCALE } from './src/environment/north-district.js';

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

const [lx,lz,lw,ld,,,lyaw]=DISTRICT_HOUSES[0];
const [wc,dc]=LODGE_FOOTING_SCALE;
const hw=lw*wc*.5,hd=ld*dc*.5,co=Math.cos(lyaw),si=Math.sin(lyaw),r=.56;
function lodgeFixture(x,z){
  const g=createGame('explore');g.gateOpen=true;g.boss.hp=0;g.boss.phase='dead';
  Object.assign(g.player,{x:lx+x*co+z*si,z:lz-x*si+z*co,face:lyaw});
  return g;
}
function lodgeSpace({player:p}){
  return [co*(p.x-lx)-si*(p.z-lz),si*(p.x-lx)+co*(p.z-lz)];
}
function toward(x,z,roll=false){return {dx:x*co+z*si,dz:-x*si+z*co,roll};}
function clearLodge(g){
  const [x,z]=lodgeSpace(g),u=Math.abs(x)-hw,v=Math.abs(z)-hd;
  return Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(0,Math.max(u,v));
}

test('lodge stops walking and rolling at the same footing clearance, even when Shift starts touching',()=>{
  const walk=lodgeFixture(.1,-3.25);
  for(let i=0;i<135;i++){
    tick(walk,toward(0,1),STEP);assert(clearLodge(walk)>=r-1e-6);
  }
  assert(clearLodge(walk)<r+.001);
  const [x,z]=lodgeSpace(walk);
  for(let i=0;i<52;i++){
    tick(walk,toward(0,1,i===0),STEP);assert(clearLodge(walk)>=r-1e-6);
  }
  assert.equal(walk.rolls,1);
  assert(walk.player.rollGround<.001);
  assert(walk.player.rollAngle<.003);
  assert(Math.hypot(lodgeSpace(walk)[0]-x,lodgeSpace(walk)[1]-z)<.001);

  const roll=lodgeFixture(-.2,-3.25);
  for(let i=0;i<52;i++){
    tick(roll,toward(0,1,i===0),STEP);assert(clearLodge(roll)>=r-1e-6);
  }
  assert.equal(roll.rolls,1);assert(clearLodge(roll)<r+.001);assert(roll.player.rollGround<.4);
});

test('lodge uses continuous movement and slides along a rotated face rather than cancelling moving input',()=>{
  const long=lodgeFixture(0,-3.25);
  tick(long,toward(0,1),1.20); // > 6 m in a single step absent a continuous sweep
  assert(Math.abs(lodgeSpace(long)[1]+hd+r)<.001);
  const slide=lodgeFixture(-1.6,-3.25);
  for(let i=0;i<70;i++){
    tick(slide,toward(1,1),STEP);assert(clearLodge(slide)>=r-1e-6);
  }
  const [x,z]=lodgeSpace(slide);
  assert(x>.30&&x<hw);assert(Math.abs(z+hd+r)<.001);

  // A rounded corner admits this center, unlike an expanded square corner.
  const corner=lodgeFixture(hw+.53,-hd-.53);
  const initial=lodgeSpace(corner);
  for(let i=0;i<15;i++){
    tick(corner,toward(-1,1),STEP);assert(clearLodge(corner)>=r-1e-6);
  }
  const final=lodgeSpace(corner);
  assert(Math.hypot(final[0]-initial[0],final[1]-initial[1])>.17);
  assert(clearLodge(corner)<r+.001);
});

test('keyboard-direction movement reaches both upper road spurs and returns through the orchard gate',()=>{
  const g=createGame('won');g.gateOpen=true;g.boss.hp=0;g.boss.phase='dead';g.player.z=33;
  const waypoints=[
    [0,48],[0,60],[-10,70],[-16.8,76.5],[-24,86],[-29.8,93.5],[-32,107],
    [-29.8,93.5],[-24,86],[-16.8,76.5],[-10,70],[0,60],
    [10,73],[16.5,79.4],[25,90],[31.4,99.2],[42,115],
    [31.4,99.2],[25,90],[16.5,79.4],[10,73],[0,60],[0,48],[0,33]
  ];
  for(const [x,z] of waypoints){
    for(let j=0;j<825&&Math.hypot(x-g.player.x,z-g.player.z)>=.9;j++){
      const dx=x-g.player.x,dz=z-g.player.z,max=Math.max(Math.abs(dx),Math.abs(dz));
      tick(g,{dx:Math.abs(dx)>Math.max(.13,max*.48)?Math.sign(dx):0,
        dz:Math.abs(dz)>Math.max(.13,max*.48)?Math.sign(dz):0},STEP);
    }
    assert(Math.hypot(x-g.player.x,z-g.player.z)<.9,JSON.stringify({target:[x,z],player:g.player}));
  }
  assert(g.player.z<35.85&&g.mode==='explore'&&g.gateOpen&&g.player.hp===100);
});

const wellRadius=MARKET_WELL.radius+.56;
function wellFixture(dx,z){
  const s=createGame('explore');s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  Object.assign(s.player,{x:MARKET_WELL.x+dx,z:MARKET_WELL.z+z});
  return s;
}
const wellClearance=s=>Math.hypot(s.player.x-MARKET_WELL.x,s.player.z-MARKET_WELL.z);
test('stone well stops a head-on walk and roll without penetrating the visible ring',()=>{
  for(const roll of [false,true]){
    const s=wellFixture(0,-3);
    for(let i=0;i<115;i++){
      tick(s,{dz:1,roll:roll&&i===0},STEP);
      assert(wellClearance(s)>=wellRadius-1e-8);
    }
    assert(wellClearance(s)<wellRadius+.001);
    assert.equal(s.rolls,Number(roll));
    assert(s.player.z<MARKET_WELL.z);
  }
});
test('well permits a glancing slide and clear tangent but cannot be tunneled by a long step',()=>{
  const glance=wellFixture(-.7,-4),tangent=wellFixture(wellRadius,-4),long=wellFixture(0,-3);
  for(let i=0;i<200;i++){
    tick(glance,{dz:1},STEP);tick(tangent,{dz:1},STEP);
    assert(wellClearance(glance)>=wellRadius-1e-8);
    assert(wellClearance(tangent)>=wellRadius-1e-8);
  }
  assert(glance.player.z>MARKET_WELL.z+1&&glance.player.x<MARKET_WELL.x-1.7);
  assert(tangent.player.z>MARKET_WELL.z+2&&Math.abs(tangent.player.x-(MARKET_WELL.x+wellRadius))<1e-10);
  tick(long,{dz:1},1.35);
  assert(wellClearance(long)>=wellRadius-1e-8 && wellClearance(long)<wellRadius+.001);
  assert(long.player.z<MARKET_WELL.z);
});

test('Space distinguishes tap, hold, and cancellation without a stray dodge',async()=>{
  const {createDodgeKey}=await import('./src/dodge-key.js');
  const d=createDodgeKey();
  d.down(100);d.up(170);
  assert.deepEqual(d.read(175),{tap:true,dash:false});
  assert.deepEqual(d.read(180),{tap:false,dash:false});
  d.down(500);d.down(600);
  assert.deepEqual(d.read(750),{tap:false,dash:true});
  d.up(790);
  assert.deepEqual(d.read(791),{tap:false,dash:false});
  d.down(900);d.clear();d.up(950);
  assert.deepEqual(d.read(951),{tap:false,dash:false});
});

test('backstep keeps facing, a directional dodge still rolls, and dash has a higher speed',()=>{
  const s=createGame('approach');
  s.player.face=0;s.player.z=10;
  for(let i=0;i<34;i++)tick(s,{roll:i===0,backstep:i===0},STEP);
  assert.equal(s.player.rollKind,'backstep');assert.equal(s.rolls,0);assert.equal(s.player.face,0);
  assert.ok(s.player.z<8.8);
  for(let i=0;i<16;i++)tick(s,{},STEP);
  tick(s,{dx:1,roll:true,backstep:true},STEP);
  assert.equal(s.rolls,1);assert.equal(s.player.rollKind,'dodge');
  const walk=createGame('approach'),dash=createGame('approach');
  for(let i=0;i<90;i++){
    tick(walk,{dz:1},STEP);tick(dash,{dz:1,sprint:true},STEP);
  }
  assert.ok(dash.player.z>walk.player.z+1);assert.equal(dash.rolls,0);
});

test('locked lateral movement keeps the boss in front until a directional roll starts',()=>{
  const s=createGame('fight');s.player.z=18.8;s.boss.x=0;s.boss.z=29;
  for(let i=0;i<34;i++)tick(s,{dx:1,lockTarget:true},STEP);
  assert.ok(s.player.x>1);
  const aim=Math.atan2(s.boss.x-s.player.x,s.boss.z-s.player.z);
  assert.ok(Math.abs(s.player.face-aim)<.10);
  tick(s,{dx:1,roll:true,lockTarget:true},STEP);
  assert.ok(s.player.roll>=0);assert.equal(s.player.face,Math.PI/2);
});

test('the timber workbench blocks a direct approach and leaves the shortcut open',async()=>{
  const {VILLAGE_WORKBENCH:S,VILLAGE_SHORTCUT:shortcut}=await import('./src/environment/village-yard-layout.js');
  const co=Math.cos(S.yaw),si=Math.sin(S.yaw);
  for(const roll of [false,true]){
    const g=createGame('explore');g.gateOpen=true;g.boss.phase='dead';
    Object.assign(g.player,{x:S.x-si*1.6,z:S.z-co*1.6,face:S.yaw});
    for(let i=0;i<120;i++)tick(g,{dx:si,dz:co,roll:roll&&i===0},STEP);
    const p=g.player,u=(p.x-S.x)*co-(p.z-S.z)*si,v=(p.x-S.x)*si+(p.z-S.z)*co;
    assert.ok(Math.abs(u)<.04);
    assert.ok(Math.abs(v+S.depth*.5+.56)<.003);
  }
  const g=createGame('explore');g.gateOpen=true;g.boss.phase='dead';
  Object.assign(g.player,{x:shortcut[0][0],z:shortcut[0][1]});
  for(const [x,z] of shortcut.slice(1)){
    for(let i=0;i<210&&Math.hypot(x-g.player.x,z-g.player.z)>.25;i++)
      tick(g,{dx:x-g.player.x,dz:z-g.player.z},STEP);
    assert.ok(Math.hypot(x-g.player.x,z-g.player.z)<.26);
  }
});

test('jump leaves the floor in world space and lands sooner uphill than downhill',async()=>{
  const {terrainHeight}=await import('./src/world.js');
  const x=25,z=90;
  const samples=[];
  for(const dz of [0,1,-1]){
    const s=createGame('explore'),p=s.player;s.gateOpen=true;s.boss.phase='dead';
    Object.assign(p,{x,z});const takeoff=terrainHeight(x,z);
    let peak=-Infinity,landed=false,frames=0;
    for(let i=0;i<145;i++){
      tick(s,{dz,jump:i===0,roll:i===18},STEP);
      if(p.airTime>=0){
        peak=Math.max(peak,p.airY);assert.ok(p.airY>terrainHeight(p.x,p.z)-1e-8);
      }else{landed=true;frames=i+1;break;}
    }
    assert.equal(s.jumps,1);assert.equal(s.rolls,0);
    assert.ok(landed);assert.equal(p.airV,0);
    assert.equal(p.airY,terrainHeight(p.x,p.z));
    assert.ok(peak-takeoff>.85&&peak-takeoff<.94);
    if(dz===0)assert.deepEqual([p.x,p.z],[x,z]);
    samples.push([frames,peak]);
  }
  assert.ok(samples[1][0]<samples[0][0]&&samples[0][0]<samples[2][0],JSON.stringify(samples));
  assert.ok(Math.abs(samples[1][1]-samples[2][1])<1e-8,JSON.stringify(samples));
});

test('jump cannot pass through the lodge or evade a grounded attack by using roll i-frames',()=>{
  const s=lodgeFixture(.1,-3.25),p=s.player;
  for(let i=0;i<130;i++){
    tick(s,{...toward(0,1),jump:i===0},STEP);
    assert.ok(clearLodge(s)>=.56-1e-6);
  }
  assert.equal(s.jumps,1);
  assert.ok(clearLodge(s)<.562);
  const fight=createGame('fight');Object.assign(fight.player,{x:0,z:24.9,face:0});
  Object.assign(fight.boss,{x:0,z:27,windAim:Math.PI,phase:'strike',pattern:2,age:.066,struck:false});
  tick(fight,{jump:true},STEP);tick(fight,{},STEP);
  assert.equal(fight.jumps,1);assert.ok(fight.player.airTime>=0);
  assert.ok(fight.damageTaken>0);assert.equal(fight.rolls,0);
  assert.ok(!fight.events.some(o=>o.id==='evade'));
});

test('the forest kiln mouth is walkable but its back and side masonry are solid',async()=>{
  const {CHARCOAL_KILN_WALLS:[back,north,south]}=await import('./src/environment/charcoal-kiln-layout.js');
  const g=createGame('explore');g.gateOpen=true;g.boss.phase='dead';
  const p=g.player,inner=(south.z+south.depth*.5+north.z-north.depth*.5)*.5;
  Object.assign(p,{x:5.65,z:inner,face:-Math.PI/2});
  const stopX=back.x+back.width*.5+.56;
  for(let i=0;i<125;i++){
    tick(g,{dx:-1},STEP);
    assert.ok(p.x>=stopX-1e-5);
  }
  assert.ok(Math.abs(p.x-stopX)<.003);
  assert.ok(Math.abs(p.z-inner)<.03);
  const rolls=g.rolls;
  for(let i=0;i<58;i++){
    tick(g,{dx:-1,roll:i===0},STEP);
    assert.ok(p.x>=stopX-1e-5);
  }
  assert.equal(g.rolls,rolls+1);
  const northEdge=north.z-north.depth*.5-.56;
  for(let i=0;i<60;i++)tick(g,{dz:1},STEP);
  assert.ok(Math.abs(p.z-northEdge)<.003);
  for(let i=0;i<120;i++)tick(g,{dx:1},STEP);
  assert.ok(p.x>5.65);
});

test('a deliberate jump slash hits once only where height and angle overlap',()=>{
  function attempt({bossZ=26.05,raise=0,timing=18,held=false}={}){
    const s=createGame('fight'),p=s.player,b=s.boss;
    Object.assign(p,{x:0,z:24,face:0});
    Object.assign(b,{x:0,z:bossZ,phase:'stagger',age:0});
    let contacts=0;
    for(let i=0;i<112;i++){
      tick(s,{jump:i===0,attack:i===timing||i===timing+7,attackHeld:held&&i>=timing},STEP);
      if(i===1)p.airY+=raise;
      contacts+=s.events.filter(o=>o.id==='hero-hit').length;
    }
    return {s,contacts};
  }
  const success=attempt();assert.equal(success.s.airAttacks,1);assert.equal(success.s.airHits,1);
  assert.equal(success.contacts,1);assert.equal(success.s.boss.hp,132);
  for(const cfg of [{bossZ:21.95},{bossZ:27.46},{raise:2.4},{timing:66}]){
    const {s,contacts}=attempt(cfg);
    assert.equal(s.airAttacks,1,JSON.stringify(cfg));
    assert.equal(s.airHits,0,JSON.stringify(cfg));
    assert.equal(contacts,0,JSON.stringify(cfg));
    assert.equal(s.boss.hp,174);
  }
  const held=attempt({held:true});
  assert.equal(held.s.airAttacks,1);
  assert.equal(held.s.attacks,1);
  assert.equal(held.contacts,1);
});

test('a jump slash has landing recovery and cannot queue an air roll',()=>{
  const s=createGame('explore'),p=s.player;s.gateOpen=true;s.boss.phase='dead';
  Object.assign(p,{x:4.5,z:258});
  for(let i=0;i<75;i++){
    tick(s,{jump:i===0,attack:i===54,roll:i===57},STEP);
    assert.equal(s.rolls,0);
  }
  assert.equal(s.airAttacks,1);
  assert.ok(p.airTime<0);
  assert.ok(p.attack>0&&p.attack<.74);
  tick(s,{roll:true},STEP);
  assert.equal(s.rolls,0);
  for(let i=0;i<48;i++)tick(s,{},STEP);
  tick(s,{roll:true},STEP);
  assert.equal(s.rolls,1);
});

test('the tarn shelter is accessible through the posts but its windbreak stops walking and rolling',async()=>{
  const {TARN_SHELTER_SOLIDS:[rear,west,east]}=await import('./src/environment/tarn-landing-layout.js');
  const fixture=(x,z)=>{
    const g=createGame('explore');g.gateOpen=true;g.boss.phase='dead';
    Object.assign(g.player,{x,z,face:0});
    return g;
  };
  const z=223.1,g=fixture((west.x+east.x)*.5,z),p=g.player,stop=rear.z-rear.depth*.5-.56;
  for(let i=0;i<100;i++)tick(g,{dz:1},STEP);
  assert.ok(p.z>east.z&&Math.abs(p.z-stop)<.003,p.z);
  for(let i=0;i<60;i++){
    tick(g,{dz:1,roll:i===0},STEP);
    assert.ok(p.z<=stop+.0001,p.z);
  }
  assert.equal(g.rolls,1);
  for(let i=0;i<55;i++)tick(g,{dz:-1},STEP);
  assert.ok(p.z<z);
  for(const q of [west,east]){
    const hold=fixture(q.x,z);
    for(let i=0;i<60;i++)tick(hold,{dz:1},STEP);
    assert.ok(Math.abs(hold.player.z-(q.z-q.depth*.5-.56))<.003,hold.player.z);
  }
  const outside=fixture(-27.1,z);
  for(let i=0;i<90;i++)tick(outside,{dz:1},STEP);
  assert.ok(outside.player.z>rear.z+.7);
});

function dodgeSequence(){
  const s=createGame('explore');s.gateOpen=true;s.boss.phase='dead';s.boss.hp=0;s.player.z=48;
  return s;
}
test('late Space dodge queues the released direction and matches a manual tap on the first legal tick',()=>{
  const late=dodgeSequence(),manual=dodgeSequence();
  for(let i=1;i<=145;i++){
    const first=i===1?{dz:1,roll:true}:{};
    const lateral={dx:-1,roll:true,backstep:true};
    tick(late,i===51?lateral:first,STEP);
    // Hold the same ordinary movement intent on the baseline during the early tap.
    tick(manual,i===70?lateral:i===51?{dx:-1}:first,STEP);
    if(i<70){
      assert.equal(late.rolls,1);
      assert.equal(late.player.rollBuffer!==null,i>=51);
      assert.equal(late.player.stamina,manual.player.stamina);
    }else{
      assert.equal(late.rolls,2);
      assert.equal(late.player.rollBuffer,null);
      for(const prop of ['x','z','distance','roll','rollKind','rollAngle','rollGround','rollCD','stamina','face','vx','vz'])
        assert.equal(late.player[prop],manual.player[prop],JSON.stringify({i,prop}));
      assert.equal(late.player.rollDirX,-1);assert.equal(late.player.rollDirZ,0);
      assert.deepEqual(late.events,manual.events);
    }
  }
});
test('late neutral Space queues one backstep, not a delayed directional roll',()=>{
  const s=dodgeSequence(),marks=[];
  for(let i=1;i<=107;i++){
    tick(s,(i===1||i===32)?{roll:true,backstep:true}:{},STEP);
    if(s.events.some(e=>e.id==='backstep'))marks.push(i);
  }
  assert.deepEqual(marks,[1,46]);
  assert.equal(s.rolls,0);
  assert.equal(s.player.rollBuffer,null);
});
test('early taps, legacy Shift, held sprint, guard and airborne states cannot leave a stale dodge',()=>{
  const cases=[
    {name:'early',i:38,tap:{roll:true,backstep:true,dx:-1}},
    {name:'legacy',i:51,tap:{roll:true,dx:-1}},
    {name:'guard at release',i:51,tap:{roll:true,backstep:true,dx:-1,guard:true}},
    {name:'held sprint',i:51,tap:{sprint:true,dx:-1}},
    {name:'guard cancels',i:51,interrupt:{guard:true}},
    {name:'jump cancels',i:51,interrupt:{jump:true}},
    {name:'sprint cancels',i:51,interrupt:{sprint:true,dz:1}},
    {name:'hit cancels',i:51,mutate:p=>{p.hit=.99;}},
    {name:'expiry',i:51,mutate:p=>{p.rollCD=.28;}},
    {name:'no stamina',i:51,mutate:p=>{p.stamina=0;}},
  ];
  for(const c of cases){
    const s=dodgeSequence();
    for(let i=1;i<=140;i++){
      if(i===57&&c.mutate)c.mutate(s.player);
      const inp=i===1?{roll:true,dz:1}:i===c.i?(c.tap??{roll:true,backstep:true,dx:-1}):i===57?(c.interrupt??{}):{};
      tick(s,inp,STEP);
    }
    assert.equal(s.rolls,1,c.name);
    assert.equal(s.jumps,c.name==='jump cancels'?1:0,c.name);
    assert.equal(s.player.rollBuffer,null,c.name);
  }
});

test('a queued second roll against the gate wall cannot tunnel or add rotation without travel',()=>{
  const s=createGame('approach'),p=s.player;
  // Outside the open doorway, the original arena wall still blocks travel.
  // Staying outside the doorway also exercises the wall when the boss is gone.
  s.mode='won';s.boss.hp=0;s.boss.phase='dead';s.gateOpen=true;
  Object.assign(p,{x:5.4,z:31.9,face:0});
  const events=[];
  for(let i=1;i<=107;i++){
    tick(s,i===1?{roll:true,dz:1}:i===51?{roll:true,backstep:true,dz:1}:{},STEP);
    if(s.events.some(e=>e.id==='roll'))events.push(i);
    assert.equal(s.mode,'won');
    assert.ok(p.z<35.85,p.z);
  }
  assert.deepEqual(events,[1,70]);
  assert.equal(p.rollGround,0);assert.equal(p.rollAngle,0);
  assert.ok(p.stamina<100);
});

test('a fresh cut out of actual sprint retains a bounded approach step without changing the attack clock',()=>{
  const run=dodgeSequence(),normal=dodgeSequence();
  for(const s of [run,normal]){
    for(let i=0;i<44;i++)tick(s,{dz:1,sprint:true},STEP);
    assert.ok(s.player.sprintTravel>7.4);
  }
  const at=run.player.z,entry=run.player.vz,paid=run.player.stamina;
  for(let i=0;i<56;i++){
    tick(run,{dz:1,sprint:true,attack:i===0},STEP);
    tick(normal,{dz:1,attack:i===0},STEP);
    assert.equal(run.player.attack,normal.player.attack);
    assert.equal(run.player.stamina,normal.player.stamina);
    assert.equal(run.player.combo,normal.player.combo);
    if(!i){assert.ok(Math.abs(run.player.vz-entry)<.015);assert.equal(run.player.stamina,paid-12);}
    if(i===17)assert.ok(run.player.z-normal.player.z>.40);
  }
  assert.equal(run.runAttacks,1);
  assert.equal(normal.runAttacks,0);
  assert.ok(run.player.z-at>1.75&&run.player.z-at<2.12,run.player.z-at);
});

test('a running cut requires movement, a fresh press and recent solved sprint travel',()=>{
  for(const inp of [{dz:1},{sprint:true},{dx:1,sprint:true},{dz:1,sprint:true,guard:true}]){
    const s=dodgeSequence();
    for(let i=0;i<48;i++)tick(s,{dz:1,sprint:true},STEP);
    tick(s,{...inp,attack:true},STEP);
    assert.equal(s.runAttacks,0,JSON.stringify(inp));
  }
  const repeat=dodgeSequence();
  for(let i=0;i<48;i++)tick(repeat,{dz:1,sprint:true},STEP);
  tick(repeat,{dz:1,sprint:true,attackHeld:true},STEP);
  assert.equal(repeat.player.attackKind,'ground');
  const block=dodgeSequence(),[x,z,,,,,yaw]=DISTRICT_HOUSES[0];
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  Object.assign(block.player,{x:x-dx*5,z:z-dz*5});
  for(let i=0;i<150;i++)tick(block,{dx,dz,sprint:true},STEP);
  assert.ok(Math.hypot(block.player.vx,block.player.vz)>7&&block.player.sprintTravel<.05,block.player.sprintTravel);
  tick(block,{dx,dz,sprint:true,attack:true},STEP);
  assert.equal(block.runAttacks,0);
  const air=dodgeSequence();
  for(let i=0;i<48;i++)tick(air,{dz:1,sprint:true},STEP);
  tick(air,{dz:1,sprint:true,jump:true},STEP);
  for(let i=0;i<7;i++)tick(air,{dz:1,sprint:true},STEP);
  tick(air,{dz:1,sprint:true,attack:true},STEP);
  assert.equal(air.airAttacks,1);
  assert.equal(air.runAttacks,0);
});

test('the running cut uses the same lodge collision instead of tunneling during the carry',()=>{
  const s=dodgeSequence(),[x,z]=DISTRICT_HOUSES[0];
  Object.assign(s.player,{x,z:z-6.5});
  for(let i=0;i<40;i++)tick(s,{dz:1,sprint:true},STEP);
  tick(s,{dz:1,sprint:true,attack:true},STEP);
  assert.equal(s.runAttacks,1);
  for(let i=0;i<56;i++)tick(s,{dz:1,sprint:true},STEP);
  assert.ok(s.player.z<z-2.35&&s.player.z>z-3.10,s.player.z);
});

test('running contact lands once during the ordinary damage window, not outside its reach',()=>{
  function run(targetOffset){
    const s=createGame('fight'),p=s.player,b=s.boss;p.z=22;
    Object.assign(b,{x:0,z:28,phase:'stagger',age:0});
    for(let i=0;i<28;i++)tick(s,{dz:1,sprint:true},STEP);
    b.z=p.z+targetOffset;
    const hits=[];
    for(let i=0;i<61;i++){
      tick(s,{dz:1,sprint:true,attack:i===0},STEP);
      for(const e of s.events)if(e.id==='hero-hit')hits.push({d:b.z-p.z,phase:p.attack,damage:e.damage});
    }
    assert.equal(s.runAttacks,1);
    return hits;
  }
  const close=run(3.55);
  assert.equal(close.length,1);
  assert.ok(close[0].phase>.30&&close[0].phase<.52&&close[0].d<=2.78);
  assert.equal(close[0].damage,38);
  assert.deepEqual(run(5),[]);
  assert.deepEqual(run(-3),[]);
});

test('the north exit crosses the old cap and reaches the new boundary without a mode or position reset',()=>{
  const s=createGame('explore'),p=s.player;
  s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  Object.assign(p,{x:8.5,z:305});
  for(let i=0;i<3000;i++)tick(s,{dz:1},STEP);
  assert.equal(p.z,420);
  assert.equal(s.mode,'explore');
  for(let i=0;i<2580;i++)tick(s,{dz:-1},STEP);
  assert.ok(p.z<308&&p.z>290,p.z);
  assert.equal(s.mode,'explore');
});

test('the meridian waystation stops walking and rolling at its surviving walls and leaves the north gate open',async()=>{
  const {MERIDIAN_WAYSTATION_WALLS:[west,east,nw,ne]}=await import('./src/environment/meridian-waystation-layout.js');
  const place=(x,z)=>{const s=dodgeSequence();Object.assign(s.player,{x,z});return s;};
  const xWest=west.x+west.width*.5+.56,xEast=east.x-east.width*.5-.56;
  for(const [dir,bound] of [[-1,xWest],[1,xEast]]){
    const s=place(22.35,343.25);
    for(let k=0;k<115;k++)tick(s,{dx:dir},STEP);
    assert.ok(Math.abs(s.player.x-bound)<.002,JSON.stringify(s.player));
    for(let k=0;k<58;k++)tick(s,{dx:dir,roll:k===0},STEP);
    assert.ok(Math.abs(s.player.x-bound)<.002);
    assert.equal(s.player.rollGround,0);
  }
  for(const wall of [nw,ne]){
    const s=place(wall.x,344.08);
    for(let k=0;k<85;k++)tick(s,{dz:1},STEP);
    assert.ok(Math.abs(s.player.z-(wall.z-wall.depth*.5-.56))<.002);
  }
  const open=place(22.62,343.2);
  for(let k=0;k<100;k++)tick(open,{dz:1},STEP);
  assert.ok(open.player.z>347);
  for(let k=0;k<158;k++)tick(open,{dz:-1},STEP);
  assert.ok(open.player.z<341);
});

test('a late ground tap chains on the exact same tick as a held attack',()=>{
  for(const combo of [0,1,2]){
    const pair=[createGame('approach'),createGame('approach')];
    for(const s of pair){
      s.player.combo=(combo+2)%3;s.player.comboEnd=3;
      tick(s,{attack:true},STEP);
      assert.equal(s.player.combo,combo);
    }
    let queued=-1;
    for(let i=1;i<90;i++){
      const tap=queued===-1&&pair[0].player.attack>.84&&pair[0].attacks===1;
      for(const [j,s] of pair.entries())tick(s,j===0?{attack:tap}:{attackHeld:true},STEP);
      if(tap){queued=i;assert.ok(pair[0].player.attackBufferUntil>=pair[0].t);}
      assert.equal(pair[0].attacks,pair[1].attacks,`${combo} ${i}`);
      assert.equal(pair[0].player.attack,pair[1].player.attack);
      assert.equal(pair[0].player.stamina,pair[1].player.stamina);
      if(pair[0].attacks===2){
        assert.equal(pair[0].t,pair[1].t);assert.equal(pair[0].player.combo,(combo+1)%3);
        assert.equal(pair[0].player.attackBufferUntil,-1);
        break;
      }
    }
    assert.ok(queued>0&&pair[0].attacks===2);
    for(let i=0;i<90;i++)tick(pair[0],{},STEP);
    assert.equal(pair[0].attacks,2,'single slot cannot repeat');
  }
});

test('early taps, alternate attacks and cancelled or unaffordable queues cannot fire later',()=>{
  const warm=(phase=.86,kind='ground')=>{
    const s=createGame('approach');tick(s,{attack:true},STEP);
    while(s.player.attack<phase)tick(s,{},STEP);
    s.player.attackKind=kind;return s;
  };
  for(const s of [warm(.52),warm(.86,'run'),warm(.86,'air')]){
    tick(s,{attack:true},STEP);assert.equal(s.player.attackBufferUntil,-1);
    for(let i=0;i<90;i++)tick(s,{},STEP);
    assert.equal(s.attacks,1);
  }
  for(const [reason,options,prepare] of [
    ['guard',{guard:true}],['jump',{jump:true}],['roll',{roll:true,dx:1}],
    ['spring',{sprint:true}],['hit',{},s=>{s.player.hit=1;}],
    ['stamina',{},s=>{s.player.stamina=10;}],
    ['expired',{},s=>{s.player.attackBufferUntil=s.t-.008;}],
  ]){
    const s=warm();tick(s,{attack:true},STEP);
    assert.ok(s.player.attackBufferUntil>s.t,reason);
    prepare?.(s);tick(s,options,STEP);assert.equal(s.player.attackBufferUntil,-1,reason);
    for(let i=0;i<90;i++)tick(s,{},STEP);
    assert.equal(s.attacks,1,reason);
  }
});

test('the optional kiln ember heals once, only on the grounded spur and not on the main road',()=>{
  const s=createGame('explore'),p=s.player;
  s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';p.hp=51;
  Object.assign(p,{x:13.5,z:165.2});for(let i=0;i<80;i++)tick(s,{},STEP);
  assert.equal(p.hp,51);assert.equal(s.kilnEmberUsed,false);
  Object.assign(p,{x:2.67,z:165.15,airTime:.03,airY:20,airV:0});
  for(let i=0;i<40;i++)tick(s,{},STEP);
  assert.equal(s.kilnEmberUsed,false);
  p.airTime=-1;p.airY=0;p.airV=0;
  let collected=0;
  for(let i=0;i<80;i++){tick(s,{},STEP);collected+=s.events.filter(e=>e.id==='ember-rest').length;}
  assert.equal(p.hp,86);assert.equal(collected,1);assert.equal(s.kilnEmberUsed,true);
  p.hp=44;for(let i=0;i<90;i++)tick(s,{},STEP);assert.equal(p.hp,44);
  assert.equal(createGame('approach').kilnEmberUsed,false);
});

test('kiln loop reaches the old saddle road and returns to the kiln mouth without crossing a wall',async()=>{
  const {KILN_RETURN_TRAIL:R}=await import('./src/environment/charcoal-kiln-layout.js');
  const s=createGame('explore'),p=s.player;s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';p.hp=77;
  [p.x,p.z]=R[0];
  for(const [x,z] of [...R.slice(1),...R.slice(0,-1).reverse()]){
    for(let i=0;i<300&&Math.hypot(x-p.x,z-p.z)>.19;i++){
      const dx=x-p.x,dz=z-p.z;
      tick(s,{dx,dz},STEP);
    }
    assert.ok(Math.hypot(x-p.x,z-p.z)<=.19,JSON.stringify({x,z,px:p.x,pz:p.z}));
    assert.equal(s.kilnEmberUsed,false);
  }
  assert.equal(p.hp,77);assert.ok(s.gateOpen&&s.mode==='explore');
});

test('east lookout sentry is opt-in and does not wake on the through road',async()=>{
  const {PASS_EXTENSION}=await import('./src/environment/north-district.js');
  const s=createGame('explore'),p=s.player;
  s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';[p.x,p.z]=PASS_EXTENSION[0];
  for(const [x,z] of PASS_EXTENSION.slice(1)){
    for(let n=0;n<220&&Math.hypot(x-p.x,z-p.z)>.15;n++)tick(s,{dx:x-p.x,dz:z-p.z});
    assert.ok(Math.hypot(x-p.x,z-p.z)<=.15);
    assert.equal(s.ridgeSentinel.phase,'dormant');
  }
  assert.equal(p.hp,100);assert.equal(s.mode,'explore');
});

test('sentry damage, disengagement, local death and confirmed no second wake',()=>{
  const s=createGame('explore'),p=s.player,e=s.ridgeSentinel;
  s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  p.x=e.x;p.z=e.z-1.1;p.face=0;
  const events=[];function advance(i,n){for(let j=0;j<n;j++){tick(s,i);events.push(...s.events.map(e=>e.id));}}
  advance({},108);
  assert.equal(p.hp,82);assert.equal(s.mode,'explore');
  advance({attackHeld:true},32);
  assert.equal(e.hp,23);
  advance({dz:-1},230);
  assert.ok(p.z<e.z-e.reset);assert.equal(e.phase,'dormant');assert.equal(e.hp,46);
  advance({dz:1},145);
  // Fixture positions are only applied to isolate hit/reset from route navigation;
  // through-road and browser tests deal with actual movement.
  p.x=e.x;p.z=e.z-1.75;p.face=0;
  advance({attackHeld:true},125);
  assert.equal(e.hp,0);assert.equal(e.phase,'dead');
  assert.equal(events.filter(x=>x==='sentinel-cleared').length,1);
  assert.ok(!events.includes('victory')&&!events.includes('entered-district'));
  assert.equal(s.mode,'explore');assert.equal(s.gateOpen,true);assert.equal(s.boss.hp,0);
  assert.equal(p.maxStamina,100);assert.equal(e.claimed,false);
  advance({dz:1},29);advance({},160);
  assert.equal(p.maxStamina,108);assert.equal(e.claimed,true);
  advance({dz:-1},240);advance({dz:1},240);assert.equal(e.hp,0);
  assert.equal(p.maxStamina,108);assert.equal(events.filter(x=>x==='sentinel-relic').length,1);
});

test('tarn signal takes a real grounded facing strike, then rings exactly once',()=>{
  const run=(x,z,face,kind='ground')=>{
    const s=createGame('explore'),p=s.player;s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
    p.x=x;p.z=z;p.face=face;
    if(kind==='air'){p.airTime=.08;p.airY=3.88;p.airV=.8;}
    let rings=0;
    for(let i=0;i<200;i++){
      tick(s,{attackHeld:true,attack:i===0});
      rings+=s.events.filter(e=>e.id==='tarn-signal').length;
    }
    return {s,rings};
  };
  assert.equal(run(-8,216.7,0).rings,0);
  assert.equal(run(-23.80,223.38,Math.PI).rings,0);
  const {s,rings}=run(-23.80,223.38,0);
  assert.equal(rings,1);
  assert.ok(s.tarnSignalLit&&s.gateOpen&&s.mode==='explore');
  assert.equal(s.player.hp,100);
});

test('only a lit signal restores the landing, with combat clean and world rewards intact',async()=>{
  const {restartGame}=await import('./src/combat.js');
  const {TARN_SIGNAL_BELL:b}=await import('./src/environment/tarn-signal.js');
  const s=createGame('death');
  assert.equal(restartGame(s).mode,'approach');
  s.t=203;s.tarnSignalLit=true;s.tarnSignalLitAt=89;s.kilnEmberUsed=true;
  s.ridgeSentinel.hp=0;s.ridgeSentinel.phase='dead';s.ridgeSentinel.claimed=true;s.player.maxStamina=108;
  const r=restartGame(s);
  assert.equal(r.mode,'explore');assert.ok(r.gateOpen&&r.tarnSignalLit&&r.kilnEmberUsed);
  assert.deepEqual([r.player.x,r.player.z,r.player.face],[b.returnX,b.returnZ,b.returnYaw]);
  assert.deepEqual([r.boss.hp,r.player.hp,r.player.stamina,r.player.attack,r.player.roll],[0,100,108,-1,-1]);
  assert.equal(r.tarnSignalLitAt,89);assert.ok(r.ridgeSentinel.claimed);
  const reset=restartGame({...s,ridgeSentinel:{...s.ridgeSentinel,hp:23,claimed:false}});
  assert.equal(reset.ridgeSentinel.hp,46);assert.equal(reset.ridgeSentinel.phase,'dormant');
});

test('north fork brush stops a normal approach, breaks only on a real directed roll, then stays open',async()=>{
  const {FORK_BARRIER:b,FORK_CUT:P}=await import('./src/environment/fork-breach.js');
  const s=createGame('explore'),p=s.player;
  s.gateOpen=true;s.boss.phase='dead';s.boss.hp=0;p.x=b.x-2;p.z=b.z;
  const events=[];
  const step=(i,n=1)=>{for(let j=0;j<n;j++){tick(s,i);events.push(...s.events.map(e=>e.id));}};
  step({dx:1},130);
  assert.ok(p.x>b.x-.91&&p.x<b.x-.88);assert.equal(s.forkBreachBroken,false);
  step({attack:true});step({},80);assert.equal(s.forkBreachBroken,false);
  step({roll:true,backstep:true});step({},70);assert.equal(s.forkBreachBroken,false);
  step({dx:1},90);
  step({roll:true,dx:1});step({},68);
  assert.equal(s.forkBreachBroken,true);
  assert.ok(p.x>b.x+2.22,{x:p.x});
  const toward=([x,z])=>{
    for(let i=0;i<530&&Math.hypot(p.x-x,p.z-z)>.14;i++)step({dx:x-p.x,dz:z-p.z});
    assert.ok(Math.hypot(p.x-x,p.z-z)<=.14,{x,z,px:p.x,pz:p.z});
  };
  for(const pt of [P[5],...P.slice(6),...P.slice().reverse()])toward(pt);
  assert.equal(events.filter(id=>id==='fork-breach').length,1);
  assert.equal(s.mode,'explore');assert.equal(s.gateOpen,true);
});

test('north cut stone wings block both approaches and a broken fork is retained at the tarn checkpoint',async()=>{
  const {FORK_STONE_WINGS:W}=await import('./src/environment/fork-breach.js');
  const {restartGame}=await import('./src/combat.js');
  for(const o of W){
    for(const side of [-1,1]){
      const s=createGame('explore');s.gateOpen=true;s.forkBreachBroken=true;const p=s.player;
      p.x=o.x+side*2.7;p.z=o.z;
      for(let i=0;i<100;i++)tick(s,{dx:-side});
      assert.ok(Math.abs(p.x-o.x)>1.14&&Math.abs(p.x-o.x)<1.17);
    }
  }
  const s=createGame('death');s.gateOpen=true;s.tarnSignalLit=true;s.forkBreachBroken=true;s.forkBreachAt=90;
  const r=restartGame(s);assert.equal(r.forkBreachBroken,true);assert.equal(r.forkBreachAt,90);
});

test('waystation hatch is a deliberate two-step discovery; the bracer survives the signal return',async()=>{
  const {restartGame}=await import('./src/combat.js');
  const {WAYSTATION_CACHE:c}=await import('./src/environment/waystation-cache.js');
  const s=createGame('explore'),p=s.player;
  s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  Object.assign(p,{x:c.useX,z:c.useZ,face:-Math.PI*.5});
  tick(s,{interact:true});assert.equal(s.waystationCacheOpened,false);
  p.face=Math.PI*.5;p.z+=1.3;
  tick(s,{interact:true});assert.equal(s.waystationCacheOpened,false);
  p.z=c.useZ;
  tick(s,{interact:true});assert.equal(s.waystationCacheOpened,true);assert.equal(s.waystationCacheClaimed,false);
  assert.deepEqual(s.events.map(e=>e.id),['cache-open']);
  tick(s,{interact:true});assert.equal(s.waystationCacheClaimed,false);
  for(let k=0;k<90;k++)tick(s,{});
  assert.equal(s.waystationCacheClaimed,false);
  tick(s,{interact:true});assert.equal(s.waystationCacheClaimed,true);
  assert.deepEqual(s.events.map(e=>e.id),['cache-bracer']);
  tick(s,{interact:true});assert.equal(s.events.length,0);
  assert.equal(p.maxStamina,100);
  s.mode='death';s.tarnSignalLit=true;s.forkBreachBroken=true;
  const r=restartGame(s);assert.ok(r.waystationCacheOpened&&r.waystationCacheClaimed&&r.forkBreachBroken);
});

test('the wayfarer bracer makes an ordinary guard cheaper without changing parry',()=>{
  const take=(claimed,parry)=>{
    const s=createGame('fight'),p=s.player,b=s.boss;
    s.waystationCacheClaimed=claimed;
    Object.assign(p,{x:0,z:23.9,face:0,block:true,stamina:75,guardAge:parry?.04:.5});
    Object.assign(b,{x:0,z:25.5,phase:'strike',age:.076,face:Math.PI,windAim:Math.PI,pattern:0});
    tick(s,{guard:true});
    assert.equal(p.hp,100);
    assert.equal(parry?s.parries:s.blockedHits,1);
    return 75-p.stamina;
  };
  assert.equal(take(false,false),25);
  assert.equal(take(true,false),18);
  assert.equal(take(false,true),12);
  assert.equal(take(true,true),12);
});

test('village crypt is entered and exited without resetting the outside session or requiring a kill',async()=>{
  const {CRYPT_ENTRY:e,CRYPT_OUT}=await import('./src/crypt.js');
  const s=createGame('explore'),p=s.player;s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
  s.tarnSignalLit=true;s.kilnEmberUsed=true;s.forkBreachBroken=true;s.waystationCacheClaimed=true;p.hp=59;p.stamina=82;p.maxStamina=108;
  p.x=e.returnX;p.z=e.returnZ;p.face=Math.PI*.5;
  tick(s,{interact:true});assert.equal(s.mode,'explore');
  p.face=-Math.PI*.5;
  tick(s,{interact:true});assert.equal(s.mode,'dungeon');assert.ok(s.crypt.inside);
  assert.equal(p.hp,59);assert.equal(p.maxStamina,108);
  for(let i=0;i<56;i++)tick(s,{dz:-1});
  assert.ok(Math.hypot(p.x-CRYPT_OUT.x,p.z-CRYPT_OUT.z)<1.38);
  tick(s,{interact:true});assert.equal(s.mode,'explore');assert.equal(s.crypt.visits,1);
  assert.ok(!s.crypt.inside&&!s.crypt.cleared&&s.tarnSignalLit&&s.kilnEmberUsed&&s.forkBreachBroken&&s.waystationCacheClaimed);
  assert.deepEqual([p.x,p.z,p.hp,s.boss.hp],[e.returnX,e.returnZ,59,0]);
});

test('crypt walls, earned gate and separate one-time loot stay consistent across return',async()=>{
  const {CRYPT_LOOT:l,cryptGateOpen,cryptSlide}=await import('./src/crypt.js');
  const {restartGame}=await import('./src/combat.js');
  const s=createGame('dungeon'),p=s.player;
  s.gateOpen=true;s.tarnSignalLit=true;s.crypt.inside=true;s.boss.hp=0;s.boss.phase='dead';
  assert.ok(cryptSlide(121,66,115,66,.53,false)[0]>119.60);
  assert.ok(cryptSlide(123,85,128.1,85,.53,false)[0]<125.24);
  const b=s.crypt.foe;p.x=b.x;p.z=b.z-1.72;p.face=0;
  for(let i=0;i<280&&b.hp>0;i++)tick(s,{attackHeld:true,lockTarget:true});
  assert.equal(b.hp,0);assert.equal(s.mode,'dungeon');assert.equal(s.crypt.cleared,true);assert.equal(s.crypt.claimed,false);
  assert.equal(cryptGateOpen(s),false);
  for(let i=0;i<96;i++)tick(s,{});
  assert.equal(cryptGateOpen(s),true);
  assert.ok(cryptSlide(123,85,128.10,85,.53,true)[0]>128);
  p.x=l.x-.4;p.z=l.z;
  tick(s,{interact:true});assert.equal(s.crypt.claimed,true);
  assert.deepEqual(s.events.map(x=>x.id),['crypt-loot']);
  tick(s,{interact:true});assert.equal(s.events.length,0);
  s.mode='death';const retry=restartGame(s);
  assert.equal(retry.mode,'explore');assert.equal(retry.crypt.inside,false);assert.equal(retry.crypt.claimed,true);
});

test('only the exposed saddle wind moves a standing knight; lee and guard resist, rolls stay intact',async()=>{
  const {saddleWind}=await import('./src/saddle-wind.js');
  const {WIND_LEE}=await import('./src/environment/wind-gusts.js');
  let peak=0,best=0;
  for(let j=0;j<1800;j++){const t=j/120,w=saddleWind(t,3.1,406.8);if(w>best){best=w;peak=t;}}
  assert.ok(best>.57,{best,peak});
  const stand=(x,z,guard=false,roll=false)=>{
    const s=createGame('explore');s.gateOpen=true;s.t=Math.max(peak-.20,0);
    const p=s.player;p.x=x;p.z=z;p.face=0;
    for(let n=0;n<65;n++)tick(s,{guard,roll:roll&&n===0,dz:roll?1:0});
    return {x:p.x,z:p.z};
  };
  const open=stand(3.1,406.8),guard=stand(3.1,406.8,true),lee=stand(WIND_LEE.x,WIND_LEE.z),quiet=stand(3.1,383);
  assert.ok(3.1-open.x>.24,open);
  assert.ok(3.1-guard.x<.15,guard);
  assert.ok(WIND_LEE.x-lee.x<.09,lee);
  assert.equal(quiet.x,3.1);
  const free=stand(3.1,406.8,false,true);
  assert.ok(Math.abs(free.x-3.1)<.18&&free.z>410.8,free);
});

test('crypt cut and wide sweep stage different blade shapes and body weight',async()=>{
  const {cryptWardenMotion:pose}=await import('./src/environment/crypt-scene.js');
  const cut=pose('windup',0,.77),sweep=pose('windup',1,.77);
  assert.ok(cut[0]<-1.45&&Math.abs(cut[1])<.30);
  assert.ok(Math.abs(sweep[0])<.20&&sweep[1]>1.40&&sweep[4]>.33&&sweep[6]<-.10);
  assert.ok(pose('strike',1,1)[1]<-1.40&&pose('strike',0,1)[0]>.35);
});
test('crypt windup, contact and recovery meet without a visual jump',async()=>{
  const {cryptWardenMotion:pose}=await import('./src/environment/crypt-scene.js');
  for(const k of [0,1]){
    assert.deepEqual(pose('pursue',k,1),pose('windup',k,0));
    assert.deepEqual(pose('windup',k,1),pose('strike',k,0));
    assert.deepEqual(pose('strike',k,1),pose('recover',k,0));
    assert.deepEqual(pose('recover',k,1),pose('pursue',1-k,0));
  }
});

test('the west drying terrace passes both ways and its stone spine stops walking and rolling',async()=>{
  const {WEST_TERRACE_TRAIL, WEST_TERRACE_SOLIDS}=await import('./src/environment/west-terrace.js');
  const {terrainHeight}=await import('./src/world.js');
  for(const route of [WEST_TERRACE_TRAIL,[...WEST_TERRACE_TRAIL].reverse()]){
    const g=createGame('explore');g.gateOpen=true;g.boss.hp=0;
    Object.assign(g.player,{x:route[0][0],z:route[0][1]});
    let grade=0;
    for(const [x,z] of route.slice(1)){
      for(let i=0;i<440&&Math.hypot(x-g.player.x,z-g.player.z)>.22;i++){
        const {x:u,z:v}=g.player,y=terrainHeight(u,v);
        tick(g,{dx:x-u,dz:z-v},STEP);
        const move=Math.hypot(u-g.player.x,v-g.player.z);
        if(move>.001)grade=Math.max(grade,Math.abs(terrainHeight(g.player.x,g.player.z)-y)/move);
      }
      assert.ok(Math.hypot(x-g.player.x,z-g.player.z)<.23,`Cannot reach ${x}, ${z}`);
    }
    assert.ok(grade<.30,`Too steep: ${grade}`);
    assert.equal(g.crypt.visits,0);
  }
  const spine=WEST_TERRACE_SOLIDS[0];
  for(const roll of [false,true]){
    const g=createGame('explore');g.gateOpen=true;g.boss.hp=0;
    Object.assign(g.player,{x:spine.x+1.65,z:spine.z,face:-Math.PI/2});
    for(let i=0;i<125;i++)tick(g,{dx:-1,roll:roll&&i===0},STEP);
    assert.ok(Math.abs(g.player.x-(spine.x+spine.width*.5+.56))<.002,g.player.x);
    if(roll)assert.equal(g.rolls,1);
  }
});

test('crypt melee checks the exact connected opening and the closed vault gate',async()=>{
  const {cryptMeleeOpen:open}=await import('./src/crypt.js');
  const cases=[
    [[124.08,75.25,125.24,76.75],false,false],
    [[124.08,75.25,123.50,77.00],false,true],
    [[125.10,84.9,126.8,84.9],false,false],
    [[125.10,84.9,126.8,84.9],true,true],
    [[121,61,121,82],false,true],
    [[116.0,79,125.5,79],false,true],
    [[123.90,76.20,124.63,76.22],false,true],
    [[124.60,76.20,125.65,76.219],false,false]
  ];
  for(const [[x,z,xx,zz],gate,ok] of cases){
    assert.equal(open(x,z,xx,zz,gate),ok,[x,z,xx,zz]);
    assert.equal(open(xx,zz,x,z,gate),ok,[xx,zz,x,z]);
  }
});

test('crypt stone stops reciprocal ground and aerial cuts, without changing open hits or recovery',async()=>{
  const {hitCrypt,stepCrypt,cryptHeight,cryptSlide,CRYPT_PATTERNS}=await import('./src/crypt.js');
  const aim=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  function setup(blocked,pattern,air){
    const s=createGame('dungeon');s.crypt.inside=true;s.gateOpen=true;
    const p=s.player,b=s.crypt.foe;
    Object.assign(p,blocked?{x:125.20,z:76.77}:{x:123.50,z:77.00});
    if(air)Object.assign(p,{airTime:.11,airY:cryptHeight(p.x,p.z)+.32});
    Object.assign(b,{x:124.08,z:75.25,phase:'windup',age:CRYPT_PATTERNS[pattern].wind-STEP/2,pattern});
    // Check legal collision centers by taking a tiny outward step and returning.
    for(const [q,r] of [[p,.53],[b,.51]])assert.deepEqual(cryptSlide(q.x+.001,q.z,q.x,q.z,r,false),[q.x,q.z]);
    p.face=aim(p,b);b.face=b.aim=aim(b,p);return s;
  }
  for(const blocked of [true,false]){
    for(const air of [false,true]){
      const h=setup(blocked,0,air);hitCrypt(h,air);
      assert.equal(h.crypt.foe.hp,blocked?78:air?49:58);
      assert.equal(h.attackLanded,!blocked);
      assert.equal(h.airHits,air&&!blocked?1:0);
    }
    for(const pattern of [0,1]){
      const h=setup(blocked,pattern,false),k=CRYPT_PATTERNS[pattern];stepCrypt(h,STEP);
      assert.equal(h.player.hp,blocked?100:100-k.damage);
      assert.equal(h.crypt.foe.phase,'strike');
      assert.deepEqual(h.events.map(e=>e.id),blocked?['boss-swing']:['boss-swing','hurt']);
      h.crypt.foe.age=k.active;stepCrypt(h,STEP);assert.equal(h.crypt.foe.phase,'recover');
    }
  }
  const guarded=setup(true,1,false);guarded.player.block=true;guarded.player.guardAge=.13;
  stepCrypt(guarded,STEP);
  assert.equal(guarded.player.stamina,100);assert.equal(guarded.parries,0);
  assert.deepEqual(guarded.events.map(e=>e.id),['boss-swing']);
});

test('the quarry has two open throats and solid slate behind the worked face',async()=>{
  const {SLATE_QUARRY_TRAIL,SLATE_QUARRY_SOLIDS}=await import('./src/environment/slate-quarry.js');
  function state(x,z){
    const s=createGame('explore');s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
    Object.assign(s.player,{x,z});return s;
  }
  for(const route of [SLATE_QUARRY_TRAIL,[...SLATE_QUARRY_TRAIL].reverse()]){
    const s=state(...route[0]);
    for(const [x,z] of route.slice(1)){
      const p=s.player;
      for(let i=0;i<440&&Math.hypot(x-p.x,z-p.z)>.20;i++)tick(s,{dx:x-p.x,dz:z-p.z},STEP);
      assert.ok(Math.hypot(x-p.x,z-p.z)<.21,[x,z,p.x,p.z]);
    }
  }
  const q=SLATE_QUARRY_SOLIDS[0],co=Math.cos(q.yaw),sn=Math.sin(q.yaw);
  for(const roll of [false,true]){
    const d=q.width*.5+1.55,g=state(q.x-co*d,q.z+sn*d);
    for(let i=0;i<135;i++)tick(g,{dx:co,dz:-sn,roll:roll&&i===0},STEP);
    const p=g.player,x=(p.x-q.x)*co-(p.z-q.z)*sn;
    assert.ok(Math.abs(x+q.width*.5+.56)<.003,x);
    if(roll)assert.equal(g.rolls,1);
  }
});

test('a pre-bell death keeps the earned orchard gate but not an active dungeon fight',async()=>{
  const {restartGame,ORCHARD_RETURN}=await import('./src/combat.js');
  const {CRYPT_ENTRY}=await import('./src/crypt.js');
  const initial=createGame('death');initial.player.hp=0;
  const invalid=createGame('death');invalid.gateOpen=true;
  for(const s of [initial,invalid]){
    const k=restartGame(s);
    assert.equal(k.mode,'approach');assert.equal(k.gateOpen,false);assert.equal(k.boss.hp,k.boss.maxHp);
  }
  const s=createGame('death');s.player.hp=0;s.gateOpen=true;s.boss.phase='dead';s.boss.hp=0;
  s.t=70;s.wonAt=10;s.crypt.inside=true;s.crypt.visits=1;s.crypt.foe.hp=21;
  s.player.roll=.35;s.player.attack=.41;s.player.block=true;s.player.stamina=7;
  const r=restartGame(s),p=r.player;
  assert.equal(r.t,70);assert.equal(r.wonAt,10);assert.equal(r.mode,'explore');
  assert.equal(r.gateOpen,true);assert.equal(r.tarnSignalLit,false);assert.equal(r.boss.hp,0);assert.equal(r.boss.phase,'dead');
  assert.deepEqual([p.x,p.z,p.face],[ORCHARD_RETURN.returnX,ORCHARD_RETURN.returnZ,ORCHARD_RETURN.returnYaw]);
  assert.deepEqual([p.hp,p.stamina,p.attack,p.roll,p.block],[100,100,-1,-1,false]);
  assert.ok(!r.crypt.inside&&!r.crypt.claimed&&!r.crypt.cleared);
  assert.equal(r.crypt.foe.hp,r.crypt.foe.maxHp);
  for(let j=0;j<180;j++)tick(r,{dz:1});
  assert.ok(p.z>49&&r.mode==='explore');
  for(let j=0;j<370;j++)tick(r,{dz:-1});
  assert.ok(p.z<33.6&&r.mode==='explore'&&r.boss.hp===0);
  Object.assign(p,{x:CRYPT_ENTRY.useX,z:CRYPT_ENTRY.useZ,face:-Math.PI*.5,vx:0,vz:0});
  tick(r,{interact:true});
  assert.equal(r.mode,'dungeon');assert.equal(r.crypt.foe.hp,78);
});

test('both post-victory return points preserve one-time rewards, with the lit bell taking precedence',async()=>{
  const {restartGame,ORCHARD_RETURN}=await import('./src/combat.js');
  const {TARN_SIGNAL_BELL}=await import('./src/environment/tarn-signal.js');
  const {CRYPT_ENTRY,CRYPT_LOOT}=await import('./src/crypt.js');
  const {WAYSTATION_CACHE}=await import('./src/environment/waystation-cache.js');
  const {KILN_EMBER}=await import('./src/environment/kiln-ember.js');
  for(const lit of [false,true]){
    const s=createGame('death');s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';s.t=291;s.wonAt=18;
    Object.assign(s,{tarnSignalLit:lit,tarnSignalLitAt:lit?108:0,kilnEmberUsed:true,waystationCacheOpened:true,waystationCacheOpenedAt:85,waystationCacheClaimed:true,forkBreachBroken:true,forkBreachAt:91});
    s.player.maxStamina=108;Object.assign(s.ridgeSentinel,{hp:0,phase:'dead',age:4,claimed:true});
    Object.assign(s.crypt,{inside:false,cleared:true,clearedAt:123,claimed:true});
    Object.assign(s.crypt.foe,{hp:0,phase:'dead',age:4});
    const r=restartGame(s),p=r.player;
    const a=lit?TARN_SIGNAL_BELL:ORCHARD_RETURN;
    assert.deepEqual([p.x,p.z,p.face],[a.returnX,a.returnZ,a.returnYaw]);
    assert.equal(r.tarnSignalLit,lit);assert.equal(r.tarnSignalLitAt,s.tarnSignalLitAt);
    assert.deepEqual(r.ridgeSentinel,s.ridgeSentinel);assert.deepEqual(r.crypt,s.crypt);
    assert.ok(r.kilnEmberUsed&&r.waystationCacheClaimed&&r.forkBreachBroken);
    assert.deepEqual([r.waystationCacheOpenedAt,r.forkBreachAt,p.maxStamina,p.stamina],[85,91,108,108]);
    Object.assign(p,{x:WAYSTATION_CACHE.useX,z:WAYSTATION_CACHE.useZ,face:Math.PI*.5});
    tick(r,{interact:true});assert.ok(!r.events.some(e=>e.id==='cache-bracer'));
    Object.assign(p,{x:r.ridgeSentinel.x,z:r.ridgeSentinel.z});
    tick(r,{});assert.ok(!r.events.some(e=>e.id==='sentinel-relic'));assert.equal(p.maxStamina,108);
    Object.assign(p,{x:KILN_EMBER.x,z:KILN_EMBER.z,hp:50});
    for(let i=0;i<60;i++)tick(r,{});
    assert.equal(p.hp,50);
    Object.assign(p,{x:CRYPT_ENTRY.useX,z:CRYPT_ENTRY.useZ,face:-Math.PI*.5});
    tick(r,{interact:true});assert.equal(r.mode,'dungeon');
    Object.assign(p,{x:CRYPT_LOOT.x,z:CRYPT_LOOT.z});
    tick(r,{interact:true});assert.ok(!r.events.some(e=>e.id==='crypt-loot'));assert.equal(r.crypt.foe.hp,0);
  }
});

test('a landed aerial cut buffers short Space without advancing the first legal dodge tick',()=>{
  const early=dodgeSequence(),manual=dodgeSequence();
  early.player.z=manual.player.z=55;
  for(let i=1;i<=154;i++){
    const common=i===1?{jump:true}:i===62?{attack:true}:i===88?{dx:-1}:{};
    const tap={dx:-1,roll:true,backstep:true};
    // At tick 88 the knight is on the ground, but the cut is still winding down.
    tick(early,i===88?tap:common,STEP);
    tick(manual,i===95?tap:common,STEP);
    if(i===88){
      assert.equal(early.player.airTime,-1);
      assert.equal(early.player.rollBuffer?.dx,-1);
    }
    if(i<95){
      assert.equal(early.rolls,0);
      for(const key of ['x','z','attack','stamina','distance','rollCD'])
        assert.equal(early.player[key],manual.player[key],key);
    }else{
      assert.equal(early.rolls,1);
      assert.deepEqual(early,manual);
    }
  }
});

test('airborne, too early, interrupted and Shift requests do not defer an aerial dodge',()=>{
  for(const [name,cut,release,extra,interrupt] of [
    ['airborne',62,70,{},null],['too early',72,76,{},null],['outside buffer',72,85,{},null],
    ['Shift',62,88,{backstep:false},null],['guard at release',62,88,{guard:true},null],
    ['guard after release',62,88,{}, {guard:true}],['attack after release',62,88,{}, {attack:true}]
  ]){
    const s=dodgeSequence();s.player.z=55;
    for(let i=1;i<=130;i++){
      tick(s,i===1?{jump:true}:i===cut?{attack:true}:i===release?{dx:-1,roll:true,backstep:true,...extra}:
        i===release+1&&interrupt?interrupt:{},STEP);
      if(i===release&&!interrupt)assert.equal(s.player.rollBuffer,null,name);
    }
    assert.equal(s.airAttacks,1,name);
    assert.equal(s.rolls,0,name);
    assert.equal(s.player.rollBuffer,null,name);
  }
});

test('the late aerial dodge window handles a fresh directional roll and a neutral backstep',()=>{
  for(const [release,dx,expected] of [[86,-1,'roll'],[104,-1,'roll'],[104,0,'backstep'],[105,-1,'roll']]){
    const s=dodgeSequence();s.player.z=55;
    const starts=[];
    for(let i=1;i<=126;i++){
      tick(s,i===1?{jump:true}:i===72?{attack:true}:i===release?{dx,roll:true,backstep:true}:{},STEP);
      for(const e of s.events)if(e.id==='roll'||e.id==='backstep')starts.push([i,e.id,s.player.stamina]);
    }
    assert.deepEqual(starts,[[105,expected,dx?58:70]]);
  }
});

test('the dry gauge loop returns to the ford road, with a solid gauge bed off the path',async()=>{
  const {FORD_GAUGE_TRAIL, FORD_GAUGE_SOLIDS}=await import('./src/environment/ford-gauge.js');
  const road=[17,152.8], south=[18.8,145.6], north=[11.7,165.2];
  for(const points of [[south,road,...FORD_GAUGE_TRAIL,north],[north,...FORD_GAUGE_TRAIL.slice().reverse(),road,south]]){
    const s=dodgeSequence(),p=s.player;[p.x,p.z]=points.shift();
    for(const [x,z] of points){
      for(let i=0;i<400&&Math.hypot(x-p.x,z-p.z)>.36;i++)tick(s,{dx:x-p.x,dz:z-p.z},STEP);
      assert.ok(Math.hypot(x-p.x,z-p.z)<=.36,[x,z,p.x,p.z]);
    }
  }
  const gauge=FORD_GAUGE_SOLIDS[0],s=dodgeSequence(),p=s.player;
  Object.assign(p,{x:gauge.x,z:gauge.z+2.10,face:Math.PI});
  tick(s,{dz:-1,roll:true},STEP);
  for(let i=0;i<120;i++)tick(s,{dz:-1},STEP);
  assert.ok(p.z>=gauge.z+gauge.depth*.5+.56&&p.z<=gauge.z+gauge.depth*.5+.565,[p.x,p.z]);
});

test('the slate portage joins both branches and the off-path sled is solid',async()=>{
  const {FORK_PORTAGE, FORK_PORTAGE_SOLIDS}=await import('./src/environment/fork-portage.js');
  const fork=[4.4,257.3],west=[0,263],east=[8.5,264.4],watch=[13.5,270];
  for(const route of [
    [fork,west,...FORK_PORTAGE,watch],
    [watch,...FORK_PORTAGE.slice().reverse(),west,fork],
    [watch,FORK_PORTAGE.at(-1),east,fork]
  ]){
    const s=dodgeSequence(),p=s.player;[p.x,p.z]=route.shift();
    for(const [x,z] of route){
      for(let i=0;i<400&&Math.hypot(x-p.x,z-p.z)>.34;i++)tick(s,{dx:x-p.x,dz:z-p.z},STEP);
      assert.ok(Math.hypot(x-p.x,z-p.z)<=.34,[x,z,p.x,p.z]);
    }
  }
  const sled=FORK_PORTAGE_SOLIDS[0],s=dodgeSequence(),p=s.player;
  const sin=Math.sin(sled.yaw),cos=Math.cos(sled.yaw);
  Object.assign(p,{x:sled.x-sin*2.1,z:sled.z-cos*2.1,face:sled.yaw});
  tick(s,{dx:sin,dz:cos,roll:true},STEP);
  for(let i=0;i<105;i++)tick(s,{dx:sin,dz:cos},STEP);
  const gap=(p.x-sled.x)*sin+(p.z-sled.z)*cos;
  assert.ok(gap<=-sled.depth*.5-.56&&gap>=-sled.depth*.5-.566,gap);
});

test('the roofless watch post has two clear approaches and solid pier walls',async()=>{
  const {WATCH_POST_TRAIL,WATCH_POST_WALLS}=await import('./src/environment/watch-post-ruin.js');
  for(const points of [WATCH_POST_TRAIL.slice(),WATCH_POST_TRAIL.slice().reverse()]){
    const s=dodgeSequence(),p=s.player;[p.x,p.z]=points.shift();
    for(const [x,z] of points){
      for(let i=0;i<350&&Math.hypot(x-p.x,z-p.z)>.32;i++)tick(s,{dx:x-p.x,dz:z-p.z},STEP);
      assert.ok(Math.hypot(x-p.x,z-p.z)<=.32,[x,z,p.x,p.z]);
    }
  }
  const west=WATCH_POST_WALLS[0],s=dodgeSequence(),p=s.player;
  const sin=Math.sin(west.yaw),cos=Math.cos(west.yaw);
  Object.assign(p,{x:west.x-sin*2.1,z:west.z-cos*2.1,face:west.yaw});
  tick(s,{dx:sin,dz:cos,roll:true},STEP);
  for(let i=0;i<105;i++)tick(s,{dx:sin,dz:cos},STEP);
  const gap=(p.x-west.x)*sin+(p.z-west.z)*cos;
  assert.ok(gap<=-west.depth*.5-.56&&gap>=-west.depth*.5-.566,gap);
});

test('sentry club descends before damage and flows across the strike boundary',async()=>{
  const T=await import('three');
  const {createRidgeSentinel,createRidgeSentinelMesh}=await import('./src/ridge-sentinel.js');
  const mesh=createRidgeSentinelMesh(T),e=createRidgeSentinel();
  e.x=0;e.z=0;e.face=0;
  const club=mesh.root.children[0].children[0].children[2];
  function point(phase,age){e.phase=phase;e.age=age;mesh.update(e,0);return club.getWorldPosition(new T.Vector3());}
  const crest=point('windup',.82*.8),windEnd=point('windup',.82-.001),strike=point('strike',0);
  assert.ok(crest.y-strike.y>.21);
  assert.ok(strike.z>.85);
  assert.ok(windEnd.distanceTo(strike)<.02);
  assert.ok(point('strike',.23).distanceTo(point('recover',0))<1e-8);
});

test('optional slate ward takes four standard cuts or three with the earned crypt finisher',async()=>{
  const {restartGame}=await import('./src/combat.js');
  for(const rune of [false,true]){
    const s=createGame('explore'),p=s.player;s.gateOpen=true;s.boss.hp=0;s.crypt.claimed=rune;
    Object.assign(p,{x:5.9,z:61.5,face:Math.PI/2});
    const seq=[],deaths=[];
    for(let i=0;i<250;i++){
      tick(s,{attackHeld:true},STEP);
      for(const e of s.events){
        if(e.id==='hero-hit')seq.push([s.slateWard.hp,e.damage,e.runeBonus??0]);
        if(e.id==='slate-ward-cleared')deaths.push(e);
      }
    }
    assert.deepEqual(seq,rune?[[51,23,0],[28,23,0],[0,31,8]]:[[51,23,0],[28,23,0],[5,23,0],[0,23,0]]);
    assert.equal(deaths.length,1);assert.equal(s.ridgeSentinel.hp,46);assert.equal(p.maxStamina,100);
    s.mode='death';assert.equal(restartGame(s).slateWard.hp,0);
  }
});

test('slate ward stays asleep on the old paths and resets only its own health when left alive',()=>{
  const s=createGame('explore'),p=s.player;s.gateOpen=true;s.boss.hp=0;
  [p.x,p.z]=[0,48];
  for(const [x,z] of [[0,60],[3.8,65.3],[10,73]]){
    for(let i=0;i<700&&Math.hypot(x-p.x,z-p.z)>.19;i++)tick(s,{dx:x-p.x,dz:z-p.z},STEP);
    assert.ok(Math.hypot(x-p.x,z-p.z)<=.19);assert.equal(s.slateWard.phase,'dormant');
  }
  Object.assign(p,{x:5.9,z:61.5,face:Math.PI/2,vx:0,vz:0});
  for(let i=0;i<27;i++)tick(s,{attackHeld:true},STEP);
  assert.equal(s.slateWard.hp,51);
  for(let i=0;i<250;i++)tick(s,{dx:-1},STEP);
  assert.equal(s.slateWard.hp,74);assert.equal(s.slateWard.phase,'dormant');assert.equal(s.ridgeSentinel.hp,46);
});

test('a landed crypt strike carries its source direction without modifying contact',async()=>{
  const {stepCrypt,CRYPT_PATTERNS}=await import('./src/crypt.js');
  for(const side of [-1,1])for(const response of ['hit','block','parry','roll','miss']){
    const s=createGame('dungeon'),p=s.player,b=s.crypt.foe;
    s.crypt.inside=true;s.gateOpen=true;
    Object.assign(p,{x:121,z:79.6,face:Math.atan2(side,1.35),block:response==='block'||response==='parry',guardAge:response==='parry'?.05:.25,roll:response==='roll'?.22:-1,rollKind:'dodge'});
    const pattern=CRYPT_PATTERNS[0],offset=response==='miss'?2.62:1.35;
    Object.assign(b,{x:121+side,z:79.6+offset,phase:'windup',age:pattern.wind-STEP/2,pattern:0,aim:Math.atan2(-side,-offset)});
    stepCrypt(s,STEP);
    assert.deepEqual([p.x,p.z],[121,79.6]);
    const hurt=s.events.find(e=>e.id==='hurt');
    assert.equal(p.hp,response==='hit'?100-pattern.damage:100);
    if(response==='hit'){
      const d=Math.hypot(b.x-p.x,b.z-p.z);
      assert.deepEqual(hurt,{id:'hurt',x:121,z:79.6,sourceDirX:(b.x-p.x)/d,sourceDirZ:(b.z-p.z)/d});
    }else{
      assert.equal(hurt,undefined);
      const ids={block:'block',parry:'parry',roll:'evade'};
      if(ids[response])assert.equal(s.events.at(-1).id,ids[response]);
    }
  }
});

test('crypt parry deflects from either exact contact pose and settles before pursuit',async()=>{
  const {cryptWardenMotion}=await import('./src/environment/crypt-scene.js');
  const recoil=[];
  for(const pattern of [0,1]){
    const impact=cryptWardenMotion('strike',pattern,0), end=cryptWardenMotion('pursue',pattern,0);
    assert.deepEqual(cryptWardenMotion('stagger',pattern,0),impact);
    assert.deepEqual(cryptWardenMotion('stagger',pattern,1),end);
    assert.deepEqual(cryptWardenMotion('windup',pattern,1),impact);
    const crest=cryptWardenMotion('stagger',pattern,.18);
    assert.ok(crest[3]<-.24&&impact[3]-crest[3]>.35);
    assert.ok(Math.abs(crest[1]-impact[1])>.45);
    assert.ok(Math.abs(crest[1]-cryptWardenMotion('stagger',pattern,.181)[1])<.00002);
    recoil.push(crest);
  }
  assert.ok(recoil[1][1]-recoil[0][1]>1.5);
});

test('locked aerial cuts hit the selected enemy instead of facing the defeated orchard boss',()=>{
  for(const [mode,enemy,distance,damage] of [
    ['dungeon','crypt',1.9,29],['explore','ridgeSentinel',2.02,32],['explore','slateWard',2.02,32],
  ]){
    const s=createGame(mode),p=s.player,e=enemy==='crypt'?s.crypt.foe:s[enemy];
    s.gateOpen=true;s.boss.hp=0;
    if(mode==='dungeon'){s.crypt.inside=true;Object.assign(e,{x:122.5,z:83.6});}
    Object.assign(e,{phase:'recover',age:0});
    Object.assign(p,{x:e.x-distance,z:e.z,face:Math.PI/2});
    const hp=e.hp;
    tick(s,{lockTarget:true,jump:true});
    for(let i=0;i<17;i++)tick(s,{lockTarget:true});
    tick(s,{lockTarget:true,attack:true});
    for(let i=0;i<52;i++)tick(s,{lockTarget:true});
    assert.equal(s.airAttacks,1,enemy);
    assert.equal(e.hp,hp-damage,enemy);
  }
});

test('locked running cut lunges toward an active guard, not away from the defeated boss',()=>{
  for(const [mode,enemy,caseName] of [
    ['dungeon','crypt','toward'],['explore','ridgeSentinel','toward'],['explore','slateWard','toward'],
    ['explore','slateWard','across'],
  ]){
    const s=createGame(mode),p=s.player,e=enemy==='crypt'?s.crypt.foe:s[enemy];
    s.gateOpen=true;s.boss.hp=0;
    if(mode==='dungeon'){s.crypt.inside=true;Object.assign(e,{x:122.5,z:83.6});}
    Object.assign(e,{phase:'recover',age:0});
    Object.assign(p,{x:e.x-3.9,z:e.z,face:Math.PI/2});
    const dir=caseName==='across'?{dz:1}:{dx:1};
    for(let i=0;i<13;i++)tick(s,{...dir,sprint:true,lockTarget:true});
    assert.ok(p.sprintTravel>5.55,enemy);
    const hp=e.hp;
    tick(s,{...dir,sprint:true,lockTarget:true,attack:true});
    assert.equal(p.attackKind,caseName==='across'?'ground':'run',enemy);
    assert.equal(s.runAttacks,+(caseName==='toward'),enemy);
    if(caseName==='toward'){
      for(let i=0;i<45;i++)tick(s,{lockTarget:true});
      assert.equal(e.hp,hp-(mode==='dungeon'?20:23),enemy);
    }
  }
});

test('only the unaffordable frontal guard marks a presentation break',()=>{
  const s=createGame('approach'),p=s.player,contacts=[];
  while(p.z<22.90)tick(s,{dz:1},STEP);
  for(let i=0;i<2400&&p.hp===100;i++){
    tick(s,{guard:true},STEP);
    for(const {id} of s.events)if(id==='block'||id==='hurt')
      contacts.push([id,p.hp,p.stamina,p.guardBrokenAt===s.t,p.block]);
  }
  assert.deepEqual(contacts,[
    ['block',100,75,false,true], ['block',100,50,false,true],
    ['block',100,25,false,true], ['block',100,0,false,true],
    ['hurt',77,0,true,true]
  ]);
  // Same hit without raising a guard never sends this visual cue.
  const open=createGame('approach'),q=open.player;
  while(q.z<22.90)tick(open,{dz:1},STEP);
  for(let i=0;i<2400&&q.hp===100;i++)tick(open,{},STEP);
  assert.ok(q.hp<100);
  assert.equal(q.guardBrokenAt,-1);
});

test('the fork breach latches the impact side once without changing the axial roll test',async()=>{
  const {FORK_BARRIER:b}=await import('./src/environment/fork-breach.js');
  for(const sign of [-1,1]){
    const s=createGame('explore'),p=s.player,events=[];
    s.gateOpen=true;s.boss.hp=0;s.boss.phase='dead';
    p.x=b.x-sign*2;p.z=b.z;
    for(let i=0;i<80;i++)tick(s,{dx:sign},STEP);
    assert.equal(s.forkBreachBroken,false);
    for(let i=0;i<75;i++){
      tick(s,{roll:i===0,dx:i===0?sign:0},STEP);
      events.push(...s.events.filter(e=>e.id==='fork-breach'));
    }
    assert.equal(events.length,1);
    assert.equal(events[0].direction,sign);
    assert.equal(s.forkBreachDirection,sign);
    assert.ok((p.x-b.x)*sign>2);
    for(let i=0;i<150;i++){
      tick(s,{dx:-sign},STEP);
      assert.ok(!s.events.some(e=>e.id==='fork-breach'));
    }
    assert.equal(s.forkBreachDirection,sign);
    const diagonal=createGame('explore');diagonal.gateOpen=true;diagonal.boss.hp=0;
    diagonal.player.x=b.x-sign*2;diagonal.player.z=b.z-1.11;
    for(let i=0;i<75;i++)tick(diagonal,i===0?{roll:true,dx:sign,dz:1}:{},STEP);
    assert.equal(diagonal.forkBreachBroken,false);
    assert.equal(diagonal.forkBreachDirection,0);
  }
});

test('the crypt warden walks only as far as solved chase movement carries it',async()=>{
  const {createCryptWardenStride}=await import('./src/environment/crypt-scene.js');
  const {stepCrypt}=await import('./src/crypt.js');
  const s=createGame('dungeon'),{player:p,crypt:{foe}}=s;
  p.x=121;p.z=74.2;p.face=0;foe.phase='pursue';
  const stride=createCryptWardenStride();
  const step=()=>{s.t+=STEP;stepCrypt(s,STEP);return stride.sample(foe,s.t);};
  let moving=0;
  while(foe.z>77.1&&s.t<3){moving=Math.max(moving,Math.abs(step()));}
  assert.ok(foe.z<=77.1&&moving>.65,JSON.stringify({moving,z:foe.z}));
  p.z=72.6;
  while(foe.z>75.25&&s.t<5)step();
  assert.equal(foe.phase,'pursue');assert.equal(foe.z,75.25);
  // At first it can still slide sideways along the threshold.
  for(let j=0;j<440;j++)step();
  const x=foe.x;
  for(let j=0;j<130;j++){assert.ok(Math.abs(step())<1e-9);assert.equal(foe.z,75.25);}
  assert.ok(Math.abs(foe.x-x)<.004);
  const prior=s.t;
  foe.phase='windup';assert.equal(stride.sample(foe,prior),0);
  foe.phase='pursue';assert.equal(stride.sample(foe,prior),0);
  stride.reset();assert.equal(stride.sample(foe,prior),0);
});

test('either outdoor ward recoils from its real strike contact when parried, not from rest',async()=>{
  const {ridgeSentinelSwing,stepRidgeSentinel,createRidgeSentinel,createSlateWard}
    =await import('./src/ridge-sentinel.js');
  const rest={pitch:0,armPitch:0,armYaw:0},h=()=>0;
  for(const factory of [createRidgeSentinel,createSlateWard]){
    const s=createGame('explore'),e=factory(),p=s.player;
    s.gateOpen=true;
    Object.assign(p,{x:e.x-2,z:e.z,face:Math.PI/2,block:true,guardAge:.10});
    Object.assign(e,{phase:'windup',age:(e.ward?1.22:.82)-STEP*.5,face:-Math.PI/2});
    const contact=ridgeSentinelSwing({...e,phase:'strike',age:0});
    const before=ridgeSentinelSwing(e);
    stepRidgeSentinel(s,h,STEP,e);
    assert.equal(e.phase,'stagger');assert.equal(s.parries,1);
    assert.equal(p.hp,100);assert.equal(p.stamina,88);
    assert.deepEqual(ridgeSentinelSwing(e),contact);
    assert.ok(Math.abs(before.armPitch-contact.armPitch)<.051);
    const first=ridgeSentinelSwing({...e,age:1/60});
    assert.ok(first.armPitch<contact.armPitch&&contact.armPitch-first.armPitch<.022);
    const crest=ridgeSentinelSwing({...e,age:.125});
    assert.ok(crest.armPitch<-.22&&crest.pitch<-.13);
    assert.deepEqual(ridgeSentinelSwing({...e,age:.425}),rest);
    assert.deepEqual(ridgeSentinelSwing({...e,phase:'recover',age:.2}),rest);
  }
});

test('a landed Keeper blow reports its pre-push direction; non-hits do not',()=>{
  function attack(x,z,{guard=false,held=false,stamina=100,evade=false}={}){
    const s=createGame('fight');
    Object.assign(s.player,{x:0,z:25,face:0,stamina,block:held,guardAge:held?.43:1});
    if(evade)Object.assign(s.player,{roll:.23,rollKind:'dodge'});
    Object.assign(s.boss,{x,z,phase:'strike',age:.078,pattern:2,windAim:Math.atan2(-x,25-z)});
    tick(s,{guard},STEP);
    return s;
  }
  for(const side of [-1,1]){
    const s=attack(side*2,25),hurt=s.events.find(e=>e.id==='hurt');
    assert.ok(hurt);assert.equal(s.player.hp,68);
    assert.equal(hurt.x,0);assert.equal(hurt.z,25);
    assert.equal(hurt.sourceDirX,side);assert.ok(Math.abs(hurt.sourceDirZ)<1e-12);
    assert.equal(s.player.x,-side*.62);
  }
  const frontal=attack(0,26).events.find(e=>e.id==='hurt');
  assert.ok(Math.abs(frontal.sourceDirX)<1e-12);assert.equal(frontal.sourceDirZ,1);
  for(const [options,event] of [[{guard:true},'parry'],[{guard:true,held:true},'block'],[{evade:true},'evade']]){
    const s=attack(0,26,options);
    assert.ok(s.events.some(e=>e.id===event));assert.equal(s.player.hp,100);
    assert.ok(!s.events.some(e=>e.id==='hurt'));
  }
  const broken=attack(0,26,{guard:true,held:true,stamina:1});
  assert.equal(broken.events.find(e=>e.id==='hurt')?.sourceDirZ,1);
  assert.equal(broken.player.hp,68);
});
