// This stand belongs to the tarn's weather edge. Individual seed locations
// remain the old ones, and only conifers inside this small shore arc change.
export function fitsTarnGrove(x,z){
  return x< -11.8&&z>202.25&&z<237.1&&Math.hypot((x+23.7)/18.6,(z-217.25)/19.9)<1.19;
}
export function createTarnGrove(T,group,{height,grain,needles}){
  const leaf=needles; // use the same offline needle atlas, depth and camera material contract
  const bark=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.016,roughness:.96,vertexColors:true});
  const params=[
    {seed:0xe51307,bx:.094,bz:-.028,span:1.04,starts:[.30,.395,.505,.613,.725,.82,.91,.966],nr:[4,5,4,4,4,3,3,2]},
    {seed:0xa5c26e,bx:.034,bz:.012,span:.83,starts:[.23,.335,.475,.578,.699,.805,.905,.968],nr:[5,4,5,4,3,3,3,2]}
  ];
  const matrix=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
  const C=new T.Color(),items=[[],[]];
  const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const bend=(spec,h)=>[(h>0?spec.bx*h**1.42:0)+.012*Math.sin(6.38*Math.max(0,h)),spec.bz*Math.max(0,h)**1.76+.005*Math.sin(h*8.5)];
  function mesh(pos,uv,col,idx,name){
    const o=new T.BufferGeometry();o.name=name;
    o.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    o.setAttribute('color',new T.Float32BufferAttribute(col,3));
    o.setIndex(idx);o.computeVertexNormals();o.computeBoundingSphere();return o;
  }
  function trunk(P){
    const xyz=[],uv=[],rgb=[],ind=[],N=7,T=[-.022,.092,.275,.443,.628,.817,.950,1.003];
    for(let j=0;j<T.length;j++)for(let i=0;i<=N;i++){
      const u=i/N,k=i===N?0:i,h=T[j],a=u*6.28318530718+.146*Math.sin(j*.8),[x,z]=bend(P,h);
      const r=(.004+.028*Math.max(0,1-Math.max(0,h))**.89+.015*Math.exp(-j*2.43))*(.87+.14*Math.sin(k*5.86+j*.49)+.07*Math.cos(k*3.2));
      xyz.push(x+Math.cos(a)*r,h+.001*Math.sin(k*3.4),z+Math.sin(a)*r);
      uv.push(u*1.57,(h+.025)*3.12);
      const fire=.75+.14*Math.cos(k*2.57+j*.44)+.105*Math.sin(k*1.41-j*.5);
      rgb.push(fire*1.02,fire*(.89+.052*j),fire*(.80+.047*j));
      if(j+1<T.length&&i<N){const n=j*(N+1)+i,b=n+N+1;ind.push(n,b,n+1,n+1,b,b+1);}
    }
    // Sparse dead boughs, naturally lower on the mature side of the bank.
    const roll=rng(P.seed+7),dead=P.bx>.06?5:3;
    for(let k=0;k<dead;k++){
      const a=k*2.4+.3+roll()*.6,ux=Math.cos(a),uz=Math.sin(a),h=.17+k*.062+roll()*.035,L=.05+roll()*.067;
      const [sx,sz]=bend(P,h),A=xyz.length/3,spread=.006+roll()*.005;
      xyz.push(sx-uz*spread,h+.012,sz+ux*spread,sx+uz*spread,h-.003,sz-ux*spread,
        sx+.61*ux*L,h+.012,sz+.61*uz*L,sx+ux*L,h+.043,sz+uz*L,
        sx+.37*ux*L,h-.008,sz+.37*uz*L);
      uv.push(0,0,1,0,.5,.61,.54,1,.54,.46);
      for(let j=0;j<5;j++)rgb.push(.59+j*.07,.49+j*.052,.40+j*.034);
      ind.push(A,A+1,A+2,A+2,A+1,A+3,A,A+2,A+4,A+4,A+2,A+3);
    }
    return mesh(xyz,uv,rgb,ind,'Tarn tapered shore stems');
  }
  function crown(P){
    const pos=[],uv=[],rgb=[],idx=[],r=rng(P.seed);
    for(let tier=0;tier<P.starts.length;tier++){
      const lvl=P.starts[tier],n=P.nr[tier],spin=tier*2.391+r()*.51;
      for(let j=0;j<n;j++){
        const a=spin+(j+(r()-.5)*.46)*6.28318530718/n,dx=Math.cos(a),dz=Math.sin(a);
        const y=lvl+(r()-.5)*(.024+.016*(1-lvl)),[x,z]=bend(P,y);
        const out=(.028+.276*(1-y)**.75)*P.span*(.76+.36*r())*(1+.28*dx-.08*dz);
        const w=out*(.25+.15*r()),curl=.13*(r()-.5),drop=(.035+.042*r())*(1-y)+.018;
        const crest=.015+.042*(1-y),t=pos.length/3;
        function leafPoint(u,v,h){
          const bendSide=w*(v+curl*Math.sin(u*Math.PI)*1.55),ex=x+dx*u*out-dz*bendSide,ez=z+dz*u*out+dx*bendSide;
          pos.push(ex,y+h,ez);uv.push(u,(v+1)*.5);
          const tone=(.80+.17*u+.06*(1-Math.abs(v)))*(.85+.16*((j*3+tier)%5)/4);
          rgb.push(tone*(.88+.037*(j%3)),tone*(1.01-.036*(tier%4)),tone*(.89+.041*((j+tier)%3)));
        }
        leafPoint(.012,0,0);leafPoint(.29,-1,crest*.43);leafPoint(.32,1,crest*.25);
        leafPoint(.55,0,crest);leafPoint(.69,-1,-drop*.21);leafPoint(.73,1,-drop*.39);leafPoint(.998,0,-drop);
        idx.push(t,t+1,t+3,t,t+3,t+2,t+1,t+4,t+3,t+3,t+5,t+2,t+3,t+4,t+6,t+3,t+6,t+5);
      }
    }
    // An asymmetric leader above the last whorl, without the cone's hard point.
    const y=.962,[x,z]=bend(P,y),t=pos.length/3;
    for(const [a,b,c,u,v] of [[-.024,.005,-.006,0,.0],[.023,-.015,.006,0,1],[-.013,.071,.039,.72,0],[.005,.088,.053,.80,1],[.002,.111,.058,1,.5]]){
      pos.push(x+a,y+b,z+c);uv.push(u,v);rgb.push(.81,.89,.83);
    }
    idx.push(t,t+1,t+2,t+2,t+1,t+3,t+2,t+3,t+4);
    return mesh(pos,uv,rgb,idx,'Tarn staggered wind-shaped needle crowns');
  }
  const shapes=params.map(P=>[trunk(P),crown(P)]);
  function add(x,z,H,index){
    // Independent randomness; the old territory's plantRng still consumes
    // exactly the same five draws outside this renderer.
    const r=rng((0x34b9f761^Math.imul(index,0x1e35a7bd))|0),type=r()<.66?0:1;
    const heightFactor=.89+r()*.17,angle=-.26+(r()-.5)*1.51;
    const h=H*heightFactor,wx=H*(.87+.25*r()),wz=H*(.87+.25*r());
    matrix.compose(p.set(x,height(x,z),z),q.setFromAxisAngle(up,angle),s.set(wx,h,wz));
    const age=type===0?.96:1.12;
    C.setHex([0x36524a,0x385448,0x43594a,0x405950,0x435748,0x465d53][Math.floor(r()*6)]).multiplyScalar(age);
    const crownColor=C.clone();
    C.setHex([0x555049,0x584e43,0x4b433c,0x60574a][Math.floor(r()*4)]);
    items[type].push([matrix.clone(),C.clone(),crownColor]);
  }
  function finish(){
    for(let type=0;type<2;type++){
      const list=items[type];
      if(!list.length)continue;
      for(const section of [0,1]){
        const o=new T.InstancedMesh(shapes[type][section],section?leaf:bark,list.length);
        o.name=section?'Pine branches':'Pine trunks';o.receiveShadow=true;
        list.forEach(([m,stem,bough],j)=>{o.setMatrixAt(j,m);o.setColorAt(j,section?bough:stem);});
        o.computeBoundingSphere();group.add(o);
      }
    }
  }
  return {add,finish};
}
