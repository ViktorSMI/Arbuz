// North slate cut: a short working shelf behind the road's east shoulder.
// The route follows the old analytic terrain. Only the tall face is solid.
export const SLATE_QUARRY_TRAIL=Object.freeze([
  [4.72,243],[6.2,243.65],[7.6,244.5],[8.65,245.55],
  [8.25,246.95],[6.8,248.35],[5.5,249.45],
].map(Object.freeze));
const SLATE_QUARRY_SOLID=Object.freeze({id:'quarry extraction face',x:12.10,z:244.92,width:2.60,depth:4.04,yaw:0,top:2.04});
export const SLATE_QUARRY_SOLIDS=Object.freeze([SLATE_QUARRY_SOLID]);
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t);};
const legs=SLATE_QUARRY_TRAIL.slice(1).map(([bx,bz],i)=>{
  const [x,z]=SLATE_QUARRY_TRAIL[i],u=bx-x,v=bz-z;
  return [x,z,u,v,1/(u*u+v*v)];
});
export function slateQuarryDistance(x,z){
  let d=Infinity;
  for(const [ax,az,u,v,recip] of legs){
    const dx=x-ax,dz=z-az,t=clamp((dx*u+dz*v)*recip);
    d=Math.min(d,(dx-t*u)**2+(dz-t*v)**2);
  }
  return Math.sqrt(d);
}
export function slateQuarryCover(x,z) {
  if(x<2.8||x>10.9||z<241.5||z>251)return 0;
  const shape=(1-smooth(.47,1.32,slateQuarryDistance(x,z)))*smooth(0,2.0,Math.hypot(x-4.72,z-243))*
    smooth(0,1.9,Math.hypot(x-5.5,z-249.45));
  const apron=(1-smooth(.35,1,Math.hypot((x-9.34)/1.14,(z-245.56)/1.93)))*.85;
  return Math.max(shape,apron);
}

