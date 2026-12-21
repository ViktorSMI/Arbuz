import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createExploreCamera,fightLockRise} from './src/explore-camera.js';
import {createLodgeCameraGuard} from './src/lodge-camera.js';
import {DISTRICT_HOUSES} from './src/environment/north-district.js';
import {terrainHeight} from './src/world.js';

test('near-eye pine treatment keeps stock camera and never mutates shared materials',()=>{
  const root=new T.Group(),stock=new T.MeshStandardMaterial(),geometry=new T.BoxGeometry();
  const pine=new T.InstancedMesh(geometry,stock,3);pine.name='Pine branches';
  const trunk=new T.InstancedMesh(geometry,stock,1);trunk.name='Pine trunks';
  const rock=new T.InstancedMesh(geometry,stock,1);rock.name='Layered pass crags';
  const orchard=new T.InstancedMesh(geometry,stock,1);orchard.name='Layered orchard boughs';
  root.add(pine,trunk,rock,orchard);
  const camera=createExploreCamera(T,[root]),eye=new T.Vector3(1,3.1,-4),focus=new T.Vector3(0,1.35,0),out=new T.Vector3();
  assert.notEqual(pine.material,stock);assert.equal(trunk.material,pine.material);
  assert.equal(rock.material,stock);assert.equal(orchard.material,stock);
  assert.equal(pine.material.transparent,false);assert.equal(pine.material.depthWrite,true);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <alphatest_fragment>'};
  pine.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/instanceMatrix \* arbuzPinePoint/);
  assert.match(shader.fragmentShader,/smoothstep\(2.62, 3.48/);
  assert.match(shader.fragmentShader,/discard/);
  assert.match(shader.fragmentShader,/arbuzPineSubject - arbuzPineEye/);
  assert.match(shader.fragmentShader,/depth > 0.02 && depth < 1.04/);
  for(const mode of ['explore','fight','approach','title','death']){
    assert.deepEqual(camera.place(mode,focus,eye,1/60,out),eye);
    assert.equal(shader.uniforms.arbuzPineClear.value,+(mode==='explore'));
  }
  assert.deepEqual(shader.uniforms.arbuzPineEye.value,eye);
  assert.deepEqual(shader.uniforms.arbuzPineSubject.value,focus);
});

test('well canopy uses its own near-eye fade and leaves ring, stalls and waylamp opaque',()=>{
  const root=new T.Group(),stock=new T.MeshStandardMaterial(),g=new T.BoxGeometry();
  const make=name=>{const m=new T.InstancedMesh(g,stock,1);m.name=name;root.add(m);return m;};
  const pine=make('Pine branches'),roof=make('Market: roof'),post=make('Market: well timber');
  const solids=['Market: ring and coping','Market: timber','Market: faded linen','Waylamp: fractured granite pier'].map(make);
  const cam=createExploreCamera(T,[root]);
  assert.notEqual(roof.material,stock);
  assert.notEqual(roof.material,pine.material);
  assert.equal(roof.material,post.material);
  assert.notEqual(roof.material.customProgramCacheKey(),pine.material.customProgramCacheKey());
  for(const o of solids)assert.equal(o.material,stock);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <alphatest_fragment>'};
  roof.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/smoothstep\(1.80, 2.90/);
  assert.match(shader.fragmentShader,/discard/);
  assert.equal(roof.material.transparent,false);
  assert.equal(roof.material.depthWrite,true);
  const eye=new T.Vector3(-32.96,6.29,117.18),focus=new T.Vector3(-32.27,4.60,122.93),out=new T.Vector3();
  assert.deepEqual(cam.place('explore',focus,eye,1/60,out),eye);
  assert.equal(shader.uniforms.arbuzPineClear.value,1);
  cam.place('fight',focus,eye,1/60,out);
  assert.equal(shader.uniforms.arbuzPineClear.value,0);
});

