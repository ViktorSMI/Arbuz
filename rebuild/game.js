import * as T from 'three';
const $= id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
let seed=0x1386afd;const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){$('fail').hidden=false;$('fail').textContent='WebGL недоступен.';$('start').disabled=true;throw e;}
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;renderer.outputColorSpace=T.SRGBColorSpace;document.body.prepend(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.12,115);
scene.background=new T.Color(0xa4b7ac);scene.fog=new T.FogExp2(0xa4b7ac,.0255);
scene.add(new T.HemisphereLight(0xc7e1e9,0x766141,2.2));
const sun=new T.DirectionalLight(0xffdbac,3.1);
sun.position.set(-10,18,19);sun.target.position.set(0,0,9);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-25,right:25,top:26,bottom:-26,near:1,far:72});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;scene.add(sun,sun.target);
const mat=(color,roughness=.8,props={})=>new T.MeshStandardMaterial({color,roughness,...props});
const add=(geo,m,x,y,z,parent=scene,shadow=true)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o};
const cx=z=>Math.sin(z*.137)*1.65;
const ground=(x,z)=>{const slope=.095*Math.max(0,Math.min(8,z-6)) + .075*Math.max(0,Math.min(12,z-21));const shoulder=smooth(clamp((Math.abs(x-cx(z))-1.6)/4,0,1));return slope+shoulder*(.13*Math.sin(z*.7+x)+.18*Math.cos(x*.55-z*.19));};
const terrain=new T.PlaneGeometry(100,126,168,204);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,33);
const pos=terrain.attributes.position, colors=[], c=new T.Color();for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),d=Math.abs(x-cx(z)),f=smooth(clamp((d-1.35+R()*.28)/1.15,0,1));const a=new T.Color(0x755943),b=new T.Color(0x33452d);c.copy(a).lerp(b,f).multiplyScalar(.78+.36*R());colors.push(c.r,c.g,c.b);pos.setY(i,ground(x,z));}
terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
add(terrain,mat(0xffffff,.91,{vertexColors:true}),0,0,0,scene,false);
const stone=mat(0x696b56,.85),lichen=mat(0x485939,.79),bark=mat(0x47362b),cut=mat(0x958056), foliage=mat(0x526348);
const peb=new T.IcosahedronGeometry(1,1),dummy=new T.Object3D();
function instances(geo,m,count,gen,shadow){const o=new T.InstancedMesh(geo,m,count);for(let i=0;i<count;i++){const [x,y,z,sx,sy,sz,ry,col]=gen(i);dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,ry,0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);if(col!==undefined)o.setColorAt(i,new T.Color(col));}o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o;}
instances(peb,mat(0xffffff),270,i=>{const z=R()*66-6,x=cx(z)+(R()-.5)*19,s=.045+R()*.18;return [x,ground(x,z)+s*.09,z,s,s*.42,s*(1+R()),R()*6,[0x80715d,0x645e52,0x4a5544][i%3]]},false);
const grassGeo=new T.BufferGeometry();grassGeo.setAttribute('position',new T.Float32BufferAttribute([-.025,0,0,.025,0,0,.035,.22,.022,-.014,0,-.035,.011,0,.035,-.018,.17,.028],3));grassGeo.computeVertexNormals();
instances(grassGeo,mat(0xffffff,.9,{side:T.DoubleSide}),3800,i=>{const z=R()*70-8,x=cx(z)+(R()<.5?-1:1)*(1.85+(R()**2)*20),h=.65+R()*2;return [x,ground(x,z)-.02,z,1.25,h,1.25,R()*6,[0x4d673a,0x82924a,0x394c39,0x879267][i%4]]},false);
const trees=[], caps=[0x5c6946,0x68734a,0x405942].map(c=>mat(c));
const trunkGeom=new T.CylinderGeometry(.105,.24,2.9,8), branchGeom=new T.CylinderGeometry(.045,.09,1.55,7);const crown=new T.IcosahedronGeometry(1,2);
for(let side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<12;i++){const z=i*5.1-8+R()*2.05+(row%2)*2,x=cx(z)+side*(3.85+row*4.9+R()*2);const y=ground(x,z), group=new T.Group();scene.add(group);trees.push(group);group.position.set(x,y,z);group.rotation.y=R()*6;const s=.78+R()*.52;group.scale.setScalar(s);
add(trunkGeom,bark,0,1.4,0,group).rotation.z=(R()-.5)*.18;
for(let b=0;b<4;b++){const angle=b*1.57+R();const o=add(branchGeom,bark,Math.cos(angle)*.33,2.02,Math.sin(angle)*.33,group);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(angle)*.58,.82,Math.sin(angle)*.58).normalize());const f=add(crown,foliage,Math.cos(angle)*.76,2.9+R()*.35,Math.sin(angle)*.76,group);f.scale.set(.9+R()*.42,.66+R()*.48,1+R()*.4);f.rotation.set(R(),R(),R());}
const cap=add(crown,caps[i%3],0,3.5,0,group);cap.scale.set(1.22,.72,1.21);}
// Static orchard meshes share geometry and materials, so each family needs one draw.
const batches=new Map();
for(const tree of trees){tree.updateMatrixWorld(true);for(const mesh of tree.children){const key=mesh.geometry.id+':'+mesh.material.id;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);}scene.remove(tree);}
for(const nodes of batches.values()){const m=new T.InstancedMesh(nodes[0].geometry,nodes[0].material,nodes.length);nodes.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld));m.castShadow=true;m.receiveShadow=true;scene.add(m);}
const logZ=18.0,logX=cx(logZ)+.15,halflog=1.65;
add(new T.CylinderGeometry(.37,.43,halflog*2,12),bark,logX,ground(logX,logZ)+.26,logZ).rotation.z=Math.PI/2;
for(let i=0;i<4;i++){const x=logX-halflog+.39+i*.75;const q=add(new T.CylinderGeometry(.09,.16,.79,7),bark,x,ground(x,logZ)+.49,logZ+.11);q.rotation.set(.58,0,-.37);}
for(const side of [-1,1]){const x=logX+side*(halflog+.004);for(let i=0;i<4;i++){const disk=add(new T.CircleGeometry(.344-i*.068,18),i%2?bark:cut,x+side*i*.003,ground(logX,logZ)+.26,logZ);disk.rotation.y=side*Math.PI/2;}}
const endZ=37,ex=cx(endZ),ey=ground(ex,endZ);for(const side of [-1,1])for(let i=0;i<6;i++){const st=add(new T.BoxGeometry(.82+R()*.17,.42,.81+R()*.17),i===2?lichen:stone,ex+side*1.42+(R()-.5)*.12,ey+.19+i*.41,endZ+(R()-.5)*.10);st.rotation.y=(R()-.5)*.18;}
for(let i=0;i<=8;i++){const a=Math.PI*(i+.5)/9,st=add(new T.BoxGeometry(.45,.64,.84),i===3?lichen:stone,ex+1.42*Math.cos(a),ey+2.28+1.42*Math.sin(a),endZ);st.rotation.z=a-Math.PI/2;}
const fabric=mat(0x822f38,.93,{side:T.DoubleSide}), core=mat(0x2d331e,.7), glove=mat(0x574836),boot=mat(0x443126), cream=mat(0xffe9ac,.62), dark=mat(0x171b13,.7), leaf=mat(0x658944,.71,{side:T.DoubleSide});
const texCan=document.createElement('canvas');texCan.width=512;texCan.height=256;const ctx=texCan.getContext('2d');const texData=ctx.createImageData(512,256);
for(let j=0;j<256;j++)for(let i=0;i<512;i++){const u=i/512,v=j/256;const s=Math.sin(u*Math.PI*20+.44*Math.sin(v*14+u*18)+.22*Math.sin(v*30-u*8));const n=(R()-.5)*13;const q=smooth(clamp((s+.25)*1.03,0,1)); const k=(j*512+i)*4;texData.data[k]=mix(34,125,q)+n;texData.data[k+1]=mix(64,153,q)+n;texData.data[k+2]=mix(32,61,q)+n;texData.data[k+3]=255;}ctx.putImageData(texData,0,0);
const rindTex=new T.CanvasTexture(texCan);rindTex.colorSpace=T.SRGBColorSpace;rindTex.anisotropy=4;
const rind=mat(0xffffff,.47,{map:rindTex}), meshSphere=new T.SphereGeometry(1,36,26);
const hero=new T.Group();scene.add(hero);
const actor=new T.Group();hero.add(actor);
const roll=new T.Group();hero.add(roll);
const shellGeo=new T.SphereGeometry(.58,42,30);const sh=shellGeo.attributes.position;
for(let i=0;i<sh.count;i++){const x=sh.getX(i),y=sh.getY(i),z=sh.getZ(i),k=1+.09*Math.sin(x*3.55+y*5.75+z*4.25)+.046*Math.cos(y*8.5-z*3);sh.setXYZ(i,x*k,y*k,z*k);}shellGeo.computeVertexNormals();
add(shellGeo,rind,0,0,0,roll);const mark=add(meshSphere,mat(0xe5c881,.58),0,.45,.34,roll);mark.scale.set(.072,.047,.044);
const head=add(meshSphere,rind,0,1.13,.005,actor);head.scale.set(.56,.48,.49);
const body=add(meshSphere,rind,0,.65,-.018,actor);body.scale.set(.37,.37,.285);
for(const sign of [-1,1]){const eye=add(meshSphere,cream,sign*.18,1.168,.437,actor);eye.scale.set(.112,.131,.046);const iris=add(meshSphere,dark,sign*.171,1.161,.477,actor);iris.scale.set(.046,.073,.018);const shine=add(meshSphere,cream,sign*.168-.015,1.188,.493,actor,false);shine.scale.set(.012,.015,.007);const brow=add(meshSphere,core,sign*.18,1.317,.431,actor);brow.scale.set(.105,.025,.034);brow.rotation.z=-sign*.15;}
const smile=add(new T.TorusGeometry(.077,.012,8,20,Math.PI*.76),dark,0,1.031,.468,actor);smile.rotation.z=Math.PI*1.12;
const stem=add(new T.CylinderGeometry(.038,.062,.17,8),core,0,1.637,-.035,actor);stem.rotation.z=.3;
const leafMesh=add(meshSphere,leaf,.15,1.64,-.03,actor);leafMesh.scale.set(.18,.026,.076);leafMesh.rotation.z=.36;
const cape=new T.PlaneGeometry(.69,.73,12,13),capep=cape.attributes.position;
const capeObj=add(cape,fabric,0,0,0,actor);capeObj.frustumCulled=false;
const arms=[],legs=[];
for(const side of [-1,1]){const g=new T.Group();g.position.set(side*.36,.91,.015);actor.add(g);arms.push(g);const a=add(meshSphere,core,side*.09,-.125,0,g);a.scale.set(.105,.19,.111);a.rotation.z=side*.25;const h=add(meshSphere,glove,side*.16,-.256,0,g);h.scale.set(.12,.125,.108);
const l=new T.Group();l.position.set(side*.175,.50,-.015);actor.add(l);legs.push(l);const shin=add(meshSphere,core,0,-.15,0,l);shin.scale.set(.106,.205,.105);const f=add(meshSphere,boot,0,-.38,.076,l);f.scale.set(.14,.114,.224);}
const sparkGeo=new T.BufferGeometry(), sparkData=new Float32Array(165*3);
for(let i=0;i<165;i++){sparkData[i*3]=R()*30-15;sparkData[i*3+1]=.55+R()*7;sparkData[i*3+2]=R()*62-9;}
sparkGeo.setAttribute('position',new T.BufferAttribute(sparkData,3));
const sparks=new T.Points(sparkGeo,new T.PointsMaterial({color:0xf4d599,size:.03,transparent:true,opacity:.63,depthWrite:false}));scene.add(sparks);
const SHADOW_CAN=document.createElement('canvas');SHADOW_CAN.width=SHADOW_CAN.height=128;const sc=SHADOW_CAN.getContext('2d'),gr=sc.createRadialGradient(64,64,5,64,64,64);gr.addColorStop(0,'#16201aaf');gr.addColorStop(1,'#16201a00');sc.fillStyle=gr;sc.fillRect(0,0,128,128);
const contact=new T.Mesh(new T.PlaneGeometry(1.95,1.56),new T.MeshBasicMaterial({map:new T.CanvasTexture(SHADOW_CAN),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));contact.rotation.x=-Math.PI/2;scene.add(contact);
const k=new Set(),edges=new Set();const state={x:cx(0),y:ground(cx(0),0),z:0,yaw:0,face:0,vy:0,grounded:true,stamina:100,cd:0,rollRemaining:0,visual:0,rollAngle:0,rollDistance:0,totalRolls:0,dx:0,dz:1,travel:0,sim:0,lastHit:false,finished:false};
const init={...state}, STEP=1/120, RollT=.35, speed=18, skin=.012;
let started=false, paused=false, side=false, camBlend=0, drag=false, last=performance.now(), debt=0, motion=0, bob=0;
const look=new T.Vector3();
function keyDown(code){if(!k.has(code))edges.add(code);k.add(code);}
function keyUp(code){k.delete(code);}
function showPaused(){if(!started)return;paused=true;k.clear();edges.clear();document.body.classList.remove('active');$('heading').textContent=state.finished?'Арка найдена':'Пауза';$('start').textContent=state.finished?'Пройти ещё раз':'Продолжить';$('veil').hidden=false;}
function begin(){if(state.finished){Object.assign(state,init);camBlend=0;side=false;motion=bob=0;setCamera(1);}started=true;paused=false;k.clear();edges.clear();document.body.classList.add('active');$('veil').hidden=true;}
$('start').addEventListener('click',begin);
const mapped=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyV','Escape'];
addEventListener('keydown',e=>{if(!mapped.includes(e.code)) return;if(e.code==='Space'&&e.target===$('start')&&!$('veil').hidden)return;e.preventDefault();if(e.repeat)return;
if(e.code==='Escape'){if(paused)begin();else showPaused();return;}if(e.code==='KeyV'){if(started&&!paused)side=!side;return;}if(started&&!paused)keyDown(e.code);});
addEventListener('keyup',e=>keyUp(e.code));addEventListener('blur',()=>{k.clear();edges.clear();drag=false;});
renderer.domElement.addEventListener('pointerdown',e=>{if(started&&!paused){drag=true;renderer.domElement.setPointerCapture(e.pointerId);}});
renderer.domElement.addEventListener('pointermove',e=>{if(drag&&started&&!paused)state.yaw+=e.movementX*.0045;});
renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointercancel',()=>drag=false);
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();if(!paused&&started){b.setPointerCapture(e.pointerId);keyDown(b.dataset.key);}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keyUp(b.dataset.key);}
addEventListener('resize',()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
function solid(x,z){const rr=.50;const qx=clamp(x,logX-halflog,logX+halflog);return Math.hypot(x-qx,z-logZ)<rr+.32 || (Math.abs(z-endZ)<.73&&Math.abs(Math.abs(x-ex)-1.42)<.7);}
function move(dx,dz){const x=state.x,z=state.z, nx=clamp(x+dx,-13.5,13.5),nz=clamp(z+dz,-7,43);state.lastHit=false;
if(!solid(nx,nz)){state.x=nx;state.z=nz;}
else{state.lastHit=true;if(!solid(nx,z))state.x=nx;if(!solid(state.x,nz))state.z=nz;}
return Math.hypot(state.x-x,state.z-z);}
function support(angle){
  const sa=Math.sin(angle),ca=Math.cos(angle),sy=Math.sin(state.face),cy=Math.cos(state.face);
  const gx=(ground(state.x+.06,state.z)-ground(state.x-.06,state.z))/.12,gz=(ground(state.x,state.z+.06)-ground(state.x,state.z-.06))/.12;
  let high=0;
  for(let i=0;i<sh.count;i++){const x=sh.getX(i),y=sh.getY(i),z=sh.getZ(i),ay=ca*y-sa*z,az=sa*y+ca*z;const wx=cy*x+sy*az,wz=-sy*x+cy*az;high=Math.max(high,gx*wx+gz*wz-ay);}
  return high+skin;
}
function tick(dt){
 state.sim+=dt;state.cd=Math.max(0,state.cd-dt);
 const fore=Number(k.has('KeyW')||k.has('ArrowUp'))-Number(k.has('KeyS')||k.has('ArrowDown')),right=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'));
 const mag=Math.hypot(fore,right)||1, f=fore/mag,r=right/mag,s=Math.sin(state.yaw),c=Math.cos(state.yaw),vx=f*s-r*c,vz=f*c+r*s;
 const dodge=edges.has('ShiftLeft')||edges.has('ShiftRight'),jump=edges.has('Space');edges.clear();
 if(dodge&&state.grounded&&state.cd<=0&&state.rollRemaining<=0&&state.stamina>=25){
 state.stamina-=25;state.cd=.60;state.rollRemaining=RollT;state.rollAngle=0;state.rollDistance=0;state.totalRolls++;const a=fore||right?Math.atan2(vx,vz):state.face;state.dx=Math.sin(a);state.dz=Math.cos(a);state.face=a;}
 if(state.rollRemaining>0){
 const duration=Math.min(dt,state.rollRemaining), d=move(state.dx*speed*duration,state.dz*speed*duration);
 state.rollRemaining=Math.max(0,state.rollRemaining-dt);state.travel=d;state.rollDistance+=d;
 if(d)state.rollAngle+=d/support(state.rollAngle);
 if(duration<dt&&(fore||right))move(vx*5.1*(dt-duration),vz*5.1*(dt-duration));
 }else{
 if(fore||right){const a=Math.atan2(vx,vz),delta=Math.atan2(Math.sin(a-state.face),Math.cos(a-state.face));state.face+=delta*Math.min(1,dt*17);}
 state.travel=move(vx*5.1*dt,vz*5.1*dt);
 if(jump&&state.grounded){state.vy=5.05;state.grounded=false;}
 }
 const h=ground(state.x,state.z);
 if(state.grounded){state.y=h;}else{state.vy-=15.5*dt;state.y+=state.vy*dt;if(state.y<=h){state.y=h;state.vy=0;state.grounded=true;}}
 if(state.cd<=.04)state.stamina=Math.min(100,state.stamina+19*dt);
 state.visual=clamp(state.visual+(state.rollRemaining>0?dt*24:-dt*10),0,1);
 motion=mix(motion,clamp(state.travel/(dt*5.1),0,1),dt*12);bob+=state.travel*2.2;
 if(state.z>endZ+.82&&Math.abs(state.x-ex)<1.0){state.finished=true;showPaused();}
}
function setCamera(a){
 const z=state.z,x=state.x,y=state.y,ang=state.yaw, sy=Math.sin(ang),cy=Math.cos(ang), far=6.25;
 const x1=x-sy*far,z1=z-cy*far, x2=x+7.0,z2=z-.25;
 const tx=mix(x1,x2,camBlend),tz=mix(z1,z2,camBlend);
 const ty=Math.max(y+3.0,ground(tx,tz)+.7);
 camera.position.lerp(new T.Vector3(tx,ty,tz),a);look.lerp(new T.Vector3(x+sy*(1-camBlend)*1.7,y+.91,z+cy*(1-camBlend)*1.7),a);camera.lookAt(look);
}
function animateHero(){
 const t=state.sim,f=state.visual,rollShown=f>.38;
 hero.position.set(state.x,state.y,state.z);hero.rotation.y=state.face;
 actor.visible=!rollShown;roll.visible=rollShown;
 roll.rotation.x=state.rollAngle;roll.position.y=support(state.rollAngle);
 actor.scale.set(1+.13*f,1-.53*f,1+.1*f);
 actor.position.y=state.grounded?Math.abs(Math.sin(bob))*motion*.067:0;
 actor.rotation.x=motion*.08+f*.42;
 for(let i=0;i<2;i++){const p=Math.sin(bob+i*Math.PI)*motion;
 legs[i].rotation.x=p*.61+(state.grounded?0:-.36);arms[i].rotation.x=-p*.48+(state.grounded?0:.21);}
 for(let i=0;i<capep.count;i++){const col=i%13,row=Math.floor(i/13),u=col/12-.5,v=row/13;
 capep.setXYZ(i,u*mix(.49,.70,v),.98-v*.66,-.275-v*(.16+motion*.39)+(Math.sin(t*4+v*4+u*4)*.05+.02*Math.sin(u*7))*v*v);}
 capep.needsUpdate=true;cape.computeVertexNormals();
 contact.position.set(state.x,ground(state.x,state.z)+.031,state.z);contact.material.opacity=state.grounded?.65:.39;
 $('stamina').style.transform='scaleX('+state.stamina/100+')';$('meter').setAttribute('aria-valuenow',Math.round(state.stamina));sparks.position.x=.32*Math.sin(t*.35);sparks.position.y=.12*Math.sin(t*.8);
}
setCamera(1);
const debug=new URLSearchParams(location.search).has('test');
if(debug)Object.defineProperty(window,'arbuzState',{value:()=>Object.freeze({...state,started,paused,side,rollShown:roll.visible,rollContactY:roll.position.y,logZ,logX,ex,endZ})});
function frame(now){requestAnimationFrame(frame);const dt=clamp((now-last)/1000,0,.05);last=now;
 if(started&&!paused){debt+=dt;while(debt>=STEP&&!paused){tick(STEP);debt-=STEP;}}
 else debt=0;
 if(started){camBlend=mix(camBlend,side?1:0,1-Math.exp(-dt*7));setCamera(1-Math.exp(-dt*12));}
 animateHero();renderer.render(scene,camera);}
requestAnimationFrame(frame);
