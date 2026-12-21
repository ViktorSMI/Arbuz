// A narrow gap between stone wings on the low saddle. The old contour
// tracks remain open; this diagonal was never one of their road segments.
export const FORK_CUT=Object.freeze([[-13,275],[-9,273],[-4,273],[0,272.75],[3.10,272.90],[5,273],[10,273],[14,272.5],[19,275.5]].map(Object.freeze));
export const FORK_BARRIER=Object.freeze({x:3.10,z:272.90,width:.66,depth:2.30,yaw:0});
export const FORK_STONE_WINGS=Object.freeze([
  {x:3.12,z:270.17,width:1.18,depth:3.18,yaw:0},
  {x:3.07,z:275.61,width:1.18,depth:3.12,yaw:0}
].map(Object.freeze));
export function rollBreaksFork(p,x,z,r){
  const b=FORK_BARRIER, half=b.width*.5+r;
  if(p.roll<0||p.roll>.78||p.rollKind!=='dodge'||p.airTime>=0||Math.abs(p.rollDirX)<.75)return false;
  const side=Math.sign(p.x-b.x);
  if(!side||(x-p.x)*side>=0)return false;
  const plane=b.x+side*half,t=(plane-p.x)/(x-p.x);
  return t>=-.0008&&t<=1&&Math.abs(p.z+(z-p.z)*t-b.z)<b.depth*.5-.04;
}
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function createForkBreach(T,region,{height,grain}){
  const root=new T.Group();root.name='North fork: low shortcut and broken brush';region.add(root);
  const b=FORK_BARRIER,base=height(b.x,b.z);
  const mats={
    path:new T.MeshStandardMaterial({color:0x918472,map:grain,roughness:.94,transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),
    rock:new T.MeshStandardMaterial({color:0xffffff,map:grain,roughness:.95,flatShading:true,vertexColors:true}),
    bark:new T.MeshStandardMaterial({color:0x5e4937,map:grain,roughness:.95,flatShading:true}),
    wood:new T.MeshStandardMaterial({color:0xad8a60,roughness:.93,flatShading:true})
  };
  const ground=[],uv=[],rgba=[],ii=[];
  let i=0,d=0;
  const span=FORK_CUT.slice(1).reduce((a,p,j)=>a+len(FORK_CUT[j],p),0);
  for(let j=1;j<FORK_CUT.length;j++){
    const [xa,za]=FORK_CUT[j-1],[xb,zb]=FORK_CUT[j],step=len(FORK_CUT[j-1],FORK_CUT[j]),count=Math.ceil(step/.28);
    for(let k=j===1?0:1;k<=count;k++){
      const t=k/count,x=xa+(xb-xa)*t,z=za+(zb-za)*t;
      const start=d+t*step,blend=Math.min(1,start/2.4,(span-start)/2.0);
      for(let m=0;m<5;m++){
        const u=(m-2)*.425;
        const xx=x-u*(zb-za)/step,zz=z+u*(xb-xa)/step+.042*Math.sin(x*2.3)*u;
        ground.push(xx,height(xx,zz)+.029,zz);uv.push(xx*.67,zz*.67);
        const v=.73+.24*Math.sin((x+m*.61)*2.1)**2;
        rgba.push(v,v,v,(m===0||m===4?0:m===2?.83:.53)*blend);
        if(i&&m<4){const a=(i-1)*5+m,f=i*5+m;ii.push(a,a+1,f,a+1,f+1,f);}
      }
      i++;
    }
    d+=step;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(ground,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));g.setIndex(ii);g.computeVertexNormals();
  const path=new T.Mesh(g,mats.path);path.receiveShadow=true;root.add(path);
  const log=new T.CylinderGeometry(.48,.53,1,8);
  const chip=new T.IcosahedronGeometry(.5,0);
  function mesh(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,parent=root){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);
    o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
  }
  // Low collapsed dry stone, not straight concrete faces. Separate
  // chipped ridges and inset faces make each course read in side light.
  const stonePos=[],stoneUV=[],stoneRGB=[];
  const tint=new T.Color();
  function fragment(a,b,c,color,shade){
    tint.setHex(color).multiplyScalar(shade);
    for(const p of [a,b,c]){
      stonePos.push(...p);stoneUV.push(p[0]*.76+p[1]*.15,p[2]*.77+p[1]*.66);
      stoneRGB.push(tint.r,tint.g,tint.b);
    }
  }
  const palette=[0x66736b,0x737768,0x687471,0x777564,0x626a65,0x828273,0x6e776a];
  for(const [side,w] of FORK_STONE_WINGS.entries()){
    for(let row=0;row<4;row++){
      const section=row%2?[0,.17,.43,.69,1]:[0,.26,.51,.77,1];
      for(let k=0;k<section.length-1;k++){
        const lo=w.z+(section[k]-.5)*w.depth,hi=w.z+(section[k+1]-.5)*w.depth;
        const z=(lo+hi)*.5,seed=side*3.49+row*8.65+k*13.1;
        const x=w.x+.035*Math.sin(seed),halfX=w.width*.49-.026*row+.038*Math.sin(seed*2.1),halfZ=(hi-lo)*.54;
        const level=height(x,z)+row*.278-.10,thick=.38+.060*Math.cos(seed*1.3);
        const rings=[];
        for(let levelIndex=0;levelIndex<4;levelIndex++){
          const f=[.70,1,.95,.67][levelIndex],y=[0,.085,thick-.076,thick][levelIndex];
          const outline=[[-.80,-1],[.57,-1],[1,-.61],[1,.70],[.63,1],[-.66,1],[-1,.69],[-1,-.58]];
          rings.push(outline.map(([px,pz],n)=>[
            x+(px*f+.072*Math.sin(seed+n*2.17+levelIndex*.75))*halfX,
            level+y+.05*Math.sin(seed+n*1.41)+.035*pz,
            z+(pz*f+.064*Math.cos(seed+n*2.88+levelIndex*.47))*halfZ
          ]));
        }
        const color=palette[(side*3+row*5+k*2)%palette.length];
        for(let j=1;j<4;j++)for(let n=0;n<8;n++){
          const m=(n+1)%8;
          const q=.80+.19*Math.sin(seed+n*2.31+j*.81)**2+(j===3?.075:0);
          fragment(rings[j-1][n],rings[j][n],rings[j-1][m],color,q);
          fragment(rings[j-1][m],rings[j][n],rings[j][m],color,q*.97);
        }
        const top=rings[3],center=[x,level+thick+.018,z];
        for(let k=0;k<8;k++)fragment(center,top[(k+1)%8],top[k],color,1.02+.065*Math.sin(seed+k));
      }
    }
  }
  const stoneGeo=new T.BufferGeometry();
  stoneGeo.setAttribute('position',new T.Float32BufferAttribute(stonePos,3));
  stoneGeo.setAttribute('uv',new T.Float32BufferAttribute(stoneUV,2));
  stoneGeo.setAttribute('color',new T.Float32BufferAttribute(stoneRGB,3));stoneGeo.computeVertexNormals();
  const wings=new T.Mesh(stoneGeo,mats.rock);wings.castShadow=true;wings.receiveShadow=true;root.add(wings);
  const sticks=[];let previous=-1,previousDirection=0;
  for(let i=0;i<7;i++){
    const side=i%2?1:-1,j=Math.floor(i/2),sx=b.x+.14*Math.sin(i*1.8),end=(1.16+.06*Math.cos(i))*side;
    const sy=.63+j*.20,sz=.07*Math.sin(i*1.7);
    const node=new T.Group();root.add(node);
    mesh(log,mats.bark,0,0,0,.13+(i%3)*.028,2.02+Math.abs(end)*.105,.15,Math.PI*.5+.27*Math.sin(i*2.1),.04,.09*Math.cos(i*2.2),node);
    mesh(chip,mats.wood,0,.04,.50,.11,.16,.24,.48,.31,.5,node);
    sticks.push({node,sx,sy,sz,side,j,raise:.18+.05*j,endZ:side*(1.40+.10*j),endX:.28*Math.sin(i*4)});
  }
  return {update(t,broken,at,direction=0){
    const age=broken?Math.max(0,t-at):0,u=Math.min(1,age/.57);
    const impulse=Math.min(1,age/.29),side=impulse>0&&impulse<1?Math.sign(direction):0;
    if(u===previous&&side===previousDirection)return;
    previous=u;previousDirection=side;
    // Briefly carry splinters in the direction that put the brush through,
    // then settle on the same ground contacts on either approach.
    const kick=side*Math.sin(Math.PI*impulse);
    const k=u*u*(3-2*u);
    for(const a of sticks){
      const z=b.z+a.sz+(a.endZ-a.sz)*k,x=a.sx+a.endX*k+.32*kick*(1-.32*impulse);
      a.node.position.set(x,base+a.sy+(height(x,z)+.17-base-a.sy)*k+Math.sin(u*Math.PI)*a.raise,z);
      a.node.rotation.set(a.side*.29*k,.86*k*a.side,a.side*1.18*k+.20*kick);
    }
  }};
}
