// Immutable orchard batches are drawn once into a static depth target.
// Seed the ordinary PCF map with that depth, then let Three draw the moving
// casters over it. The shader still reads one combined map; separately
// filtering static and dynamic shadows would not give the same edge.
export function installStaticOrchardShadow(T,r,scene,camera,sun,orchard,eligible){
  if(T.REVISION!=='182')return; // Scoped to Three r182 framebuffer bookkeeping.
  const shadow=sun.shadow,api=r.shadowMap,render=api.render,gl=r.getContext();
  const source=orchard.children.filter(o=>o.isInstancedMesh&&o.castShadow&&!o.children.length);
  const staticSet=new Set(source),off=[];
  let live=null,cached=null,depthFailed=false;
  function drop(){cached?.dispose();cached=null;live=null;}
  r.domElement.addEventListener('webglcontextlost',drop);
  function toggle(o){
    if(o.castShadow){off.push(o);o.castShadow=false;}
  }
  function restore(){
    for(const o of off)o.castShadow=true;
    off.length=0;
  }

  api.render=function(lights,s,c){
    if(s!==scene||c!==camera||r.getRenderTarget()!==null)
      return render.call(this,lights,s,c);
    if(depthFailed||!eligible()||!api.enabled||!api.autoUpdate||!source.length||
       api.type!==T.PCFShadowMap||lights.length!==1||lights[0]!==sun||
       r.xr.isPresenting||!orchard.visible||!shadow.autoUpdate||
       !shadow.map?.depthTexture||shadow.map.samples!==0||r.localClippingEnabled){
      drop();
      return render.call(this,lights,s,c);
    }
    const current=shadow.map,first=live!==current;
    const clear=r.clear;
    function seed(...args){
      if(r.getRenderTarget()!==current)return clear.apply(this,args);
      clear.call(this,true,false,true);
      // A depth-only copy between identical non-MSAA shadow attachments.
      // Keep the draw binding intact. Three's generic texture copier queries
      // unpack state and rebinds both FBOs even for an initialized depth copy.
      try{
        const src=r.properties.get(cached).__webglFramebuffer,dst=r.properties.get(current).__webglFramebuffer;
        if(!src||!dst||Array.isArray(dst)||Array.isArray(src))throw new Error('Unexpected shadow target');
        r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,src);
        try{gl.blitFramebuffer(0,0,current.width,current.height,0,0,current.width,current.height,gl.DEPTH_BUFFER_BIT,gl.NEAREST);}
        finally{r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);}
        if(first&&gl.getError()!==gl.NO_ERROR)throw new Error('Shadow depth copy unavailable');
      }finally{r.setRenderTarget(current);}
    }
    try{
      if(first){
        drop();cached=current.clone();shadow.map=cached;
        try{
          s.traverseVisible(o=>{if(!staticSet.has(o))toggle(o);});
          render.call(this,lights,s,c);
        }finally{
          shadow.map=current;restore();
        }
        live=current;
      }
      for(const o of source)toggle(o);
      r.clear=seed;
      return render.call(this,lights,s,c);
    }catch{
      depthFailed=true;drop();r.setRenderTarget(null);
    }finally{
      r.clear=clear;restore();
    }
    return render.call(this,lights,s,c);
  };
}