test('only the rear arena seal opens a fight-only sight tube between camera and knight',()=>{
  const root=new T.Group(),seal=new T.Group(),stock=new T.MeshStandardMaterial(),g=new T.BoxGeometry();
  seal.position.z=17.80;
  const rail=new T.Mesh(g,stock),neighbor=new T.Mesh(g,stock);seal.add(rail);root.add(neighbor);
  const eye=new T.Vector3(-.93,3.4,12.2),focus=new T.Vector3(0,1.35,18.4),out=new T.Vector3();
  const placement=createExploreCamera(T,[root],seal);
  assert.equal(neighbor.material,stock);
  assert.notEqual(rail.material,stock);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <alphatest_fragment>'};
  rail.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/float coverage = 1\.0;/);
  assert.match(shader.fragmentShader,/depth > 0\.02 && depth < 1\.00/);
  assert.match(shader.fragmentShader,/discard/);
  for(const mode of ['approach','fight','won','explore','death']){
    assert.deepEqual(placement.place(mode,focus,eye,1/60,out),eye);
    assert.equal(shader.uniforms.arbuzPineClear.value,+(mode==='fight'));
  }
  assert.deepEqual(shader.uniforms.arbuzPineEye.value,eye);
  assert.deepEqual(shader.uniforms.arbuzPineSubject.value,focus);
  assert.match(shader.fragmentShader,/dot\(eyeToFragment\.xz, axis\.xz\)/);
  placement.place('fight',focus,new T.Vector3(0,3.4,20),1/60,out);
  assert.equal(shader.uniforms.arbuzPineClear.value,0);
  assert.equal(rail.material.transparent,false);
  assert.equal(rail.material.depthWrite,true);
});

test('retracts the chase camera before the village lodge wall and eases out on clear angles',()=>{
  const guard=createLodgeCameraGuard(DISTRICT_HOUSES,terrainHeight),out=new T.Vector3();
  function aim(x,z,yaw){
    const height=terrainHeight(x,z),c=Math.cos(yaw),s=Math.sin(yaw),focus=new T.Vector3(x,height+1.35,z);
    const eye=new T.Vector3(x-5.75*s-.69*c,height+3.04,z-5.75*c+.69*s);
    eye.y=Math.max(eye.y,terrainHeight(eye.x,eye.z)+1.3);
    return {focus,eye};
  }
  for(const [x,z,yaw] of [[-25.1,87.6,-2.62],[-25.7,90.2,-2.2],[-22.9,88.9,-2.7]]){
    guard.reset();
    const {focus,eye}=aim(x,z,yaw);
    const ratio=guard.place(focus,eye,1/60,out);
    assert.ok(ratio>.12&&ratio<.50,{x,z,ratio});
    assert.ok(out.distanceTo(focus.clone().lerp(eye,ratio))<1e-10);
    // The actual second house's wall is never the camera position.
    const [lx,lz,w,d,,,t]=DISTRICT_HOUSES[1],dx=out.x-lx,dz=out.z-lz;
    assert.ok(Math.abs(dx*Math.cos(t)-dz*Math.sin(t))>w*.5+.10||
      Math.abs(dx*Math.sin(t)+dz*Math.cos(t))>d*.5+.10);
    const clear=aim(x,z,Math.PI/2);
    const eased=guard.place(focus,clear.eye,1/60,out);
    assert.ok(eased>ratio&&eased<1);
    for(let j=0;j<85;j++)guard.place(focus,clear.eye,1/60,out);
    assert.deepEqual(out,clear.eye);
  }
  for(const f of [[-24,86,-1.68],[-35.6,116.3,1.2],[25,90,.3],[-25.670,89.948,1.014],[-23.452,87.73,.557]]){
    guard.reset();
    const {focus,eye}=aim(...f);
    assert.equal(guard.place(focus,eye,1/60,out),1);
    assert.deepEqual(out,eye);
  }
});

test('sloping roof test blocks the ridge but not a camera arm passing above an eave',()=>{
  const guard=createLodgeCameraGuard([[0,0,6,4,3,0,0]],()=>0);
  const out=new T.Vector3(),eye=new T.Vector3(3.45,3.73,0);
  let focus=new T.Vector3(3.45,3.73,-4);
  assert.equal(guard.place(focus,eye,1/60,out),1);
  assert.deepEqual(eye,out);
  focus=new T.Vector3(0,3.73,-4);eye.x=0;
  const room=guard.place(focus,eye,1/60,out);
  assert.ok(room>0&&room<.50);
  assert.ok(out.z< -2.2);
});

