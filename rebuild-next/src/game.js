import {installStaticOrchardShadow} from './static-orchard-shadow.js';
import {finiteLightShader} from './finite-light-shader.js';
import {installSunShadowReuse} from './sun-shadow-reuse.js';
import {saddleWind} from './saddle-wind.js';
import {windLeeWeight,windSaddleGust} from './environment/wind-gusts.js';
import {createCryptEntry,createCryptScene} from './environment/crypt-scene.js';
import {cryptGateOpen,cryptHeight,cryptTarget} from './crypt.js';
import {placeCryptEye,createCryptKnightReveal} from './crypt-camera.js';
import {createRidgeSentinelMesh,combatTarget} from './ridge-sentinel.js';
import {createKilnEmber} from './environment/kiln-ember.js';
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createWorld,terrainHeight } from './world.js';
import { createHero,heroTravelWeight } from './hero.js';
import { createTerrainContactShadow } from './terrain-contact-shadow.js';
import { createExploreCamera,fightLockRise } from './explore-camera.js';
import { createWaystationCameraClear } from './waystation-camera.js';
import {createLodgeCameraGuard} from './lodge-camera.js';
import {WEST_TERRACE_SOLIDS} from './environment/west-terrace.js';
import {SLATE_QUARRY_SOLIDS} from './environment/slate-quarry.js';
import {FORD_GAUGE_SOLIDS} from './environment/ford-gauge.js';
import {FORK_PORTAGE_SOLIDS} from './environment/fork-portage.js';
import {WATCH_POST_WALLS} from './environment/watch-post-ruin.js';
import {bindPlayPointer} from './play-pointer.js';
import {createDodgeKey} from './dodge-key.js';
import {DISTRICT_HOUSES} from './environment/north-district.js';
import { createTarnContacts,shallowTarn } from './tarn-contact.js';
import { createGuardian,createKeeperGroundArc } from './guardian.js';
import { createGame,restartGame,tick,bossPose,STEP } from './combat.js';
import { makeSound } from './audio.js';
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
// Install once before Three compiles any material, for every camera pass.
T.ShaderChunk.lights_fragment_begin=finiteLightShader(T.ShaderChunk.lights_fragment_begin);
const heroAudio=makeSound();
let renderer;
try{
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
}catch(error){
  $('title').textContent='WebGL недоступен';$('play').hidden=true;throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.00;renderer.outputColorSpace=T.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x46657b);scene.fog=new T.FogExp2(0x52778e,.025);
const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.12,145);
const dusk=new T.HemisphereLight(0xb4d2f1,0x665d57,1.10);
const sun=new T.DirectionalLight(0xc5dcf1,2.48);
sun.position.set(-13.5,10.5,43);sun.target.position.set(0,0,18);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-22,near:1.5,far:75});
const shadowSize=()=>innerWidth<900?1024:2048;
sun.shadow.mapSize.setScalar(shadowSize());sun.shadow.radius=2.7;sun.shadow.normalBias=.023;sun.shadow.bias=-.00024;
const fill=new T.DirectionalLight(0xadc3cf,.56);fill.position.set(14,7,-15);
const portrait=new T.PointLight(0xa9cbed,12,6.4,2);portrait.position.set(-2.6,3.54,4.90);
scene.add(dusk,sun,sun.target,fill,portrait);
const sunDir=sun.position.clone().sub(sun.target.position).normalize();
const skyData=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun:{value:sunDir},lateSky:{value:false}},vertexShader:`
uniform bool lateSky;
varying vec3 vDir;
void main(){
 vDir=normalize(position);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
 if(lateSky)gl_Position.z=gl_Position.w;
}
`,fragmentShader:`
uniform vec3 sun; varying vec3 vDir;
float h(vec2 v){return fract(sin(dot(v,vec2(21.17,89.63)))*43758.55);}
float n(vec2 x){vec2 i=floor(x),u=fract(x);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
void main(){
 vec3 d=normalize(vDir);float y=max(d.y,0.);
 vec3 c=mix(vec3(.205,.313,.405),vec3(.061,.139,.249),pow(y,.50));
 float glow=max(0.,dot(d,sun));
 c+=vec3(.54,.25,.12)*pow(glow,9.)*.43+vec3(1.65,1.01,.51)*smoothstep(.99914,.99950,glow);
 vec2 p=d.xz/(.30+max(d.y,0.));float cloud=n(p*3.3)*.62+n(p*9.3)*.29+n(p*28.)*.09;
 float coverage=smoothstep(.50,.73,cloud)*smoothstep(.03,.15,y);
 c=mix(c,mix(vec3(.124,.225,.305),vec3(.55,.37,.265),pow(glow,6.)),coverage*.50);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`});
const sky=new T.Mesh(new T.SphereGeometry(115,32,20),skyData);sky.frustumCulled=false;sky.renderOrder=-99;scene.add(sky);
const world=createWorld({THREE:T,scene,renderer});
const crypt=createCryptScene(T,scene);
const cryptPortal=createCryptEntry(T,world.district.group,terrainHeight);
const groundAt=(x,z)=>state.crypt.inside?cryptHeight(x,z):terrainHeight(x,z);
const targetAt=()=>cryptTarget(state)||combatTarget(state);
const kilnEmber=createKilnEmber(T,world.district.group,terrainHeight);
const hero=createHero(T),guardian=createGuardian(T);
for(const actor of [hero.root,guardian.root])actor.traverse(object=>{
  const materials=Array.isArray(object.material)?object.material:[object.material];
  for(const material of materials)if(material?.isMeshStandardMaterial)material.userData.arbuzWetActor=true;
});
const cryptKnightReveal=createCryptKnightReveal(hero.root);
const ridgeSentinel=createRidgeSentinelMesh(T),slateWard=createRidgeSentinelMesh(T,true);
scene.add(hero.root,guardian.root,ridgeSentinel.root,slateWard.root);

