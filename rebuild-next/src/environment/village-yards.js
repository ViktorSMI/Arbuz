import {shortcutDistance,VILLAGE_WORKBENCH} from './village-yard-layout.js';

// Readable land use at three linked nodes: lodge frontage, shared wood and
// herb yard, and the gravel shoulder where the market lane opens. Everything
// taller than a boot lives outside the existing and new travel strips.
export function createVillageYards(T,group,{height,grain,roadDistance}){
  let seed=0x79617264;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const p=[],uv=[],color=[],ix=[],c=new T.Color();
  const colorDry=[0x888173,0x7a776d,0x6b716d,0x969084,0x79766b,0x858374];
  function vertex(x,z,dy,shade){
    p.push(x,height(x,z)+dy,z);uv.push(x*.89,z*.89);color.push(shade.r,shade.g,shade.b);
  }
  // Shape and relief follow actual ground at each chipped corner, so the
  // dried drainage/setts are walkable and won't make a second ground plane.
  function flag(x,z,w,d,angle,tint,top=.028){
    const count=6+(rng()>.42?1:0),a=p.length/3,S=Math.sin(angle),C=Math.cos(angle);
    const corners=Array.from({length:count},(_,i)=>{
      const t=(i+(rng()-.5)*.26)*Math.PI*2/count,r=.87+rng()*.21;
      const u=Math.cos(t)*w*.5*r,v=Math.sin(t)*d*.5*r;
      return [x+u*C+v*S,z-u*S+v*C];
    });
    c.setHex(tint);
    for(const [X,Z] of corners)vertex(X,Z,top*(.35+.22*rng()),c);
    vertex(x,z,top,c.clone().multiplyScalar(1.09));
    for(let i=0;i<count;i++)ix.push(a+count,a+(i+1)%count,a+i);
  }
  function scatter(cx,cz,rx,rz,count,size,angle){
    for(let i=0;i<count;i++){
      const a=rng()*6.283,r=Math.sqrt(rng()*.995),x=cx+Math.sin(a)*rx*r,z=cz+Math.cos(a)*rz*r;
      const w=size*(.50+1.18*rng()),d=w*(.52+.55*rng());
      flag(x,z,w,d,angle+(rng()-.5)*1.3,colorDry[(i*7+Math.floor(rng()*4))%colorDry.length],.021+.024*rng());
    }
  }
  // Composed patches, not a uniformly paved route: apron at the first
  // threshold, broken clay setts at the grade change, and market spillage.
  scatter(-25.76,86.42,1.68,1.48,58,.275,.35);
  scatter(-27.43,92.83,.90,1.04,31,.20,-.37);
  scatter(-27.92,96.70,1.68,1.20,45,.26,.18);
  scatter(-27.04,99.03,.90,1.06,29,.22,-.42);
  scatter(-24.45,102.11,1.24,.78,28,.21,-.76);
  scatter(-24.24,108.70,1.78,1.77,55,.218,-.29);
  scatter(-24.48,112.25,1.61,.93,32,.215,.39);
  // A more continuous landmark detail: ragged shallow drainage shoulders
  // pick up the two entry bends and then sink back into the ground.
  for(const [cx,cz,L,a] of [[-26.55,91.52,2.15,.04],[-28.55,94.65,2.05,-.22],[-25.65,101.77,2.0,.95],[-25.21,108.4,2.44,-.26]]){
    for(let i=0;i<9;i++){
      const t=(i/8-.5)*L,x=cx+Math.sin(a)*t+.038*Math.sin(i*2.2),z=cz+Math.cos(a)*t+.063*Math.sin(i*3.8);
      flag(x,z,.15+.09*rng(),.27+.11*rng(),a+.16*Math.sin(i),colorDry[i%colorDry.length],.035);
    }
  }
  const slab=new T.BufferGeometry();
  slab.setAttribute('position',new T.Float32BufferAttribute(p,3));
  slab.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  slab.setAttribute('color',new T.Float32BufferAttribute(color,3));
  slab.setIndex(ix);slab.computeVertexNormals();
  const pav=new T.Mesh(slab,new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.89,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  pav.name='Village yards: chipped drain and sett remnants';pav.receiveShadow=true;group.add(pav);

  const matrix=new T.Matrix4(),V=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),E=new T.Euler();
  const box=new T.BoxGeometry(1,1,1),log=new T.CylinderGeometry(.49,.52,1,9);
  const wood=new T.MeshStandardMaterial({map:grain,roughness:.97});
  const stems=new T.MeshStandardMaterial({map:grain,roughness:.96,side:T.DoubleSide});
  const foliageGeometry=(()=>{
    const g=new T.BufferGeometry(),v=[],u=[],i=[];
    for(let j=0;j<7;j++){
      const a=j*2.39996,t=.42+.32*Math.sin(j*3.1)**2,x=Math.cos(a),z=Math.sin(a);
      const X=x*t,Z=z*t,w=.10+.06*Math.cos(j*3.4)**2,n=v.length/3;
      v.push(0,0,0,X*.53+w*z,.53,Z*.53-w*x,X*.59,.66,Z*.59,X*.53-w*z,.51,Z*.53+w*x,X,1-.088*Math.sin(j*4.1),Z);
      u.push(.5,0,1,.47,.5,.6,0,.47,.5,1);i.push(n,n+1,n+2,n,n+2,n+3,n+2,n+1,n+4,n+3,n+2,n+4);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(i);g.computeVertexNormals();return g;
  })();
  const batches=new Map();
  function piece(name,g,mat,x,z,y,w,h,d,tint,yaw=0,roll=0,pitch=0){
    matrix.compose(V.set(x,height(x,z)+y,z),Q.setFromEuler(E.set(pitch,yaw,roll,'YXZ')),S.set(w,h,d));
    if(!batches.has(name))batches.set(name,{g,mat,items:[]});
    batches.get(name).items.push([matrix.clone(),new T.Color(tint)]);
  }
  const safe=(x,z,r)=>shortcutDistance(x,z)>r&&roadDistance(x,z)>r;
  // Bands of garden soil built as one conforming loft, low enough that a
  // player stepping off the lane meets no fake fence or collision volume.
  const soilP=[],soilC=[],soilUV=[],soilI=[];
  function garden(cx,cz,w,l,a){
    const b=soilP.length/3,n=12,ny=8,C=Math.cos(a),S=Math.sin(a);
    for(let j=0;j<=ny;j++)for(let i=0;i<=n;i++){
      const t=i/n,s=j/ny,ax=(t-.5)*w*(.82+.18*Math.sin(s*Math.PI))+.056*Math.sin(s*14),az=(s-.5)*l+.054*Math.sin(t*18+s*11);
      const xx=cx+C*ax+S*az,zz=cz-S*ax+C*az;
      const rim=Math.sin(Math.PI*t)*Math.sin(Math.PI*s);
      const ridge=.31+.34*Math.cos(t*Math.PI*8+.07*Math.sin(s*6));
      soilP.push(xx,height(xx,zz)+rim*(.029+.062*ridge),zz);soilUV.push(xx*1.4,zz*.92);
      c.setHex(0x574934).lerp(new T.Color(0x74654b),(.23+.44*ridge)*(rim*.65+.35));
      const a=Math.min(1,rim*4.3)*.97;soilC.push(c.r,c.g,c.b,a);
      if(i<n&&j<ny){const x=b+j*(n+1)+i,y=x+n+1;soilI.push(x,y,x+1,x+1,y,y+1);}
    }
    for(let row=0;row<3;row++)for(let k=0;k<9;k++){
      const ax=(row-1)*w*.244+.052*(rng()-.5),az=(k-4)*l*.092+.11*(rng()-.5);
      const x=cx+C*ax+S*az,z=cz-S*ax+C*az;
      if(!safe(x,z,1.47))continue;
      const f=.75+.4*rng();
      piece('Village yards: herb tops',foliageGeometry,stems,x,z,.003,.21*f,.28*f,.22*f,
        [0x7c8450,0x8c8b52,0x637852,0x797a49,0x566f47][Math.floor(rng()*5)],rng()*6.28);
    }
  }
  garden(-23.70,98.14,1.20,3.20,-.17);
  garden(-24.86,97.90,.74,2.53,-.25);
  garden(-27.01,108.15,1.22,2.89,.17);
  const dirt=new T.BufferGeometry();
  dirt.setAttribute('position',new T.Float32BufferAttribute(soilP,3));dirt.setAttribute('uv',new T.Float32BufferAttribute(soilUV,2));
  dirt.setAttribute('color',new T.Float32BufferAttribute(soilC,4));dirt.setIndex(soilI);dirt.computeVertexNormals();
  const plot=new T.Mesh(dirt,new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.96,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  plot.name='Village yards: fitted garden furrows';plot.receiveShadow=true;plot.renderOrder=2;group.add(plot);
  // Low project residue, grouped only in the work bay. Wood is local detail
  // rather than freestanding blocking scenery: the sawing area stays open.
  const dustP=[],dustC=[],dustFace=[],dustUv=[];
  function seat(cx,cz,rx,rz,angle,tint){
    const C=Math.cos(angle),S=Math.sin(angle),N=19,j=dustP.length/3;
    c.setHex(tint);
    for(let r=0;r<3;r++)for(let i=0;i<N;i++){
      const t=i/N*6.283,n=r*.51*(.88+.11*Math.sin(i*3.7)+.088*Math.sin(i*.81));
      const dx=Math.cos(t)*rx*n,dz=Math.sin(t)*rz*n,X=cx+C*dx+S*dz,Z=cz-S*dx+C*dz;
      dustP.push(X,height(X,Z)+.017,Z);dustUv.push(X*.8,Z*.8);dustC.push(c.r,c.g,c.b,[.68,.45,0][r]);
      if(r<2){const a=j+r*N+i,b=j+r*N+(i+1)%N;dustFace.push(a,b+N,a+N,a,b,b+N);}
    }
  }
  seat(-25.22,95.88,.93,.87,.52,0x282a23);
  seat(-28.93,100.89,.71,.67,-.32,0x303128);
  const wear=new T.BufferGeometry();
  wear.setAttribute('position',new T.Float32BufferAttribute(dustP,3));
  wear.setAttribute('uv',new T.Float32BufferAttribute(dustUv,2));
  wear.setAttribute('color',new T.Float32BufferAttribute(dustC,4));
  wear.setIndex(dustFace);wear.computeVertexNormals();
  const worn=new T.Mesh(wear,new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:1,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  worn.name='Village yards: working bay ground contact';worn.renderOrder=2;group.add(worn);
  for(const [cx,cz,a,n] of [[-25.25,95.93,.52,8],[-28.92,100.85,-.32,5]]){
    const C=Math.cos(a),U=Math.sin(a);
    for(let i=0;i<n;i++){
      const row=i<5?0:1,k=i<5?i:i-5,t=(k-(row?1:2))*.138,along=(rng()-.5)*.21;
      const x=cx+C*t+U*along,z=cz-U*t+C*along;
      if(!safe(x,z,1.48))continue;
      const w=.138+rng()*.080,l=.52+rng()*.27;
      piece('Village yards: split timber',log,wood,x,z,.047+row*.126,w,l,w,
        [0x715c45,0x836e54,0x655341,0x82664b][i%4],a+Math.PI*.5,Math.PI*.5);
    }
  }
  // A fitted bench is a fixed landmark (the only new fixture whose
  // physical footprint is handed to the existing player collision solver).
  const B=VILLAGE_WORKBENCH,bc=Math.cos(B.yaw),bs=Math.sin(B.yaw),by=height(B.x,B.z);
  const plank=(ax,az,y,w,h,d,col,roll=0,pitch=0)=>{
    const x=B.x+bc*ax+bs*az,z=B.z-bs*ax+bc*az;
    piece('Village yards: braced workbench',box,wood,x,z,by+y-height(x,z),w,h,d,col,B.yaw,roll,pitch);
  };
  for(const side of [-1,1]){
    for(const foot of [-1,1]){
      plank(side*.60,foot*.240,.342,.122,.725,.121,foot<0?0x7d6954:0x675642,side*.034,-foot*.224);
      plank(side*.60,foot*.319,.048,.162,.118,.171,0x62594b);
    }
    plank(side*.59,0,.532,.105,.132,.575,0x695440,side*.037);
  }
  for(const z of [-.255,-.087,.084,.256])plank(0,z,.711,1.612,.106,.165,
    z<-.2?0x8d7659:z<0?0xa08665:z<.2?0x826c54:0x92765b,.009*Math.sin(z*51));
  plank(-.013,-.292,.587,1.32,.126,.102,0x655341);
  plank(-.018,.27,.594,1.37,.114,.090,0x6d5a46);
  plank(.23,.13,.79,.892,.064,.13,0xaa8a65,-.022);
  plank(.29,.138,.844,.743,.054,.107,0x9d8061,.039);
  plank(-.498,-.123,.785,.29,.048,.16,0x6f5e47,-.034);
  // Visible cast-off tool guides read as working lumber, not a counter of
  // loose toy props. The upper workface is kept free and reachable.
  plank(.582,-.247,.82,.114,.102,.082,0x534a3e,.12);
  plank(.529,-.245,.901,.221,.047,.108,0x5f5344,.14);
  // Grasses collect under the mature pine and on the outer verge, not
  // at every random point. A dark continuous ground break sits under them.
  for(const [X,Z,rx,rz,count] of [[-23.1,89.0,1.38,1.33,43],[-28.71,94.35,.76,1.55,33],[-25.64,99.36,1.38,1.70,56],[-26.6,103.5,.99,1.85,48],[-27.08,110.25,1.5,1.43,58],[-25.28,113.25,.72,1.43,37]]){
    for(let i=0;i<count;i++){
      const a=rng()*6.28,r=Math.sqrt(rng()),x=X+Math.cos(a)*rx*r,z=Z+Math.sin(a)*rz*r,f=.44+.72*rng();
      if(!safe(x,z,1.43))continue;
      piece('Village yards: edge grasses',foliageGeometry,stems,x,z,-.015,.20*f,.30*f,.25*f,
        [0x8f865d,0x89854e,0x586b50,0x72774c,0x7f8053][i%5],rng()*6.28);
    }
  }
  for(const [name,{g,mat,items}] of batches){
    const o=new T.InstancedMesh(g,mat,items.length);o.name=name;o.receiveShadow=true;
    items.forEach(([m,c],j)=>{o.setMatrixAt(j,m);o.setColorAt(j,c);});group.add(o);
  }
}
