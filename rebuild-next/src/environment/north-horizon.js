// Scenery beyond the last tile, not active terrain or a playable sector.
// The first row copies every terrain edge sample. Farther rows decimate,
// sharing indexed edges instead of hiding separate mountain shells in fog.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const wave=(x,k)=>Math.sin(x*k+.19)+.37*Math.sin(x*k*2.15-1.2);
const mound=(d,front,back)=>Math.exp(-((d/(d<0?front:back))**2));
function hash(i,k){
  let h=Math.imul(i+3187,0x9e3779b1)^Math.imul(k+7,0x85ebca6b);
  h=Math.imul(h^(h>>>16),0xc2b2ae35);return ((h^(h>>>13))>>>0)/4294967296;
}
function noise(x,s,k){
  const t=x/s,i=Math.floor(t);
  return mix(hash(i,k),hash(i+1,k),smooth(0,1,t-i));
}
// A lengthwise gully cuts the first two hills, then drifts left behind the
// shoulder. Local height variations are incommensurate; no repeated peaks.
function land(x,t){
  const channel=-31-11*Math.sin(t*.039+.10)+4*Math.sin(t*.097);
  const notch=Math.exp(-(((x-channel)/(19.5+t*.081))**2));
  const easternNotch=.66*Math.exp(-(((x-38+5*Math.sin(t*.049))/13.9)**2));
  const basin=Math.max(notch,easternNotch);
  const brow0=28+6.1*wave(x,.037)+3.7*noise(x,19,8);
  const brow1=54+6.2*wave(x-17,.051)+7.4*noise(x,29,5);
  const brow2=87+7.4*wave(x+12,.038)+8.7*noise(x,36,4);
  const shoulder=5.4+6.3*noise(x,33,2)+3.1*noise(x,12,14)+2.0*noise(x,6,9);
  const next=10.3+7.6*noise(x,40,7)+3.8*noise(x,13,23)+1.9*noise(x,7,18);
  const far=20.6+13.2*noise(x,52,11)+5.2*noise(x,21,31);
  const low=shoulder*mound(t-brow0,12,13)*(1-.76*basin);
  const mid=next*mound(t-brow1,16,14)*(1-.64*notch);
  const high=far*mound(t-brow2,17,20)*(1-.18*notch);
  const gully=Math.exp(-(((x-(channel+6*Math.sin(t*.054)))/(7.6+t*.06))**2));
  const erosion=(1.68*(noise(x+t*.71,8.2,48)-.5)+.76*(noise(x-t*1.47,4.6,17)-.5))
    *smooth(7,25,t);
  // Carve one distant pass between the existing shoulders. The entrance
  // is offset and bends behind the right wall rather than repeating two
  // symmetric peaks. The fine terrain seam and near apron stay untouched.
  const col=6+.11*t+4.8*Math.sin(t*.06);
  const pass=19*Math.exp(-(((x-col)/(12.5+t*.085))**2))*smooth(14.1,48,t)*(1-smooth(94,131,t));
  const sideRavine=3.8*Math.exp(-(((x+32-.08*t)/13.1)**2))*mound(t-55,13,14)*smooth(14.1,21,t);
  return 7.1+.041*t+low+mid+high-3.7*gully*smooth(11,29,t)+erosion-pass-sideRavine;
}

export function createNorthHorizon(T,{height,shade,material,left,dx,xSegments,seamZ}){
  const rangeX=left+xSegments*dx,lowX=[],highX=[];
  for(let x=-167;x<left-dx*.5;x+=dx*4)lowX.push(x);
  for(let i=0;i<=xSegments;i++)highX.push(left+i*dx);
  for(let i=0;i<=xSegments;i+=3)lowX.push(left+i*dx);
  if(lowX.at(-1)<rangeX-1e-7)lowX.push(rangeX);
  for(let x=rangeX+dx*4;x<170;x+=dx*4)lowX.push(x);
  // Keep original x positions on the whole old edge; outside it the seam
  // row simply joins the decorative valley shoulder.
  const fineX=[...lowX.filter(x=>x<left-1e-8),...highX,...lowX.filter(x=>x>rangeX+1e-8)];
  const zs=[0,3.8,8.7,14.1,20.2,26.1,31.8,37.9,44.5,51.7,59.0,67.8,77.3,88.3,101.0,116.6,134.0];
  const pos=[],normal=[],uv=[],colors=[],idx=[],rows=[],c=new T.Color();
  const foothill=new T.Color(0x657672),ridges=new T.Color(0x6d8290);
  const Y=(x,z)=>{
    const t=z-seamZ,h=height(x,z);
    return t<=0?h:mix(h,land(x,t),smooth(0,18,t));
  };
  for(let j=0;j<zs.length;j++){
    const z=seamZ+zs[j],xs=j===0?fineX:lowX,start=pos.length/3;
    for(const x of xs){
      const H=j===0?height:Y,y=Y(x,z),e=.07,nx=-(H(x+e,z)-H(x-e,z))/(2*e),nz=-(H(x,z+e)-H(x,z-e))/(2*e);
      const a=1/Math.hypot(nx,1,nz),t=z-seamZ;
      pos.push(x,y-.015,z);normal.push(nx*a,a,nz*a);uv.push(x*.26,z*.26);
      shade(x,z,y,c);
      const distant=smooth(0,36,t);
      const shadeRidge=smooth(14,38,y);
      c.lerp(foothill,distant*(.64-.28*shadeRidge)).lerp(ridges,distant*shadeRidge*.36);
      colors.push(c.r,c.g,c.b);
    }
    rows.push({start,xs});
  }
  // Monotone zipper joins all fine seam vertices to the sparse continuation;
  // later rows are equal resolution and use the same routine.
  for(let j=1;j<rows.length;j++){
    const {start:a,xs:A}=rows[j-1],{start:b,xs:B}=rows[j];
    let i=0,k=0;
    while(i<A.length-1||k<B.length-1){
      const na=i<A.length-1?A[i+1]:Infinity,nb=k<B.length-1?B[k+1]:Infinity;
      if(na<nb-1e-8){idx.push(a+i,b+k,a+i+1);i++;}
      else if(nb<na-1e-8){idx.push(a+i,b+k,b+k+1);k++;}
      else{idx.push(a+i,b+k,a+i+1,a+i+1,b+k,b+k+1);i++;k++;}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);
  g.userData.seamVertices=fineX.length;g.userData.terrainSeamVertices=xSegments+1;
  const mesh=new T.Mesh(g,material);mesh.name='North: joined distant mountain terrain';mesh.receiveShadow=true;
  return mesh;
}