function contactShadow(width,deep,alpha){
  const c=document.createElement('canvas');c.width=c.height=64;
  const q=c.getContext('2d'),g=q.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#0a1218d0');g.addColorStop(1,'#0a121800');
  q.fillStyle=g;q.fillRect(0,0,64,64);
  const m=new T.Mesh(new T.PlaneGeometry(width,deep),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  m.rotation.x=-Math.PI*.5;scene.add(m);m.renderOrder=3;return m;
}
const heroShadow=contactShadow(2.0,1.66,.75),bossShadow=contactShadow(4.6,3.9,.90);
const districtContact=createTerrainContactShadow(T,world.district.contactReceivers);
const grainMat=new T.MeshStandardMaterial({color:0x2b3d35,roughness:.67,metalness:.46});
const edgeMat=new T.MeshStandardMaterial({color:0x927359,roughness:.64,metalness:.52});
const amberMat=new T.MeshStandardMaterial({color:0x9a6243,emissive:0xe48449,emissiveIntensity:.8,roughness:.47});
function object(group,geo,mat,x,y,z){const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);return mesh;}
const end=new T.Group();end.position.z=35;scene.add(end);
const gateOne=new T.Group(),gateTwo=new T.Group();end.add(gateOne,gateTwo);
// These opaque parts are rigid relative to their own animated parent.
// Keep each material and its receive/cast flags, but submit it once for this barrier.
function joinRearSeal(leaf){
  const materials=new Map();
  for(const mesh of leaf.children){
    let parts=materials.get(mesh.material);
    if(!parts)materials.set(mesh.material,parts=[]);
    parts.push(mesh);
  }
  for(const [material,parts] of materials){
    if(parts.length<2)continue;
    const indexed=parts.every(mesh=>mesh.geometry.index);
    const pieces=parts.map(mesh=>{
      mesh.updateMatrix();
      const g=!indexed&&mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      return g.applyMatrix4(mesh.matrix);
    });
    const geometry=mergeGeometries(pieces,false);
    for(const p of pieces)p.dispose();
    if(!geometry)continue;
    for(const part of parts){leaf.remove(part);part.geometry.dispose();}
    const batch=new T.Mesh(geometry,material);
    batch.name='Arena: rigid rear seal';batch.castShadow=batch.receiveShadow=true;leaf.add(batch);
  }
}
for(const [side,g] of [[-1,gateOne],[1,gateTwo]]){
  for(let i=0;i<5;i++){
    const panel=object(g,new T.BoxGeometry(.39,3.15,.17),grainMat,side*(.21+i*.41),1.56,0);
    panel.rotation.z=side*(i-2)*.028;
    for(const y of [.24,1.37,2.62])object(g,new T.IcosahedronGeometry(.061,1),edgeMat,panel.position.x,y,-.135);
  }
  for(const y of [.34,1.85,2.82])object(g,new T.BoxGeometry(2.04,.13,.23),edgeMat,side*1.04,y,0);
  const motif=object(g,new T.TorusGeometry(.44,.048,8,28,Math.PI),amberMat,side*.30,1.75,-.14);motif.rotation.z=side*Math.PI/2;
}
const southSeal=new T.Group();southSeal.position.z=17.80;southSeal.visible=false;scene.add(southSeal);
for(let j=0;j<9;j++){
  const x=(j-4)*.49,h=1.78+.28*Math.cos(j*.91);
  const thorn=object(southSeal,new T.ConeGeometry(.085,h,5),grainMat,x,h*.48,0);
  thorn.rotation.z=.12*Math.sin(j*2.1);
  if(j%2===0)object(southSeal,new T.IcosahedronGeometry(.060,1),amberMat,x,h*.69,-.10);
}
object(southSeal,new T.BoxGeometry(4.32,.098,.133),edgeMat,0,.48,0);
object(southSeal,new T.BoxGeometry(4.30,.08,.137),grainMat,0,1.34,0);
joinRearSeal(southSeal);
const exitLight=new T.PointLight(0xffbc7e,0,10,2);exitLight.position.set(0,2.5,36.6);scene.add(exitLight);

