// The old village roads are untouched. This optional west working terrace
// is a second village-side walk through its two open ends, not the crypt.
export const WEST_TERRACE_TRAIL=Object.freeze([
  [-30.27,96.40],[-33.6,96.25],[-35.90,95.86],[-36.85,96.02],[-38.30,96.52],[-40.15,96.80],
  [-42.20,97.55],[-44.10,98.55],[-44.40,101.65],[-43.70,104.30],
  [-41.20,107.50],[-40.50,109.35],[-38.15,110.45],[-33.55,110.10],
].map(Object.freeze));
export const WEST_TERRACE_SOLIDS=Object.freeze([
  {id:'west retaining wall and rack',x:-46.05,z:101.95,width:.74,depth:3.20,yaw:0,top:1.54},
  {id:'east broken retaining wall',x:-42.97,z:100.58,width:.72,depth:2.75,yaw:0,top:.86},
  {id:'north-west worn lip',x:-45.15,z:104.80,width:1.56,depth:.61,yaw:0,top:.59},
].map(Object.freeze));
const sat=x=>Math.max(0,Math.min(1,x));
const s=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t);};
const segments=WEST_TERRACE_TRAIL.slice(1).map(([x,z],i)=>{
  const [a,b]=WEST_TERRACE_TRAIL[i],u=x-a,v=z-b;
  return [a,b,u,v,1/(u*u+v*v)];
});
export function westTerraceDistance(x,z){
  let d=Infinity;
  for(const [a,b,u,v,inv] of segments){
    const dx=x-a,dz=z-b,t=sat((dx*u+dz*v)*inv);
    d=Math.min(d,(dx-t*u)**2+(dz-t*v)**2);
  }
  return Math.sqrt(d);
}
export function westTerraceCover(x,z){
  if(x<-48.5||x>-28.4||z<93.9||z>112.29)return 0;
  const beginning=s(.32,2.7,Math.hypot(x+30.27,z-96.4));
  const end=s(.22,2.45,Math.hypot(x+33.55,z-110.10));
  const broad=Math.hypot((x+44.42)/2.13,(z-101.25)/3.08);
  return Math.max((1-s(.59,1.71,westTerraceDistance(x,z)))*beginning*end, (1-s(.52,1.15,broad))*.84);
}
export function createWestTerrace(T,group,{height,grain}){
  const root=new T.Group();root.name='West village: ruined dyers’ terrace';group.add(root);
  const rock=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.022,roughness:.94,vertexColors:true});
  const wood=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.021,roughness:.93});
  const textile=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
  const ground=new T.MeshStandardMaterial({map:grain,vertexColors:true,roughness:.96,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const M=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),S=new T.Vector3(),c=new T.Color();
  const rows=new Map(),box=new T.BoxGeometry(1,1,1);
  const palette=[0x828678,0x979480,0x6c7266,0x818578,0x8d8d7e,0x77786e,0x9a927e];
  let seed=0x57e57e12;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const shape=(variant)=>{
    const P=[],uv=[],col=[],rings=[],N=8;
    for(const [j,[Y,k]] of [[-.48,.79],[-.34,1],[.32,.97],[.47,.71]].entries()){
      const a=[];
      for(let i=0;i<N;i++){
        const t=(i+.3)/N*Math.PI*2+variant*.08;
        const x=Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),.44)*(.43+.052*r())*k;
        const z=Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),.47)*(.43+.052*r())*k;
        a.push([x,Y+.046*(r()-.5),z]);
      }
      rings.push(a);
    }
    function tri(a,b,d,value){
      for(const v of [a,b,d]){P.push(...v);uv.push(.5+v[0]+v[2]*.68,.5+v[1]+v[2]*.29);col.push(value,value*.985,value*.96);}
    }
    for(let j=0;j<3;j++)for(let i=0;i<N;i++){
      const k=(i+1)%N,a=rings[j][i],b=rings[j][k],u=rings[j+1][i],v=rings[j+1][k],t=.74+.215*r();
      tri(a,u,b,t);tri(b,u,v,t*.97);
    }
    for(let i=1;i<N-1;i++){tri(rings[3][0],rings[3][i+1],rings[3][i],.87+.13*r());tri(rings[0][0],rings[0][i],rings[0][i+1],.66);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
  };
  const forms=[shape(0),shape(1),shape(2)];
  function add(name,g,mat,x,y,z,w,h,d,color,yaw=0,roll=0,pitch=0){
    if(!rows.has(name))rows.set(name,{g,mat,a:[]});
    M.compose(p.set(x,y,z),q.setFromEuler(e.set(pitch,yaw,roll,'YXZ')),S.set(w,h,d));
    rows.get(name).a.push([M.clone(),new T.Color(color)]);
  }
  for(const [wall,B] of WEST_TERRACE_SOLIDS.entries()){
    const alongZ=wall!==2,L=alongZ?B.depth:B.width,W=alongZ?B.width:B.depth;
    const base=height(B.x,B.z),courses=wall===0?5:wall===1?4:3;
    for(let j=0;j<courses;j++){
      let x=-L*.475,left=L*.95,i=0;
      while(left>.08){
        const span=Math.min(left,.345+.481*r()),u=x+span*.5;
        x+=span;left-=span;
        const edge=Math.abs(u/L),crest=wall===0?3.47+.83*Math.cos(u*1.00+.6):
          wall===1?2.36+.79*Math.sin(u*2.4+.63):1.62+.74*Math.cos(u*5.7);
        if(j>crest&&j>1){i++;continue;}
        const k=(j*3+i+wall)%3,f=Math.min(span*1.16,L*.98-2*Math.abs(u));
        const X=B.x+(alongZ?0:u),Z=B.z+(alongZ?u:0);
        const y=height(X,Z)*.88+base*.12+.037+j*.198+.024*Math.sin(i*2.6+j);
        const width=W*(.78+.115*r());
        add('West terrace: split fieldstone '+k,forms[k],rock,X,y,Z,alongZ?width:f,.224+.044*r(),
          alongZ?f:width,palette[(i*2+j*5+wall)%palette.length],.023*Math.sin(i*2.44+j),.023*Math.cos(i*2.87),.023*Math.sin(j*1.6));
        i++;
      }
    }
  }

  // The textile beam is pinned to the west wall, inside its real solid
  // footprint and above the visible stone courses. No roof over the route.
  const west=WEST_TERRACE_SOLIDS[0],base=height(west.x,west.z);
  for(const [z,t] of [[100.62,.048],[103.12,-.043]]){
    const low=height(west.x,z)-.035,top=base+1.462;
    add('West terrace: weathered alder drying rack',box,wood,west.x+.08,(low+top)*.5,z,.136,top-low,.139,0x6c5d48,0,0,t);
    add('West terrace: weathered alder drying rack',box,wood,west.x+.04,base+1.33,z+.12,.137,.44,.085,0x786953,0,0,xSign(z));
  }
  function xSign(z){return z<102?-.27:.22;}
  // Added separate slats and axle to the work area, not across the walkway.
  add('West terrace: weathered alder drying rack',box,wood,west.x+.084,base+1.37,101.86,.127,.103,2.54,0x9c8767,0,0,.027);
  add('West terrace: weathered alder drying rack',box,wood,west.x+.03,base+1.152,101.71,.076,.063,2.46,0x6d624f,0,0,-.017);
  const PM=[],CM=[],IM=[];
  function linen(cz,w,top,h,shade,phase){
    const U=16,V=7,start=PM.length/3;
    for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
      const u=i/U,v=j/V,crimp=.052*Math.sin(u*18.4+v*.53+phase)+.027*Math.cos(u*33.2-v*2.4);
      const hem=(.041*Math.sin(u*8.2+phase)+.025*Math.cos(u*33.5))*v*v;
      const z=cz+(u-.5)*w+.020*v*Math.sin(v*9.2+phase);
      PM.push(west.x+.164+crimp,base+top-v*h+hem,z);
      c.setHex(shade).multiplyScalar(.89+.09*Math.sin(u*7.1+1.2*v)+.042*Math.cos(u*29.6+phase)+(v>.84?.055:0));
      CM.push(c.r,c.g,c.b);
      if(i<U&&j<V){const a=start+j*(U+1)+i,b=a+U+1;IM.push(a,b,a+1,b,b+1,a+1);}
    }
  }
  linen(101.20,.88,1.338,.54,0x9b6955,1.3);
  linen(102.31,.89,1.348,.72,0x9b8873,3.6);
  const sheet=new T.BufferGeometry();sheet.setAttribute('position',new T.Float32BufferAttribute(PM,3));
  sheet.setAttribute('color',new T.Float32BufferAttribute(CM,3));sheet.setIndex(IM);sheet.computeVertexNormals();
  const hanging=new T.Mesh(sheet,textile);hanging.name='West terrace: torn flax and faded red dyer cloth';hanging.receiveShadow=true;root.add(hanging);

  // Ground-flush paving separates both open thresholds from the hillside.
  // All drawing returns to the shared terrain, with neither a step nor a box collider.
  const P=[],uv=[],rgb=[],I=[];
  function sett(x,z,w,d,angle,tone){
    const a=P.length/3,N=6,C=Math.cos(angle),S=Math.sin(angle);
    c.setHex(tone);
    for(let j=0;j<N;j++){
      const d0=(j+.189*r())/N*Math.PI*2,f=.68+.31*r();
      const u=Math.cos(d0)*w*f,v=Math.sin(d0)*d*f,X=x+C*u+S*v,Z=z-S*u+C*v;
      P.push(X,height(X,Z)+.013,Z);uv.push(X*.89,Z*.89);rgb.push(c.r,c.g,c.b,.58+.21*r());
    }
    P.push(x,height(x,z)+.021,z);uv.push(x*.89,z*.89);rgb.push(c.r*1.06,c.g*1.04,c.b*1.02,.93);
    for(let j=0;j<N;j++)I.push(a+N,a+(j+1)%N,a+j);
  }
  for(const [X,Z,w,d,n] of [[-39.44,96.75,1.19,.49,18],[-43.55,98.82,1.18,.90,23],[-44.18,101.42,1.36,1.53,35],
    [-44.15,103.83,.91,.79,23],[-41.75,106.46,.91,.45,16],[-37.91,110.40,1.53,.61,16]]){
    for(let j=0;j<n;j++){
      const a=r()*Math.PI*2,f=Math.sqrt(r()),x=X+Math.cos(a)*w*f,z=Z+Math.sin(a)*d*f;
      if(westTerraceDistance(x,z)>1.41)continue;
      const h=.104+r()*.192;
      sett(x,z,h,h*(.81+.62*r()),a,palette[(j+4)%palette.length]);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,4));
  g.setIndex(I);g.computeVertexNormals();
  const floor=new T.Mesh(g,ground);floor.name='West terrace: worn flagstone apron';floor.receiveShadow=true;floor.renderOrder=2;root.add(floor);
  for(const [name,{g,mat,a}] of rows){
    const o=new T.InstancedMesh(g,mat,a.length);o.name=name;o.receiveShadow=true;
    a.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c);});root.add(o);
  }
  return root;
}