export function createSlateQuarry(T,group,{height,grain}) {
  const root=new T.Group();root.name='North cut: old hand-split slate quarry';group.add(root);
  const B=SLATE_QUARRY_SOLID,Y=height(B.x,B.z);
  const position=[],uv=[],rgb=[],color=new T.Color();
  let state=0xb7786f08;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)|0)>>>0)/4294967296;
  const facePalette=[0x666d6b,0x78807c,0x565f60,0x818582,0x697170,0x79807d];
  const n=14,low=242.93,high=246.91;
  const bounds=Array.from({length:n+1},(_,i)=>low+(high-low)*i/n+(i&&i<n?(random()-.5)*.15:0));
  function tri(a,b,c,hex,shade=1) {
    color.setHex(hex).multiplyScalar(shade);
    for(const v of [a,b,c]){
      position.push(...v);uv.push(v[2]*1.43+v[0]*.82,v[1]*2.17);
      rgb.push(color.r,color.g,color.b);
    }
  }
  const quad=(a,b,c,d,col,k=1)=>{tri(a,b,c,col,k);tri(a,c,d,col,k*(.96+.05*random()));};
  function profile(z,l) {
    const u=(z-low)/(high-low),crest=.23*Math.sin(u*9.1+.5)+.11*Math.sin(u*22.4+1.2)-.45*Math.pow(Math.abs(u-.45)*1.52,1.6);
    return Y-1.18+l*(2.92+crest)+(u-.48)*.39*l;
  }
  const coarse=[0,.28,.39,.505,.584,.681,.744,.835,.903,1];
  const row=coarse.map((k,j)=>bounds.map((z,i)=>{
    const u=(z-low)/(high-low);
    const edge=Math.pow(Math.abs(u-.49)*1.95,3.4)*.38;
    return [10.94+.12*j/coarse.length+.095*Math.cos(i*1.93+j*.60)+edge+(j===7?.19:0),
      profile(z,k)+.024*Math.cos(i*2.7+j*.6),z];
  }));
  for(let j=0;j<row.length-1;j++)for(let i=0;i<n;i++){
    const a=row[j][i],b=row[j][i+1],c=row[j+1][i+1],d=row[j+1][i];
    // Fine differences within each band; avoid painting individual cells.
    const value=random(), faceBand=[0x666d69,0x6f7772,0x69716e,0x747c76,0x5d6869,0x777d77,0x646f6d,0x737871,0x6a736f];
    quad(a,b,c,d,faceBand[j],.91+.056*value);
  }
  const facePositionCount=position.length/3;
  const top=row.at(-1),back=top.map((v,i)=>[13.34-.22*Math.sin(i*.73)**2,v[1]-.26-.17*Math.cos(i*.77),v[2]]);
  for(let i=0;i<n;i++) {
    quad(top[i],top[i+1],back[i+1],back[i],facePalette[(i+1)%6],.77+random()*.18);
    quad(back[i],back[i+1],[back[i+1][0],Y-1.2,back[i+1][2]],[back[i][0],Y-1.2,back[i][2]],0x626b63,.81);
  }
  for(const i of [0,n])for(let j=0;j<row.length-1;j++){
    const a=row[j][i],b=row[j+1][i],k=i===0?0:1;
    const c=[back[i][0],b[1]-(b[1]-Y+1.18)*.15,b[2]],d=[back[i][0],a[1]-(a[1]-Y+1.18)*.15,a[2]];
    if(k)quad(a,b,c,d,facePalette[j%6],.87);else quad(d,c,b,a,facePalette[j%6],.84);
  }
  // Split-bed lips, scaled by the real strata: chipped ledges, not texture lines.
  for(const j of [3,5,7])for(let i=1;i<n-1;i++){
    if((i+j)%7===0||(i*3+j)%11===0)continue;
    const a=row[j][i],b=row[j][i+1],over=.045+.109*random(),vedge=.018+.040*random();
    const c=[b[0]-over,b[1]+vedge,b[2]],d=[a[0]-over,a[1]+vedge,a[2]];
    quad(a,b,c,d,0x8b918b,.78+.14*random());
    quad(d,c,[c[0],c[1]-.088,c[2]],[d[0],d[1]-.076,d[2]],0x4a5254,.91);
  }
  // Parallel plugs/feather marks at one old split line, cut into the face;
  // their worn pale shoulders follow the actual extraction plane.
  for(let i=2;i<12;i++){
    if(i===8)continue;
    const a=row[5][i],b=row[5][i+1],c=row[6][i],d=row[6][i+1],f=.37+.18*random();
    const z=a[2]+(b[2]-a[2])*f;
    const px=a[0]+(b[0]-a[0])*f,py=a[1]+(b[1]-a[1])*f;
    const qx=c[0]+(d[0]-c[0])*f,qy=c[1]+(d[1]-c[1])*f;
    const y=py+(qy-py)*.52,w=.022+.018*random(),h=.043+.024*random(),x=px+(qx-px)*.48-.026;
    tri([x,y+h,z],[x,y,z-w],[x,y-h,z],0x323a3c,.94);
    tri([x,y+h,z],[x,y-h,z],[x,y,z+w],0x353d3e,.91);
    tri([x+.006,y-h,z],[x+.006,y,z+w],[x+.006,y-.025,z+w*1.7],0x8f9287,.86);
  }
  // Flat chipped offcuts laid deliberately outside the clear travelled shelf.
  function offcut(x,z,w,l,h,yaw) {
    const y=height(x,z), rim=[],s=Math.sin(yaw),c=Math.cos(yaw);
    for(const [i,[u,v]] of [[-.47,-.37],[.04,-.51],[.49,-.29],[.39,.36],[-.29,.48],[-.54,.14]].entries()){
      const X=x+c*u*w-s*v*l,Z=z+s*u*w+c*v*l;
      rim.push([[X,height(X,Z)-.025,Z],[X,height(X,Z)+h*(.57+random()*.42),Z]]);
    }
    const center=[x,y+h*.94,z];
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      quad(rim[i][0],rim[i][1],rim[j][1],rim[j][0],0x515959,.86);
      tri(center,rim[j][1],rim[i][1],facePalette[(i+2)%6],.79+.16*random());
    }
  }
  for(let i=0;i<43;i++){
    const z=243.17+3.48*random(),x=9.72+.99*random();
    if(slateQuarryDistance(x,z)<1.02)continue;
    const size=.15+.53*random();offcut(x,z,size,size*(.46+.39*random()),.025+.096*random(),random()*6.29);
  }
  for(const [x,z,w,l,h,t] of [[9.70,247.37,.68,.42,.105,-.28],[10.10,247.56,1.01,.64,.116,.24],
    [9.36,247.93,.48,.31,.070,.82],[9.05,243.08,.70,.41,.105,-.92],[8.83,242.75,.47,.30,.067,-.14]])offcut(x,z,w,l,h,t);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  // Merge lighting across shared rough rock vertices along a given bed,
  // not across the separate hard broken lips, crest, sides, or chippings.
  const normals=g.getAttribute('normal'), averaged=new Map(), ids=[], tmp=new T.Vector3();
  for(let i=0;i<facePositionCount;i++){
    const j=Math.floor(i/(n*6)), k=i*3, key=j+':'+position.slice(k,k+3).join(',');
    let sum=averaged.get(key);
    if(!sum)averaged.set(key,sum=new T.Vector3());
    sum.add(tmp.fromBufferAttribute(normals,i));
    ids.push(sum);
  }
  for(const sum of averaged.values())sum.normalize();
  for(let i=0;i<facePositionCount;i++){
    tmp.fromBufferAttribute(normals,i).lerp(ids[i],.87).normalize();
    normals.setXYZ(i,tmp.x,tmp.y,tmp.z);
  }
  g.computeBoundingBox();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.032,vertexColors:true,roughness:.96,side:T.DoubleSide}));
  m.name='Slate quarry: battered split bed and chippings';m.receiveShadow=true;root.add(m);
  return root;
}