test('desktop looks freely when captured; Esc and a recapture click never attack',async()=>{
  const {bindPlayPointer}=await import('./src/play-pointer.js');
  const make=()=>{const m=new Map();return {addEventListener:(k,fn)=>m.set(k,fn),emit:(k,e={})=>m.get(k)?.({type:k,preventDefault(){},...e})};};
  const doc=make(),canvas=make(),events=[];
  canvas.requestPointerLock=()=>{doc.pointerLockElement=canvas;doc.emit('pointerlockchange');};
  doc.exitPointerLock=()=>{doc.pointerLockElement=null;doc.emit('pointerlockchange');};
  const control=bindPlayPointer(doc,canvas,{active:()=>true,look:(...v)=>events.push(['look',...v]),
    press:k=>events.push(['press',k]),release:k=>events.push(['release',k]),tap:k=>events.push(['tap',k]),clearPresses(){}});
  control.start(true);events.length=0;doc.emit('mousemove',{movementX:15,movementY:-12});
  assert.deepEqual(events,[['look',15,-12]]);
  doc.emit('mousedown',{target:canvas,button:0});
  doc.emit('mouseup',{target:canvas,button:0});
  assert.deepEqual(events.slice(-2),[['press','KeyJ'],['release','KeyJ']]);
  doc.emit('keydown',{key:'Escape'});events.length=0;
  doc.emit('mousemove',{movementX:15,movementY:-12});
  doc.emit('mousedown',{target:canvas,button:0});
  assert.equal(doc.pointerLockElement,canvas);
  assert.deepEqual(events.filter(([kind])=>kind!=='release'),[]);
});

test('touch drag and uncaptured desktop look do not queue a sword swing',async()=>{
  const {bindPlayPointer}=await import('./src/play-pointer.js');
  const make=()=>{const m=new Map();return {addEventListener:(k,fn)=>m.set(k,fn),fire:(k,e={})=>m.get(k)?.({type:k,preventDefault(){},pointerId:5,button:0,...e})};};
  const doc=make(),canvas=make(),looks=[],attacks=[];
  canvas.requestPointerLock=()=>{doc.fire('pointerlockerror');};
  const c=bindPlayPointer(doc,canvas,{active:()=>true,look:(x,y)=>looks.push([x,y]),
    press:k=>attacks.push(k),release(){},tap:k=>attacks.push(k),clearPresses(){}});
  c.start(true);
  for(const [clientX,clientY] of [[60,75],[82,63]])doc.fire('mousemove',{target:canvas,clientX,clientY});
  canvas.fire('pointerdown',{clientX:0,clientY:0,pointerType:'touch'});
  canvas.fire('pointermove',{clientX:0,clientY:21,pointerType:'touch'});
  canvas.fire('pointerup',{pointerType:'touch',clientX:0,clientY:21});
  assert.deepEqual(looks,[[22,-12],[0,21]]);
  assert.deepEqual(attacks,[]);
  canvas.fire('pointerdown',{clientX:10,clientY:10,pointerType:'touch'});
  canvas.fire('pointerup',{pointerType:'touch',clientX:10,clientY:10});
  assert.deepEqual(attacks,['KeyJ']);
});

test('melee lock rises smoothly without reframing an unlocked or distant fight',()=>{
  assert.equal(fightLockRise(1.22,true),1.25);
  assert.equal(fightLockRise(2.35,true),1.25);
  assert.equal(fightLockRise(4.4,true),0);
  let prev=1.25;
  for(let d=1.3;d<=8;d+=.02){
    const y=fightLockRise(d,true);
    assert.ok(y>=0&&y<=prev&&prev-y<.019,y);
    assert.equal(fightLockRise(d,false),0);prev=y;
  }
});

