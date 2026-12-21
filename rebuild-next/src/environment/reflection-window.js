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

export function installWetReflectionWindow(T,scene,mirror,patches){
  const target=mirror.getRenderTarget(),texMatrix=mirror.material.uniforms.textureMatrix.value;
  const geometry=mirror.geometry, originalMask=mirror.material.uniforms.rainMask?.value,maskVersion=originalMask?.version;
  const beforeMirror=mirror.onBeforeRender,beforeScene=scene.onBeforeRender;
  const visible=[],vp=new T.Matrix4(),frustum=new T.Frustum(),worldBox=new T.Box3();
  const q=new T.Vector4(),oldScissor=new T.Vector4();
  let active=false;
  mirror.onBeforeRender=function(renderer,scene,camera,...args){
    // Future geometry or filtered masks should fall back to the original.
    const mask=this.material.uniforms.rainMask?.value;
    if(!mask||mask!==originalMask||mask.version!==maskVersion||this.geometry!==geometry||
       mask.generateMipmaps||mask.minFilter!==T.LinearFilter||mask.magFilter!==T.LinearFilter||
       mask.wrapS!==T.ClampToEdgeWrapping||mask.wrapT!==T.ClampToEdgeWrapping||mask.anisotropy>1||
       renderer.xr.isPresenting||!patches.length){
      return beforeMirror.call(this,renderer,scene,camera,...args);
    }
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
    visible.length=0;
    for(const patch of patches){
      worldBox.copy(patch).applyMatrix4(this.matrixWorld).expandByScalar(.001);
      if(frustum.intersectsBox(worldBox))visible.push(patch);
    }
    if(!visible.length&&!this.forceUpdate)return;
    const was=target.scissorTest;oldScissor.copy(target.scissor);
    active=true;
    try{return beforeMirror.call(this,renderer,scene,camera,...args);}
    finally{active=false;target.scissorTest=was;target.scissor.copy(oldScissor);}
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
  };
}
