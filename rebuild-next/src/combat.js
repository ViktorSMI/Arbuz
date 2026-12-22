import {saddleWind} from './saddle-wind.js';
import {CRYPT_PORTAL_FOOT,createCrypt,cryptHeight,cryptGateOpen,cryptSlide,useCrypt,cryptTarget,hitCrypt,stepCrypt} from './crypt.js';
import {WAYSTATION_CACHE} from './environment/waystation-cache.js';
import {guardBlockCost,exhaustGuard} from './guard-cost.js';
import {FORK_BARRIER,FORK_STONE_WINGS,rollBreaksFork} from './environment/fork-breach.js';
import {TARN_SIGNAL_BELL} from './environment/tarn-signal.js';
import {createRidgeSentinel,createSlateWard,hitRidgeSentinel,stepRidgeSentinel,combatTarget} from './ridge-sentinel.js';
import { DISTRICT_BOUNDS, DISTRICT_HOUSES, LODGE_FOOTING_SCALE } from './environment/north-district.js';
import { MARKET_WELL } from './environment/village-market.js';
import {VILLAGE_WORKBENCH} from './environment/village-yard-layout.js';
import {WEST_TERRACE_SOLIDS} from './environment/west-terrace.js';
import {SLATE_QUARRY_SOLIDS} from './environment/slate-quarry.js';
import {FORD_GAUGE_SOLIDS} from './environment/ford-gauge.js';
import {FORK_PORTAGE_SOLIDS} from './environment/fork-portage.js';
import {WATCH_POST_WALLS} from './environment/watch-post-ruin.js';
import {CHARCOAL_KILN_WALLS} from './environment/charcoal-kiln-layout.js';
import {TARN_SHELTER_SOLIDS} from './environment/tarn-landing-layout.js';
import {MERIDIAN_WAYSTATION_WALLS} from './environment/meridian-waystation-layout.js';
import {KILN_EMBER} from './environment/kiln-ember.js';
import {terrainHeight} from './world.js';
export const STEP=1/120;
const DODGE_BUFFER=.16, ATTACK_BUFFER=.11;
const attackDuration=p=>p.attackKind==='air'?.37:p.combo===2?.54:.46;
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
export const ORCHARD_RETURN=Object.freeze({returnX:-.12,returnZ:42,returnYaw:0});
export function createGame(mode='title'){
  return {mode,t:0,player:{x:0,z:0,hp:100,stamina:100,maxStamina:100,face:0,vx:0,vz:0,walkTravel:0,
    attack:-1,attackKind:'ground',attackBufferUntil:-1,airAttackUsed:false,airAttackHeld:false,roll:-1,rollKind:'dodge',sprinting:false,sprintExhausted:false,sprintTravel:0,sprintAxisX:0,sprintAxisZ:0,runX:0,runZ:0,runSpeed:0,rollAngle:0,rollDirX:0,rollDirZ:1,rollCD:0,rollGround:0,rollBuffer:null,
    airTime:-1,airY:0,airV:0,airSpeed:0,landTime:-1,
    block:false,guardAge:1,guardBrokenAt:-1,hit:0,combo:0,comboEnd:0,lastAttackStart:-99,distance:0},
    boss:{x:0,z:27.5,face:Math.PI,hp:174,maxHp:174,windAim:Math.PI,phase:'idle',age:0,
    pattern:0,cycle:0,hit:0,next:.92,struck:false,flinch:0,closeBlockAt:-1},attackLanded:false,attacks:0,runAttacks:0,airAttacks:0,airHits:0,rolls:0,jumps:0,parries:0,damageTaken:0,blockedHits:0,
    gateOpen:false,crypt:createCrypt(),waystationCacheOpened:false,waystationCacheOpenedAt:0,waystationCacheClaimed:false,forkBreachBroken:false,forkBreachAt:0,forkBreachDirection:0,tarnSignalLit:false,tarnSignalLitAt:0,ridgeSentinel:createRidgeSentinel(),slateWard:createSlateWard(),kilnEmberUsed:false,kilnEmberTime:0,events:[],fightAt:0,wonAt:0};
}
// A real orchard victory opens the first safe return. The later, optional
// bell moves that return closer to the north. Neither is a full new run.
export function restartGame(previous){
  const beyond=previous.gateOpen&&previous.boss.hp===0;
  if(previous.mode!=='death'||(!beyond&&!previous.tarnSignalLit))return createGame('approach');
  const arrival=previous.tarnSignalLit?TARN_SIGNAL_BELL:ORCHARD_RETURN;
  const next=createGame('explore'),p=next.player;
  next.t=previous.t;next.gateOpen=true;next.wonAt=previous.wonAt;
  next.boss={...previous.boss,hp:0,phase:'dead',age:Math.max(4,previous.boss.age)};
  next.kilnEmberUsed=previous.kilnEmberUsed;
  next.waystationCacheOpened=previous.waystationCacheOpened;next.waystationCacheOpenedAt=previous.waystationCacheOpenedAt;
  next.waystationCacheClaimed=previous.waystationCacheClaimed;
  next.forkBreachBroken=previous.forkBreachBroken;next.forkBreachAt=previous.forkBreachAt;
  next.forkBreachDirection=previous.forkBreachDirection??0;
  next.tarnSignalLit=previous.tarnSignalLit;next.tarnSignalLitAt=previous.tarnSignalLitAt;
  if(previous.ridgeSentinel.hp===0)next.ridgeSentinel={...previous.ridgeSentinel};
  if(previous.slateWard.hp===0)next.slateWard={...previous.slateWard};
  if(previous.crypt.cleared)next.crypt={...previous.crypt,inside:false,foe:{...previous.crypt.foe}};
  p.x=arrival.returnX;p.z=arrival.returnZ;p.face=arrival.returnYaw;
  p.maxStamina=previous.player.maxStamina;p.stamina=p.maxStamina;
  return next;
}
function strikeTarnSignal(s,air){
  const p=s.player,b=TARN_SIGNAL_BELL;
  if(s.mode!=='explore'||!s.gateOpen||s.tarnSignalLit||air||p.airTime>=0)return;
  const dx=b.hitX-p.x,dz=b.hitZ-p.z;
  if(Math.hypot(dx,dz)>b.range||Math.abs(angleDiff(angle(dx,dz),p.face))>.94
    ||p.z<222.90||p.z>224.48||p.x<-25.33||p.x>-23.20)return;
  s.tarnSignalLit=true;s.tarnSignalLitAt=s.t;s.attackLanded=true;
  emit(s,'tarn-signal',{x:b.x,z:b.z});
}
function useWaystationCache(s){
  if(s.mode!=='explore'||!s.gateOpen||s.waystationCacheClaimed)return;
  const p=s.player,c=WAYSTATION_CACHE;
  if(p.airTime>=0||p.roll>=0||p.attack>=0||p.hit>0||p.block
    ||Math.hypot(p.x-c.useX,p.z-c.useZ)>c.range
    ||p.x>c.x||Math.abs(angleDiff(angle(c.x-p.x,c.z-p.z),p.face))>.84)return;
  if(!s.waystationCacheOpened){
    s.waystationCacheOpened=true;s.waystationCacheOpenedAt=s.t;
    emit(s,'cache-open',{x:c.x,z:c.z});
  }else if(s.t-s.waystationCacheOpenedAt>=.65){
    s.waystationCacheClaimed=true;
    emit(s,'cache-bracer',{x:c.x,z:c.z});
  }
}
const emit=(s,id,data={})=>s.events.push({id,...data});
const DISTRICT_FOOTINGS=DISTRICT_HOUSES.map(([x,z,w,d,,,turn])=>({
  x,z,hx:w*LODGE_FOOTING_SCALE[0]*.5,hz:d*LODGE_FOOTING_SCALE[1]*.5,
  sin:Math.sin(turn),cos:Math.cos(turn)
}));
const {x:workX,z:workZ,width:workW,depth:workD,yaw:workYaw}=VILLAGE_WORKBENCH;
DISTRICT_FOOTINGS.push({x:workX,z:workZ,hx:workW*.5,hz:workD*.5,sin:Math.sin(workYaw),cos:Math.cos(workYaw)});
for(const {x,z,width,depth,yaw} of [...CHARCOAL_KILN_WALLS,...TARN_SHELTER_SOLIDS,...MERIDIAN_WAYSTATION_WALLS,...WEST_TERRACE_SOLIDS,...SLATE_QUARRY_SOLIDS,...FORD_GAUGE_SOLIDS,...FORK_PORTAGE_SOLIDS,...WATCH_POST_WALLS])
  DISTRICT_FOOTINGS.push({x,z,hx:width*.5,hz:depth*.5,sin:Math.sin(yaw),cos:Math.cos(yaw)});