test('flat yard wall retracts only when its actual height interrupts the camera arm',()=>{
  const guard=createLodgeCameraGuard([],()=>0,[{x:0,z:0,width:3,depth:.44,yaw:0,top:1.6}]);
  const focus=new T.Vector3(0,1.35,1.25),eye=new T.Vector3(0,1.75,-4),out=new T.Vector3();
  const ratio=guard.place(focus,eye,1/60,out);
  assert.ok(ratio>0&&ratio<.20&&out.z>.40);
  guard.reset();
  focus.y=2.3;eye.y=2.65;
  assert.equal(guard.place(focus,eye,1/60,out),1);
  assert.deepEqual(out,eye);
});

test('the crypt chase eye stays in the exact hall even when its arm is under half a metre',async()=>{
  const {placeCryptEye,cryptKnightCoverage}=await import('./src/crypt-camera.js');
  const {cryptHeight,cryptInterior}=await import('./src/crypt.js');
  const out=new T.Vector3();
  for(const x of [119.65,122.35]){
    const sign=x>121?1:-1,z=63.05,y=cryptHeight(x,z);
    const focus=new T.Vector3(x,y+1.35,z),want=new T.Vector3(x+sign*3.46,y+2.57,z-sign*.36);
    const t=placeCryptEye(focus,want,out,false);
    assert.ok(t>0&&t<.13,t);
    for(const [u,v] of [[.13,0],[-.13,0],[0,.13],[0,-.13],[.09,.09]])assert.ok(cryptInterior(out.x+u,out.z+v));
    assert.ok(cryptKnightCoverage(out,focus)<.20);
  }
  const x=121,z=66,y=cryptHeight(x,z);
  const focus=new T.Vector3(x,y+1.35,z),want=new T.Vector3(x-.36,y+2.57,z-3.46);
  assert.equal(placeCryptEye(focus,want,out,false),1);
  assert.deepEqual(want,out);assert.equal(cryptKnightCoverage(out,focus),1);
});

test('near-eye knight reveal leaves other meshes and depth sorting alone and restores at open angles',async()=>{
  const {createCryptKnightReveal}=await import('./src/crypt-camera.js');
  const material=new T.MeshStandardMaterial(),geo=new T.BoxGeometry(),root=new T.Group();
  const mesh=new T.Mesh(geo,material),other=new T.Mesh(geo,material);
  mesh.castShadow=true;root.add(mesh);
  const fade=createCryptKnightReveal(root);
  assert.equal(other.material,material);assert.notEqual(mesh.material,material);
  assert.equal(mesh.material.depthWrite,true);assert.equal(mesh.material.transparent,false);assert.equal(mesh.castShadow,true);
  const shader={uniforms:{},fragmentShader:'#include <alphatest_fragment>'};
  mesh.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/noise >= arbuzCryptKnightCoverage/);
  const focus=new T.Vector3(0,1.35,0),close=new T.Vector3(.4,1.40,0),far=new T.Vector3(0,2.57,-3.46);
  assert.ok(fade.update(true,close,focus,1/60)<.12);
  const eased=fade.update(true,far,focus,1/60);assert.ok(eased>.15&&eased<.6);
  for(let i=0;i<40;i++)fade.update(true,far,focus,1/60);
  assert.equal(shader.uniforms.arbuzCryptKnightCoverage.value,1);
  fade.update(true,close,focus,1/60);
  assert.equal(fade.update(false,close,focus,1/60),1);
  assert.equal(shader.uniforms.arbuzCryptKnightCoverage.value,1);
});