const puddleGeo=(()=>{
  const positions=[],idx=[];
  const lumps=[[3.3,23.1,1.7,1.43,.23],[-4.8,21.4,1.34,2.0,-.13],[-3.3,29.1,1.04,1.45,.43],[5.1,28.7,1.59,2,.53]];
  for(const [x,z,sx,sz,r] of lumps){
    const at=positions.length/3;positions.push(x,-z,0);
    for(let j=0;j<40;j++){const a=j/40*Math.PI*2,v=1+.13*Math.sin(3*a+r)+.07*Math.cos(7*a);positions.push(x+Math.cos(a)*sx*v,-z+Math.sin(a)*sz*v,0);}
    for(let j=0;j<40;j++)idx.push(at,at+1+j,at+1+(j+1)%40);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(idx);return g;
})();
const puddles=new Reflector(puddleGeo,{textureWidth:570,textureHeight:380,multisample:0,clipBias:.001,shader:{
  uniforms:{color:{value:null},textureMatrix:{value:null},tDiffuse:{value:null},elapsed:{value:0}},
  vertexShader:`
  uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;
  void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
  uniform sampler2D tDiffuse;uniform float elapsed;varying vec4 q;varying vec3 w;
  void main(){
    vec2 r=vec2(sin(w.x*12.+w.z*8.+elapsed*1.4),cos(w.x*9.-w.z*14.-elapsed*1.06));
    vec3 normal=normalize(vec3(r.x*.085,1.,r.y*.068));
    float f=.24+.63*pow(1.-clamp(dot(normalize(cameraPosition-w),normal),0.,1.),2.7);
    vec3 mirror=texture2D(tDiffuse,clamp(q.xy/q.w+r*.003,vec2(.003),vec2(.997))).rgb;
    gl_FragColor=vec4(mix(vec3(.025,.041,.036),mirror,f),.83);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
}});
puddles.getRenderTarget().texture.type=T.UnsignedByteType;
renderer.arbuzWetTarget=puddles.getRenderTarget();
puddles.material.transparent=true;puddles.material.depthWrite=false;
puddles.position.y=.050;puddles.rotation.x=-Math.PI*.5;scene.add(puddles);
const exploreCamera=createExploreCamera(T,[world.group,world.district.group],southSeal,cryptPortal);
world.water.configureReflection(puddles,scene,camera);
const beforeSkyPass=scene.onBeforeRender;
scene.onBeforeRender=function(r,s,c,target){
  beforeSkyPass.call(this,r,s,c,target);
  // Opaque depth rejects sky fragments; the transparent queue still draws
  // afterward. An oblique mirror camera keeps the original clip-space dome.
  const mainView=c===camera&&target===null&&!r.xr.isPresenting;
  sky.renderOrder=mainView?1000:-99;
  if(skyData.uniforms.lateSky.value!==mainView){
    skyData.uniforms.lateSky.value=mainView;
    skyData.uniformsNeedUpdate=true;
  }
};
const gl=renderer.getContext();
const review=location.hash==='#review';

function makeParticles(){
  const NUMBER=220,geo=new T.BufferGeometry(),data=new Float32Array(NUMBER*3),color=new Float32Array(NUMBER*3),points=[];
  data.fill(-900);
  geo.setAttribute('position',new T.BufferAttribute(data,3));geo.setAttribute('color',new T.BufferAttribute(color,3));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const c=canvas.getContext('2d'),g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#ffffffba');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,32,32);
  const mesh=new T.Points(geo,new T.PointsMaterial({map:new T.CanvasTexture(canvas),size:.098,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));mesh.frustumCulled=false;scene.add(mesh);
  function burst(x,y,z,c,count=18,speed=3,driftX=0){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,r=Math.random()*speed;points.push({x,y,z,vx:Math.cos(a)*r+driftX,vy:Math.random()*speed*1.4,vz:Math.sin(a)*r,l:.25+Math.random()*.44,c});}
    if(points.length>NUMBER)points.splice(0,points.length-NUMBER);
  }
  function update(dt){
    for(let i=points.length-1;i>=0;i--){const p=points[i];p.l-=dt;if(p.l<=0){points.splice(i,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=dt*5.6;}
    for(let i=0;i<NUMBER;i++){const p=points[i],k=i*3;if(!p){data[k+1]=-950;continue;}
      data[k]=p.x;data[k+1]=p.y;data[k+2]=p.z;const a=Math.min(1,p.l*4);color[k]=p.c[0]*a;color[k+1]=p.c[1]*a;color[k+2]=p.c[2]*a;}
    geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;
  }
  return {burst,update};
}
const particles=makeParticles();
const tarnContacts=createTarnContacts(T,scene,terrainHeight);
const bladeArc=new T.Mesh(new T.RingGeometry(1.04,1.74,42,1,-Math.PI*.76,Math.PI*.8),new T.MeshBasicMaterial({color:0xffdb9b,transparent:true,depthWrite:false,opacity:.28,side:T.DoubleSide,blending:T.AdditiveBlending}));
const slash=new T.Group();bladeArc.rotation.set(-Math.PI*.43,.1,.5);slash.add(bladeArc);scene.add(slash);
const danger=new T.Group(),rim=new T.MeshBasicMaterial({color:0xdf8d47,transparent:true,opacity:.45,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
const dangerMesh=new T.Mesh(createKeeperGroundArc(T,{reach:2.82,arc:.96},36,.15),rim);dangerMesh.rotation.x=-Math.PI*.5;danger.add(dangerMesh);scene.add(danger);
let telegraphId='';
function setTelegraph(pattern){
  if(pattern.id===telegraphId)return;
  telegraphId=pattern.id;dangerMesh.geometry.dispose();
  dangerMesh.geometry=createKeeperGroundArc(T,pattern);
}

let hurtSourceX=0,hurtSourceZ=0;
let state=createGame(),frame=0,held=new Set(),pressed=new Set(),cameraYaw=0,camInputYaw=0,camInputPitch=0,last=performance.now(),carry=0,time=0,ratio=1,flash=0,gateAnim=0,bump=0,nextFoot=0,evades=0;
const dodgeKey=createDodgeKey();
function clearActionInput(){dodgeKey.clear();state.player.rollBuffer=null;state.player.attackBufferUntil=-1;}
let targetLock=false;
const pointerHeld=new Set(),pointerPressed=new Set();
const down=code=>held.has(code)||pointerHeld.has(code);
const edge=code=>pressed.has(code)||pointerPressed.has(code);
const commands=['Space','KeyF','KeyQ','KeyE','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','KeyJ','KeyK','KeyR'];
function press(code){if(!down(code))pressed.add(code);held.add(code);}
function release(code){held.delete(code);}
addEventListener('keydown',e=>{
  if(e.key==='Escape')clearActionInput();
  if(!commands.includes(e.code))return;
  e.preventDefault();
  if(e.code==='Space'){if(!e.repeat)dodgeKey.down(performance.now());return;}
  press(e.code);
  if(e.code==='KeyR'&&state.mode==='death')start();
});
addEventListener('keyup',e=>{if(e.code==='Space')dodgeKey.up(performance.now());else release(e.code);});
const pointer=bindPlayPointer(document,renderer.domElement,{
  active:()=>!['title','death','ending'].includes(state.mode),
  look(dx,dy){if(targetLock)return;camInputYaw-=dx*.006;camInputPitch=clamp(camInputPitch-dy*.005,-.90,.57);},
  press(code){if(!down(code))pointerPressed.add(code);pointerHeld.add(code);},
  release:code=>pointerHeld.delete(code),tap:code=>pointerPressed.add(code),
  clearPresses:()=>pointerPressed.clear()
});
addEventListener('blur',()=>{held.clear();pressed.clear();clearActionInput();pointer.clear();});
for(const el of document.querySelectorAll('[data-key]')){
  const code=el.dataset.key;
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);press(code);});
  for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,()=>release(code));
}
function start(event){
  heroAudio.ready();tarnContacts.reset();state=restartGame(state);hurtSourceX=hurtSourceZ=0;held.clear();pressed.clear();dodgeKey.clear();targetLock=false;
  cameraYaw=camInputYaw=state.player.face;camInputPitch=0;gateAnim=state.gateOpen?1:0;flash=0;bump=0;nextFoot=0;evades=0;
  if(state.mode==='explore'){
    const p=state.player,y=terrainHeight(p.x,p.z),a=p.face;
    camAt.set(p.x-Math.sin(a)*5.75-Math.cos(a)*.69,y+3.04,p.z-Math.cos(a)*5.75+Math.sin(a)*.69);
    camAim.set(p.x+Math.sin(a)*2.2,y+1.03,p.z+Math.cos(a)*2.2);
  }
  $('veil').hidden=true;$('veil').classList.remove('center');$('hud').hidden=false;document.body.classList.add('play');
  pointer.start(Boolean(event)&&matchMedia('(pointer:fine)').matches);
}
$('play').addEventListener('click',start);
function outcome(title,label){
  pointer.leave();clearActionInput();targetLock=false;
  $('veil').hidden=false;$('veil').classList.add('center');$('title').classList.add('small');$('title').textContent=title;$('play').textContent=label;document.body.classList.remove('play');
}
function lockable(){
  return Boolean(targetAt());
}
function gameInput(){
  if(targetLock&&!lockable())targetLock=false;
  if(edge('KeyQ')){
    if(lockable()){
      targetLock=!targetLock;
      if(targetLock)camInputPitch=0;
    }else{camInputYaw=state.player.face;camInputPitch=0;}
  }
  const dodge=dodgeKey.read(performance.now());
  const w=+(held.has('KeyW')||held.has('ArrowUp'))-+(held.has('KeyS')||held.has('ArrowDown'));
  const a=+(held.has('KeyD')||held.has('ArrowRight'))-+(held.has('KeyA')||held.has('ArrowLeft'));
  const c=Math.cos(camInputYaw),s=Math.sin(camInputYaw);
  const i={dx:w*s-a*c,dz:w*c+a*s,attack:edge('KeyJ'),attackHeld:down('KeyJ'),roll:dodge.tap||pressed.has('ShiftLeft')||pressed.has('ShiftRight'),backstep:dodge.tap,interact:edge('KeyE'),jump:pressed.has('KeyF'),sprint:dodge.dash,lockTarget:targetLock,guard:down('KeyK')};
  pressed.clear();pointerPressed.clear();return i;
}
const guardClashes=[],guardClashPoint=new T.Vector3();
let guardCatchThisFrame=false;
let lastGuardClash=null;
function guardSparks(kind,x,y,z){
  if(kind==='parry')particles.burst(x,y,z,[1,.82,.46],37,5.2);
  else particles.burst(x,y,z,[.94,.56,.28],12,3.0);
}
function flushGuardClashes(){
  const root=hero.root.position;
  for(const hit of guardClashes){
    const intactMode=state.mode===hit.mode;
    const nearby=intactMode&&Math.hypot(root.x-hit.x,root.z-hit.z)<.55;
    const blade=nearby?hero.guardContact(guardClashPoint):null;
    const x=blade?.x??hit.x,y=blade?.y??hit.y,z=blade?.z??hit.z;
    guardSparks(hit.kind,x,y,z);
    if(review)lastGuardClash={kind:hit.kind,x,y,z,onBlade:Boolean(blade),frame:frame+1};
  }
  guardClashes.length=0;
}
function footstep(){
  const {x,z}=state.player;
  heroAudio.event(state.mode==='explore'&&shallowTarn(x,z,terrainHeight)?'wet-step':'step');
}
function effect(ev){
  const id=ev.id,p=state.player,b=state.boss;
  heroAudio.event(id);
  if(id==='crypt-enter'||id==='crypt-exit'){
    held.clear();pressed.clear();clearActionInput();targetLock=false;tarnContacts.reset();nextFoot=p.distance+.30;
    const yaw=p.face,y=groundAt(p.x,p.z),back=state.crypt.inside?3.25:5.75;
    cameraYaw=camInputYaw=yaw;camInputPitch=0;
    camAt.set(p.x-Math.sin(yaw)*back,y+(state.crypt.inside?2.57:3.04),p.z-Math.cos(yaw)*back);
    camAim.set(p.x+Math.sin(yaw)*1.32,y+1.05,p.z+Math.cos(yaw)*1.32);
  }
  if(id==='crypt-loot'||id==='crypt-clear')particles.burst(ev.x,groundAt(ev.x,ev.z)+.69,ev.z,[.64,.49,.95],27,2.17);
  if(id==='hero-hit'){
    const y=groundAt(ev.x,ev.z)+(ev.encounter?.75:1.28);
    if(ev.runeBonus)particles.burst(ev.x,y,ev.z,[.67,.45,1],26,2.8);
    else particles.burst(ev.x,y,ev.z,[1,.51,.20],15,3.0);
    bump=.10;
  }
  if(id==='slate-ward-cleared')particles.burst(ev.x,groundAt(ev.x,ev.z)+.75,ev.z,[.49,.48,.58],13,1.35);
  if(id==='sentinel-cleared')particles.burst(ev.x,terrainHeight(ev.x,ev.z)+.58,ev.z,[.82,.41,.18],24,2.2);
  if(id==='sentinel-relic')particles.burst(ev.x,terrainHeight(ev.x,ev.z)+.55,ev.z,[1,.68,.34],16,1.2);
  if(id==='tarn-signal')particles.burst(ev.x,terrainHeight(ev.x,ev.z)+1.36,ev.z,[1,.67,.35],18,1.36);
  if(id==='fork-breach')particles.burst(ev.x,terrainHeight(ev.x,ev.z)+.72,ev.z,[.57,.40,.23],34,3.2,1.18*(ev.direction??0));
  if(id==='cache-bracer')particles.burst(ev.x,terrainHeight(ev.x,ev.z)+.73,ev.z,[.93,.68,.32],16,1.28);
  if(id==='roll')particles.burst(p.x,groundAt(p.x,p.z)+.14,p.z,[.53,.67,.48],11,1.9);
  if(id==='ember-rest')particles.burst(ev.x,terrainHeight(ev.x,ev.z)+.20,ev.z,[1,.61,.28],14,1.25);
  if(id==='hurt'){
    // The other encounters currently keep their original neutral recoil.
    hurtSourceX=ev.sourceDirX??0;hurtSourceZ=ev.sourceDirZ??0;
    flash=.86;bump=.28;particles.burst(p.x,groundAt(p.x,p.z)+.83,p.z,[1,.14,.07],18,3.3);
  }
  if(id==='parry'||id==='block'){
    guardCatchThisFrame=true;
    if(id==='parry')bump=.14;
    const y=groundAt(p.x,p.z)+(id==='parry'?1.1:1);
    // Compose the stance first so a clean parry flashes on the drawn sword.
    // Ordinary blocks and the other encounters keep their existing feedback.
    if(id==='parry'&&(state.mode==='fight'||state.mode==='dungeon'))guardClashes.push({kind:id,mode:state.mode,x:p.x,y,z:p.z});
    else guardSparks(id,p.x,y,p.z);
  }
  if(id==='land'){nextFoot=state.player.distance+.66;footstep();}
  if(id==='evade')evades++;
  if(id==='victory'){bump=.38;particles.burst(b.x,terrainHeight(b.x,b.z)+1.1,b.z,[.99,.45,.17],72,6);$('enemy').hidden=true;}
  if(id==='defeat')outcome('Путь оборвался','Попробовать снова');
}
const lockDot=new T.Mesh(new T.SphereGeometry(.042,10,8),new T.MeshBasicMaterial({color:0xffeee0}));
lockDot.visible=false;scene.add(lockDot);
let camAt=new T.Vector3(-2.5,1.76,-2.9),camAim=new T.Vector3(.12,1.28,3.20);
const want=new T.Vector3(),look=new T.Vector3(),camFocus=new T.Vector3(),displayCam=new T.Vector3();
const stationCameraClear=createWaystationCameraClear(T,world.district.group.getObjectByName('Meridian basin: roofless waystation court'));
const lodgeGuard=createLodgeCameraGuard(DISTRICT_HOUSES,terrainHeight,[...WEST_TERRACE_SOLIDS,...SLATE_QUARRY_SOLIDS,...FORD_GAUGE_SOLIDS,...FORK_PORTAGE_SOLIDS,...WATCH_POST_WALLS]);
const lodgeEye=new T.Vector3(),lodgeLook=new T.Vector3(),cryptEye=new T.Vector3();
let cryptArm=null,cryptCoverage=1;
function updateView(dt){
  const p=state.player,b=state.boss, y=groundAt(p.x,p.z),by=terrainHeight(b.x,b.z),inside=state.crypt.inside;
  const rise=p.airTime>=0?Math.max(0,p.airY-y):0;
  const mode=state.mode, lock=targetLock&&targetAt(), tracking=Boolean(lock);
  lockDot.visible=tracking;
  if(lock){
    lockDot.position.set(lock.x,groundAt(lock.x,lock.z)+(lock===b?1.76:inside?1.62:1.16),lock.z);
    const turn=Math.atan2(lock.x-p.x,lock.z-p.z)-camInputYaw;
    camInputYaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*15));
  }
  if(mode==='title'){
    want.set(-2.5,1.76,-2.9+Math.sin(time*.25)*.21);look.set(.12,1.28,3.20);
    hero.root.rotation.y=-3.00+Math.sin(time*.31)*.075;
  }else{
    const fighting=mode==='fight',a=camInputYaw;
    const side=inside?.36:fighting?.93:.69,zBack=inside?3.46:fighting?6.10:5.75,eyeHeight=inside?2.57:fighting?3.40:3.04;
    const lift=fightLockRise(Math.hypot(b.x-p.x,b.z-p.z),tracking&&fighting);
    const pitch=camInputPitch,pc=Math.cos(pitch),ps=Math.sin(pitch),pivot=1.18,eyeUp=eyeHeight-pivot;
    const back=pitch===0?zBack:zBack*pc+eyeUp*ps;
    const up=pitch===0?eyeHeight:pivot+eyeUp*pc-zBack*ps;
    want.set(p.x-Math.sin(a)*back-Math.cos(a)*side,y+up+rise*.29+lift,p.z-Math.cos(a)*back+Math.sin(a)*side);
    const floor=groundAt(want.x,want.z)+(inside?.95:1.3);want.y=Math.max(want.y,floor);
    const ahead=pitch===0?2.2:2.2*pc-(1.03-pivot)*ps;
    const gaze=pitch===0?1.03:pivot+(1.03-pivot)*pc+2.2*ps;
    look.set(p.x+Math.sin(a)*ahead,y+gaze+rise*.32,p.z+Math.cos(a)*ahead);
    if(fighting&&(tracking||Math.abs(a)<.75)){
      const d=Math.hypot(b.x-p.x,b.z-p.z);
      if(d<6){const bias=tracking?.33:.34*(1-clamp((d-2)*.14,0,1));look.x+=(b.x-look.x)*bias;look.y+=(by+1.01-look.y)*bias;look.z+=(b.z-look.z)*bias;}
    }
    if(lock&&lock!==b){
      look.x+=(lock.x-look.x)*.26;look.z+=(lock.z-look.z)*.26;
      look.y+=(groundAt(lock.x,lock.z)+(inside?1.09:.82)-look.y)*.26;
    }
    hero.root.rotation.y=p.face;
  }
  if(bump>0){want.x+=Math.sin(time*84)*bump*.22;want.y+=Math.sin(time*67)*bump*.15;}
  camAt.lerp(want,1-Math.exp(-dt*(mode==='title'?2.7:8.7)));camAim.lerp(look,1-Math.exp(-dt*11));
  camFocus.set(p.x,y+1.35+rise*.32,p.z);
  let eye=camAt,aim=camAim,viewFov=48;
  if(mode==='explore'){
    const room=lodgeGuard.place(camFocus,camAt,dt,lodgeEye);
    if(room<1){
      eye=lodgeEye;
      // Keep the knight framed rather than looking over its head as the
      // chase arm folds behind a wall.
      aim=lodgeLook.copy(camAim).lerp(camFocus,(1-room)*.86);
      aim.y-=.30*(1-room);
      // Recover some vertical framing, without exaggerating turns at a
      // wall or changing the field of view on an open stretch.
      viewFov=Math.min(68,48+36*Math.max(0,.86-room));
    }
  }else lodgeGuard.reset();
  if(inside){
    placeCryptEye(camFocus,camAt,cryptEye,cryptGateOpen(state));
    eye=cryptEye;viewFov=52;
  }
  exploreCamera.place(mode,camFocus,eye,dt,displayCam);
  stationCameraClear.update(mode,displayCam,camFocus);
  cryptArm=inside?displayCam.distanceTo(camFocus):null;
  cryptCoverage=cryptKnightReveal.update(inside,displayCam,camFocus,dt);
  if(camera.fov!==viewFov){camera.fov=viewFov;camera.updateProjectionMatrix();}
  camera.position.copy(displayCam);camera.lookAt(aim);sky.position.copy(displayCam);
  cameraYaw=camInputYaw;
  const wind=mode==='explore'&&state.gateOpen?saddleWind(state.t,p.x,p.z):0;
  heroAudio.environment(p.x,p.z,cameraYaw,mode==='explore',wind);
  world.district.windGusts.update(state.t,p,mode==='explore');
  kilnEmber.update(time,state.kilnEmberUsed);
  world.district.tarnSignal.update(state.t,state.tarnSignalLit,state.tarnSignalLitAt);
  world.district.forkBreach.update(state.t,state.forkBreachBroken,state.forkBreachAt,state.forkBreachDirection);
  world.district.waystationCache.update(state.t,state.waystationCacheOpened,state.waystationCacheOpenedAt,state.waystationCacheClaimed);
  const sentry=state.ridgeSentinel;
  ridgeSentinel.root.visible=mode!=='title'&&Math.hypot(p.x-sentry.x,p.z-sentry.z)<36;
  if(ridgeSentinel.root.visible)ridgeSentinel.update(sentry,terrainHeight(sentry.x,sentry.z));
  const ward=state.slateWard;
  slateWard.root.visible=mode==='explore'&&Math.hypot(p.x-ward.x,p.z-ward.z)<27;
  if(slateWard.root.visible)slateWard.update(ward,terrainHeight(ward.x,ward.z));
  portrait.visible=mode==='title';
  world.group.visible=!inside;world.district.group.visible=!inside;sky.visible=!inside;
  scene.background.setHex(inside?0x222229:0x46657b);
  scene.fog.color.setHex(inside?0x2c2529:0x52778e);scene.fog.density=inside?.043:.025;
  dusk.intensity=inside?.46:1.10;sun.intensity=inside?.54:2.48;fill.intensity=inside?.25:.56;
  crypt.update(state,time);
  if(mode==='title')hero.root.position.set(-2.06,terrainHeight(-2.06,.24),.24);else hero.root.position.set(p.x,y+rise,p.z);guardian.root.position.set(b.x,by,b.z);guardian.root.rotation.y=b.face;
  hero.root.visible=true;guardian.root.visible=!inside&&(b.phase!=='dead'||b.age<3.8);
  const projected=mode==='explore'?districtContact.place(p.x,p.z):districtContact.place(0,0);
  heroShadow.visible=projected<1;heroShadow.material.opacity=.75*(1-projected);
  heroShadow.position.copy(hero.root.position);heroShadow.position.y+=.026;
  bossShadow.position.set(b.x,by+.028,b.z);bossShadow.visible=guardian.root.visible;
  const sprintPose=p.sprinting&&p.sprintTravel>5.65
    &&p.sprintAxisX*Math.sin(p.face)+p.sprintAxisZ*Math.cos(p.face)>.70;
  hero.update({time:mode==='title'?time:state.t,distance:p.distance,ground:inside?cryptHeight:mode==='explore'?terrainHeight:undefined,dt,move:heroTravelWeight(mode,p),attack:p.attack,airCut:p.attackKind==='air',runCut:p.attackKind==='run',guard:p.block,guardImpact:guardClashes.some(hit=>hit.mode===mode),guardCatch:guardCatchThisFrame,guardBreak:p.guardBrokenAt<0?-1:state.t-p.guardBrokenAt,sprint:sprintPose,dodge:p.rollKind==='dodge'?p.roll:-1,backstep:p.rollKind==='backstep'?p.roll:-1,jump:p.airTime,verticalSpeed:p.airV,land:p.landTime,rollAngle:p.rollAngle,hit:p.hit>0?1-p.hit:-1,hurtSourceX,hurtSourceZ,dead:mode==='death',wind});
  guardian.update({...bossPose(b),time:state.t,hit:b.hit,blockedAge:b.closeBlockAt<0?-1:state.t-b.closeBlockAt});
  slash.visible=p.attack>.28&&p.attack<.68;slash.position.set(p.x,y+.88+(p.attackKind==='air'?rise:0),p.z);
  bladeArc.rotation.x=p.attackKind==='air'?-Math.PI*.37:-Math.PI*.43;
  slash.rotation.y=p.face-(p.attack-.45)*2.2;
  bladeArc.material.opacity=slash.visible?.31*Math.sin(Math.PI*clamp((p.attack-.28)/.40,0,1)):0;
  danger.visible=mode==='fight'&&b.phase==='windup';danger.position.set(b.x,by+.067,b.z);danger.rotation.y=b.windAim;
  if(danger.visible){const bp=bossPose(b);setTelegraph(bp.pattern);rim.opacity=(.12+.45*bp.progress)*(.86+.14*Math.cos(time*16));}
  gateAnim+=(Number(state.gateOpen)-gateAnim)*Math.min(1,dt*1.6);const open=gateAnim*gateAnim*(3-2*gateAnim);
  gateOne.position.x=-2.35*open;gateTwo.position.x=2.35*open;gateOne.position.y=-.6*open;gateTwo.position.y=-.6*open;
  const close=mode==='fight'?clamp((state.t-state.fightAt)*1.9,0,1):0;
  southSeal.visible=close>0;southSeal.position.y=-2.25*(1-close);
  exitLight.intensity=8*open;
  // The closed gate emits nothing on the title screen. Keep the same
  // number of active point lights across Play without adding a game light.
  exitLight.visible=mode!=='title'||open>0;
  puddles.visible=!inside&&mode!=='title'&&p.z>15.5&&p.z<34.8;
  puddles.material.uniforms.elapsed.value=time;
  if(!inside)world.update?.(dt,time,p);
}
function updateHud(){
  const p=state.player,b=state.boss;
  $('health').style.transform='scaleX('+(p.hp/100)+')';$('energy').style.transform='scaleX('+(p.stamina/p.maxStamina)+')';
  const e=state.crypt.foe,inFight=state.mode==='fight';
  const showCrypt=state.mode==='dungeon'&&e.hp>0&&e.phase!=='waiting'&&p.z>=75;
  $('enemy').hidden=!inFight&&!showCrypt;$('enemy').querySelector('span').textContent=showCrypt?'Страж склепа':'Хранитель плотины';
  $('bossbar').style.transform='scaleX('+(showCrypt?e.hp/e.maxHp:b.hp/b.maxHp)+')';$('flash').style.opacity=flash.toFixed(3);
}
let terrainWarmPending=false;
function warmTerrain(){
  if(typeof requestIdleCallback!=='function'||terrainWarmPending||state.crypt.inside||!['won','explore'].includes(state.mode)||state.player.z<42)return;
  terrainWarmPending=true;
  const prepare=deadline=>{
    terrainWarmPending=false;
    if(state.crypt.inside||!['won','explore'].includes(state.mode))return;
    if(deadline.timeRemaining()>=3)world.district.terrain.prepare(state.player);
  };
  // No timeout on the idle API: a loaded renderer must not be interrupted.
  requestIdleCallback(prepare);
}
function loop(now){
  guardCatchThisFrame=false;
  const elapsed=clamp((now-last)*.001,.001,.175),dt=Math.min(elapsed,.065);last=now;time+=dt;carry=Math.min(.18,carry+elapsed);
  flash=Math.max(0,flash-dt*2.8);bump=Math.max(0,bump-dt*.8);
  if(state.mode!=='title'&&state.mode!=='death'&&state.mode!=='ending'){
    let i=0;while(carry>=STEP&&i++<22){
      tick(state,gameInput(),STEP);
      if(state.mode==='explore')tarnContacts.sample(state.player.x,state.player.z,state.player.roll>=0,state.player.airTime>=0);
      for(const ev of state.events)effect(ev);
      carry-=STEP;
    }
  } else {carry=0;pressed.clear();pointerPressed.clear();}
  if(state.player.roll<0&&state.player.airTime<0&&state.player.distance>nextFoot){
    nextFoot=state.player.distance+.66;
    if(Math.hypot(state.player.vx,state.player.vz)>.65)footstep();
  }
  updateView(dt);flushGuardClashes();updateHud();particles.update(dt);tarnContacts.update(dt);renderer.render(scene,camera);frame++;warmTerrain();
  requestAnimationFrame(loop);
}
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  ratio=Math.min(devicePixelRatio||1,1.45);renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);
  const ss=shadowSize();
  if(sun.shadow.mapSize.x!==ss){sun.shadow.mapSize.setScalar(ss);sun.shadow.map?.dispose();sun.shadow.map=null;}
  const r=Math.min(.49*ratio,740/innerWidth,500/innerHeight);
  puddles.getRenderTarget().setSize(Math.max(1,Math.round(innerWidth*r)),Math.max(1,Math.round(innerHeight*r)));
}
addEventListener('resize',resize);resize();
if(review) Object.defineProperty(window,'__arbuz',{value:()=>{
  const b=state.boss,p=state.player;
  return {mode:state.mode,player:{x:p.x,z:p.z,hp:p.hp,stamina:p.stamina,maxStamina:p.maxStamina,face:p.face,sprinting:p.sprinting,blocking:p.block,attack:p.attack,attackKind:p.attackKind,attackQueued:p.attackBufferUntil>=state.t,roll:p.roll,rollKind:p.rollKind,rollCooldown:p.rollCD,dodgeQueued:p.rollBuffer!==null,airborne:p.airTime>=0,height:p.airTime>=0?p.airY-groundAt(p.x,p.z):0},boss:{x:b.x,z:b.z,hp:b.hp,maxHp:b.maxHp,phase:b.phase,age:b.age,phaseProgress:bossPose(b).progress,pattern:{id:bossPose(b).pattern.id}},ridgeSentinel:{...state.ridgeSentinel},slateWard:{...state.slateWard},wind:{gust:windSaddleGust(state.t),pressure:state.mode==='explore'?saddleWind(state.t,p.x,p.z):0,lee:windLeeWeight(p.x,p.z)},crypt:{...state.crypt,foe:{...state.crypt.foe}},waystationCacheOpened:state.waystationCacheOpened,waystationCacheClaimed:state.waystationCacheClaimed,forkBreachBroken:state.forkBreachBroken,tarnSignalLit:state.tarnSignalLit,kilnEmberUsed:state.kilnEmberUsed,attacks:state.attacks,runAttacks:state.runAttacks,airAttacks:state.airAttacks,airHits:state.airHits,rolls:state.rolls,jumps:state.jumps,evades,parries:state.parries,damageTaken:state.damageTaken,blockedHits:state.blockedHits,frame,water:tarnContacts.stats(),renderMode:'direct',guardClash:lastGuardClash,hurtSource:{x:hurtSourceX,z:hurtSourceZ},view:{yaw:cameraYaw,pitch:camInputPitch,cryptArm,cryptCoverage,target:targetLock&&lockable(),locked:document.pointerLockElement===renderer.domElement},gateOpen:state.gateOpen};
}});
installSunShadowReuse(T,renderer,scene,camera,sun,()=>
  (state.mode==='explore'&&state.player.z>=64)||(state.mode==='dungeon'&&state.crypt.inside),
hero.root.getObjectByName('Knight cape'));
installStaticOrchardShadow(T,renderer,scene,camera,sun,world.group,()=>state.mode==='fight');
requestAnimationFrame(loop);