const forkFoot=o=>({x:o.x,z:o.z,hx:o.width*.5,hz:o.depth*.5,sin:0,cos:1});
DISTRICT_FOOTINGS.push(...FORK_STONE_WINGS.map(forkFoot),forkFoot(CRYPT_PORTAL_FOOT));
const intactDistrictFootings=[...DISTRICT_FOOTINGS,forkFoot(FORK_BARRIER)];
const DISTRICT_SKIN=.00005;
// One envelope includes the broad rolling shell and never expands through
// a wall on the frame Shift changes the visible silhouette.
const DISTRICT_PLAYER_RADIUS=.56;
const actorHeight=(s,x,z)=>s.crypt.inside?cryptHeight(x,z):terrainHeight(x,z);
function firstDistrictContact(x,z,dx,dz,radius,footings){
  let time=Infinity,nx=0,nz=0;
  const length=dx*dx+dz*dz;
  for(const {x:ox,z:oz,hx,hz,sin,cos} of footings){
    const rx=x-ox,rz=z-oz,lx=cos*rx-sin*rz,lz=sin*rx+cos*rz;
    const vx=cos*dx-sin*dz,vz=sin*dx+cos*dz;
    if(Math.min(lx,lx+vx)>hx+radius||Math.max(lx,lx+vx)<-hx-radius
      ||Math.min(lz,lz+vz)>hz+radius||Math.max(lz,lz+vz)<-hz-radius)continue;
    function hit(t,u,v){
      if(t<-.000001||t>1||t>=time||u*vx+v*vz>=-1e-10)return;
      time=Math.max(0,t);nx=u*cos+v*sin;nz=-u*sin+v*cos;
    }
    // A swept disk versus a rotated footing is two face strips joined by
    // quarter circles, not a giant axis-aligned box or a square corner.
    for(const sign of [-1,1]){
      if(vx*sign<0){
        const t=(sign*(hx+radius)-lx)/vx;
        if(Math.abs(lz+t*vz)<=hz)hit(t,sign,0);
      }
      if(vz*sign<0){
        const t=(sign*(hz+radius)-lz)/vz;
        if(Math.abs(lx+t*vx)<=hx)hit(t,0,sign);
      }
      for(const side of [-1,1]){
        const ux=lx-sign*hx,uz=lz-side*hz;
        const b=ux*vx+uz*vz, c=ux*ux+uz*uz-radius*radius, discriminant=b*b-length*c;
        if(b>=0||discriminant<0)continue;
        const t=(-b-Math.sqrt(discriminant))/length;
        const xx=ux+vx*t,zz=uz+vz*t;
        if(xx*sign>=-1e-9&&zz*side>=-1e-9)hit(t,xx/radius,zz/radius);
      }
    }
  }
  // The well uses the same earliest-contact and slide response as houses.
  // q + t*v intersects the sum of the stone and player radii. Use the
  // cancellation-safe near root for a character almost touching the rim.
  const wx=x-MARKET_WELL.x,wz=z-MARKET_WELL.z,r=MARKET_WELL.radius+radius;
  if(Math.min(wx,wx+dx)<=r&&Math.max(wx,wx+dx)>=-r&&Math.min(wz,wz+dz)<=r&&Math.max(wz,wz+dz)>=-r){
    const b=wx*dx+wz*dz,c=wx*wx+wz*wz-r*r,d=b*b-length*c;
    if(b<0&&d>0&&c>=-1e-8){
      const t=c/(-b+Math.sqrt(d)),ux=wx+t*dx,uz=wz+t*dz;
      if(t>=-1e-6&&t<=1&&t<time&&ux*dx+uz*dz<-1e-10){
        const n=Math.hypot(ux,uz);
        time=Math.max(0,t);nx=ux/n;nz=uz/n;
      }
    }
  }
  return {time,nx,nz};
}

