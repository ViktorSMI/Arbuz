export function createMarketStoneWell(T, group, {x,y,z,grain}) {
  let seed=26309;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const pos=[],uv=[],rgb=[], color=new T.Color();
  const vert=(p,c,u,v)=>{
    pos.push(p[0]+x,p[1]+y,p[2]+z);
    uv.push(u,v); color.set(c); rgb.push(color.r,color.g,color.b);
  };
  const tri=(a,b,c,col)=>{ vert(a,col,0,0);vert(b,col,1,0);vert(c,col,1,1); };
  const quad=(a,b,c,d,col)=>{tri(a,b,c,col);vert(a,col,0,0);vert(c,col,1,1);vert(d,col,0,1);};
  const flush=(name,canopy=false)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const mat=new T.MeshStandardMaterial({map:grain,vertexColors:true,roughness:.91});
    // Match the existing named instanced well surfaces so the chase camera
    // applies its sight-tube fade without a new global exception.
    const m=canopy?new T.InstancedMesh(g,mat,1):new T.Mesh(g,mat);
    if(canopy)m.setMatrixAt(0,new T.Matrix4());
    m.name=name;m.receiveShadow=true;group.add(m);
    pos.length=uv.length=rgb.length=0;
  };
  function voussoir(a,b,lo,hi,inside,outside,c,bevel) {
    const f=(a,r,h)=>[r*Math.sin(a),h,r*Math.cos(a)];
    const angles=[a,(a+b)*.5,b];
    const rings=[[lo,inside+bevel,outside-bevel],[lo+bevel,inside,outside],
      [hi-bevel,inside,outside],[hi,inside+bevel,outside-bevel]];
    for(let j=0;j<2;j++){
      const A=angles[j],B=angles[j+1];
      for(let k=0;k<3;k++){
        const [h0,i0,o0]=rings[k],[h1,i1,o1]=rings[k+1];
        quad(f(A,o0,h0),f(B,o0,h0),f(B,o1,h1),f(A,o1,h1),c);
        quad(f(B,i0,h0),f(A,i0,h0),f(A,i1,h1),f(B,i1,h1),c);
      }
      quad(f(A,inside+bevel,hi),f(A,outside-bevel,hi),f(B,outside-bevel,hi),f(B,inside+bevel,hi),c);
    }
    for(const [t,reverse] of [[a,false],[b,true]]) {
      for(let k=0;k<3;k++){
        const [h0,i0,o0]=rings[k],[h1,i1,o1]=rings[k+1];
        const p=[f(t,i0,h0),f(t,o0,h0),f(t,o1,h1),f(t,i1,h1)];
        if(reverse)p.reverse(); quad(...p,c);
      }
    }
  }
  // The recessed backing closes the joints physically; opening and water plane stay put.
  for(let j=0;j<48;j++){
    const a=j*Math.PI/24,b=(j+1)*Math.PI/24;
    const f=(t,r,h)=>[Math.sin(t)*r,h,Math.cos(t)*r];
    quad(f(a,1.147,-.074),f(b,1.147,-.074),f(b,1.147,.802),f(a,1.147,.802),0x434b45);
    quad(f(b,.878,-.074),f(a,.878,-.074),f(a,.878,.802),f(b,.878,.802),0x434b45);
  }
  const palette=[0x777d70,0x555f5a,0x626962,0x898677,0x5a6054,0x6f7367,0x535a53,0x7a7b6b];
  const rows=[[-.109,.171,15],[.162,.361,17],[.352,.583,14],[.575,.763,16],[.748,.892,14]];
  for(let row=0;row<rows.length;row++){
    const [l,h,n]=rows[row],shift=row*.438, step=Math.PI*2/n;
    const edge=Array.from({length:n},(_,i)=>shift+(i+.18*(rand()-.5))*step);
    for(let j=0;j<n;j++){
      const a=edge[j]+.006,b=(j+1===n?edge[0]+2*Math.PI:edge[j+1])-.006;
      const r=row===4?1.399+(rand()-.5)*.028:1.246+(rand()-.5)*.071;
      const yy=(rand()-.5)*.024;
      voussoir(a,b,l+yy,h+yy,row===4?.779:.855,r,palette[(rand()*palette.length)|0],row===4?.033:.022);
    }
  }
  flush('Market: dressed well masonry');
  const faceBox=new T.BoxGeometry();
  const timber=0x66513f, end=0x493a32;
  function solid(px,py,pz,dx,dy,dz,col,rz=0,rx=0,ry=0,g=faceBox){
    const m=new T.Matrix4().compose(new T.Vector3(px,py,pz),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(dx,dy,dz));
    const src=g.attributes.position,ind=g.index, v=new T.Vector3();
    function point(k){v.fromBufferAttribute(src,ind?ind.getX(k):k).applyMatrix4(m);return [v.x,v.y,v.z];}
    for(let i=0;i<(ind?ind.count:src.count);i+=3)tri(point(i),point(i+1),point(i+2),col);
  }
  for(const sign of [-1,1]){
    solid(sign*.955,1.49,0,.145,2.61,.188,timber,sign*.048);
    solid(sign*.965,2.52,0,.188,.287,.22,end,sign*.048);
    solid(sign*.940,1.83,-.12,.092,.082,.151,0x4a453b);
    solid(sign*.675,2.435,0,.089,.774,.144,0x594436,sign*.64);
    for(const zz of [-.84,.84]){
      solid(sign*.932,2.80,zz*.46,.15,.16,.51,0x514236,0,zz*.30);
      solid(sign*.868,2.817,zz,.089,.135,.16,0x8b7356);
    }
    solid(sign*.889,2.809,0,.13,.146,2.55,0x59493c);
  }
  // Horizontal windlass shaft, hand crank, and counterweight inside the open frame.
  const cylinder=new T.CylinderGeometry(.5,.5,1,10), torus=new T.TorusGeometry(.5,.065,5,12);
  solid(0,2.05,0,.08,2.12,.08,0x665543,Math.PI/2,0,0,cylinder);
  solid(.12,2.05,0,.22,.46,.22,0x51453c,Math.PI/2,0,0,cylinder);
  solid(1.057,1.933,0,.04,.259,.041,0x4a4d46);
  solid(1.105,1.817,0,.140,.062,.058,0x77644f);
  solid(.12,1.67,.081,.024,.686,.024,0x9c8967,0,0,0,cylinder);
  solid(.12,1.341,.081,.238,.119,.238,0x525448,0,0,0,torus);
  const bucket=new T.CylinderGeometry(.55,.44,1,10,1,true);
  solid(.12,1.191,.081,.24,.231,.24,0x4b544e,0,0,0,bucket);
  solid(.12,1.283,.081,.264,.041,.264,0x7a7b6c,0,0,0,torus);
  solid(.12,1.086,.081,.206,.024,.206,0x6d6e5e,0,0,0,cylinder);
  bucket.dispose();torus.dispose();cylinder.dispose();faceBox.dispose();
  flush('Market: well timber',true);
  const roofColors=[0x596561,0x5e6963,0x69736a,0x4a5653,0x61716a,0x586460,0x677269];
  const rz=1.30, slope=.347;
  for(const side of [-1,1]){
    const point=(r,zz,h=0)=>[side*r,3.268-slope*r+h,zz];
    const plate=(u0,u1,z0,z1,t,col,r=0)=>{
      const top=[point(u0,z0,t),point(u1,z0,t+r),point(u1,z1,t),point(u0,z1,t)];
      if(side>0)top.reverse();
      quad(...top,col);
      const bottom=top.map(p=>[p[0],p[1]-.033,p[2]]);
      for(let k=0;k<4;k++)quad(top[(k+1)%4],top[k],bottom[k],bottom[(k+1)%4],col);
    };
    plate(0,1.285,-rz,rz,-.033,0x424d48);
    for(let row=0;row<5;row++){
      const step=.219, start=row*.245;
      const count=row%2?11:12;
      const edge=Array.from({length:count-1},(_,j)=>-rz+(j+1)*2*rz/count+(rand()-.5)*.15);
      edge.unshift(-rz);edge.push(rz);
      for(let j=0;j<count;j++){
        const zz0=edge[j]+.006,zz1=edge[j+1]-.006,l=.248+rand()*.071;
        const col=roofColors[(rand()*roofColors.length)|0];
        plate(start-.005,Math.min(1.315,start+l),zz0,zz1,.008+(4-row)*.009,col,(rand()-.5)*.017);
      }
    }
    for(let j=0;j<9;j++)plate(-.028,.151,-rz+j*2*rz/9,-rz+(j+1)*2*rz/9-.004,.060+(j%2)*.006,0x667069);
  }
  flush('Market: roof',true);
}
