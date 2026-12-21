// Rebuild the four stock closed shells without extending their box footprints.
// One small shared UV atlas: silvered infill, dark framing and local stone.
const hash=(x,y)=>{const f=Math.sin(x*121.57+y*391.73)*43758.54;return f-Math.floor(f);};
function atlas(T){
  const w=128,h=64,data=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=Math.floor(i/42.667),u=(i-(a===0?0:a===1?43:86))/42,v=j/(h-1),k=4*(j*w+i);
    const t=hash(i,j),wave=Math.sin(i*.82+.26*Math.sin(j*.14+i*.12)),q=hash(i,7),stone=a===2;
    const seam=Math.max(0,1-18*Math.abs(u*7-Math.round(u*7)));
    const marks=Math.max(0,Math.cos(u*25+v*9+.65*Math.sin(u*8-v*4)));
    const lines=stone?Math.sin(i*.17+j*.43)*7+Math.sin(i*.31-j*.11)*6:9*wave+7*Math.sin(i*.226+.68*Math.sin(j*.095))+6*(2*q-1);
    const corners=1-2*Math.abs(v-.5);
    const wear=a===0?216+10*marks+9*corners-60*seam:a===1?153+12*marks+10*corners:195+15*marks+8*corners;
    const val=wear+lines+(t-.5)*(stone?29:17);
    data[k]=val*(stone?1.00:1.0);data[k+1]=val*(stone?.987:.954);data[k+2]=val*(stone?.935:.868);data[k+3]=255;
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat);
  map.name='West village: timber and masonry atlas';
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
export function createVillageTimberShell(T){
  const panels={p:[],uv:[]},plinth={p:[],uv:[]};
  const write=(o,p,u,v,type)=>{
    const lane=[2,45,88][type];
    o.p.push(...p);o.uv.push((lane+(u*.94+.03)*36)/128,.056+v*.882);
  };
  const tri=(o,a,b,c,type,lo=0,hi=1)=>{
    write(o,a,lo,.06,type);write(o,b,hi,.06,type);write(o,c,hi,.94,type);
  };
  const quad=(o,a,b,c,d,type,lo=0,hi=1)=>{
    tri(o,a,b,c,type,lo,hi);
    write(o,a,lo,.06,type);write(o,c,hi,.94,type);write(o,d,lo,.94,type);
  };
  const axes=[[0,1],[1,0],[0,-1],[-1,0]];
  for(const [side,[nx,nz]] of axes.entries()){
    const f=(u,v,d)=>[nz*u+nx*d,v,-nx*u+nz*d];
    const rect=(o,u0,v0,u1,v1,depth,t,lo=0,hi=1)=>quad(o,f(u0,v0,depth),f(u1,v0,depth),f(u1,v1,depth),f(u0,v1,depth),t,lo,hi);
    // One continuous infill surface survives behind plank staves and beams.
    for(let i=0;i<3;i++)rect(panels,-.5+i/3,-.5,-.5+(i+1)/3,.5,.469,0);
    const beam=(a,b,w,outer=.5,kind=1)=>{
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l*w*.5,dy=(b[1]-a[1])/l*w*.5;
      const pts=[[a[0]+dy,a[1]-dx],[b[0]+dy,b[1]-dx],[b[0]-dy,b[1]+dx],[a[0]-dy,a[1]+dx]].map(([x,y])=>[Math.max(-.5,Math.min(.5,x)),Math.max(-.5,Math.min(.5,y))]);
      const at=d=>pts.map(([u,v])=>f(outer===.5?Math.max(-d,Math.min(d,u)):u,v,d));
      const A=at(outer),B=at(.468);
      quad(panels,...A,kind,.04,0.93);
      quad(panels,B[0],B[1],A[1],A[0],kind,.10,.72);
      quad(panels,A[3],A[2],B[2],B[3],kind,.04,.76);
    };
    beam([-.5,-.461],[.5,-.461],.077);
    beam([-.5,.459],[.5,.459],.081);
    for(const u of [-.459,-.162,.173,.457])beam([u,-.420],[u+.010,.418],.079,.497);
    const s=side%2?-1:1;
    beam([s*-.412,-.399],[s*-.205,.115],.046,.492);
    beam([s*.217,-.393],[s*.409,.103],.041,.492);

    // Low buried course with staggered joins, not another collider. The
    // surveyed old corners and cap vertices are included exactly.
    rect(plinth,-.5,-.5,.5,.5,.459,2,.07,.93);
    for(let row=0;row<2;row++){
      const loY=-.5+row*.499+.006,hiY=-.5+(row+1)*.5-.005;
      const cuts=row?[-.5,-.31,-.07,.17,.39,.5]:[-.5,-.43,-.205,.035,.278,.5];
      for(let j=0;j<cuts.length-1;j++){
       const r=hash(j+side*6,row),l=cuts[j]+.008+(j%2)*.003,rgt=cuts[j+1]-.008;
       rect(plinth,l,loY,rgt,hiY,.495,2,.065+r*.26,.63+r*.25);
      }
    }
    // The continuous top below covers the inner lip once; no duplicate
    // perimeter strip writes a second surface at the same depth.
  }
  for(const [o,kind] of [[panels,1],[plinth,2]]){
    quad(o,[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],kind);
    quad(o,[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5],kind);
  }
  function geo(out){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(out.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2));g.computeVertexNormals();return g;
  }
  return {walls:geo(panels),footing:geo(plinth),map:atlas(T)};
}
