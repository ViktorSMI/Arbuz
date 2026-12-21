// Reuse depth, not shading. The same shadow/depth textures and light matrix
// remain active; only repeat submissions of the unchanged depth scene stop.
export function installSunShadowReuse(T,renderer,scene,mainCamera,sun,canReuse,unculledCape){
  const shadow=sun.shadow, previous=scene.onBeforeRender, pending=[], saved=[];
  const stencil=[], lightState=[], capeBounds=new T.Box3();
  let lastMap=null;
  const beforeDefault=T.Object3D.prototype.onBeforeShadow;
  const afterDefault=T.Object3D.prototype.onAfterShadow;
  function invalidate(){
    saved.length=0;lightState.length=0;lastMap=null;
    shadow.autoUpdate=true;
  }
  renderer.domElement.addEventListener('webglcontextlost',invalidate);
  renderer.domElement.addEventListener('webglcontextrestored',invalidate);

  // The hero's CPU-posed cape opts out of ordinary view culling. It is
  // therefore submitted by Three even if every vertex is clipped by the sun.
  // Exclude ONLY that known unculled mesh, using all current cloth vertices.
  // Do not change castShadow, render culling, or the underlying geometry.
  function outsideCape(object,frustum){
    if(object!==unculledCape||object.frustumCulled||!object.isMesh||object.isInstancedMesh||
       object.isSkinnedMesh||object.morphTargetInfluences||object.customDepthMaterial||
       object.onBeforeShadow!==beforeDefault||object.onAfterShadow!==afterDefault||
       Array.isArray(object.material)||object.material.isShaderMaterial||
       object.material.displacementMap)return false;
    const points=object.geometry.attributes.position;
    if(!points?.count)return false;
    capeBounds.setFromBufferAttribute(points).applyMatrix4(object.matrixWorld).expandByScalar(.03);
    const {min,max}=capeBounds;
    return Number.isFinite(min.x+min.y+min.z+max.x+max.y+max.z)&&!frustum.intersectsBox(capeBounds);
  }
  function scan(object,camera,frustum,out){
    if(!object.visible)return true;
    if(object.castShadow&&!outsideCape(object,frustum)&&(object.isMesh||object.isLine||object.isPoints)&&
      object.layers.test(camera.layers)&&(!object.frustumCulled||frustum.intersectsObject(object))){
      const {material,geometry}=object;
      // This game uses rigid primitives/instances. For a custom shadow driver,
      // skinning, morphs, clipping, or multi-material geometry let Three redraw.
      if(!geometry||!material||Array.isArray(material)||object.customDepthMaterial||
        !object.isMesh||object.isSkinnedMesh||object.morphTargetInfluences||material.isShaderMaterial||
        object.onBeforeShadow!==beforeDefault||object.onAfterShadow!==afterDefault||
        material.clipShadows||material.displacementMap)return false;
      if(material.visible){
        out.push(object,geometry,material,material.version,material.side,material.shadowSide,
          material.wireframe,material.wireframeLinewidth,material.alphaTest,material.alphaToCoverage,
          geometry.drawRange.start,geometry.drawRange.count);
        for(const e of object.matrixWorld.elements)out.push(e);
        for(const key of ['position','uv','uv1','uv2','uv3']){
          const attr=geometry.attributes[key];out.push(attr,attr?.version,attr?.data?.version);
        }
        out.push(geometry.index,geometry.index?.version,object.instanceMatrix,
          object.instanceMatrix?.version,object.count);
        if(material.alphaTest>0||material.alphaToCoverage){
          for(const tex of [material.map,material.alphaMap]){
            if(tex?.isVideoTexture)return false;
            out.push(tex,tex?.version,tex?.channel);
            if(tex){
              if(tex.matrixAutoUpdate)tex.updateMatrix();
              for(const e of tex.matrix.elements)out.push(e);
            }
          }
        }
      }
    }
    for(const child of object.children)if(!scan(child,camera,frustum,out))return false;
    return true;
  }
  function same(a,b){
    if(a.length!==b.length)return false;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
    return true;
  }
  // Three runs this after updating scene matrices and before walking shadows.
  // Nested reflector render targets are never responsible for our cache.
  scene.onBeforeRender=function(r,s,c,target){
    previous.call(this,r,s,c,target);
    if(c!==mainCamera||target!==null)return;
    if(!canReuse()||!r.shadowMap.enabled||!r.shadowMap.autoUpdate||
      r.shadowMap.type!==T.PCFShadowMap||!sun.visible||!sun.castShadow||
      !sun.layers.test(c.layers)){
      invalidate();return;
    }
    shadow.updateMatrices(sun);
    pending.length=stencil.length=0;
    if(!scan(scene,c,shadow.getFrustum(),pending)){invalidate();return;}
    stencil.push(shadow.mapSize.x,shadow.mapSize.y,c.layers.mask);
    for(const e of shadow.matrix.elements)stencil.push(e);
    const unchanged=shadow.map!==null&&shadow.map===lastMap&&
      same(pending,saved)&&same(stencil,lightState);
    shadow.autoUpdate=false;
    if(!unchanged)shadow.needsUpdate=true;
    lastMap=shadow.map;
    saved.length=0;lightState.length=0;
    for(const v of pending)saved.push(v);
    for(const v of stencil)lightState.push(v);
  };
  return {invalidate};
}
