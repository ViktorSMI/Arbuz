// Render rigid unit blocks as one indexed mesh per material and parent. A local
// anchor on room walls preserves small, local vertex coordinates. Animated
// gate and actor joints remain ordinary groups with their original poses.
export function packCryptRigidBoxes(T,parent,label,section){
  const groups=new Map();
  for(const mesh of parent.children){
    const g=mesh.geometry,p=g?.parameters,m=mesh.material;
    if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.visible||mesh.children.length||
      mesh.castShadow||!mesh.receiveShadow||mesh.name||mesh.renderOrder!==0||
      g?.type!=='BoxGeometry'||p.width!==1||p.height!==1||p.depth!==1||
      p.widthSegments!==1||p.heightSegments!==1||p.depthSegments!==1||
      !m?.isMeshStandardMaterial||m.transparent||m.vertexColors)continue;
    const anchor=section?.(mesh)??[0,0,0],k=anchor.join(':')+'|'+m.id;
    if(!groups.has(k))groups.set(k,{anchor,items:[]});
    groups.get(k).items.push(mesh);
  }
  const shift=new T.Matrix4(),entry=new T.Matrix4(),normal=new T.Matrix3(),v=new T.Vector3();
  for(const {anchor,items} of groups.values()){
    if(items.length<2)continue;
    const stock=items[0].geometry, pos=stock.attributes.position, nn=stock.attributes.normal, uv=stock.attributes.uv, index=stock.index;
    const vertexCount=pos.count*items.length;
    const p=new Float32Array(vertexCount*3),n=new Float32Array(vertexCount*3),u=new Float32Array(vertexCount*2);
    const Index=vertexCount>65535?Uint32Array:Uint16Array,ix=new Index(index.count*items.length);
    shift.makeTranslation(-anchor[0],-anchor[1],-anchor[2]);
    for(let i=0;i<items.length;i++){
      const o=items[i],off=i*pos.count;
      o.updateMatrix();entry.multiplyMatrices(shift,o.matrix);normal.getNormalMatrix(entry);
      for(let j=0;j<pos.count;j++){
        const k=off+j;
        v.fromBufferAttribute(pos,j).applyMatrix4(entry).toArray(p,k*3);
        v.fromBufferAttribute(nn,j).applyNormalMatrix(normal).toArray(n,k*3);
        u[k*2]=uv.getX(j);u[k*2+1]=uv.getY(j);
      }
      for(let j=0;j<index.count;j++)ix[i*index.count+j]=off+index.getX(j);
      parent.remove(o);o.geometry.dispose();
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(p,3));
    geometry.setAttribute('normal',new T.BufferAttribute(n,3));
    geometry.setAttribute('uv',new T.BufferAttribute(u,2));
    geometry.setIndex(new T.BufferAttribute(ix,1));
    geometry.computeBoundingSphere();
    const b=new T.Mesh(geometry,items[0].material);
    b.name=label;b.receiveShadow=true;b.position.set(...anchor);parent.add(b);
  }
}
