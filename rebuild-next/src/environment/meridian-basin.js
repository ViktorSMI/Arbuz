// First real terrain section north of the old physical meridian bound.
// World units are metres. The tiled terrain still has one coarse surface
// and the same nine reusable nearby detail slots, not a 50-km map.
export const MERIDIAN_BASIN_MAX_Z=367;
export const MERIDIAN_BASIN_TERRAIN_ROWS=20;
export const MERIDIAN_BASIN_TERRAIN_DEEP=340;
export const MERIDIAN_BASIN_LOOKOUT=Object.freeze({x:8.6,z:357.8});
export const MERIDIAN_BASIN_TRAIL=Object.freeze([
  [6,302],[9.6,305.8],[14.6,308.5],[16.8,310.75],[17,318.4],[15.9,327.3],[16.7,337.6],[13.2,347.7],[8.6,357.8]
].map(Object.freeze));
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const legs=MERIDIAN_BASIN_TRAIL.slice(1).map(([x,z],i)=>{
  const [a,b]=MERIDIAN_BASIN_TRAIL[i],u=x-a,v=z-b;return [a,b,u,v,1/(u*u+v*v)];
});
export function basinTrailDistance(x,z){
  let near=Infinity;
  for(const [a,b,u,v,inv] of legs){
    const px=x-a,pz=z-b,t=Math.min(1,Math.max(0,(px*u+pz*v)*inv));
    near=Math.min(near,(px-t*u)**2+(pz-t*v)**2);
  }
  return Math.sqrt(near);
}
export function basinPathCover(x,z){
  if(z<301||z>362||x<-2||x>23)return 0;
  const way=1-smooth(.8,2.75,basinTrailDistance(x,z));
  const apron=1-smooth(.53,1.11,Math.hypot((x-8.6)/3.2,(z-357.8)/3.05));
  return Math.max(way*smooth(0,2.8,Math.hypot(x-6,z-302)),apron);
}
export function gradeMeridianBasin(x,z,old){
  if(z<=309.16)return old;
  const drift=10.8+5.9*Math.sin((z-313)*.064)+1.34*Math.sin((z-312)*.142);
  const side=x-drift;
  const opening=smooth(310.0,325.5,z);
  const down=5.50*smooth(312.0,344.7,z),rise=1.6*smooth(346.3,373.0,z);
  const floor=13.47-down+rise+.68*Math.sin(x*.129+z*.161)+.39*Math.cos(x*.29-z*.21);
  const wallBase=6.0*smooth(10.1,28.5,Math.abs(side));
  const nearRidge=(3.6+.89*Math.sin(z*.12+x*.183))*Math.exp(-(((side-19.8)/9.4)**2));
  const northRug=(2.25+.76*Math.cos(z*.168-x*.097))*Math.exp(-(((side+20.8)/8.1)**2))*smooth(319,333,z);
  const shallow=1.66*Math.exp(-(((side+6.8)/5.4)**2))*smooth(317,348,z);
  const broad=floor+wallBase+nearRidge+northRug-shallow;
  let h=old+(broad-old)*opening;
  if(x<-1||x>26||z>368)return h;
  const traverse=13.72+.19*smooth(309.16,315.2,z)-5.00*smooth(314.5,344,z)+1.34*smooth(344.3,358.0,z);
  const trail=1-smooth(1.14,6.75,basinTrailDistance(x,z));
  const edge=1-smooth(.57,1.54,Math.hypot((x-8.6)/4.8,(z-358)/3.75));
  const fence=smooth(309.16,312.85,z)*(1-smooth(362,368,z));
  return h+(traverse-h)*Math.max(trail,edge)*fence;
}