test('only the exterior crypt portal opens a sight tube without changing the chase arm',()=>{
  const world=new T.Group(),portal=new T.Group(),interior=new T.Group();
  const material=new T.MeshStandardMaterial(),g=new T.BoxGeometry();
  const wall=new T.Mesh(g,material),door=new T.Mesh(g,material),nearby=new T.Mesh(g,material);
  portal.add(wall,door);world.add(portal,nearby);interior.add(new T.Mesh(g,material));
  const eye=new T.Vector3(-40.60,5.2,107.39),focus=new T.Vector3(-34.85,3.245,106.70),out=new T.Vector3();
  const place=createExploreCamera(T,[world,interior],null,portal);
  assert.notEqual(wall.material,material);assert.equal(wall.material,door.material);
  assert.equal(nearby.material,material);assert.equal(interior.children[0].material,material);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <alphatest_fragment>'};
  wall.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/dot\(eyeToFragment\.xz, axis\.xz\)/);
  assert.match(shader.fragmentShader,/mix\(0.64, 1.84, depth\)/);
  assert.match(shader.fragmentShader,/discard/);
  for(const mode of ['explore','dungeon','fight','title']){
    assert.deepEqual(place.place(mode,focus,eye,1/60,out),eye);
    assert.equal(shader.uniforms.arbuzPineClear.value,+(mode==='explore'));
  }
  assert.equal(wall.material.transparent,false);
  assert.equal(wall.material.depthWrite,true);
});

test('waystation sight cutout tags only structural stones and preserves the weathered shader and original eye',async()=>{
  const {createMeridianWaystation}=await import('./src/environment/meridian-waystation.js');
  const {installMeridianMasonryWeathering}=await import('./src/environment/meridian-masonry-weathering.js');
  const {createWaystationCameraClear}=await import('./src/waystation-camera.js');
  const {terrainHeight}=await import('./src/world.js');
  const group=new T.Group();
  createMeridianWaystation(T,group,{height:terrainHeight,grain:null});
  installMeridianMasonryWeathering(group);
  const snapshots=group.children.map(m=>[m,m.material,m.geometry,m.instanceMatrix?.array.slice()]);
  const clear=createWaystationCameraClear(T,group);
  const from=new T.Vector3(25.3484,12.1683,341.1917),focus=new T.Vector3(22.62,10.48,346.30);
  assert.equal(clear.update('explore',from,focus),1);
  let tagged=0,wall=0,other=0;
  for(const [mesh,source,geometry,transforms] of snapshots){
    assert.equal(mesh.geometry,geometry);
    if(transforms)assert.deepEqual(mesh.instanceMatrix.array,transforms);
    if(!/fractured masonry [ABC]$/.test(mesh.name)){assert.equal(mesh.material,source);continue;}
    const flags=geometry.getAttribute('arbuzWaystationWall');
    assert.equal(flags.count,mesh.count);assert.ok(flags.isInstancedBufferAttribute);
    tagged++;wall+=flags.array.filter(v=>v===1).length;other+=flags.array.filter(v=>v===0).length;
    assert.notEqual(mesh.material,source);
    assert.equal(mesh.material.depthWrite,true);assert.equal(mesh.material.transparent,false);
    const shader={uniforms:{},vertexShader:'#include <common>\n#include <project_vertex>\n#include <worldpos_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <alphatest_fragment>'};
    mesh.material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/vMeridianAshlar-waystationEye/);
    assert.match(shader.fragmentShader,/vWaystationWall>\.5/);
    assert.match(shader.fragmentShader,/depth<\.72/);
    assert.doesNotMatch(shader.fragmentShader,/vWaystationWorld/);
    assert.equal(shader.uniforms.waystationClear.value,1);
    assert.deepEqual(shader.uniforms.waystationEye.value,from);
    assert.notEqual(shader.uniforms.waystationEye.value,from); // input not substituted
  }
  assert.equal(tagged,3);assert.ok(wall>40&&other>15);
  assert.equal(clear.update('dungeon',from,focus),0);
  assert.equal(clear.update('explore',from,focus.clone().setZ(357.8)),0);
});