function slideAroundDistrictProps(x,z,toX,toZ,radius,footings){
  let dx=toX-x,dz=toZ-z;
  for(let pass=0;pass<4&&dx*dx+dz*dz>1e-15;pass++){
    const {time,nx,nz}=firstDistrictContact(x,z,dx,dz,radius,footings);
    if(time===Infinity){x+=dx;z+=dz;break;}
    // Nudge outward to avoid repeated t=0 on the same face; remove only
    // the inward portion of the unapplied movement, allowing glancing slide.
    x+=dx*time+nx*DISTRICT_SKIN;z+=dz*time+nz*DISTRICT_SKIN;
    dx*=1-time;dz*=1-time;
    const inwards=Math.min(0,dx*nx+dz*nz);
    dx-=inwards*nx;dz-=inwards*nz;
  }
  return [x,z];
}
function movePlayer(s,dx,dz){
  const p=s.player,b=s.boss;
  if(s.mode==='dungeon'){
    let [x,z]=cryptSlide(p.x,p.z,p.x+dx,p.z+dz,.53,cryptGateOpen(s));
    const e=s.crypt.foe;
    if(e.hp>0&&e.phase!=='waiting'){
      const cx=x-e.x,cz=z-e.z,d=Math.hypot(cx,cz);
      if(d<.95&&d>.00001){
        [x,z]=cryptSlide(p.x,p.z,e.x+cx*.95/d,e.z+cz*.95/d,.53,cryptGateOpen(s));
      }
    }
    const moved=Math.hypot(p.x-x,p.z-z);p.x=x;p.z=z;return moved;
  }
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
  if(s.mode==='explore')for(const e of [s.ridgeSentinel,s.slateWard])if(e.hp>0){
    const ox=x-e.x,oz=z-e.z,d=Math.hypot(ox,oz);
    if(d<.73&&d>1e-7){x=e.x+ox/d*.73;z=e.z+oz/d*.73;}
  }
  if(over){
    if(!s.forkBreachBroken&&rollBreaksFork(p,x,z,DISTRICT_PLAYER_RADIUS)){
      s.forkBreachBroken=true;s.forkBreachAt=s.t;
      s.forkBreachDirection=Math.sign(p.rollDirX);
      emit(s,'fork-breach',{x:FORK_BARRIER.x,z:FORK_BARRIER.z,direction:s.forkBreachDirection});
    }
    [x,z]=slideAroundDistrictProps(p.x,p.z,x,z,DISTRICT_PLAYER_RADIUS,s.forkBreachBroken?DISTRICT_FOOTINGS:intactDistrictFootings);
  }
  const distance=Math.hypot(p.x-x,p.z-z);p.x=x;p.z=z;
  return distance;
}
function phase(s,id) {const b=s.boss;b.phase=id;b.age=0;if(id==='windup')emit(s,'windup',{pattern:PATTERNS[b.pattern].id});}
function choosePattern(b){
  if(b.cycle===0)return 0;
  return b.hp<=b.maxHp*.54 ? [2,0,1,2,1][(b.cycle-1)%5] : [1,0,1,0][(b.cycle-1)%4];
}
function attackBoss(s,air=false){
  if(s.attackLanded)return;
  const p=s.player,b=s.boss;if(s.mode!=='fight'||b.hp<=0)return;
  const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);
  if(d>(air?2.36:2.78)||Math.abs(angleDiff(angle(dx,dz),p.face))>(air?1.00:1.24))return;
  if(air){
    if(p.airTime<0)return; // no delayed ground hit when the knight lands
    const floor=terrainHeight(b.x,b.z);
    // The cutting span of the blade crosses the guardian's body in Y,
    // in addition to the range/angle check in the horizontal plane.
    if(p.airY+.55>floor+2.22||p.airY+1.08<floor+.48)return;
    s.airHits++;
  }
  s.attackLanded=true;
  const dmg=air?(b.phase==='stagger'?42:32):(b.phase==='stagger'?38:23)+(p.combo===2?(s.crypt.claimed?15:7):0);
  b.hp=Math.max(0,b.hp-dmg);b.hit=1;b.flinch=.10;
  emit(s,'hero-hit',{damage:dmg,boss:true,x:b.x,z:b.z});
  if(!b.hp){phase(s,'dead');s.mode='won';s.gateOpen=true;s.wonAt=s.t;emit(s,'victory');}
}
function strikePlayer(s,pattern){
  const p=s.player,b=s.boss;
  const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),a=Math.abs(angleDiff(angle(dx,dz),b.windAim));
  if(d>pattern.reach||a>pattern.arc)return;
  b.struck=true;
  if(p.rollKind!=='backstep'&&p.roll>=.055&&p.roll<.73){emit(s,'evade');return;}
  if(p.block&&Math.abs(angleDiff(angle(-dx,-dz),p.face))<1.45){
    if(p.guardAge<=.19&&p.stamina>=12){
      p.stamina-=12;s.parries++;phase(s,'stagger');emit(s,'parry',{x:b.x,z:b.z});return;
    }
    const cost=guardBlockCost(s);
    if(p.stamina>=cost){
      p.stamina-=cost;s.blockedHits++;
      // At point-blank range only, show the Keeper absorbing a clean block.
      if(d<1.95)b.closeBlockAt=s.t;
      emit(s,'block',{x:p.x,z:p.z});return;
    }
    exhaustGuard(s);
  }
  p.hp=Math.max(0,p.hp-pattern.damage);p.hit=1;s.damageTaken+=pattern.damage;
  // Capture the incoming unit vector before the victim is pushed away.
  emit(s,'hurt',{x:p.x,z:p.z,sourceDirX:-dx/(d||1),sourceDirZ:-dz/(d||1)});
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
  if(input.interact&&useCrypt(s,true))return;
  const p=s.player,b=s.boss;
  p.walkTravel=0;
  p.hit=Math.max(0,p.hit-dt*4.5);p.rollCD=Math.max(0,p.rollCD-dt);
  let [dx,dz]=norm(input.dx||0,input.dz||0);
  const lock=input.lockTarget&&(cryptTarget(s)||combatTarget(s));
  if(p.roll<0&&p.attack<0&&(lock||dx||dz)){
    const aim=lock?angle(lock.x-p.x,lock.z-p.z):angle(dx,dz);
    p.face+=angleDiff(aim,p.face)*Math.min(1,dt*(lock?24:18));
  }
  if(p.landTime>=0){p.landTime+=dt;if(p.landTime>.16)p.landTime=-1;}
  if(input.jump&&p.airTime<0&&p.roll<0&&p.attack<0&&!input.guard&&p.hit<=0&&!input.roll){
    p.airTime=0;p.landTime=-1;p.airAttackUsed=false;p.airY=actorHeight(s,p.x,p.z);p.airV=5.8;
    p.airSpeed=Math.max(5.55,Math.hypot(p.vx,p.vz));
    s.jumps++;emit(s,'jump');
  }
  const airborne=p.airTime>=0;
  if(!input.attackHeld&&!input.attack)p.airAttackHeld=false;
  const airRecovery=p.attackKind==='air'&&p.attack>=0&&p.attack<.74;
  const sprintTravel=p.sprinting?p.sprintTravel:0;
  p.sprinting=false;p.sprintTravel=0;
  if(!input.sprint||(s.mode!=='fight'&&s.mode!=='dungeon'))p.sprintExhausted=false;
  const prev=p.block;
  p.block=Boolean(input.guard)&&!airborne&&p.roll<0&&p.attack<0&&p.stamina>=.1;
  p.guardAge=p.block?(prev?p.guardAge+dt:0):1;
  // Save one fresh tap during the last part of a grounded swing. It can
  // only start the normal combo on the first tick that already allows it.
  const breaksCombo=airborne||p.airAttackHeld||p.hit>0||p.roll>=0||
    input.guard||input.roll||input.jump||input.sprint;
  if(breaksCombo||p.attackBufferUntil<s.t||p.stamina<12)p.attackBufferUntil=-1;
  if(!breaksCombo&&input.attack&&p.attack>=0&&p.attackKind==='ground'&&p.stamina>=12
    &&p.attackBufferUntil<0&&(1-p.attack)*attackDuration(p)<=ATTACK_BUFFER){
    p.attackBufferUntil=s.t+ATTACK_BUFFER;
  }
  if(p.block&&s.mode==='fight'&&Math.hypot(b.x-p.x,b.z-p.z)<7)p.face=angle(b.x-p.x,b.z-p.z);
  // Save one short Space release near the end of a dodge or a landed
  // aerial cut. Neither cooldown nor aerial recovery is shortened.
  const ready=!airborne&&!airRecovery&&p.roll<0&&p.rollCD<=0;
  const interrupted=airborne||p.hit>0||input.guard||input.jump||input.sprint||input.attack;
  const dodgeWait=Math.max(p.rollCD,airRecovery?(.74-p.attack)*attackDuration(p):0);
  if(interrupted||input.roll||p.rollBuffer?.until<s.t)p.rollBuffer=null;
  let back=Boolean(input.backstep)&&!dx&&!dz, roll=input.roll;
  if(roll&&input.backstep&&!ready&&!interrupted&&dodgeWait<=DODGE_BUFFER&&p.stamina>=(back?12:24)){
    p.rollBuffer={dx,dz,back,until:s.t+DODGE_BUFFER};
  }else if(!roll&&p.rollBuffer&&ready){
    const queued=p.rollBuffer;p.rollBuffer=null;
    if(p.stamina>=(queued.back?12:24)){({dx,dz,back}=queued);roll=true;}
  }
  const dodgeCost=back?12:24;
  if(roll&&ready&&p.stamina>=dodgeCost){
    if(!dx&&!dz){const dir=back?-1:1;dx=dir*Math.sin(p.face);dz=dir*Math.cos(p.face);}
    p.roll=0;p.rollKind=back?'backstep':'dodge';p.rollAngle=0;p.rollGround=0;p.rollCD=back?.37:.57;p.stamina-=dodgeCost;
    p.rollDirX=dx;p.rollDirZ=dz;p.attack=-1;p.attackBufferUntil=-1;if(!back)p.face=angle(dx,dz);p.block=false;
    if(back)emit(s,'backstep');else{s.rolls++;emit(s,'roll');}
  }
  if(p.roll>=0){
    const stepping=p.rollKind==='backstep';
    p.roll+=dt/(stepping?.27:.43);
    const speed=stepping?7.8-5.6*clamp(p.roll,0,1):12.4-3.8*clamp(p.roll,0,1);
    const d=movePlayer(s,p.rollDirX*speed*dt,p.rollDirZ*speed*dt);
    const shapeRadius=.50+.055*Math.cos(p.rollAngle*2+.3)+.023*Math.sin(p.rollAngle*3);
    p.rollAngle+=d/shapeRadius;p.rollGround+=d;p.vx=p.rollDirX*d/dt;p.vz=p.rollDirZ*d/dt;p.distance+=d;
    if(p.roll>=1)p.roll=-1;
  } else {
    if(airborne&&input.attack&&!p.airAttackUsed&&p.attack<0&&p.hit<=0&&p.stamina>=18&&p.airTime>=.035){
      if(lock)p.face=angle(lock.x-p.x,lock.z-p.z);
      p.attack=0;p.attackKind='air';p.airAttackUsed=true;p.airAttackHeld=true;
      p.lastAttackStart=s.t;p.stamina-=18;s.attacks++;s.airAttacks++;s.attackLanded=false;emit(s,'swing',{air:true});
    }
    const buffered=p.attackBufferUntil>=s.t&&!breaksCombo;
    if(!airborne&&(input.attack||input.attackHeld&&!p.airAttackHeld||buffered)&&p.attack<0&&!p.block&&p.stamina>=12){
      p.attackBufferUntil=-1;
      const target=lock||b;
      const heading=angle(dx,dz),targetHeading=angle(target.x-p.x,target.z-p.z);
      // Use executed sprint displacement, not just the held key or requested
      // velocity, so a stopped or abruptly turning knight cannot lunge.
      const running=input.attack&&input.sprint&&sprintTravel>5.55&&p.hit<=0
        &&dx*p.sprintAxisX+dz*p.sprintAxisZ>.86&&(!lock||Math.abs(angleDiff(heading,targetHeading))<.55);
      if(running){
        p.runX=p.sprintAxisX;p.runZ=p.sprintAxisZ;
        p.face=lock?targetHeading:angle(p.runX,p.runZ);p.runSpeed=Math.min(7.55,sprintTravel);
        s.runAttacks++;
      }else if(s.mode==='fight'&&Math.hypot(b.x-p.x,b.z-p.z)<3.7)p.face=targetHeading;
      p.combo=s.t<p.comboEnd?(p.combo+1)%3:0;p.comboEnd=s.t+1.02;
      p.attack=0;p.attackKind=running?'run':'ground';p.lastAttackStart=s.t;p.stamina-=12;s.attacks++;s.attackLanded=false;emit(s,'swing',{combo:p.combo});
    }
    p.sprinting=Boolean(!airborne&&input.sprint&&(dx||dz)&&p.attack<0&&!p.block&&!p.sprintExhausted&&p.stamina>1.0);
    const speed=airborne?p.airSpeed:p.attack>=0?1.3:p.block?1.57:p.sprinting?7.55:5.55;
    if(p.sprinting&&(s.mode==='fight'||s.mode==='dungeon')){p.stamina=Math.max(0,p.stamina-dt*15);if(p.stamina<=1)p.sprintExhausted=true;}
    let fx=dx*speed,fz=dz*speed;
    if(p.attackKind==='run'&&p.attack>=0){
      const t=clamp((p.attack-.04)/.58,0,1),carry=1-t*t*(3-2*t);
      fx=p.runX*p.runSpeed*carry+fx*(1-carry);fz=p.runZ*p.runSpeed*carry+fz*(1-carry);
    }else if(p.attackKind!=='air'&&p.attack>=.27&&p.attack<.46){fx+=Math.sin(p.face)*2.4;fz+=Math.cos(p.face)*2.4;}
    // Readable east-to-west crosswind on the exposed pass. Bracing
    // resists most of it; a roll keeps its existing solved motion.
    if(s.mode==='explore'&&s.gateOpen)fx-=saddleWind(s.t,p.x,p.z)*(p.block?.18:airborne?.82:1.24);
    const steer=Math.min(1,dt*(airborne?6.0:13));
    p.vx+=(fx-p.vx)*steer;p.vz+=(fz-p.vz)*steer;
    const fromX=p.x,fromZ=p.z,traveled=movePlayer(s,p.vx*dt,p.vz*dt);
    p.distance+=traveled;
    p.walkTravel=traveled/dt;
    if(p.sprinting&&traveled>.0001){
      p.sprintTravel=traveled/dt;p.sprintAxisX=(p.x-fromX)/traveled;p.sprintAxisZ=(p.z-fromZ)/traveled;
    }
    if(airborne){
      // World height stays ballistic while the floor changes underneath.
      const floor=actorHeight(s,p.x,p.z), next=p.airY+(p.airV-9.4*dt)*dt;
      p.airV-=18.8*dt;p.airTime+=dt;
      if(next<=floor){
        p.airY=floor;p.airV=0;p.airTime=-1;p.landTime=0;emit(s,'land');
      }else p.airY=next;
    }
    if(p.attack>=0){
      const airCut=p.attackKind==='air';
      p.attack+=dt/attackDuration(p);
      if(airCut?p.attack>.35&&p.attack<.50:p.attack>.30&&p.attack<.52){
        if(s.mode==='fight')attackBoss(s,airCut);
        else if(s.mode==='dungeon')hitCrypt(s,airCut);
        else if(!s.attackLanded){
          hitRidgeSentinel(s,terrainHeight,airCut);
          if(!s.attackLanded)hitRidgeSentinel(s,terrainHeight,airCut,s.slateWard);
          if(!s.attackLanded)strikeTarnSignal(s,airCut);
        }
      }
      if(p.attack>=1)p.attack=-1;
    }
  }
  if(input.interact&&!useCrypt(s))useWaystationCache(s);
  if(s.mode==='explore'&&s.gateOpen&&!s.kilnEmberUsed){
    const e=KILN_EMBER,near=Math.hypot(p.x-e.x,p.z-e.z)<=e.radius;
    if(near&&p.hp<100&&p.airTime<0&&p.roll<0&&p.attack<0){
      s.kilnEmberTime+=dt;
      if(s.kilnEmberTime>=.28){
        const heal=Math.min(e.heal,100-p.hp);p.hp+=heal;s.kilnEmberUsed=true;
        emit(s,'ember-rest',{heal,x:e.x,z:e.z});
      }
    }else s.kilnEmberTime=0;
  }
  if(!p.block&&(!p.sprinting||(s.mode!=='fight'&&s.mode!=='dungeon'))&&p.roll<0&&p.attack<0&&s.t-p.lastAttackStart>.43)p.stamina=Math.min(p.maxStamina,p.stamina+27*dt);
  if(s.mode==='approach'&&p.z>=18){s.mode='fight';s.fightAt=s.t;emit(s,'arena');}
  stepRidgeSentinel(s,terrainHeight,dt);
  stepRidgeSentinel(s,terrainHeight,dt,s.slateWard);
  if(s.mode==='dungeon')stepCrypt(s,dt);
  if(s.mode==='fight')bossStep(s,dt);
  else if(b.phase==='dead'){b.age+=dt;b.hit=Math.max(0,b.hit-dt*4.1);}
  if(s.mode==='death'){p.airTime=-1;p.airV=0;p.landTime=-1;p.rollBuffer=null;p.attackBufferUntil=-1;}
  if(s.mode==='won'&&p.z>=DISTRICT_BOUNDS.minZ){s.mode='explore';emit(s,'entered-district');}
}
export function bossPose(b){
  const pattern=PATTERNS[b.pattern],dur=b.phase==='windup'?pattern.wind:b.phase==='strike'?pattern.strike:b.phase==='recover'?pattern.recover:b.phase==='stagger'?1.07:b.phase==='dead'?1.35:1;
  return {phase:b.phase,progress:clamp(b.age/dur,0,1),pattern};
}
