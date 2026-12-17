// The old slate haul reaches both existing arms without opening new land.
export const FORK_PORTAGE=Object.freeze([
  [-6,269],[-3.7,269.15],[-.6,268.8],[2,267.7],[4.8,267.05],[8.5,267.05],[11.5,267.76],
].map(Object.freeze));
export const FORK_PORTAGE_LOOK=Object.freeze({x:2.35,z:267.62,yaw:2.10});
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t);};
const legs=FORK_PORTAGE.slice(1).map(([x,z],i)=>{
  const [a,b]=FORK_PORTAGE[i],u=x-a,v=z-b;return [a,b,u,v,1/(u*u+v*v)];
});
export function forkPortageDistance(x,z) {
  let d=Infinity;
  for(const [a,b,u,v,k] of legs){
    const t=clamp(((x-a)*u+(z-b)*v)*k);
    d=Math.min(d,Math.hypot(x-a-u*t,z-b-v*t));
  }
  return d;
}
export function forkPortageCover(x,z) {
  if(x< -7.6||x>13.1||z<265.4||z>270.74)return 0;
  const d=forkPortageDistance(x,z),gate=smooth(.03,1.93,Math.hypot(x+6,z-269))*smooth(.03,1.90,Math.hypot(x-11.5,z-267.76));
  const scuff=.928+.072*Math.sin(x*3.29+z*1.17);
  return (1-smooth(.52,1.42,d))*gate*scuff;
}
// Shape includes the proud load, runner sides and visible rope turns; the
// playable footpath remains comfortably north of the actual sled footprint.
export const FORK_PORTAGE_SOLIDS=Object.freeze([
  Object.freeze({id:'slate transport sledge',x:4.40,z:265.35,width:2.40,depth:1.34,yaw:-.105,top:.79}),
]);
export function createForkPortage(T,group,{height,grain}) {
  const root=new T.Group();root.name='Fork portage: abandoned slate haul';group.add(root);
  const C=FORK_PORTAGE_SOLIDS[0],Y=height(C.x,C.z),cy=Math.cos(C.yaw),sy=Math.sin(C.yaw);
  const rock=new T.MeshStandardMaterial({vertexColors:true,map:grain??null,bumpMap:grain??null,bumpScale:.024,roughness:.93});
  const oak=new T.MeshStandardMaterial({vertexColors:true,map:grain??null,bumpMap:grain??null,bumpScale:.016,roughness:.96});
  const fibre=new T.MeshStandardMaterial({vertexColors:true,map:grain??null,roughness:.97});
  const rng=()=>{R=Math.imul(R,1664525)+1013904223|0;return(R>>>0)/4294967296;};let R=0xd44586;
  const bands=[{p:[],uv:[],c:[],material:oak,name:'Fork portage: battered runners'},{p:[],uv:[],c:[],material:rock,name:'Fork portage: broken slate freight'},{p:[],uv:[],c:[],material:fibre,name:'Fork portage: frayed flax lashings'}];
  const color=new T.Color();
  const pos=(x,z,h)=>[C.x+x*cy+z*sy,Y+h,C.z-x*sy+z*cy];
  const localGround=(x,z)=>{const p=pos(x,z,0);return height(p[0],p[2])-Y;};
  function face(k,a,b,d,hex,v=1){
    color.setHex(hex).multiplyScalar(v);
    const s=bands[k];
    for(const t of [a,b,d]){s.p.push(...t);s.uv.push(t[0]*1.33+t[2]*.41,t[1]*1.71+t[2]*.90);s.c.push(color.r,color.g,color.b);}
  }
  const quad=(k,a,b,c,d,t,v=1)=>{face(k,a,b,c,t,v);face(k,a,c,d,t,v*.95);};
  // Movable bent runners, deeply sunk into the trail-facing soil, as one
  // repaired and weathered assembly rather than a pile of boxes.
  for(const side of [-1,1]){
    const z=side*.474,N=16,a=[];
    for(let i=0;i<=N;i++){
      const t=i/N,x=-1.10+2.22*t,base=localGround(x,z)-.030;
      const h=.139+.279*Math.max(0,1-t/.44)**2+.072*Math.max(0,(t-.82)/.18)**2;
      const w=.060+.010*Math.sin(t*17.1);
      a.push([pos(x,z-w,base+h*.56),pos(x,z+w,base+h*.56),pos(x,z+w,base+h+.109),pos(x,z-w,base+h+.112)]);
    }
    for(let i=0;i<N;i++)for(let k=0;k<4;k++)quad(0,a[i][k],a[i+1][k],a[i+1][(k+1)%4],a[i][(k+1)%4],
      [0x685746,0x756151,0x9a8c70,0x84745b][k],.86+.17*rng());
    quad(0,...a[0],0x8c785e,.92);
  }
  function planked(x,z,w,l,h,hex,def=0) {
    const A=[],N=6;
    for(let j=0;j<N;j++){
      const [a,b]=[[-.48,-.47],[.28,-.50],[.48,-.33],[.43,.51],[-.45,.45],[-.53,.12]][j];
      const X=x+a*w,Z=z+b*l;
      A.push([pos(X,Z,h+def*a-.044),pos(X,Z,h+def*a+.044+.008*Math.sin(j*4.73))]);
    }
    for(let i=0;i<N;i++)quad(0,A[i][0],A[i][1],A[(i+1)%N][1],A[(i+1)%N][0],hex,.72+.16*rng());
    for(let i=1;i<N-1;i++)face(0,A[0][1],A[i+1][1],A[i][1],hex,.95+.10*rng());
  }
  for(const [i,x] of [-.88,-.65,-.39,-.14,.11,.35,.57,.85].entries())planked(x,.019,.205+.027*rng(),1.10,.189+x*.05,
    [0x827256,0x8f7a5b,0x78654e,0x9f906d][i%4],.036*Math.sin(i*2.16));
  // Slate slabs present long unequal cleavage edges, not cubes or paving.
  function slab(x,z,w,l,base,h,angle){
    const bottom=[],top=[],ca=Math.cos(angle),sa=Math.sin(angle);
    for(const [i,[u,v]] of [[-.50,-.34],[-.29,-.48],[.22,-.50],[.52,-.25],[.47,.23],[.26,.49],[-.41,.42],[-.55,.04]].entries()){
      const X=x+w*u*ca-l*v*sa,Z=z+w*u*sa+l*v*ca,Y=base+.026*Math.sin(i*2.91+angle);
      bottom.push(pos(X,Z,Y));
      top.push(pos(x+(X-x)*.954,z+(Z-z)*.972,Y+h+.024*Math.sin(i*3.4)));
    }
    const palette=[0x6e7775,0x818880,0x646d69,0x8b8d83,0x747c73],col=palette[Math.floor(rng()*palette.length)];
    for(let i=0;i<bottom.length;i++){const j=(i+1)%bottom.length;quad(1,bottom[i],top[i],top[j],bottom[j],col,.73+.11*rng());}
    for(let i=1;i<top.length-1;i++)face(1,top[0],top[i+1],top[i],col,.89+.08*rng());
  }
  for(const [i,a] of [
    [.22,-.07,1.15,.69,.251,.130,-.18],[.13,-.06,1.01,.632,.368,.124,.21],
    [.29,-.02,.81,.53,.474,.118,.095],[.08,-.076,.78,.42,.576,.113,-.29],
    [.77,.29,.52,.41,.224,.108,.69],[-.67,-.08,.47,.45,.185,.086,-.72],
    [-.50,-.20,.37,.37,.28,.069,-.26],
  ].entries())slab(...a);
  function cord(x,z0,z1,base){
    const pts=[],N=24;
    for(let i=0;i<=N;i++){
      const t=i/N,z=z0+(z1-z0)*t,h=base+.405*Math.sin(Math.PI*t)**.69;
      pts.push([pos(x+.031*Math.sin(t*10.3),z,h),pos(x+.023+.031*Math.sin(t*10.3),z,h+.015),
        pos(x-.024+.031*Math.sin(t*10.3),z,h+.008)]);
    }
    for(let i=0;i<N;i++){
      quad(2,pts[i][0],pts[i][1],pts[i+1][1],pts[i+1][0],0xa79c7e,.87+.074*Math.cos(i*2.61)**2);
      quad(2,pts[i][2],pts[i][0],pts[i+1][0],pts[i+1][2],0x70654d,.91);
    }
  }
  cord(-.164,-.53,.53,.242);cord(.327,-.53,.53,.235);
  for(const band of bands){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(band.p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(band.uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(band.c,3));geo.computeVertexNormals();
    const m=new T.Mesh(geo,band.material);m.name=band.name;m.receiveShadow=true;root.add(m);
  }
  return root;
}