test('sun depth reuse skips only an identical eligible shadow submission',async()=>{
  const {installSunShadowReuse}=await import('./src/sun-shadow-reuse.js');
  const scene=new T.Scene(),sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera();
  sun.position.set(-13.5,10.5,43);sun.target.position.set(0,0,18);
  sun.castShadow=true;scene.add(sun,sun.target);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-22,near:1.5,far:75});
  sun.shadow.camera.updateProjectionMatrix();
  const shadow=sun.shadow,renderer={domElement:new EventTarget(),shadowMap:{enabled:true,autoUpdate:true,type:T.PCFShadowMap}};
  const castingGroup=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  mesh.position.set(0,0,18);mesh.castShadow=true;
  scene.add(castingGroup);castingGroup.add(mesh);
  let far=true;
  const cape=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial());
  cape.position.set(0,0,110);cape.castShadow=true;cape.frustumCulled=false;scene.add(cape);
  installSunShadowReuse(T,renderer,scene,camera,sun,()=>far,cape);
  function render(expected,c=camera,target=null){
    scene.updateMatrixWorld();
    scene.onBeforeRender(renderer,scene,c,target);
    const redraw=shadow.autoUpdate||shadow.needsUpdate;
    assert.equal(redraw,expected);
    if(redraw&&c===camera&&target===null){if(!shadow.map)shadow.map={};shadow.needsUpdate=false;}
  }
  render(true);render(true);render(false);
  render(false,new T.PerspectiveCamera(),{});render(false);
  cape.geometry.getAttribute('position').needsUpdate=true;render(false);
  assert.equal(cape.frustumCulled,false);assert.equal(cape.castShadow,true);
  cape.position.z=18;render(true);render(false);
  cape.geometry.getAttribute('position').needsUpdate=true;render(true);render(false);
  cape.position.z=110;render(true);render(false);
  mesh.position.x=.4;render(true);render(false);
  mesh.geometry.getAttribute('position').needsUpdate=true;render(true);render(false);
  castingGroup.visible=false;render(true);render(false);
  castingGroup.visible=true;render(true);render(false);
  shadow.mapSize.x*=2;shadow.map=null;render(true);render(true);render(false);
  renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'));
  render(true);render(false);
  far=false;render(true);render(true);
  far=true;render(true);render(false);
  mesh.onBeforeShadow=()=>{};render(true);render(true);
});

test('wet reflection skips an empty view and crops only the nested target',async()=>{
  const {wetReflectionPatches,installWetReflectionWindow}=await import('./src/environment/reflection-window.js');
  const data=new Uint8Array(20*20*4);
  data[(10*20+10)*4]=255;
  const mask=new T.DataTexture(data,20,20,T.RGBAFormat);
  mask.minFilter=mask.magFilter=T.LinearFilter;
  const patches=wetReflectionPatches(T,mask,2);
  assert.equal(patches.length,1);
  assert.ok(patches[0].containsPoint(new T.Vector3(.05,-25-.05,0)));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1.3,.1,90),virtual=new T.PerspectiveCamera();
  const target=new T.WebGLRenderTarget(570,380),full=target.scissor.clone();
  const calls=[];
  const renderer={xr:{isPresenting:false},setRenderTarget(t){assert.equal(t,target);calls.push(t.scissor.clone());}};
  camera.updateMatrixWorld();
  const tex=new T.Matrix4().set(.1,0,0,.5,0,.1,0,3,0,0,1,0,0,0,0,1);
  let nested=0;
  const mirror={camera:virtual,getRenderTarget:()=>target,matrixWorld:new T.Matrix4().makeTranslation(0,25,-4),material:{uniforms:{
    rainMask:{value:mask},textureMatrix:{value:tex}
  }},onBeforeRender(r,s){
    nested++;
    s.onBeforeRender(r,s,virtual,target);
  }};
  installWetReflectionWindow(T,scene,mirror,patches);
  scene.onBeforeRender(renderer,scene,camera,null);
  assert.equal(calls.length,0);
  mirror.onBeforeRender(renderer,scene,camera);
  assert.equal(nested,1);assert.equal(calls.length,1);
  assert.ok(calls[0].z*calls[0].w<.06*570*380);
  assert.equal(target.scissorTest,false);assert.deepEqual(target.scissor,full);
  mirror.matrixWorld.makeTranslation(25,25,-4);
  mirror.onBeforeRender(renderer,scene,camera);
  assert.equal(nested,1);assert.equal(calls.length,1);
  mirror.matrixWorld.makeTranslation(0,25,-4);tex.elements[15]=-1;
  mirror.onBeforeRender(renderer,scene,camera);
  assert.equal(nested,2);assert.equal(calls.length,1);
});

