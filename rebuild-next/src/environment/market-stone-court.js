// Flush weathered flags in the existing well court, with the two road
// shoulders kept clear. The joints are openings to the original ground.
export function createMarketStoneCourt(T,group,{x,z,height,distance=()=>Infinity,material}){
  const xyz=[],uv=[],rgb=[],color=new T.Color(),sites=[];
  const slate=[0x737771,0x858778,0x666b63,0x7e7d70,0x767c6e,0x868576,0x70756d];
  const limit=[[-3.5,-1.7],[-2.56,-2.93],[-.18,-3.77],[1.65,-3.67],[3.13,-2.64],
    [3.52,-.75],[3.40,.94],[2.90,2.62],[.9,3.91],[-1.28,3.68],[-2.97,2.58],[-3.49,1.27]];
  const tan=.23,cs=Math.cos(tan),sn=Math.sin(tan);
  for(let j=-6;j<=6;j++)for(let i=-5;i<=5;i++){
    const k=(j+6)*11+i+5;
    const U=i*.83+(j%2)*.28+.147*Math.sin(k*4.21),V=j*.66+.114*Math.cos(k*3.73);
    sites.push([U*cs-V*sn,U*sn+V*cs,.045*Math.sin(k*7.61),k]);
  }
  // Keep the inside of a line, including clipped tips of uneven flags.
  function clip(poly,evalAt,bisect=false){
    const result=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],p=evalAt(a),q=evalAt(b),pa=p>=0,pb=q>=0;
      if(pa)result.push(a);
      if(pa===pb)continue;
      let t=p/(p-q);
      if(bisect){
        let lo=0,hi=1;
        for(let j=0;j<11;j++){
          const f=(lo+hi)*.5;
          if((evalAt([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])>=0)===pa)lo=f;else hi=f;
        }
        t=pa?lo:hi;
      }
      result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
    return result;
  }
  function tri(A,B,C,tint,T0,T1,T2,seed){
    for(const [[X,Y,Z],tone] of [[A,T0],[B,T1],[C,T2]]){
      color.setHex(tint).multiplyScalar(tone);xyz.push(X,Y,Z);rgb.push(color.r,color.g,color.b);
      uv.push(X*1.31+Z*.30+seed,Z*1.41-X*.26+seed*.43);
    }
  }
  // The 3.04 m walking strip stays unpaved. At the feathered shoulder,
  // the same grade samples keep the flags above the road ribbon (H+.008).
  const road=([u,v])=>distance(x+u,z+v)-1.52;
  for(const [u,v,w,k] of sites){
    const r=Math.hypot(u,v);
    if(r<1.24||r>4.3)continue;
    let face=limit;
    for(const [A,B,W] of sites){
      if((A===u&&B===v)||Math.abs(A-u)>1.8||Math.abs(B-v)>1.7)continue;
      const du=(A-u)*1.71,dv=(B-v)*2.0;
      const d=(A*A-u*u)*.855+(B*B-v*v)+w-W;
      face=clip(face,([X,Z])=>d-du*X-dv*Z);
      if(face.length<3)break;
    }
    if(face.length<3)continue;
    face=clip(face,([X,Z])=>(u*X+v*Z)/r-1.445);
    face=clip(face,road,true);
    if(face.length<3||(r>3.14&&Math.cos(k*3.19)>.84))continue;
    const [a,b]=face.reduce(([X,Z],[A,B])=>[X+A/face.length,Z+B/face.length],[0,0]);
    if(road([a,b])<0)continue;
    let area=0;
    face.forEach(([A,B],i)=>{const q=face[(i+1)%face.length];area+=A*q[1]-B*q[0];});
    if(area<.115)continue;
    const lift=.029+.004*Math.sin(k*3.89);
    const ground=([U,V],rise)=>[x+U,height(x+U,z+V)+rise,z+V];
    const seed=k*.139,tint=slate[(k*5)%slate.length];
    // Shave the between-stone joints and open them a little toward the
    // eroded edge. A shared terrain sample grounds each flag separately.
    const gap=.022+(r>3.1?.032:0)+.023*Math.cos(k*4.75)**2;
    const lip=face.map(([X,Z],i)=>ground([X+(a-X)*gap,Z+(b-Z)*gap],lift+.0025*Math.sin(k+i*2.9)));
    const P=ground([a,b],lift+.002);
    for(let i=0;i<lip.length;i++){
      const A=lip[i],B=lip[(i+1)%lip.length];
      // The outer faces continue below even the coarse terrain samples, so
      // the platform does not gain floating edges before detail streams in.
      const bot=p=>[p[0],p[1]-.132,p[2]];
      const shade=.865+.095*Math.sin(k+i*1.89)**2;
      tri(B,A,P,tint,shade,shade,.99,seed);
      tri(B,bot(B),bot(A),tint,shade*.72,shade*.58,shade*.58,seed);
      tri(B,bot(A),A,tint,shade*.72,shade*.58,shade*.72,seed);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const surface=material.clone();surface.vertexColors=true;
  const court=new T.Mesh(g,surface);court.name='Market: wet apron';court.receiveShadow=true;group.add(court);
}
