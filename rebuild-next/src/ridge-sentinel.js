import {guardBlockCost} from './guard-cost.js';
export const RIDGE_SENTINEL=Object.freeze({x:35.75,z:124.25,wake:1.30,reset:6.4});
const angle=(x,z)=>Math.atan2(x,z);
const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const GESTURE={windup:.82,strike:.23,recover:.92,stagger:1.08,dead:1.12};
export const sentinelProgress=e=>Math.min(1,e.age/(GESTURE[e.phase]??1));
export function createRidgeSentinel(){
  return {...RIDGE_SENTINEL,hp:46,claimed:false,phase:'dormant',age:0,face:Math.PI,hit:0};
}
const change=(e,phase)=>{e.phase=phase;e.age=0;};
export function combatTarget(s){
  const e=s.ridgeSentinel,p=s.player;
  if(s.mode==='fight'&&s.boss.hp>0&&Math.hypot(p.x-s.boss.x,p.z-s.boss.z)<=18)return s.boss;
  if(s.mode==='explore'&&s.gateOpen&&e.hp>0&&e.phase!=='dormant'&&Math.hypot(p.x-e.x,p.z-e.z)<=e.reset)return e;
  return null;
}
export function hitRidgeSentinel(s,h,air){
  const e=s.ridgeSentinel,p=s.player;
  if(s.mode!=='explore'||!s.gateOpen||!e.hp)return;
  const x=e.x-p.x,z=e.z-p.z;
  if(Math.hypot(x,z)>(air?2.24:2.55)||Math.abs(turn(angle(x,z),p.face))>1.19)return;
  const y=h(e.x,e.z), edge=air?p.airY:h(p.x,p.z);
  if((air&&p.airTime<0)||edge+.39>y+1.38||edge+1.16<y+.34)return;
  s.attackLanded=true;
  if(e.phase==='dormant'){e.face=angle(-x,-z);change(e,'windup');}
  const damage=(air?32:23)+(e.phase==='stagger'?10:0)+(s.crypt?.claimed&&p.combo===2?8:0);
  e.hp=Math.max(0,e.hp-damage);e.hit=.16;
  s.events.push({id:'hero-hit',encounter:'ridge-sentinel',x:e.x,z:e.z,damage});
  if(!e.hp){
    change(e,'dead');
    s.events.push({id:'sentinel-cleared',x:e.x,z:e.z});
  }
}
export function stepRidgeSentinel(s,h,dt){
  if(s.mode!=='explore'||!s.gateOpen)return;
  const e=s.ridgeSentinel,p=s.player;
  e.age+=dt;e.hit=Math.max(0,e.hit-dt);
  if(!e.hp){
    if(!e.claimed&&e.age>=GESTURE.dead&&p.airTime<0&&p.roll<0&&Math.hypot(p.x-e.x,p.z-e.z)<.83){
      e.claimed=true;p.maxStamina+=8;p.stamina=Math.min(p.maxStamina,p.stamina+8);
      s.events.push({id:'sentinel-relic',x:e.x,z:e.z});
    }
    return;
  }
  const x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z),face=angle(x,z);
  if(d>e.reset){
    if(e.phase!=='dormant'||e.hp<46){e.hp=46;change(e,'dormant');}
    return;
  }
  if(e.phase==='dormant'){
    if(d<=e.wake){e.face=face;change(e,'windup');s.events.push({id:'sentinel-wake'});}
  }else if(e.phase==='windup'){
    if(e.age<.39)e.face+=turn(face,e.face)*Math.min(1,dt*10);
    if(e.age>=GESTURE.windup){
      change(e,'strike');s.events.push({id:'boss-swing',encounter:'ridge-sentinel'});
      const y=p.airTime>=0?p.airY:h(p.x,p.z),floor=h(e.x,e.z);
      if(d>2.85||Math.abs(turn(face,e.face))>1.04||y>floor+1.63||y<floor-.84)return;
      if(p.rollKind!=='backstep'&&p.roll>=.055&&p.roll<.73){s.events.push({id:'evade'});return;}
      if(p.block&&Math.abs(turn(face+Math.PI,p.face))<1.45){
        if(p.guardAge<=.19&&p.stamina>=12){p.stamina-=12;s.parries++;change(e,'stagger');s.events.push({id:'parry'});return;}
        const cost=guardBlockCost(s);
        if(p.stamina>=cost){p.stamina-=cost;s.blockedHits++;s.events.push({id:'block'});return;}
        p.stamina=0;
      }
      p.hp=Math.max(0,p.hp-18);p.hit=1;s.damageTaken+=18;s.events.push({id:'hurt',x:p.x,z:p.z});
      if(!p.hp){s.mode='death';s.events.push({id:'defeat'});}
    }
  }else if(e.age>=GESTURE[e.phase]){
    const next=e.phase==='strike'?'recover':d<=2.85?'windup':'dormant';
    if(next==='windup')e.face=face;
    change(e,next);
  }
}
// Gameplay resolves the hit at strike entry. The last part of the windup
// covers the downswing, so the club is already in front of the body then.
const CONTACT_SWING=.245, DOWNSWING_START=.80;
export function ridgeSentinelSwing(e){
  const t=sentinelProgress(e);
  if(e.phase==='windup'&&t<DOWNSWING_START){
    const raise=t/DOWNSWING_START;
    return {pitch:-.16*raise,armPitch:-1.48*raise,armYaw:.53*raise};
  }
  if(e.phase==='windup'||e.phase==='strike'){
    const f=e.phase==='windup'?(t-DOWNSWING_START)/(1-DOWNSWING_START):t;
    const u=e.phase==='windup'?CONTACT_SWING*f:CONTACT_SWING+(1-CONTACT_SWING)*f;
    const raise=1-Math.min(1,u*3),arc=Math.sin(Math.PI*u);
    return {pitch:.18*arc-.16*Math.max(0,1-u/CONTACT_SWING),
      armPitch:-1.48*raise+.65*arc,armYaw:.53*raise};
  }
  return {pitch:0,armPitch:0,armYaw:0};
}
export function createRidgeSentinelMesh(T){
  const root=new T.Group(),body=new T.Group(),arm=new T.Group();
  root.add(body);body.add(arm);arm.position.set(.46,.61,.02);
  const stone=new T.MeshStandardMaterial({color:0x3a403d,roughness:.91,flatShading:true});
  const iron=new T.MeshStandardMaterial({color:0x4c4438,metalness:.65,roughness:.47,flatShading:true});
  const eye=new T.MeshStandardMaterial({color:0xe44e13,emissive:0xd94309,emissiveIntensity:.6});
  const rock=new T.IcosahedronGeometry(1,0),ring=new T.TorusGeometry(.269,.034,6,14);
  const part=(parent,g,m,x,y,z,sx=1,sy=1,sz=1)=>{
    const mesh=new T.Mesh(g,m);
    mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  for(const [x,z,a] of [[-.42,.34,.32],[.44,.31,-.5],[.04,-.43,1]]){
    const leg=part(root,rock,stone,x,.18,z,.29,.37,.55);leg.rotation.y=a;
  }
  part(body,rock,stone,0,.59,-.04,.65,.58,.47).rotation.y=.3;
  part(body,rock,iron,-.46,.67,-.10,.29,.36,.41).rotation.z=.6;
  part(body,rock,stone,0,1.04,.13,.36,.32,.38).rotation.z=-.23;
  part(body,ring,iron,0,1.04,.39);
  part(body,rock,eye,0,1.045,.42,.11,.07,.075);
  part(arm,rock,iron,.04,.14,.25,.22,.32,.46);
  part(arm,rock,iron,.05,.31,.73,.15,.23,.53).rotation.x=-.27;
  part(arm,rock,stone,.05,.31,.99,.28,.31,.32);
  const crystal=new T.MeshStandardMaterial({color:0xeca64c,emissive:0xa74919,emissiveIntensity:1.45,metalness:.2,roughness:.33,flatShading:true});
  const relic=part(root,new T.OctahedronGeometry(.20,0),crystal,0,.50,0,.80,1.5,.80);
  return {root,update(e,y){
    root.position.set(e.x,y,e.z);root.rotation.y=e.face;
    const t=sentinelProgress(e),down=e.phase==='dead'?t:0;
    const swing=ridgeSentinelSwing(e);
    body.position.y=-.32*down;
    body.rotation.z=e.hit/.16*.075-down*1.28;
    body.rotation.x=swing.pitch;
    arm.rotation.x=swing.armPitch;
    arm.rotation.y=swing.armYaw;
    relic.visible=e.phase==='dead'&&t===1&&!e.claimed;
    relic.position.y=.57+.041*Math.sin(e.age*3.2);
    relic.rotation.y=e.age*.75;
    eye.emissiveIntensity=e.phase==='dead'?0:e.phase==='windup'?.9+3.6*t:e.phase==='dormant'?.13:.66;
  }};
}
