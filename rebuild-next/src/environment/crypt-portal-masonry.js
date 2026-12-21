// Ashlar portal face. The old collision slab, door leaves, lamps and step
// stones remain in the caller. X is the original door-facing +X direction.
export function createCryptPortalMasonry(T,root,{x,y,z,rough}){
  const P=[],U=[],C=[],color=new T.Color();
  const palette=[0x66675e,0x757565,0x6b6a61,0x78786a,0x62655c,0x6c6f63];
  let seed=0x6c7368c0;const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function tri(a,b,c,tone,k){
    color.setHex(tone).multiplyScalar(k);
    for(const [nx,h,w] of [a,b,c]){
      P.push(x+nx,y+h,z+w);U.push(w*.91+nx*.82,h*.92-nx*.24);
      C.push(color.r,color.g,color.b);
    }
  }
  function quad(a,b,c,d,col,k){tri(a,b,c,col,k);tri(c,d,a,col,k);}
  function center(poly){return poly.reduce(([a,b],[c,d])=>[a+c/poly.length,b+d/poly.length],[0,0]);}
  function stone(poly,front,rear,tone,bevel=.08){
    const [cy,cz]=center(poly), edge=.028+.032*r();
    const back=poly.map(([v,w])=>[rear,v,w]);
    const lip=poly.map(([v,w])=>[front-edge,v,w]);
    const face=poly.map(([v,w])=>[front+(r()-.6)*.030,v+(cy-v)*bevel,w+(cz-w)*bevel]);
    const mid=[front+.008,cy,cz];
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length;
      quad(back[i],back[j],lip[j],lip[i],tone,.53+.13*r());
      quad(lip[i],lip[j],face[j],face[i],tone,.71+.19*r());
      tri(face[i],face[j],mid,tone,.90+.11*r());
      tri(back[j],back[i],[rear,cy,cz],tone,.59);
    }
  }
  function pier(side){
    const ys=side===1?[-.09,.21,.56,.98,1.26,1.463]:[-.09,.247,.643,.998,1.245,1.463];
    // Recessed continuous masonry under the individual beveled faces.
    stone([[ys[0],side*.730],[ys[0],side*1.102],[ys.at(-1),side*1.102],[ys.at(-1),side*.730]],.385,-.58,0x414841,.021);
    for(let i=1;i<ys.length;i++){
      const a=ys[i-1]+(i===1?0:.007),b=ys[i]-.006, low=i===1, Z=(low?1.116:1.083)+.021*r(),A=(low?.717:.736)+.009*r();
      const dz=(.017+.029*r()),dy=.02+.02*r();
      const poly=[[a,side*(A+dz)],[a,side*(Z-dz)],[a+dy,side*Z],[b-.023,side*(Z-.015)],[b,side*(Z-dz*.95)],[b,side*(A+dz)],[b-.022,side*A],[a+dy,side*A]];
      const tone=low?0x566056:palette[(i+(side>0?4:0))%palette.length];
      stone(poly,.483+(.033*r())+(i===1?.014:0),-.57,tone,.065);
    }
  }
  pier(-1);pier(1);
  const gaps=[0,.216,.468,.751,1.032,1.314,1.481,1.67,1.929,2.19,2.49,2.765,2.986,Math.PI];
  const spring=1.458;
  const arc=(a,outer)=>[spring+Math.sin(a)*(outer?.770:.492),Math.cos(a)*(outer?1.110:.728)];
  for(let i=0;i<gaps.length-1;i++){
    const a=gaps[i],b=gaps[i+1];
    // Dark core seals the arch joints without putting anything across the door.
    stone([arc(a,false),arc(a,true),arc(b,true),arc(b,false)],.394,-.59,0x424740,.019);
    const A=a+.009,B=b-.009,M=(a+b)*.5, key=i===6;
    const out=arc(M,true); out[0]+=key?.048:.004+.021*r();
    stone([arc(A,false),arc(A,true),out,arc(B,true),arc(B,false)],key?.534:.481+.032*r(),-.57,key?0x777d70:palette[(i*5+2)%palette.length],.076);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:rough??null,bumpMap:rough??null,bumpScale:.076,vertexColors:true,roughness:.96,side:T.DoubleSide}));
  m.name='West crypt portal: joined stone voussoirs and piers';m.receiveShadow=true;root.add(m);return m;
}
