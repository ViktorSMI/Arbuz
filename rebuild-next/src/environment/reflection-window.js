// Keep the reflector's resolution and projection. Shade only texels that
// the visible wet mask can read, including linear filtering and ripples.
export function wetReflectionPatches(T,mask,span){
  const {data,width,height}=mask.image,patches=[];
  const block=20;
  for(let y=0;y<height;y+=block)for(let x=0;x<width;x+=block){
    let x0=width,y0=height,x1=-1,y1=-1;
    for(let j=y;j<Math.min(y+block,height);j++)for(let i=x;i<Math.min(x+block,width);i++){
      if(data[(j*width+i)*4]===0)continue;
      x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j);
    }
    if(x1<0)continue;
    // A texel's bilinear footprint extends to the neighboring centers.
    const lo=(i,n)=>span*(Math.max(0,i-1)/n-.5);
    const hi=(i,n)=>span*(Math.min(n,i+2)/n-.5);
    patches.push(new T.Box3(
      new T.Vector3(lo(x0,width),-25-hi(y1,height),0),
      new T.Vector3(hi(x1,width),-25-lo(y0,height),0)
    ));
  }
  return patches;
}

export function installWetReflectionWindow(T,scene,mirror,patches,mainCamera){
  const target=mirror.getRenderTarget(),texMatrix=mirror.material.uniforms.textureMatrix.value;
  const geometry=mirror.geometry, originalMask=mirror.material.uniforms.rainMask?.value,maskVersion=originalMask?.version;
  const beforeMirror=mirror.onBeforeRender,beforeScene=scene.onBeforeRender;
  const visible=[],vp=new T.Matrix4(),frustum=new T.Frustum(),worldBox=new T.Box3();
  const q=new T.Vector4(),oldScissor=new T.Vector4();
  // Limit this first pass to authored, rigid detail. Instanced boxes
  // include every piece. Dynamic wind cloth, grit and lights never
  // participate. The unchanged view frustum still handles depth clipping.
  const staticDetails=[];
  const candidateGroups=['Eighth sector: wind saddle pass','Village: connected working yards','Old kiln: ember refuge','West village: crypt entry'];
  // Only authored position-preserving surfaces are eligible. Use
  // their current world bounds for the mirror's existing pixel window.
  const exactNames=['North: joined distant mountain terrain','East bend ironstone: laminated shelves, talus and bracken'];
  const candidateMeshes=candidateGroups.flatMap(name=>scene.getObjectByName(name)?.children??[]);
  const orchardNames=new Set(['Gnarled orchard limbs','Arcing sedges','Distant orchard boughs']);
  const orchard=scene.getObjectByName('The drowned conservatory');
  const orchardMeshes=orchard?.children.filter(mesh=>mesh.isInstancedMesh&&orchardNames.has(mesh.name))??[];
  const orchardSet=new Set(orchardMeshes);
  candidateMeshes.push(...orchardMeshes);
  scene.getObjectByName('First north district')?.traverse(mesh=>{
    if(mesh.name==='Pine trunks'||mesh.name==='Pine branches')candidateMeshes.push(mesh);
  });
  for(const name of exactNames){
    const mesh=scene.getObjectByName(name);
    if(mesh)candidateMeshes.push(mesh);
  }
  for(const mesh of candidateMeshes){
    const g=mesh.geometry,p=g?.attributes.position,m=mesh.material;
    if(!mesh.isMesh||!p||!m?.isMeshStandardMaterial||m.displacementMap||
      mesh.children.length||(mesh.castShadow&&!orchardSet.has(mesh))||p.usage!==T.StaticDrawUsage||
      Object.keys(g.morphAttributes).length)continue;
    if(mesh.isInstancedMesh){if(!mesh.boundingBox)mesh.computeBoundingBox();}
    else if(!g.boundingBox)g.computeBoundingBox();
    const box=(mesh.isInstancedMesh?mesh.boundingBox:g.boundingBox).clone();
    if(box.isEmpty())continue;
    staticDetails.push({mesh,g,p,m,box,orchardCaster:orchardSet.has(mesh),version:p.version,count:mesh.count,instance:mesh.instanceMatrix?.version});
  }
  const crop=new T.Matrix4(),narrow=new T.Matrix4(),cut=new T.Frustum(),hidden=[];
  function restore(){for(const mesh of hidden)mesh.visible=true;hidden.length=0;}
  const previousAfter=scene.onAfterRender;
  scene.onAfterRender=function(renderer,s,camera,...args){
    if(active&&camera===mirror.camera)restore();
    previousAfter.call(this,renderer,s,camera,...args);
  };
  let active=false;
  mirror.onBeforeRender=function(renderer,renderScene,camera,...args){
    // Future geometry or filtered masks should fall back to the original.
    const mask=this.material.uniforms.rainMask?.value;
    if(!mask||mask!==originalMask||mask.version!==maskVersion||this.geometry!==geometry||
       mask.generateMipmaps||mask.minFilter!==T.LinearFilter||mask.magFilter!==T.LinearFilter||
       mask.wrapS!==T.ClampToEdgeWrapping||mask.wrapT!==T.ClampToEdgeWrapping||mask.anisotropy>1||
       renderer.xr.isPresenting||!patches.length){
      return beforeMirror.call(this,renderer,renderScene,camera,...args);
    }
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
    visible.length=0;
    for(const patch of patches){
      worldBox.copy(patch).applyMatrix4(this.matrixWorld).expandByScalar(.001);
      if(frustum.intersectsBox(worldBox))visible.push(patch);
    }
    if(!visible.length&&!this.forceUpdate)return;
    const was=target.scissorTest;oldScissor.copy(target.scissor);
    const worldAuto=scene.matrixWorldAutoUpdate;
    // The ordinary main pass has already resolved this scene's transforms.
    // Our render hooks only change draw ranges, visibility and materials;
    // the Reflector still updates its separate virtual camera as usual.
    const reuseWorld=worldAuto&&renderScene===scene&&camera===mainCamera&&
      visible.length>0&&renderer.getRenderTarget()===null;
    active=true;
    if(reuseWorld)scene.matrixWorldAutoUpdate=false;
    try{return beforeMirror.call(this,renderer,renderScene,camera,...args);}
    finally{
      if(reuseWorld)scene.matrixWorldAutoUpdate=worldAuto;
      restore();active=false;target.scissorTest=was;target.scissor.copy(oldScissor);
    }
  };
  scene.onBeforeRender=function(renderer,s,camera,currentTarget){
    beforeScene.call(this,renderer,s,camera,currentTarget);
    if(!active||currentTarget!==target||camera!==mirror.camera||!visible.length)return;
    let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity;
    for(const {min,max} of visible)for(const x of [min.x,max.x])for(const y of [min.y,max.y]){
      q.set(x,y,0,1).applyMatrix4(texMatrix);
      // The corners bound the whole patch when all perspective W are positive.
      // Give the original full target to a patch straddling the eye plane.
      if(!Number.isFinite(q.x+q.y+q.w)||q.w<=.0001)return;
      const u=q.x/q.w,v=q.y/q.w;
      minU=Math.min(minU,u);minV=Math.min(minV,v);maxU=Math.max(maxU,u);maxV=Math.max(maxV,v);
    }
    const w=target.width,h=target.height;
    // Max shader ripple + split sample is .00318 UV, then bilinear filtering.
    const clamp=(v)=>Math.max(.003,Math.min(.997,v));
    const px=Math.ceil(.0033*w)+2,py=Math.ceil(.0033*h)+2;
    const x0=Math.max(0,Math.floor(clamp(minU)*w)-px),x1=Math.min(w,Math.ceil(clamp(maxU)*w)+px);
    const y0=Math.max(0,Math.floor(clamp(minV)*h)-py),y1=Math.min(h,Math.ceil(clamp(maxV)*h)+py);
    if(x1<=x0||y1<=y0||(x1-x0)*(y1-y0)>.96*w*h)return;
    target.scissor.set(x0,y0,x1-x0,y1-y0);
    target.scissorTest=true;
    // Use the render target's physical pixels, independent of browser DPR.
    renderer.setRenderTarget(target);
    const viewport=target.viewport;
    if(camera.coordinateSystem!==T.WebGLCoordinateSystem||camera.reversedDepth||
      viewport.x!==0||viewport.y!==0||viewport.z!==w||viewport.w!==h)return;
    // Build a frustum for culling only. The source projection, oblique
    // clip plane, and physical scissor used by WebGL stay unchanged.
    const l=2*(x0-1)/w-1,r=2*(x1+1)/w-1,b=2*(y0-1)/h-1,t=2*(y1+1)/h-1;
    crop.set(2/(r-l),0,0,-(r+l)/(r-l),0,2/(t-b),0,-(t+b)/(t-b),
      0,0,1,0,0,0,0,1);
    narrow.copy(crop).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    cut.setFromProjectionMatrix(narrow,camera.coordinateSystem,camera.reversedDepth);
    // Reflector stops updating shadows while it draws. If the renderer
    // must rebuild a shadow map anyway, don't hide any of its casters.
    const reuseShadows=renderer.shadowMap?.autoUpdate===false&&renderer.shadowMap?.needsUpdate===false;
    for(const {mesh,g,p,m,box,orchardCaster,version,count,instance} of staticDetails){
      if(!mesh.visible||(mesh.castShadow&&!(orchardCaster&&reuseShadows))||mesh.geometry!==g||g.attributes.position!==p||
        p.version!==version||mesh.count!==count||mesh.instanceMatrix?.version!==instance||
        mesh.material!==m||m.displacementMap)continue;
      worldBox.copy(box).applyMatrix4(mesh.matrixWorld).expandByScalar(.04);
      if(!Number.isFinite(worldBox.min.x+worldBox.min.y+worldBox.min.z+
        worldBox.max.x+worldBox.max.y+worldBox.max.z))continue;
      if(!cut.intersectsBox(worldBox)){
        hidden.push(mesh);mesh.visible=false;
      }
    }
  };
}
