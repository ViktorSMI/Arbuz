import test from 'node:test';
import assert from 'node:assert/strict';
import {bindPlayPointer} from './src/play-pointer.js';

function fixture(locked){
  const listeners=(target={})=>Object.assign(target,{routes:new Map(),
    addEventListener(type,fn){const list=this.routes.get(type)||[];list.push(fn);this.routes.set(type,list);},
    emit(type,event={}){for(const fn of this.routes.get(type)||[])
      fn({type,target:this,preventDefault(){},pointerType:'mouse',pointerId:1,clientX:20,clientY:20,...event});}});
  const doc=listeners(),canvas=listeners(),button=new Set(),edges=[],looks=[];
  if(locked) doc.pointerLockElement=canvas;
  doc.exitPointerLock=()=>{doc.pointerLockElement=null;doc.emit('pointerlockchange');};
  const input=bindPlayPointer(doc,canvas,{active:()=>true,look:(...d)=>looks.push(d),
    press(code){if(!button.has(code))edges.push(code);button.add(code);},release:code=>button.delete(code),
    tap:code=>edges.push(code),clearPresses:()=>{edges.length=0;}});
  doc.emit('pointerlockchange');
  doc.emit('pointerlockerror');
  return {doc,canvas,button,edges,looks,input,mouse(type,btn,target=canvas){
    doc.emit(type,{target,button:btn});}};
}
for(const locked of [true,false]){
  for(const first of [0,2]){
    for(const releaseFirst of [0,2]){
      test(`${locked?'locked':'fallback'} chord ${first} then ${2-first}; release ${releaseFirst} first`,()=>{
        const f=fixture(locked),{canvas,button,edges}=f;
        canvas.emit('pointerdown',{button:first});
        f.mouse('mousedown',first);f.mouse('mousedown',2-first);
        assert.equal(button.has('KeyK'),true);
        assert.equal(button.has('KeyJ'),locked);
        f.mouse('mouseup',releaseFirst,f.doc);
        assert.equal(button.has('KeyK'),releaseFirst===0);
        assert.equal(button.has('KeyJ'),locked&&releaseFirst===2);
        canvas.emit('pointerup',{button:2-releaseFirst});
        f.mouse('mouseup',2-releaseFirst);
        assert.equal(button.size,0);
        assert.deepEqual([...edges].sort(),['KeyJ','KeyK']);
      });
    }
  }
}
test('middle toggles once, drag does not attack, Escape and blur clear pending mouse',()=>{
  const f=fixture(false),{doc,canvas,edges,looks,button,input}=f;
  f.mouse('mousedown',2);f.mouse('mousedown',0);f.mouse('mousedown',1);
  doc.emit('mousemove',{target:canvas,clientX:31,clientY:32});
  f.mouse('mouseup',1);f.mouse('mouseup',0);f.mouse('mouseup',2,doc);
  assert.deepEqual(edges,['KeyK','KeyQ']);assert.deepEqual(looks,[[11,12]]);
  assert.equal(button.size,0);
  f.mouse('mousedown',2);doc.emit('keydown',{key:'Escape'});f.mouse('mouseup',2);
  assert.deepEqual(edges,[]);assert.equal(button.size,0);
  f.mouse('mousedown',0);f.mouse('mouseup',0);assert.deepEqual(edges,[]); // Recapture only.
  f.mouse('mousedown',2);input.clear();assert.deepEqual(edges,[]);assert.equal(button.size,0);
});
test('touch tap fires once, drag/cancel and compatibility mouse do not attack',()=>{
  const {doc,canvas,edges,looks}=fixture(false);
  const touch={pointerType:'touch',pointerId:9,button:0};
  canvas.emit('pointerdown',touch);canvas.emit('pointerup',touch);
  const compat={target:canvas,button:0,sourceCapabilities:{firesTouchEvents:true}};
  doc.emit('mousedown',compat);doc.emit('mouseup',compat);
  canvas.emit('pointerdown',touch);
  canvas.emit('pointermove',{...touch,clientY:32});canvas.emit('pointerup',{...touch,clientY:32});
  canvas.emit('pointerdown',touch);canvas.emit('pointercancel',touch);
  assert.deepEqual(edges,['KeyJ']);assert.deepEqual(looks,[[0,12]]);
});
