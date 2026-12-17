import {basinTrailDistance} from "./meridian-basin.js";
// Offline, locally seeded rock/grass dressing. The clear strip and all bases
// come from the analytic road/height fields; no colliders or extra light.
const GROUPS=[
  // x, z, scatter ellipse axes, rocky samples, grass samples, bedding angle
  [-20.20,286.70,2.25,4.8,34,23,.70],[-12.30,287.65,2.85,4.1,22,37,.95],
  [-13.10,296.70,4.65,2.55,36,23,.56],[-6.75,292.70,3.1,3.8,29,34,1.04],
  [-5.0,302.8,4.20,2.35,38,22,.56],[3.05,296.4,4.35,2.25,32,40,.22],
  [3.80,306.25,5.55,1.55,43,21,1.10],[11.3,304.1,3.9,2.30,35,21,.40],
  [17.8,300.6,3.0,3.80,34,25,.63],[19.8,286.4,3.45,4.40,26,28,.77],
];
const rand=(seed)=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

export function createRidgeScree(T,group,{height,grain,distance,route,clearance=basinTrailDistance}){
  const rTex=rand(0x532a17),sz=96,texels=new Uint8Array(sz*sz*4),P=2*Math.PI;
  for(let j=0;j<sz;j++)for(let i=0;i<sz;i++){
    const u=i/sz*P,v=j/sz*P;
    const broken=v*11+1.10*Math.sin(u*2)+.54*Math.sin(u*7-v*3);
    const shale=Math.sin(broken)*19-Math.pow(.5+.5*Math.cos(broken+.55),12)*33;
    const pores=(rTex()-.5)*35+7*Math.sin(u*25-v*17),c=195+shale+pores,k=(j*sz+i)*4;
    texels[k]=c*.982;texels[k+1]=c;texels[k+2]=c*.996;texels[k+3]=255;
  }
  const lamina=new T.DataTexture(texels,sz,sz,T.RGBAFormat);
  lamina.name='Ridge slate: local stratum height and albedo';lamina.wrapS=lamina.wrapT=T.RepeatWrapping;
  lamina.generateMipmaps=true;lamina.minFilter=T.LinearMipmapLinearFilter;lamina.magFilter=T.LinearFilter;lamina.needsUpdate=true;
  const rockMat=new T.MeshStandardMaterial({map:lamina,bumpMap:lamina,bumpScale:.034,vertexColors:true,roughness:.98});
  const grassMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  function geo(p,uv,c,idx){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setIndex(idx);g.computeVertexNormals();return g;
  }
  function slate(seed,taper){
    const r=rand(seed),a=[],p=[],uv=[],c=[],idx=[],n=7,C=new T.Color();
    for(let j=0;j<n;j++){
      const angle=j/n*6.2831853+.10*(r()-.5),size=.83+.22*r();
      a.push([Math.sin(angle)*size,Math.cos(angle)*size]);
    }
    for(let row=0;row<3;row++)for(let j=0;j<n;j++){
      const [x,z]=a[j],k=row===0?.85:row===1?1:taper;
      p.push(x*k+(row===2?.14:0),row===0?-.82:row===1?.06:1+.14*Math.sin(j*2.71+seed),z*k+(row===2?-.18:0));
      uv.push(j*.41*(row+.25),row*.43+z*.2);
      C.setHex(row===2?0xc5c1b2:row===1?0x9da49b:0x696f66).multiplyScalar(.89+.085*Math.sin(j*2.2+seed));
      c.push(C.r,C.g,C.b);
      if(row>0){const a=j+(row-1)*n,b=(j+1)%n+(row-1)*n;idx.push(a,b,a+n,b,b+n,a+n);}
    }
    for(let j=1;j<n-1;j++)idx.push(n*2,n*2+j,n*2+j+1);
    return geo(p,uv,c,idx);
  }
  function dryGrass(){
    const r=rand(0x411ac7),p=[],uv=[],c=[],idx=[],C=new T.Color();
    for(let i=0;i<5;i++){
      const a=i*2.43+r()*.45,dx=Math.sin(a),dz=Math.cos(a),L=.38+.58*r(),lean=.31+.40*r(),f=.12+.13*r(),k=p.length/3;
      p.push(dz*f,-.08,-dx*f,-dz*f,-.08,dx*f,dx*lean*.24+dz*f*.54,L*.62,dz*lean*.24-dx*f*.54,
        dx*lean*.24-dz*f*.54,L*.62,dz*lean*.24+dx*f*.54,dx*lean,L,dz*lean);
      uv.push(0,0,1,0,0,.6,1,.6,.5,1);
      for(const tone of [0x766d55,0x786d4c,0xd0bc84,0xc9b47b,0xcac091]){
        C.setHex(tone);c.push(C.r,C.g,C.b);
      }
      idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
    }
    return geo(p,uv,c,idx);
  }
  const geometry=[slate(451,.69),slate(910,.48),dryGrass()],batches=[[],[],[]];
  const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),C=new T.Color();
  const topProbe=new T.Vector3();
  const ROCK=[0x8a8c82,0xa29e89,0xabaaa0,0x8b9187,0xc7bb9e,0xa2aa9e];
  const GRASS=[0xb7a677,0x9e9c76,0xc3b48a,0x929675,0xb9ad81];
  function item(kind,x,z,width,high,deep,angle,xSlope,zSlope,tint){
    const y=height(x,z),bury=kind===2?.07:.125+Math.min(.13,Math.hypot(xSlope,zSlope)*.14);
    m.compose(p.set(x,y-bury,z),q.setFromEuler(e.set(Math.atan(zSlope)*.58,angle,-Math.atan(xSlope)*.60)),s.set(width,high,deep));
    // Keep each shard's seed, outline, and X/Z center. A new crossing over
    // the old dry scree only beds intersecting flakes farther into the path.
    if(kind!==2&&clearance(x,z)<.93+1.36*Math.max(width,deep)){
      const points=geometry[kind].attributes.position;
      let lift=0;
      for(let i=0;i<points.count;i++){
        topProbe.fromBufferAttribute(points,i).applyMatrix4(m);
        lift=Math.max(lift,topProbe.y-height(topProbe.x,topProbe.z));
      }
      m.elements[13]-=Math.max(0,lift-.075);
    }
    batches[kind].push([m.clone(),new T.Color(tint)]);
  }
  for(let k=0;k<GROUPS.length;k++){
    const [x0,z0,rx,rz,rockCount,grassCount,angle]=GROUPS[k],r=rand(0x37688+k*347);
    const ca=Math.cos(angle),sa=Math.sin(angle);
    for(let i=0;i<rockCount+grassCount;i++){
      const a=r()*6.2831853,L=Math.sqrt(r()),px=Math.cos(a)*rx*L,pz=Math.sin(a)*rz*L;
      const x=x0+ca*px+sa*pz,z=z0-sa*px+ca*pz;
      const qx=(height(x+.27,z)-height(x-.27,z))/.54,qz=(height(x,z+.27)-height(x,z-.27))/.54,slope=Math.hypot(qx,qz);
      const d=distance(x,z),y=height(x,z),m=r(),pick=r(),rot=r();
      if(Math.hypot(x-2.30,z-306.0)<1.95||z<282||z>310.5)continue;
      if(i<rockCount){
        // Irregular strata on convex/sloped banks; the larger shards are
        // much sparser than the small chips around them.
        const big=pick>.86,base=(big?.40+.37*m:.12+.24*m)*(1+.29*smooth(.10,.62,slope)+.18*smooth(7,13,y));
        if(d<1.66+base||slope>.98)continue;
        const pale=(d>3.25||slope>.29||z>298)&&pick>.52?4:Math.floor(m*4);
        item((i+k)%2,x,z,base,.13+base*(big?.57:.43),base*(.56+.60*m),angle+.59*(rot-.45),qx,qz,ROCK[pale]);
      }else{
        const tuft=.27+.37*m;
        if(d<1.80+tuft*.64||slope>.57||pick<smooth(.19,.66,slope)*.62)continue;
        item(2,x,z,tuft,.25+.34*pick,tuft*(.76+.36*rot),rot*6.283,qx,qz,GRASS[Math.floor(m*GRASS.length)]);
      }
    }
  }
  // Fine stone crumbs spot the outside of the two tracks without filling
  // their usable strip. Keep the chips clustered and cut their count there.
  const r=rand(0x770ba2);
  for(let j=1;j<route.length;j++){
    const [ax,az]=route[j-1],[bx,bz]=route[j],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),count=Math.ceil(L*4);
    for(let i=0;i<count;i++){
      const t=(i+.24)/count,side=i%2?-1:1,offset=side*(1.95+r()*.88+.26*Math.sin(i*2.41)),m=r();
      if(m<.34||Math.sin(t*15.7+j*.73)<-.57)continue;
      const x=ax+dx*t+dz/L*offset,z=az+dz*t-dx/L*offset,w=.10+.14*r(),d=distance(x,z);
      if(d<1.61+w||z<282||z>309.8)continue;
      const sx=(height(x+.27,z)-height(x-.27,z))/.54,sz=(height(x,z+.27)-height(x,z-.27))/.54;
      if(Math.hypot(sx,sz)>.80)continue;
      item(i%2,x,z,w,.095+w*.43,w*(.68+.40*m),r()*6.283,sx,sz,ROCK[(i+j*3)%ROCK.length]);
    }
  }

  for(const [i,name] of ['Ridge surface: stratified slate','Ridge surface: fractured gravel','Ridge surface: leeward dry grasses'].entries()){
    const rows=batches[i],mesh=new T.InstancedMesh(geometry[i],i===2?grassMat:rockMat,rows.length);
    mesh.name=name;mesh.receiveShadow=true;
    rows.forEach(([a,b],j)=>{mesh.setMatrixAt(j,a);mesh.setColorAt(j,b);});
    group.add(mesh);
  }
}
