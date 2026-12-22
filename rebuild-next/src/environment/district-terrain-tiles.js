/* Fixed district chunks, not a 50-km streaming implementation.
   Fine/full-grid tile rims are shared even with the sparse-center LOD, so both
   sides have exactly the same vertices and direct edges (no skirts). */
export function createTerrainTiles(T, group, config) {
  const {
    left,top,dx,dz,xSegments,zSegments,height,shade,material,
    columns=9,rows=6,tilesXStep=19,tilesZStep=17
  }=config;
  const nearRadius=1,maxDetail=(nearRadius*2+1)**2,tiles=[],lookup=new Map();
  const color=new T.Color();
  const mk=()=>({positions:[],colors:[],normals:[],uvs:[],indices:[]});
  function vertex(out,i,j){
    const x=left+i*dx,z=top+j*dz,y=height(x,z);
    const e=.07,dxH=(height(x+e,z)-height(x-e,z))/(2*e),dzH=(height(x,z+e)-height(x,z-e))/(2*e);
    const n=1/Math.hypot(dxH,1,dzH);
    shade(x,z,y,color);
    out.positions.push(x,y-.015,z);out.normals.push(-dxH*n,n,-dzH*n);
    out.colors.push(color.r,color.g,color.b);out.uvs.push(x*.26,z*.26);
    return out.positions.length/3-1;
  }
  function vertexAt(out,t,i,j){
    return vertex(out,t.x+i,t.z+j);
  }
  function geom(T,out){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(out.positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(out.normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(out.colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(out.uvs,2));
    return g;
  }
  // Fine samples that were already calculated for a coarse rim or node
  // use those same Float32 values, avoiding repeated height/normal/shading.
  const coarseStride=xSegments+1,coarseGrid=new Uint32Array(coarseStride*(zSegments+1));
  function sampleRow(t,out,j){
    const row=(t.z+j)*coarseStride+t.x;
    const a=coarseGeometry.attributes;
    const pos=a.position.array,nrm=a.normal.array,rgb=a.color.array,uv=a.uv.array;
    for(let i=0;i<=t.w;i++){
      const index=coarseGrid[row+i]-1;
      if(index<0){vertexAt(out,t,i,j);continue;}
      const k=index*3,u=index*2;
      out.positions.push(pos[k],pos[k+1],pos[k+2]);
      out.normals.push(nrm[k],nrm[k+1],nrm[k+2]);
      out.colors.push(rgb[k],rgb[k+1],rgb[k+2]);
      out.uvs.push(uv[u],uv[u+1]);
    }
  }
  function sampleFine(t){
    const out=mk(),nx=t.w,nz=t.h;
    for(let j=0;j<=nz;j++)sampleRow(t,out,j);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const a=j*(nx+1)+i,b=a+nx+1;out.indices.push(a,b,a+1,a+1,b,b+1);
    }
    return {position:new Float32Array(out.positions),normal:new Float32Array(out.normals),
      color:new Float32Array(out.colors),uv:new Float32Array(out.uvs),index:out.positions.length/3>65535?new Uint32Array(out.indices):new Uint16Array(out.indices)};
  }
  // Keep immutable *CPU* samples, not resident render meshes. An inactive
  // slot still disposes its GPU buffers; a return trip skips resampling.
  const fineCache=new Map(),fineLimit=32;
  let fineSamples=0;
  function fineData(t){
    let data=fineCache.get(t.key);
    if(data)fineCache.delete(t.key);
    else{data=sampleFine(t);fineSamples++;}
    fineCache.set(t.key,data);
    if(fineCache.size>fineLimit)fineCache.delete(fineCache.keys().next().value);
    return data;
  }
  function high(t){
    const d=fineData(t),g=new T.BufferGeometry();
    for(const name of ['position','normal','color','uv'])
      g.setAttribute(name,new T.BufferAttribute(d[name],name==='uv'?2:3));
    g.setIndex(new T.BufferAttribute(d.index,1));
    g.name='Fine terrain '+t.key;
    return g;
  }
  const coarseArrays=mk();
  function low(t){
    const points=new Map(), out=coarseArrays, indexStart=out.indices.length;
    const at=(i,j)=>{
      const key=i+':'+j;
      if(points.has(key))return points.get(key);
      const grid=Number.isInteger(i)&&Number.isInteger(j)?(t.z+j)*coarseStride+t.x+i:-1;
      // Adjacent tiles use the exact same global integer rim sample. Reuse
      // its vertex in the coarse buffer without changing any tile's faces.
      const existing=grid<0?0:coarseGrid[grid];
      const index=existing?existing-1:vertexAt(out,t,i,j);
      points.set(key,index);
      if(grid>=0&&!existing)coarseGrid[grid]=index+1;
      return index;
    };
    const step=4;
    for(let j=0;j<t.h;j+=step)for(let i=0;i<t.w;i+=step){
      const i1=Math.min(i+step,t.w),j1=Math.min(j+step,t.h),edge=[];
      // Same start and end corner on both cells, and *every* outer rim point.
      for(let v=j;v<j1;v+=i===0?1:j1-j)edge.push(at(i,v));
      for(let u=i;u<i1;u+=j1===t.h?1:i1-i)edge.push(at(u,j1));
      for(let v=j1;v>j;v-=i1===t.w?1:j1-j)edge.push(at(i1,v));
      for(let u=i1;u>i;u-=j===0?1:i1-i)edge.push(at(u,j));
      // Using an actual sampled midpoint also improves coarse hills/ridge profile.
      const c=at((i+i1)*.5,(j+j1)*.5);
      for(let k=0;k<edge.length;k++)out.indices.push(c,edge[k],edge[(k+1)%edge.length]);
    }
    t.coarse=out.indices.slice(indexStart);
  }
  for(let ix=0;ix<columns;ix++)for(let iz=0;iz<rows;iz++){
    const x=ix*tilesXStep,z=iz*tilesZStep,key=ix+':'+iz;
    const t={ix,iz,key,x,z,w:Math.min(tilesXStep,xSegments-x),h:Math.min(tilesZStep,zSegments-z)};
    if(t.w<=0||t.h<=0)continue;
    tiles.push(t);lookup.set(key,t);low(t);
  }
  // Contiguous draw ranges by longitudinal row. Boxes are derived from the
  // actual vertices (including sampled midpoints and visible edge profile).
  const farRows=Array.from({length:rows},()=>({box:new T.Box3(),tiles:[],start:0,end:0}));
  const vertexForRow=new T.Vector3();
  for(const t of tiles){
    const strip=farRows[t.iz];strip.tiles.push(t);
    for(const i of t.coarse)
      strip.box.expandByPoint(vertexForRow.fromArray(coarseArrays.positions,i*3));
  }
  for(const row of farRows)if(!row.box.isEmpty())row.box.expandByScalar(.035);
  const coarseGeometry=geom(T,coarseArrays);
  const activeIndices=new T.BufferAttribute(new Uint32Array(coarseArrays.indices.length),1);
  activeIndices.setUsage(T.DynamicDrawUsage);coarseGeometry.setIndex(activeIndices);
  const coarseMesh=new T.Mesh(coarseGeometry,material);
  coarseMesh.name='District: one combined far terrain mesh';coarseMesh.receiveShadow=true;group.add(coarseMesh);
  const blank=new T.BufferGeometry(),pool=[];
  for(let i=0;i<maxDetail;i++){
    const mesh=new T.Mesh(blank,material);
    mesh.name='District: reusable detailed tile '+i;mesh.receiveShadow=true;mesh.visible=false;group.add(mesh);
    pool.push({mesh,tile:null});
  }
  let active=new Set(),lastKey=null,built=0,disposed=0,capacity=0,selectedX=-1,selectedZ=-1;
  // Fine meshes already cover neighbouring tiles. Retain the tile centre if
  // the player is only just crossing an edge, especially when turning back.
  const stableCell=(pos,start,span,count,selected)=>{
    const raw=Math.max(0,Math.min(count-1,Math.floor((pos-start)/span)));
    if(selected<0||selected===raw)return raw;
    const pad=Math.min(.75,span*.08);
    if(raw>selected&&pos<start+(selected+1)*span+pad)return selected;
    if(raw<selected&&pos>=start+selected*span-pad)return selected;
    return raw;
  };
  function setCoarse(){
    let first=0;
    for(const row of farRows){
      row.start=first;
      for(const t of row.tiles)if(!active.has(t.key)){
        activeIndices.array.set(t.coarse,first);
        first+=t.coarse.length;
      }
      row.end=first;
    }
    coarseGeometry.setDrawRange(0,first);
    activeIndices.needsUpdate=true;
    capacity=first/3;
  }
  // Receive-only terrain: restrict this color draw just before submit, using
  // the current camera's actual clip projection (including reflector
  // oblique clipping). No second mesh or per-frame index-buffer upload.
  const clip=new T.Matrix4(),frustum=new T.Frustum();
  coarseMesh.onBeforeRender=function(_renderer,_scene,camera){
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
    frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    for(const p of frustum.planes){
      if(!Number.isFinite(p.normal.x+p.normal.y+p.normal.z+p.constant))return;
    }
    let first=-1,last=0;
    for(const row of farRows){
      if(row.start===row.end||row.box.isEmpty()||!frustum.intersectsBox(row.box))continue;
      if(first<0)first=row.start;
      last=row.end;
    }
    coarseGeometry.setDrawRange(Math.max(first,0),first<0?0:last-first);
  };
  coarseMesh.onAfterRender=()=>{coarseGeometry.setDrawRange(0,capacity*3);};
  setCoarse();
  function update(player){
    let key='off',ix=-10,iz=-10;
    if(player&&player.z>=top-9){
      ix=selectedX=stableCell(player.x,left,tilesXStep*dx,columns,selectedX);
      iz=selectedZ=stableCell(player.z,top,tilesZStep*dz,rows,selectedZ);
      key=ix+':'+iz;
    }else{selectedX=-1;selectedZ=-1;}
    if(lastKey===key)return;
    lastKey=key;
    const next=new Set();
    for(let x=ix-nearRadius;x<=ix+nearRadius;x++)for(let z=iz-nearRadius;z<=iz+nearRadius;z++){
      const k=x+':'+z;if(lookup.has(k))next.add(k);
    }
    for(const slot of pool)if(slot.tile&&!next.has(slot.tile.key)){
      slot.mesh.geometry.dispose();disposed++;slot.mesh.geometry=blank;
      slot.mesh.visible=false;slot.tile=null;
    }
    for(const k of next){
      if(active.has(k))continue;
      const slot=pool.find(a=>!a.tile),tile=lookup.get(k);
      if(!slot||!tile)continue;
      slot.mesh.geometry=high(tile);built++;
      slot.mesh.visible=true;slot.tile=tile;
    }
    active=next;setCoarse();
  }
  // Warm one nearby tile outside the render callback. Sort by the player's
  // projected movement; no effect on the active tile set or coarse indices.
  function prepare(player){
    if(!player||player.z<top-14)return false;
    const tx=tilesXStep*dx,tz=tilesZStep*dz;
    const rawX=Math.max(0,Math.min(columns-1,Math.floor((player.x-left)/tx)));
    const rawZ=Math.max(0,Math.min(rows-1,Math.floor((player.z-top)/tz)));
    const px=player.x+Math.max(-tx,Math.min(tx,(player.vx||0)*.8));
    const pz=player.z+Math.max(-tz,Math.min(tz,(player.vz||0)*.8));
    let next=null,best=Infinity;
    for(let i=Math.max(0,rawX-2);i<=Math.min(columns-1,rawX+2);i++)for(let j=Math.max(0,rawZ-2);j<=Math.min(rows-1,rawZ+2);j++){
      const t=lookup.get(i+':'+j);
      if(!t||fineCache.has(t.key))continue;
      const d=(left+(t.x+t.w*.5)*dx-px)**2+(top+(t.z+t.h*.5)*dz-pz)**2;
      if(d<best){best=d;next=t;}
    }
    if(!next)return false;
    fineData(next);return true;
  }
  function stats(){
    const activeMeshes=pool.filter(slot=>slot.tile);
    return {
      totalTiles:tiles.length,maxDetail,fineSamples,cachedFineTiles:fineCache.size,createdMeshObjects:pool.length+1,
      activeDetail:activeMeshes.length,farMeshObjects:1,
      builtDetailGeometries:built,disposedDetailGeometries:disposed,
      residentDetailGeometries:built-disposed,
      dynamic:activeMeshes.reduce((sum,s)=>sum+s.mesh.geometry.index.count/3,0),far:capacity,
      activeKeys:[...active]
    };
  }
  return {update,prepare,stats,coarseMesh,detailMeshes:pool.map(s=>s.mesh)};
}

