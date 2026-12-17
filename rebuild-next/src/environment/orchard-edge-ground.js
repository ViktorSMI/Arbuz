/* Cover legal off-road edge on the connector without changing movement. */
export function createOrchardEdgeGround(T,height,material) {
  const dx=98/115,dz=113/128,minZ=-33.5;
  const positions=[],normals=[],color=[],uv=[],indices=[],c=new T.Color(),base=new T.Color(0x3e4231);
  const nx=9,nz=22;
  for(const side of [-1,1]){
    const at=positions.length/3;
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const x=side*49+(side<0?i-nx:i)*dx,z=minZ+(78+j)*dz,y=height(x,z);
      const q=.07,ux=(height(x+q,z)-height(x-q,z))/(2*q),uz=(height(x,z+q)-height(x,z-q))/(2*q);
      const s=1/Math.hypot(ux,1,uz);
      c.copy(base).multiplyScalar(.91+.075*Math.sin(x*1.42+z*.8)+.035*Math.sin(x*.33-z*1.9));
      positions.push(x,y-.015,z);normals.push(-ux*s,s,-uz*s);color.push(c.r,c.g,c.b);
      // Continue the old plane's texture rather than changing its wrap.
      uv.push((x+49)/98,1-(z+33.5)/113);
      if(i<nx&&j<nz){const a=at+j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,a+1,b,b+1);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
  const mesh=new T.Mesh(g,material);mesh.name='Orchard: grounded side strips';mesh.receiveShadow=true;return mesh;
}

