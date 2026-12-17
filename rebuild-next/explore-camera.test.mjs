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
