// Second, previously plain lodge. Its trim sits against the existing solid
// house/roof; no new doorway or floor is implied by the closed shutters.
export function createJoinerLodge(T,group,{height,grain,spec}){
  const [x,z,w,d,h,,angle]=spec,Y=height(x,z),C=Math.cos(angle),S=Math.sin(angle);
  const node=new T.Group();node.name='Village: joiner’s shuttered workshop';group.add(node);
  const R=w*.5,F=-d*.5,box=new T.BoxGeometry(1,1,1),M=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  let seed=0x642232b;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const N=96,data=new Uint8Array(N*N*4);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const u=i/N,v=j/N,s=u*132+.69*Math.sin(v*7.6+u*5.1)+.58*Math.sin(v*20-u*8.3),k=(j*N+i)*4;
    const f=181+16*Math.sin(s)+9*Math.cos(u*241+v*2.7)-(Math.max(0,Math.cos(s*.7))**8)*13+(r()-.5)*16;
    data[k]=f;data[k+1]=f*.97;data[k+2]=f*.93;data[k+3]=255;
  }
  const map=new T.DataTexture(data,N,N,T.RGBAFormat);map.name='Joiner: split oak and rain grain';
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  const wood=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.021,roughness:.92});
  const iron=new T.MeshStandardMaterial({map:grain??null,bumpMap:grain??null,bumpScale:.010,roughness:.78,metalness:.18});
  const stone=new T.MeshStandardMaterial({map:grain??null,bumpMap:grain??null,bumpScale:.035,roughness:.96});
  const amber=new T.MeshStandardMaterial({emissive:0xa26932,emissiveIntensity:.42,roughness:.60});
  function at(u,v,y){return [x+C*u+S*v,Y+y,z-S*u+C*v];}
  const parts=[[],[],[],[]];
  const fx=S,fz=C,sx=C,sz=-S;
  // Compress ornamental relief normal to each original wall. The separate
  // paint/wood/stone planes keep their useful depth order but do not form a
  // new cheek outside the established chase-camera envelope.
  function veneer(dx,dz,plane){
    const a=M.elements,k=.992;
    for(const i of [0,4,8]){
      const n=(dx*a[i]+dz*a[i+2])*k;
      a[i]-=dx*n;a[i+2]-=dz*n;
    }
    const move=(dx*(a[12]-x)+dz*(a[14]-z)-plane)*k;
    a[12]-=dx*move;a[14]-=dz*move;
  }
  function block(k,u,v,y,W,H,D,hex,yaw=0,roll=0,pitch=0){
    p.fromArray(at(u,v,y));
    M.compose(p,q.setFromEuler(e.set(pitch,angle+yaw,roll,'YXZ')),s.set(W,H,D));
    if(v<F-.0001)veneer(fx,fz,F);
    if(u<-R-.0001)veneer(sx,sz,-R);
    parts[k].push([M.clone(),new T.Color(hex)]);
  }
  const facePalette=[0x7d6c54,0x73624e,0x746552,0x8b785b,0x776852,0x837058,0x6e6251];
  // Directional oak, warm below the drip line, gray weathering at foot.
  for(let side=0;side<2;side++){
    const W=side?d:w,N=side?20:28;
    for(let i=0;i<N;i++){
      const u=(i+.5)/N*W-W*.5,step=W/N,loc=side?-R-.018:F-.020;
      const y=h*.53+.016*Math.sin(i*3.2),rake=.008*Math.sin(i*5.42);
      if(side)block(0,loc,u,y,step*.963,h*.91,.046,facePalette[(i*3+1)%7],Math.PI/2,rake);
      else block(0,u,loc,y,step*.963,h*.91,.046,facePalette[(i*3)%7],0,rake);
    }
  }
  const oak=0x544839,old=0x7d6a51,honey=0x8b7452,baseStone=[0x62665a,0x6b6e63,0x78786c,0x6a6b5e];
  for(const [side,wide] of [[0,w],[1,d]]){
    for(const [i,v] of [-.43,-.286,-.14,.01,.15,.286,.43].entries()){
      const u=v*wide,level=.181+.016*Math.sin(i*4.81+side),a=wide*(.119+.011*r()),b=.31+.026*r();
      if(side)block(2,-R-.034,u,level,a,b,.10,baseStone[i%4],Math.PI/2,.050*Math.sin(i*2.3));
      else block(2,u,F-.036,level,a,b,.103,baseStone[(i+2)%4],0,.061*Math.sin(i*4.3));
    }
    for(const y of [.34,h*.77,h-.073]){
      if(side)block(0,-R-.048,0,y,d*.966,.132,.087,y>.4?oak:old,Math.PI/2,.004*Math.sin(y*4));
      else block(0,0,F-.052,y,w*.976,.144,.093,y>.4?oak:old,0,.004*Math.sin(y*5));
    }
    for(const sign of [-1,1]){
      const u=sign*wide*.472;
      if(side)block(0,-R-.047,u,h*.497,.156,h*.96,.083,oak,Math.PI/2,.006*sign);
      else block(0,u,F-.055,h*.497,.166,h*.96,.091,oak,0,.005*sign);
    }
  }
  // Closed double plank door, solid jambs and a broad hand-worked lintel.
  const door=w*.149;
  for(let i=0;i<6;i++)block(0,door*((i+.5)/6-.5),F-.076,h*.372,door/.157*.023,.708*h,.045,facePalette[5-i],0,.009*Math.sin(i*2.6));
  for(const sign of [-1,1]){
    block(0,sign*door*.565,F-.083,h*.381,.131,h*.747,.092,oak);
    for(const y of [.386,.543])block(1,sign*door*.27,F-.104,h*y,.142,.039,.019,0x575247,0,.06*sign);
  }
  block(0,0,F-.091,h*.783,door*1.40,.211,.116,honey,0,-.018);
  block(0,0,F-.092,h*.154,door*.96,.092,.069,old,0,-.034);
  block(1,door*.273,F-.112,h*.388,.075,.077,.033,0x5e5a4e,0,.17);
  function window(u,v,y,W,H,side,open){
    const frame=0x53483c,trim=0xa18462,rw=.083,rh=.071;
    function f(k,a,b,c,w,h,d,hex,roll=0){if(side)block(k,u-b,v+a,y+c,w,h,d,hex,Math.PI/2,roll);else block(k,u+a,v-b,y+c,w,h,d,hex,0,roll);}
    f(0,0,.066,0,W+.087,H+.065,.038,0x3d342a);
    // Four differently toned glass panes, surrounded by jambs and a deep lintel.
    for(const X of [-1,1])for(const Y of [-1,1]){
      f(3,X*W*.216,.090,Y*H*.212,W*.422,H*.416,.024,(X>0)===(Y>0)?0xc69255:0xa67345);
    }
    for(const X of [-1,1])f(0,X*W*.52,.109,0,rw,H+.16,.093,frame);
    f(0,0,.105,H*.53,W+.15,.11,.10,trim,-.023);
    f(0,0,.107,-H*.55,W+.22,.116,.115,old,.016);
    f(0,0,.113,0,W,rh,.069,frame);
    f(0,0,.111,0,.058,H,.064,oak);
    const dir=open?1:-1;
    for(let j=0;j<3;j++)f(0,dir*(W*.66+.056+j*.071),.083,0,.065,H*.88,.043,[0x68664f,0x747055,0x77745b][j],.017*dir);
    for(const t of [-.21,.22])f(1,dir*(W*.69+.1),.106,H*t,.191,.032,.023,0x56504a);
  }
  window(-w*.27,F,h*.55,w*.156,h*.225,false,true);
  window(w*.27,F,h*.55,w*.156,h*.225,false,false);
  window(-R,-.30,h*.57,d*.166,h*.211,true,true);
  // Small plaster-infill panels beneath the original gable define the
  // silhouette without altering the roof geometry or adding an awning.
  const xyz=[],uv=[],rgb=[],color=new T.Color();
  function tri(A,B,C,c,k=1){
    color.setHex(c).multiplyScalar(k);
    for(const v of [A,B,C]){const [x,z,y]=v;xyz.push(...at(x,z,y));uv.push(x*1.31,y*1.07);rgb.push(color.r,color.g,color.b);}
  }
  const peak=h*.88*.46;
  // The stock west eave slopes upward above the vertical wall. A fitted
  // fascia closes that old visible air slit without protruding beyond the
  // existing roof prism or adding a new collision surface.
  const lx=-R+.0008,front=F+.001,back=-F-.001,lo=h-.013,hi=h-.024+peak*(1-R/(w*.57));
  tri([lx,front,lo],[lx,back,lo],[lx,back,hi],0x5b5040,.89);
  tri([lx,front,lo],[lx,back,hi],[lx,front,hi],0x5b5040,.91);
  for(let j=0;j<7;j++){
    const a=peak*j/7,b=peak*(j+1)/7,L=(1-a/peak)*w*.545,U=(1-b/peak)*w*.545,V=F-.0014-.00028*Math.sin(j*2.6);
    const xh=.022*Math.sin(j*3.4),c=[0x7f7158,0x8b7d61,0x71634c,0x8f8265][j%4];
    tri([-L,V,h+a],[-U+xh,V,h+b],[U+xh,V,h+b],c,.92);
    tri([-L,V,h+a],[U+xh,V,h+b],[L,V,h+a],c,.87);
  }
  for(const side of [-1,1]){
    const a=w*.54,b=peak-.02,L=Math.hypot(a,b);
    block(0,side*a*.5,F-.111,h+.49*b,L,.113,.112,side<0?honey:oak,0,-side*Math.atan2(b,a));
    for(let j=1;j<=3;j++){
      const f=j/(4+.14*side),y=h+f*b+.015,u=side*a*(1-f);
      block(1,u,F-.166,y,.045,.043,.019,0x655a4a,0,Math.PI/4);
    }
  }
  // A compact rack is fixed to the wall; its timber does not occupy the road.
  for(const side of [-1,1])block(0,-R-.056,1.12+side*.40,.77,.083,.52,.099,oak,Math.PI/2,.019*side);
  block(0,-R-.077,1.13,.893,.93,.103,.103,honey,Math.PI/2);
  for(let j=0;j<4;j++)block(0,-R-.096,.848+j*.142,.988+.029*Math.sin(j*2.1),.109,.21,.057,facePalette[(j+1)%7],Math.PI/2);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const gableMat=new T.MeshStandardMaterial({map,vertexColors:true,bumpMap:map,bumpScale:.018,roughness:.93,side:T.DoubleSide});
  const panel=new T.Mesh(g,gableMat);panel.name='Joiner lodge: clipped gable infill';panel.receiveShadow=true;node.add(panel);
  for(const [i,[name,mat]] of [['Joiner lodge: split oak and joints',wood],['Joiner lodge: old pin iron',iron],['Joiner lodge: wet foot course',stone],['Joiner lodge: recessed amber panes',amber]].entries()){
    const draw=new T.InstancedMesh(box,mat,parts[i].length);draw.name=name;draw.receiveShadow=true;
    parts[i].forEach(([M,c],j)=>{draw.setMatrixAt(j,M);draw.setColorAt(j,c);});draw.computeBoundingSphere();node.add(draw);
  }
  return node;
}
