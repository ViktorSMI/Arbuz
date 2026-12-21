// Use one immutable crown batch in each pass. These few prepacked subsets
// preserve instance order and share the full mesh's geometry and material.
const CELLS=['0:5','-1:3','-1:5','0:4','0:3','-1:4'];
const MASKS=[26,38,45,61,47]; // smallest visible-safe subsets first
const FULL=63;
export function installLodgeCrownSubsets(T,scene,full){
  const g=full.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const boxes=CELLS.map(()=>new T.Box3()),bits=[];
  const tmp=new T.Box3(),matrix=new T.Matrix4(),color=new T.Color();
  for(let i=0;i<full.count;i++){
    full.getMatrixAt(i,matrix);
    const e=matrix.elements;
    const key=Math.floor((e[12]+26)/52)+':'+Math.floor(e[14]/24);
    const cell=CELLS.indexOf(key);
    if(cell<0)return; // unknown layout: keep the original full batch
    bits.push(1<<cell);
    boxes[cell].union(tmp.copy(g.boundingBox).applyMatrix4(matrix));
  }
  for(const box of boxes)if(!box.isEmpty())box.expandByScalar(.025);
  const variants=MASKS.map(mask=>{
    const selected=bits.flatMap((bit,i)=>(bit&mask)?[i]:[]);
    const mesh=new T.InstancedMesh(g,full.material,selected.length);
    mesh.name=full.name;mesh.receiveShadow=full.receiveShadow;mesh.visible=false;
    mesh.userData.lodgeCrownSubset=mask;
    selected.forEach((i,j)=>{
      full.getMatrixAt(i,matrix);full.getColorAt(i,color);
      mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,color);
    });
    mesh.computeBoundingSphere();
    full.parent.add(mesh);
    return {mask,mesh};
  });
  const clip=new T.Matrix4(),frustum=new T.Frustum(),previous=scene.onBeforeRender;
  let current=full;
  scene.onBeforeRender=function(renderer,s,camera,target){
    previous.call(this,renderer,s,camera,target);
    let next=full;
    if(full.parent.visible&&full.parent.parent.visible&&target===null&&!renderer.xr.isPresenting){
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(full.matrixWorld);
      frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
      if(frustum.planes.every(p=>Number.isFinite(p.normal.x+p.normal.y+p.normal.z+p.constant))){
        let needed=0;
        for(let i=0;i<boxes.length;i++)
          if(!boxes[i].isEmpty()&&frustum.intersectsBox(boxes[i]))needed|=1<<i;
        if(needed===0)next=null;
        else if(needed!==FULL)next=variants.find(v=>(needed&v.mask)===needed)?.mesh??full;
      }
    }
    if(current!==next){
      if(current)current.visible=false;
      if(next)next.visible=true;
      current=next;
    }
  };
  return variants;
}
