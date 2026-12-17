import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createExploreCamera} from './src/explore-camera.js';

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