test('finite local light shortcut leaves shadowed, projected and non-PBR loops on stock guards',async()=>{
  const {ShaderChunk}=await import('three');
  const {finiteLightShader}=await import('./src/finite-light-shader.js');
  const stock=ShaderChunk.lights_fragment_begin, fast=finiteLightShader(stock);
  assert.notEqual(stock,fast);
  assert.equal(finiteLightShader('unexpected shader source'),'unexpected shader source');
  assert.equal(finiteLightShader(stock.replace('spotLight = spotLights[ i ];','changed')),stock.replace('spotLight = spotLights[ i ];','changed'));
  assert.equal((fast.match(/vec3 arbuzLightOffset/g)||[]).length,2);
  assert.ok(fast.includes('defined( STANDARD ) && NUM_POINT_LIGHT_SHADOWS == 0'));
  assert.ok(fast.includes('defined( STANDARD ) && NUM_SPOT_LIGHT_SHADOWS == 0 && NUM_SPOT_LIGHT_MAPS == 0'));
  assert.equal(fast.slice(fast.indexOf('#if ( NUM_DIR_LIGHTS')),stock.slice(stock.indexOf('#if ( NUM_DIR_LIGHTS')));
  for(const cutoff of [3.8,4.35,6.4,8.8,9.5,10,13.3,17]){
    for(const scale of [.9999,1,1.00003,1.00008,1.00011,1.08,2,30]){
      const r=cutoff*scale,limit=cutoff*cutoff*1.0002;
      const window=Math.max(0,1-(r/cutoff)**4)**2;
      if(r*r>limit)assert.equal(window,0);
      else if(scale<1)assert.ok(window>0);
    }
  }
});

test('wet reflection prunes only rigid detail outside its expanded scissor and restores it',async()=>{
  const {wetReflectionPatches,installWetReflectionWindow}=await import('./src/environment/reflection-window.js');
  const mask=new T.DataTexture(new Uint8Array(20*20*4),20,20,T.RGBAFormat);
  mask.image.data[(10*20+10)*4]=255;mask.minFilter=mask.magFilter=T.LinearFilter;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1.5,.1,90);
  const virtual=camera.clone(),target=new T.WebGLRenderTarget(570,380);
  const details=new T.Group();details.name='Village: connected working yards';scene.add(details);
  const add=(x,shadow=false)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(.07,.07,.07),new T.MeshStandardMaterial());
    mesh.position.set(x,0,-4);mesh.castShadow=shadow;details.add(mesh);return mesh;
  };
  const visible=add(0),off=add(1.9),shadow=add(-1.9,true),changed=add(-1.8),already=add(1.8);
  already.visible=false;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);virtual.updateMatrixWorld(true);
  const tex=new T.Matrix4().set(.1,0,0,.5,0,.1,0,3,0,0,1,0,0,0,0,1);
  const mirror={camera:virtual,getRenderTarget:()=>target,matrixWorld:new T.Matrix4().makeTranslation(0,25,-4),
    material:{uniforms:{rainMask:{value:mask},textureMatrix:{value:tex}}},onBeforeRender(r,s){
      s.onBeforeRender(r,s,virtual,target);
      assert.equal(target.scissorTest,true);assert.equal(visible.visible,true);assert.equal(off.visible,false);
      assert.equal(shadow.visible,true);assert.equal(changed.visible,true);assert.equal(already.visible,false);
      s.onAfterRender(r,s,virtual);
      assert.equal(off.visible,true);
    }};
  const renderer={xr:{isPresenting:false},setRenderTarget(){}};
  installWetReflectionWindow(T,scene,mirror,wetReflectionPatches(T,mask,2));
  changed.geometry.attributes.position.needsUpdate=true;
  scene.onBeforeRender(renderer,scene,camera,null);assert.equal(off.visible,true);
  mirror.onBeforeRender(renderer,scene,camera);
  assert.equal(target.scissorTest,false);assert.equal(off.visible,true);assert.equal(already.visible,false);
});
