// Procedural bracket of folded boughs. Transforms and instance count stay with
// the district's original pine painter. The alpha mask is authored offline
// as combs of tapered secondary shoots, not a flat triangle silhouette.
export function createPineBoughs(T){
  const size=96,data=new Uint8Array(size*size*4),shoots=[];
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const u=.064+i*.062+.009*Math.sin(i*5.74+side);
    const sweep=.075+.087*Math.sin(Math.PI*u)+.018*Math.cos(i*3.11);
    const v=.87*Math.pow(1-u,.59)*(1+.11*Math.sin(i*2.13+side*2.4));
    const length=u+sweep,end=Math.min(.995,length);
    // Each shoot has a central taper and shorter side twigs, so holes remain
    // between them even when the overall bough fills its lighting silhouette.
    shoots.push([u,0,end,side*v,.060-.019*u,side]);
    for(let j=1;j<=4;j++){
      const t=.15+j*.151,a=u+(end-u)*t,b=side*v*t;
      const len=(.054+.016*Math.sin(i*3.2+j))*(1-t)+.004;
      shoots.push([a,b,Math.min(.998,a+len),b+side*(.165-.08*t),(.039-.012*t),side]);
    }
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=(i+.5)/size,v=((j+.5)/size-.5)*2;
    // Measure in branch-space (a horizontal unit is twice a lateral unit),
    // otherwise the thin needle scales look unnaturally uniform.
    const k=(j*size+i)*4;
    let alpha=0,light=0;
    for(const [a,b,c,d,r,side] of shoots){
      if(u<a-r*.48||u>c+r*.42)continue;
      const dx=(c-a)*2,dv=d-b,X=(u-a)*2,V=v-b;
      const t=Math.max(0,Math.min(1,(X*dx+V*dv)/(dx*dx+dv*dv)));
      const dist=Math.hypot(X-dx*t,V-dv*t)/(r*(1-.72*t));
      const cover=Math.max(0,Math.min(1,(1.18-dist)*2.95));
      if(cover>alpha){alpha=cover;light=.30+.42*t+.09*side;}
    }
    const stem=Math.max(0,Math.min(1,(.024*(1-u)+.014-Math.abs(v))*122));
    if(stem>alpha){alpha=stem;light=.17;}
    const frost=.08*Math.sin(128*u+21*v)*Math.cos(58*v+24*u)+.06*Math.sin(53*u-79*v);
    const c=153+82*(light+frost);
    data[k]=c*.94;data[k+1]=c;data[k+2]=c*.96;data[k+3]=Math.round(alpha*255);
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat);
  map.name='Offline needle-comb mask';map.generateMipmaps=true;map.flipY=false;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=2;map.needsUpdate=true;

  const xyz=[],ids=[],uv=[],rgb=[],c=new T.Color();
  const spec=[
    [0.16,.96,.92,.27,-.14],[.95,.83,.76,.21,.10],[1.78,1.03,.82,.35,-.12],
    [2.71,.74,1.01,.24,.15],[3.56,.96,.78,.32,.06],[4.43,.89,.89,.29,-.13],[5.44,.78,.83,.23,.16],
  ];
  for(let j=0;j<spec.length;j++){
    const [a,length,h,width,roll]=spec[j],dx=Math.sin(a),dz=Math.cos(a),sideX=dz,sideZ=-dx,m=xyz.length/3;
    const curve=j%2?-.10:.12;
    const tuck=(u,v,y,radial=u)=>{
      const spread=v*width+curve*Math.sin(Math.PI*u)*.67;
      xyz.push(dx*radial*length+sideX*spread,y+v*roll,dz*radial*length+sideZ*spread);
      uv.push(u,(v+1)*.5);
      c.setRGB(.83+(j%3)*.042,.90-(j%4)*.026,.87+(j%2)*.045).multiplyScalar(.82+.17*u+.07*(1-Math.abs(v)));
      rgb.push(c.r,c.g,c.b);
    };
    tuck(0,0,h,.045);                  // trunk
    tuck(.37,-1,h*.64-.10);             // curled overhanging shoulder
    tuck(.37,1,h*.64-.10);
    tuck(.56,0,h*.55+.09);              // visible lit fold
    tuck(.73,-1,h*.37-.14);
    tuck(.73,1,h*.37-.14);
    tuck(1,0,.10+.11*Math.sin(j*1.73+1.3));
    ids.push(m,m+1,m+3,m,m+3,m+2,m+1,m+4,m+3,m+3,m+5,m+2,m+3,m+4,m+6,m+3,m+6,m+5);
  }
  const geometry=new T.BufferGeometry();geometry.name='Seven folded needle boughs';
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.setIndex(ids);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new T.MeshStandardMaterial({map,alphaTest:.31,side:T.DoubleSide,vertexColors:true,roughness:.92});
  return {geometry,material};
}
