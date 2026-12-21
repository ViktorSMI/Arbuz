// Some broad, shallow static batches still have very large Three bounding
// spheres. Add an enclosing AABB rejection to those exact original meshes;
// every submitted batch, instance, shader, and material stays untouched.
export function installDistrictStaticBounds(T,scene,meshes){
  const items=meshes.map(mesh=>{
    const g=mesh.geometry,position=g.attributes.position;
    if(mesh.isInstancedMesh){if(!mesh.boundingBox)mesh.computeBoundingBox();}
    else if(!g.boundingBox)g.computeBoundingBox();
    const box=(mesh.isInstancedMesh?mesh.boundingBox:g.boundingBox).clone();
    return {mesh,g,position,version:position.version,count:mesh.count,instances:mesh.instanceMatrix?.version,box};
  });
  const clip=new T.Matrix4(),frustum=new T.Frustum(),worldBox=new T.Box3();
  const previousBefore=scene.onBeforeRender,previousAfter=scene.onAfterRender;
  // Aux/reflector passes retain original visibility even if a future
  // renderer enters them while an outer main render is in progress.
  const snapshots=[];
  let depth=0;
  scene.onBeforeRender=function(renderer,s,camera,target){
    previousBefore.call(this,renderer,s,camera,target);
    const saved=snapshots[depth]??=(new Array(items.length));
    for(let i=0;i<items.length;i++)saved[i]=items[i].mesh.visible;
    depth++;
    const baseline=snapshots[0];
    const main=target===null&&!renderer.xr?.isPresenting&&camera.coordinateSystem===T.WebGLCoordinateSystem;
    let valid=false;
    if(main){
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
      valid=frustum.planes.every(({normal:n,constant:c})=>Number.isFinite(n.x+n.y+n.z+c));
    }
    for(let i=0;i<items.length;i++){
      const {mesh,g,position,version,count,instances,box}=items[i];
      if(!baseline[i]){mesh.visible=false;continue;}
      let parent=mesh.parent;
      while(parent&&parent.visible)parent=parent.parent;
      if(!valid||parent||mesh.castShadow||mesh.geometry!==g||g.attributes.position!==position||
        position.version!==version||mesh.count!==count||mesh.instanceMatrix?.version!==instances||
        box.isEmpty()){
        mesh.visible=true;continue;
      }
      worldBox.copy(box).applyMatrix4(mesh.matrixWorld).expandByScalar(.035);
      const {min,max}=worldBox;
      mesh.visible=!Number.isFinite(min.x+min.y+min.z+max.x+max.y+max.z)||frustum.intersectsBox(worldBox);
    }
  };
  scene.onAfterRender=function(...args){
    if(depth>0){
      const saved=snapshots[--depth];
      for(let i=0;i<items.length;i++)items[i].mesh.visible=saved[i];
    }
    previousAfter.apply(this,args);
  };
}
