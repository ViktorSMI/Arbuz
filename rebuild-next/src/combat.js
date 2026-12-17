import { DISTRICT_BOUNDS } from './environment/north-district.js';
export const STEP=1/120;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const angle=(x,z)=>Math.atan2(x,z);
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const norm=(x,z)=>{const d=Math.hypot(x,z);return d>.0001?[x/d,z/d]:[0,0];};
export const PATTERNS=[
  {id:'rush',wind:.78,strike:.30,recover:.78,damage:23,reach:2.85,arc:.93,speed:10.3},
  {id:'sweep',wind:.92,strike:.36,recover:.87,damage:26,reach:3.25,arc:1.88,speed:1.65},
  {id:'slam',wind:1.12,strike:.27,recover:1.06,damage:32,reach:3.65,arc:Math.PI,speed:4.0}
];
const WALLS={minX:-11,maxX:11,minZ:-2.2};
export function createGame(mode='title'){
  return {mode,t:0,player:{x:0,z:0,hp:100,stamina:100,face:0,vx:0,vz:0,
    attack:-1,roll:-1,rollAngle:0,rollDirX:0,rollDirZ:1,rollCD:0,rollGround:0,
    block:false,guardAge:1,hit:0,combo:0,comboEnd:0,lastAttackStart:-99,distance:0},
    boss:{x:0,z:27.5,face:Math.PI,hp:174,maxHp:174,windAim:Math.PI,phase:'idle',age:0,
    pattern:0,cycle:0,hit:0,next:.92,struck:false,flinch:0},attackLanded:false,attacks:0,rolls:0,parries:0,damageTaken:0,blockedHits:0,
    gateOpen:false,events:[],fightAt:0,wonAt:0};
}
const emit=(s,id,data={})=>s.events.push({id,...data});
function movePlayer(s,dx,dz){
  const p=s.player,b=s.boss;
  const seam=DISTRICT_BOUNDS.minZ, gateHalf=2.20;
  const over=s.gateOpen && p.z>=seam;
  let x=clamp(p.x+dx,over?DISTRICT_BOUNDS.minX:WALLS.minX,over?DISTRICT_BOUNDS.maxX:WALLS.maxX);
  let z=clamp(p.z+dz,s.mode==='fight'?18.05:WALLS.minZ,s.gateOpen?DISTRICT_BOUNDS.maxZ:33.05);
  const crossing=over!==(s.gateOpen&&z>=seam);
  if(crossing){
    const at=p.x+(x-p.x)*(seam-p.z)/(z-p.z);
    if(Math.abs(at)>gateHalf)z=over?seam:seam-.001;
    else x=clamp(x,-gateHalf,gateHalf);
  }
  if(z<seam)x=clamp(x,WALLS.minX,WALLS.maxX);
  if(z<18)x=clamp(x,-2.28-(Math.max(0,z-11)*.48),2.28+(Math.max(0,z-11)*.48));
  if(z>18){const rr=10.1,centre=25.9,ox=x,oz=z-centre,d=Math.hypot(ox,oz);if(d>rr&&z<32.5&&z>19){x=ox/d*rr;z=centre+oz/d*rr;}}
  if(b.hp>0&&s.mode==='fight'){
    const cx=x-b.x,cz=z-b.z,d=Math.hypot(cx,cz),limit=p.roll>=0?.93:1.22;
    if(d<limit&&d>.0001){x=b.x+cx/d*limit;z=b.z+cz/d*limit;}
  }
  const distance=Math.hypot(p.x-x,p.z-z);p.x=x;p.z=z;
  return distance;
}
function phase(s,id) {const b=s.boss;b.phase=id;b.age=0;if(id==='windup')emit(s,'windup',{pattern:PATTERNS[b.pattern].id});}
function choosePattern(b){
  if(b.cycle===0)return 0;
  return b.hp<=b.maxHp*.54 ? [2,0,1,2,1][(b.cycle-1)%5] : [1,0,1,0][(b.cycle-1)%4];
}
function attackBoss(s){
  if(s.attackLanded)return;
  const p=s.player,b=s.boss;if(s.mode!=='fight'||b.hp<=0)return;
  const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);
  if(d>2.78 || Math.abs(angleDiff(angle(dx,dz),p.face))>1.24)return;
  s.attackLanded=true;
  const dmg=(b.phase==='stagger'?38:23)+(p.combo===2?7:0);
  b.hp=Math.max(0,b.hp-dmg);b.hit=1;b.flinch=.10;
  emit(s,'hero-hit',{damage:dmg,boss:true,x:b.x,z:b.z});
  if(!b.hp){phase(s,'dead');s.mode='won';s.gateOpen=true;s.wonAt=s.t;emit(s,'victory');}
}
function strikePlayer(s,pattern){
  const p=s.player,b=s.boss;
  const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),a=Math.abs(angleDiff(angle(dx,dz),b.windAim));
  if(d>pattern.reach||a>pattern.arc)return;
  b.struck=true;
  if(p.roll>=.055&&p.roll<.73){emit(s,'evade');return;}
  if(p.block&&Math.abs(angleDiff(angle(-dx,-dz),p.face))<1.45){
    if(p.guardAge<=.19&&p.stamina>=12){
      p.stamina-=12;s.parries++;phase(s,'stagger');emit(s,'parry',{x:b.x,z:b.z});return;
    }
    if(p.stamina>=25){p.stamina-=25;s.blockedHits++;emit(s,'block',{x:p.x,z:p.z});return;}
    p.stamina=0;
  }
  p.hp=Math.max(0,p.hp-pattern.damage);p.hit=1;s.damageTaken+=pattern.damage;emit(s,'hurt',{x:p.x,z:p.z});
  movePlayer(s,dx/(d||1)*.62,dz/(d||1)*.62);
  if(!p.hp){s.mode='death';emit(s,'defeat');}
}
function bossStep(s,dt){
  const p=s.player,b=s.boss,dist=Math.hypot(p.x-b.x,p.z-b.z);
  b.age+=dt;b.hit=Math.max(0,b.hit-dt*4.1);b.flinch=Math.max(0,b.flinch-dt);
  if(b.phase==='dead')return;
  if(b.phase==='idle'){
    b.face=angle(p.x-b.x,p.z-b.z);
    if(dist>2.0 && b.flinch<=0){
      const [nx,nz]=norm(p.x-b.x,p.z-b.z),d=Math.min((b.hp<b.maxHp*.54?2.82:2.10)*dt,Math.max(0,dist-1.78));
      b.x=clamp(b.x+nx*d,-8.45,8.45);b.z=clamp(b.z+nz*d,18.9,32);
    }
    b.next-=dt;
    if(b.next<=0&&dist<5.4){
      b.pattern=choosePattern(b);b.windAim=b.face;b.struck=false;
      phase(s,'windup');
    }
    return;
  }
  const pattern=PATTERNS[b.pattern];
  if(b.phase==='windup'){
    if(b.age<pattern.wind*.55){const a=angle(p.x-b.x,p.z-b.z);b.windAim+=angleDiff(a,b.windAim)*Math.min(1,dt*9);b.face=b.windAim;}
    if(b.age>=pattern.wind){phase(s,'strike');emit(s,'boss-swing');}
  } else if(b.phase==='strike'){
    if(dist>1.22){const d=Math.min(Math.max(0,dist-1.15),pattern.speed*dt);b.x=clamp(b.x+Math.sin(b.windAim)*d,-8.45,8.45);b.z=clamp(b.z+Math.cos(b.windAim)*d,18.9,32);}
    if(!b.struck&&b.age>.075)strikePlayer(s,pattern);
    if(b.phase==='strike'&&b.age>=pattern.strike)phase(s,'recover');
  } else if((b.phase==='recover'&&b.age>=pattern.recover)||(b.phase==='stagger'&&b.age>=1.07)){
    b.cycle++;b.next=b.hp<b.maxHp*.54?.37:.59;phase(s,'idle');
  }
}
export function tick(s,input,dt=STEP){
  s.events.length=0;
  if(s.mode==='title'||s.mode==='ending'||s.mode==='death')return;
  s.t+=dt;
  const p=s.player,b=s.boss;
  p.hit=Math.max(0,p.hit-dt*4.5);p.rollCD=Math.max(0,p.rollCD-dt);
  let [dx,dz]=norm(input.dx||0,input.dz||0);
  if((dx||dz)&&p.roll<0&&p.attack<0)p.face+=angleDiff(angle(dx,dz),p.face)*Math.min(1,dt*18);
  const prev=p.block;
  p.block=Boolean(input.guard)&&p.roll<0&&p.attack<0&&p.stamina>=.1;
  p.guardAge=p.block?(prev?p.guardAge+dt:0):1;
  if(p.block&&s.mode==='fight'&&Math.hypot(b.x-p.x,b.z-p.z)<7)p.face=angle(b.x-p.x,b.z-p.z);
  if(input.roll&&p.roll<0&&p.stamina>=24&&p.rollCD<=0){
    if(!dx&&!dz){dx=Math.sin(p.face);dz=Math.cos(p.face);}
    p.roll=0;p.rollAngle=0;p.rollGround=0;p.rollCD=.57;p.stamina-=24;
    p.rollDirX=dx;p.rollDirZ=dz;p.attack=-1;p.face=angle(dx,dz);p.block=false;s.rolls++;emit(s,'roll');
  }
  if(p.roll>=0){
    p.roll+=dt/.43;
    const d=movePlayer(s,p.rollDirX*(12.4-3.8*clamp(p.roll,0,1))*dt,p.rollDirZ*(12.4-3.8*clamp(p.roll,0,1))*dt);
    const shapeRadius=.50+.055*Math.cos(p.rollAngle*2+.3)+.023*Math.sin(p.rollAngle*3);
    p.rollAngle+=d/shapeRadius;p.rollGround+=d;p.vx=p.rollDirX*d/dt;p.vz=p.rollDirZ*d/dt;p.distance+=d;
    if(p.roll>=1)p.roll=-1;
  } else {
    if((input.attack||input.attackHeld)&&p.attack<0&&!p.block&&p.stamina>=12){
      if(s.mode==='fight'&&Math.hypot(b.x-p.x,b.z-p.z)<3.7)p.face=angle(b.x-p.x,b.z-p.z);
      p.combo=s.t<p.comboEnd?(p.combo+1)%3:0;p.comboEnd=s.t+1.02;
      p.attack=0;p.lastAttackStart=s.t;p.stamina-=12;s.attacks++;s.attackLanded=false;emit(s,'swing',{combo:p.combo});
    }
    const speed=p.attack>=0?1.3:p.block?1.57:5.55;
    let fx=dx*speed,fz=dz*speed;
    if(p.attack>=.27&&p.attack<.46){fx+=Math.sin(p.face)*2.4;fz+=Math.cos(p.face)*2.4;}
    p.vx+=(fx-p.vx)*Math.min(1,dt*13);p.vz+=(fz-p.vz)*Math.min(1,dt*13);
    p.distance+=movePlayer(s,p.vx*dt,p.vz*dt);
    if(p.attack>=0){
      p.attack+=dt/(p.combo===2?.54:.46);
      if(p.attack>.30&&p.attack<.52)attackBoss(s);
      if(p.attack>=1)p.attack=-1;
    }
  }
  if(!p.block&&p.roll<0&&p.attack<0&&s.t-p.lastAttackStart>.43)p.stamina=Math.min(100,p.stamina+27*dt);
  if(s.mode==='approach'&&p.z>=18){s.mode='fight';s.fightAt=s.t;emit(s,'arena');}
  if(s.mode==='fight')bossStep(s,dt);
  else if(b.phase==='dead'){b.age+=dt;b.hit=Math.max(0,b.hit-dt*4.1);}
  if(s.mode==='won'&&p.z>=DISTRICT_BOUNDS.minZ){s.mode='explore';emit(s,'entered-district');}
}
export function bossPose(b){
  const pattern=PATTERNS[b.pattern],dur=b.phase==='windup'?pattern.wind:b.phase==='strike'?pattern.strike:b.phase==='recover'?pattern.recover:b.phase==='stagger'?1.07:b.phase==='dead'?1.35:1;
  return {phase:b.phase,progress:clamp(b.age/dur,0,1),pattern};
}
