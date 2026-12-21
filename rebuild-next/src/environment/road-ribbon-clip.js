// Render-only trim for the existing two-sided transparent road ribbons.
// Never reorder transparent triangles: only omit provably out-of-view
// ordered prefixes/suffixes, in this render camera (including mirrors).
export function installRoadRibbonClip(T,mesh){
  const geometry=mesh.geometry,index=geometry.index,positions=geometry.attributes.position;
  if(!index||!positions||index.count%3!==0)return;
  // Stock indices are already consecutive road samples. Small contiguous
  // strips keep close bounds without per-frame index work or new GPU data.
  const stride=432,blocks=[],point=new T.Vector3();
  for(let start=0;start<index.count;start+=stride){
    const end=Math.min(start+stride,index.count),box=new T.Box3();
    for(let i=start;i<end;i++)box.expandByPoint(point.fromBufferAttribute(positions,index.getX(i)));
    box.expandByScalar(.035);
    blocks.push({box,start,end});
  }
  const mat=new T.Matrix4(),frustum=new T.Frustum();
  const before=mesh.onBeforeRender,after=mesh.onAfterRender,original={...geometry.drawRange};
  mesh.onBeforeRender=function(renderer,scene,camera,g,material,group){
    before.call(this,renderer,scene,camera,g,material,group);
    if(renderer.xr?.isPresenting||camera.coordinateSystem!==T.WebGLCoordinateSystem)return;
    mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
    frustum.setFromProjectionMatrix(mat,camera.coordinateSystem,camera.reversedDepth);
    for(const {normal:n,constant:c} of frustum.planes)
      if(!Number.isFinite(n.x+n.y+n.z+c))return;
    let first=0,last=blocks.length-1;
    while(first<blocks.length&&!frustum.intersectsBox(blocks[first].box))first++;
    if(first===blocks.length){g.setDrawRange(0,0);return;}
    while(last>first&&!frustum.intersectsBox(blocks[last].box))last--;
    const a=Math.max(original.start,blocks[first].start);
    const b=Math.min(original.start+original.count,blocks[last].end);
    g.setDrawRange(a,Math.max(0,b-a));
  };
  mesh.onAfterRender=function(renderer,scene,camera,g,material,group){
    g.setDrawRange(original.start,original.count);
    after.call(this,renderer,scene,camera,g,material,group);
  };
}