// Flat-worn stones and grasses articulate the narrow descent and open lip.
// All tall background shapes are the actual heightfield, not overlapping
// decoy mountain meshes. No wall is placed across the traversable ribbon.
export function createMeridianOverlook(T,group,{height,grain}){
  const M=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler();
  const rock=new T.DodecahedronGeometry(.53,0);
  const stone=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.026,roughness:.94});
  const grass=new T.MeshStandardMaterial({map:grain,side:T.DoubleSide,roughness:.99,vertexColors:true});
  const rows=new Map(),colors=[0xa7a595,0x9a9e91,0x8b9186,0xb5af99,0x878980,0xa39b89];
  let seed=0x736c6174;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  function item(key,geom,mat,x,z,dy,wx,wy,wz,tint,angle=0,roll=0,pitch=0){
    if(!rows.has(key))rows.set(key,{geom,mat,a:[]});
    M.compose(p.set(x,height(x,z)+dy,z),q.setFromEuler(e.set(pitch,angle,roll,'YXZ')),s.set(wx,wy,wz));
    rows.get(key).a.push([M.clone(),new T.Color(tint)]);
  }
  const coping='Meridian basin: buried overlook coping';
  for(let j=0;j<17;j++){
    const a=-2.13+j*.249,r=2.84+.13*Math.sin(j*1.57),x=8.6+Math.sin(a)*r,z=359.45+Math.cos(a)*r;
    if(basinTrailDistance(x,z)<1.51)continue;
    item(coping,rock,stone,x,z,.024,.41+.28*rnd(),.21+.17*rnd(),.26+.23*rnd(),colors[j%colors.length],a+.3,.17*Math.sin(j*4.6),.12*Math.cos(j));
  }
  // The split survey socket lies at the end of the terrace, outside the
  // travel strip. Point props seat into analytic terrain and stay low.
  for(const [x,z,dy,w,h,d,t,a] of [[5.16,359.25,.08,.91,.33,.63,0xa39d8a,-.64],
    [4.94,359.56,.122,.64,.48,.54,0xa69f8c,-.69],[5.45,359.76,.054,.59,.32,.60,0x878e81,.38],
    [10.52,349.42,.045,.72,.30,.42,0x999b89,-.82],[18.95,334.8,.039,.62,.26,.44,0x92958e,.62]]){
    item(coping,rock,stone,x,z,dy,w,h,d,t,a,.20,.14);
  }
  for(const [x,z,rx,rz,n] of [[18.40,311.5,.62,1.43,19],[14.73,319.9,.69,1.50,20],
    [18.23,330.4,.68,1.49,22],[15.41,346.9,.84,1.01,24],[6.7,356.1,.61,1.76,21],[11.30,358.63,.73,1.44,18]]){
    for(let j=0;j<n;j++){
      const a=rnd()*6.28318530,r=Math.sqrt(rnd()),X=x+Math.cos(a)*rx*r,Z=z+Math.sin(a)*rz*r;
      if(basinTrailDistance(X,Z)<1.50)continue;
      const w=.092+.282*rnd();
      item('Meridian basin: calved slate at the edge',rock,stone,X,Z,-.017,w,.07+.085*rnd(),w*(.63+.55*rnd()),colors[j%colors.length],rnd()*6.28,.24*Math.sin(j));
    }
  }

  const positions=[],uv=[],col=[],ind=[],leaf=new T.BufferGeometry();
  for(let j=0;j<7;j++){
    const a=j*2.39,dx=Math.cos(a),dz=Math.sin(a),idx=positions.length/3,w=.052+.015*Math.sin(j*2.86)**2,h=.48+.48*Math.sin(.6+j*2.91)**2;
    positions.push(0,0,0,dx*.29-dz*w,h*.57,dz*.29+dx*w,dx*.31+dz*w,h*.58,dz*.31-dx*w,dx*.57,h,dz*.57);
    uv.push(.5,0,0,.57,1,.58,.5,1);ind.push(idx,idx+1,idx+2,idx+1,idx+3,idx+2);
    for(let k=0;k<4;k++){const shade=.68+.091*k;col.push(shade*.91,shade,shade*.94);}
  }
  leaf.setAttribute('position',new T.Float32BufferAttribute(positions,3));leaf.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  leaf.setAttribute('color',new T.Float32BufferAttribute(col,3));leaf.setIndex(ind);leaf.computeVertexNormals();
  for(const [x,z,rx,rz,n] of [[15,318.85,.93,1.42,41],[18.7,327.3,1.42,1.96,47],[13.47,332.2,.88,1.67,43],
    [18.95,339.38,1.58,1.39,40],[10.68,345.9,1.03,1.32,40],[13.6,351.93,1.17,1.47,37],[3.9,356.7,1.04,1.49,43]]){
    for(let i=0;i<n;i++){
      const a=rnd()*6.28318530,r=Math.sqrt(rnd()),X=x+Math.cos(a)*r*rx,Z=z+Math.sin(a)*rz*r;
      if(basinTrailDistance(X,Z)<1.47)continue;
      const w=.26+.40*rnd(),h=.33+.56*rnd();
      item('Meridian basin: short wind-cut grass',leaf,grass,X,Z,-.018,w,h,w,[0x777756,0x697750,0x8b875e,0x6c7a62,0x8d8b63][i%5],rnd()*6.28,.15*Math.sin(i),.09);
    }
  }
  for(const [name,{geom,mat,a}] of rows){
    const o=new T.InstancedMesh(geom,mat,a.length);o.name=name;o.receiveShadow=true;
    a.forEach(([M,C],i)=>{o.setMatrixAt(i,M);o.setColorAt(i,C);});group.add(o);
  }
}
