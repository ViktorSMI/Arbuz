import {guardBlockCost,exhaustGuard} from './guard-cost.js';

export const CRYPT_ENTRY=Object.freeze({x:-36.50,z:106.50,useX:-35.28,useZ:106.52,returnX:-34.85,returnZ:106.70});
export const CRYPT_PORTAL_FOOT=Object.freeze({x:-36.52,z:106.5,width:1.32,depth:2.20,yaw:0});
export const CRYPT_ROOMS=Object.freeze([
  [119.12,122.88,60,71.55],
  [117.38,124.62,70.78,76.75],
  [115.86,125.80,76.21,88.10],
  [125.54,129.47,82.88,86.98]
].map(Object.freeze));
export const CRYPT_START=Object.freeze({x:121,z:63.05});
export const CRYPT_OUT=Object.freeze({x:121,z:60.27});
export const CRYPT_GATE=Object.freeze({x:125.76,z:84.93,depth:4.10});
export const CRYPT_LOOT=Object.freeze({x:128.32,z:85.05});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const angle=(x,z)=>Math.atan2(x,z);
const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const cryptHeight=(x,z)=>{
  const u=clamp((z-60)/10.6,0,1);
  return .68-1.68*u*u*(3-2*u)+.043*Math.sin((x-121)*1.04)*Math.sin(z*.67);
};
export const cryptInterior=(x,z)=>CRYPT_ROOMS.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);
// Combat travels through the union of the walkable chambers, not the
// bounding box of the crypt. Join the exact in-room segments so even a
// thin seam of solid masonry breaks contact, in either direction.
export function cryptMeleeOpen(x0,z0,x1,z1,gateOpen){
  if(!gateOpen&&Math.max(x0,x1)>CRYPT_GATE.x)return false;
  const dx=x1-x0,dz=z1-z0,intervals=[];
  for(const [left,right,entry,end] of CRYPT_ROOMS){
    let lo=0,hi=1;
    if(dx===0){if(x0<left||x0>right)continue;}
    else{
      const a=(left-x0)/dx,b=(right-x0)/dx;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(dz===0){if(z0<entry||z0>end)continue;}
    else{
      const a=(entry-z0)/dz,b=(end-z0)/dz;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(lo<=hi)intervals.push([lo,hi]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);
  let reached=0;
  for(const [lo,hi] of intervals){
    if(lo>reached+1e-10)return false;
    if(hi>=1)return true;
    reached=Math.max(reached,hi);
  }
  return false;
}
const disc=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[.707,-.707],[-.707,.707],[-.707,-.707]];
function passable(x,z,radius,gateOpen){
  if(!gateOpen&&x>CRYPT_GATE.x-radius)return false;
  return cryptInterior(x,z)&&disc.every(([a,b])=>cryptInterior(x+a*radius,z+b*radius));
}
export function cryptSlide(x,z,toX,toZ,r,opened){
  const dx=toX-x,dz=toZ-z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
  for(let j=0;j<n;j++){
    const xx=x+dx/n,zz=z+dz/n;
    if(passable(xx,zz,r,opened)){x=xx;z=zz;continue;}
    if(passable(xx,z,r,opened))x=xx;
    if(passable(x,zz,r,opened))z=zz;
  }
  return [x,z];
}
export const cryptGateOpen=s=>s.crypt.cleared&&s.t-s.crypt.clearedAt>=.60;
export function createCrypt(){
  return {inside:false,cleared:false,claimed:false,clearedAt:0,visits:0,
    foe:{x:120.1,z:83.6,face:Math.PI,aim:Math.PI,hp:78,maxHp:78,phase:'waiting',age:0,hit:0,pattern:0}};
}
function place(s,x,z,face){
  const p=s.player;
  Object.assign(p,{x,z,face,vx:0,vz:0,airTime:-1,airV:0,landTime:-1,roll:-1,rollCD:0,rollBuffer:null,
    sprinting:false,sprintTravel:0,attack:-1,attackBufferUntil:-1,attackKind:'ground',airAttackUsed:false,
    airAttackHeld:false,block:false,guardAge:1,hit:0,combo:0,comboEnd:0});
  s.attackLanded=false;
}
export function useCrypt(s,warpOnly=false){
  const d=s.crypt,p=s.player;
  if(!s.gateOpen||p.airTime>=0||p.roll>=0||p.attack>=0||p.hit>0||p.block)return false;
  if(s.mode==='explore'){
    const e=CRYPT_ENTRY;
    if(Math.hypot(p.x-e.useX,p.z-e.useZ)>1.02||p.x<e.x
      ||Math.abs(turn(angle(e.x-p.x,e.z-p.z),p.face))>1.06)return false;
    place(s,CRYPT_START.x,CRYPT_START.z,0);
    d.inside=true;d.visits++;s.mode='dungeon';s.events.push({id:'crypt-enter'});return true;
  }
  if(s.mode!=='dungeon')return false;
  if(Math.hypot(p.x-CRYPT_OUT.x,p.z-CRYPT_OUT.z)<1.38&&Math.cos(p.face)<-.34){
    const e=CRYPT_ENTRY;place(s,e.returnX,e.returnZ,Math.PI*.5);
    s.mode='explore';d.inside=false;s.events.push({id:'crypt-exit'});return true;
  }
  if(!warpOnly&&d.cleared&&!d.claimed&&Math.hypot(p.x-CRYPT_LOOT.x,p.z-CRYPT_LOOT.z)<1.30){
    d.claimed=true;s.events.push({id:'crypt-loot',...CRYPT_LOOT});return true;
  }
  return false;
}
export const CRYPT_PATTERNS=[
  {id:'crypt-cut',wind:.65,active:.24,recover:.94,reach:2.43,arc:.82,damage:17},
  {id:'crypt-sweep',wind:.93,active:.28,recover:1.11,reach:2.88,arc:1.50,damage:22}
];
const phase=(b,name)=>{b.phase=name;b.age=0;};
export function cryptPose(b){
  const k=CRYPT_PATTERNS[b.pattern];
  return {phase:b.phase,progress:clamp(b.age/({windup:k.wind,strike:k.active,recover:k.recover,stagger:1.12,dead:1.3}[b.phase]??1),0,1),pattern:b.pattern};
}
export const cryptTarget=s=>{
  const b=s.crypt.foe,p=s.player;
  return s.mode==='dungeon'&&b.hp>0&&b.phase!=='waiting'&&Math.hypot(p.x-b.x,p.z-b.z)<10.5?b:null;
};
export function hitCrypt(s,air){
  const b=s.crypt.foe,p=s.player;
  if(!b.hp||s.attackLanded)return;
  const dx=b.x-p.x,dz=b.z-p.z;
  if(Math.hypot(dx,dz)>(air?2.27:2.66)||Math.abs(turn(angle(dx,dz),p.face))>1.13)return;
  if(air&&(p.airTime<0||p.airY+.48>cryptHeight(b.x,b.z)+1.94))return;
  if(!cryptMeleeOpen(p.x,p.z,b.x,b.z,cryptGateOpen(s)))return;
  if(b.phase==='waiting')phase(b,'pursue');
  const damage=(air?29:20)+(p.combo===2?(s.crypt.claimed?15:7):0)+(b.phase==='stagger'?10:0);
  b.hp=Math.max(0,b.hp-damage);b.hit=.21;s.attackLanded=true;
  if(air)s.airHits++;
  s.events.push({id:'hero-hit',x:b.x,z:b.z,encounter:'crypt',damage});
  if(!b.hp){phase(b,'dead');s.crypt.cleared=true;s.crypt.clearedAt=s.t;s.events.push({id:'crypt-clear',x:b.x,z:b.z});}
}
export function stepCrypt(s,dt){
  const d=s.crypt,b=d.foe,p=s.player; b.age+=dt;b.hit=Math.max(0,b.hit-dt);
  if(!b.hp)return;
  const x=p.x-b.x,z=p.z-b.z,distance=Math.hypot(x,z),aim=angle(x,z),k=CRYPT_PATTERNS[b.pattern];
  if(b.phase==='waiting'){
    if(p.z<76.78)return;
    phase(b,'pursue');s.events.push({id:'crypt-awake'});
  }
  if(p.z<73.24&&distance>4.7){phase(b,'pursue');return;}
  if(b.phase==='pursue'){
    b.face+=turn(aim,b.face)*Math.min(1,dt*10);
    if(distance>1.90){
      const l=Math.min(2.83*dt,distance-1.65),xx=b.x+x/(distance||1)*l,zz=Math.max(75.25,b.z+z/(distance||1)*l);
      [b.x,b.z]=cryptSlide(b.x,b.z,xx,zz,.51,false);
    }
    if(distance<2.47&&b.age>.34){b.aim=b.face;phase(b,'windup');s.events.push({id:'crypt-windup'});}
  }else if(b.phase==='windup'){
    if(b.age<k.wind*.47){b.aim+=turn(aim,b.aim)*Math.min(1,dt*10);b.face=b.aim;}
    if(b.age>=k.wind){
      phase(b,'strike');s.events.push({id:'boss-swing'});
      if(distance>k.reach||Math.abs(turn(aim,b.aim))>k.arc||!cryptMeleeOpen(b.x,b.z,p.x,p.z,cryptGateOpen(s)))return;
      if(p.rollKind!=='backstep'&&p.roll>=.055&&p.roll<.73){s.events.push({id:'evade'});return;}
      if(p.block&&Math.abs(turn(aim+Math.PI,p.face))<1.38){
        if(p.guardAge<=.19&&p.stamina>=12){p.stamina-=12;s.parries++;phase(b,'stagger');s.events.push({id:'parry'});return;}
        const cost=guardBlockCost(s);
        if(p.stamina>=cost){p.stamina-=cost;s.blockedHits++;s.events.push({id:'block'});return;}
        exhaustGuard(s);
      }
      p.hp=Math.max(0,p.hp-k.damage);p.hit=1;s.damageTaken+=k.damage;
      // Match the Keeper's presentation contract without changing contact or damage.
      s.events.push({id:'hurt',x:p.x,z:p.z,sourceDirX:-x/(distance||1),sourceDirZ:-z/(distance||1)});
      if(!p.hp){s.mode='death';s.events.push({id:'defeat'});}
    }
  }else if(b.phase==='strike'&&b.age>=k.active)phase(b,'recover');
  else if((b.phase==='recover'&&b.age>=k.recover)||(b.phase==='stagger'&&b.age>=1.12)){
    b.pattern=1-b.pattern;phase(b,'pursue');
  }
}
