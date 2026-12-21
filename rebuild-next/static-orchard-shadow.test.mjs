import assert from 'node:assert/strict';
import test from 'node:test';
import {installStaticOrchardShadow} from './src/static-orchard-shadow.js';

function fixture(){
  const T={PCFShadowMap:3,REVISION:'182'};
  const actor={name:'actor',castShadow:true}, batches=[1,2].map(i=>({
    name:'batch'+i, isInstancedMesh:true,castShadow:true,children:[]
  }));
  const orchard={visible:true,children:batches},casters=[actor,...batches];
  const scene={traverseVisible:fn=>casters.forEach(fn)},camera={},events={};
  const log=[],renders=[];
  let target=null,broken=false,active=true;
  const map=name=>({
    name,width:1024,height:1024,depthTexture:{name},samples:0,
    clone(){return map(name+'-cache');},dispose(){log.push(['dispose',name]);}
  });
  const sun={shadow:{autoUpdate:true,map:map('live')}};
  let readSource=null;
  const renderer={
    properties:{get:m=>({__webglFramebuffer:m})},
    state:{bindFramebuffer(_kind,m){readSource=m;}},
    xr:{isPresenting:false},domElement:{addEventListener:(name,fn)=>events[name]=fn},
    getContext:()=>({NO_ERROR:0,READ_FRAMEBUFFER:4,DEPTH_BUFFER_BIT:8,NEAREST:1,getError:()=>broken?1282:0,
      blitFramebuffer(){log.push(['copy',readSource.name,target.name]);}}),
    getRenderTarget:()=>target,setRenderTarget:v=>target=v,
    clear(...args){log.push(['clear',target.name,...args]);},
    shadowMap:{enabled:true,autoUpdate:true,type:3,render(_l,_s,_c){
      const prev=target;
      target=sun.shadow.map;renderer.clear();
      renders.push([target.name,casters.filter(o=>o.castShadow).map(o=>o.name)]);
      target=prev;
    }}
  };
  const clear=renderer.clear;
  installStaticOrchardShadow(T,renderer,scene,camera,sun,orchard,()=>active);
  return {sun,renderer,log,renders,casters,clear,events,frame:(c=camera)=>renderer.shadowMap.render([sun],scene,c),
    map,breakCopy:()=>broken=true,leave:()=>active=false};
}

test('stock PCF map combines cached orchard and live casters before sampling',()=>{
  const f=fixture();f.frame();f.frame();
  assert.deepEqual(f.renders,[['live-cache',['batch1','batch2']],['live',['actor']],['live',['actor']]]);
  assert.deepEqual(f.log,[['clear','live-cache'],['clear','live',true,false,true],['copy','live-cache','live'],
    ['clear','live',true,false,true],['copy','live-cache','live']]);
  assert.equal(f.renderer.clear,f.clear);
  assert.equal(f.renderer.getRenderTarget(),null);
  assert.ok(f.casters.every(o=>o.castShadow));
});

test('auxiliary render is stock, resize rebuilds cached depth, leaving combat frees it',()=>{
  const f=fixture();f.frame();f.frame({});
  assert.deepEqual(f.renders.at(-1),['live',['actor','batch1','batch2']]);
  f.sun.shadow.map=f.map('resized');f.frame();
  assert.deepEqual(f.renders.slice(-2),[['resized-cache',['batch1','batch2']],['resized',['actor']]]);
  f.leave();f.frame();f.frame();
  assert.deepEqual(f.renders.at(-1),['resized',['actor','batch1','batch2']]);
  assert.deepEqual(f.log.filter(x=>x[0]==='dispose'),[['dispose','live-cache'],['dispose','resized-cache']]);
});

test('unsupported depth blit restores stock shadows in the same frame',()=>{
  const f=fixture();f.breakCopy();f.frame();f.frame();
  assert.deepEqual(f.renders,[['live-cache',['batch1','batch2']],['live',['actor','batch1','batch2']],['live',['actor','batch1','batch2']]]);
  assert.equal(f.log.filter(x=>x[0]==='copy').length,1);
  assert.equal(f.renderer.clear,f.clear);
  assert.equal(f.renderer.getRenderTarget(),null);
  assert.ok(f.casters.every(o=>o.castShadow));
});
