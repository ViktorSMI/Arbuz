import {valleyLinkDistance} from './valley-link-layout.js';

// Local trail wear and modest traces of an older crossing. None of these
// pieces becomes a hidden obstacle: a chipped marker beside the path,
// low setts sunk into the surface, and scrub on the two glade shoulders.
export function createValleyLink(T,group,{height,grain,roadDistance}){
  let seed=0x74726169;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const xyz=[],uv=[],rgb=[],idx=[],tone=new T.Color();
  const rockColors=[0x777875,0x827969,0x6b716a,0x8e8470,0x727065,0x646b65];
  function chip(x,z,rx,rz,yaw,dy=0.029){
    const n=6+(random()>.55?1:0),N=xyz.length/3,C=Math.cos(yaw),S=Math.sin(yaw);
    tone.setHex(rockColors[Math.floor(random()*rockColors.length)]);
    for(let i=0;i<n;i++){
      const a=(i+.16*(random()-.5))/n*Math.PI*2,r=.73+.25*random();
      const u=Math.cos(a)*rx*r,v=Math.sin(a)*rz*r,X=x+C*u+S*v,Z=z-S*u+C*v;
      xyz.push(X,height(X,Z)+dy*.40,Z);uv.push(X*.94,Z*.94);rgb.push(tone.r,tone.g,tone.b);
    }
    xyz.push(x,height(x,z)+dy,z);uv.push(x*.94,z*.94);rgb.push(tone.r*1.07,tone.g*1.06,tone.b*1.04);
    for(let i=0;i<n;i++)idx.push(N+n,N+(i+1)%n,N+i);
  }
  for(const [x,z,rx,rz,n,a] of [[-23.6,120.2,1.19,.68,39,.24],[-14.02,121.12,1.35,.67,32,.24],
    [-10.11,123.64,.88,.72,26,-.28],[-5.27,128.30,1.05,.65,31,.53],[3.54,130.41,1.2,.72,32,.30],
    [8.03,135.46,.79,1.51,29,-.43],[13.04,142.7,1.16,.69,30,.72]]){
    for(let i=0;i<n;i++){
      const r=Math.sqrt(random()),a0=random()*6.2831853;
      const X=x+Math.cos(a0)*r*rx,Z=z+Math.sin(a0)*r*rz;
      if(valleyLinkDistance(X,Z)>1.25||roadDistance(X,Z)<1.1)continue;
      const w=.071+.169*random(),d=w*(.67+.58*random());
      chip(X,Z,w,d,a+(random()-.5)*1.4,.016+.027*random());
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
  const paved=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  paved.name='Valley link: exposed setts on the haul line';paved.receiveShadow=true;group.add(paved);

  const Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),E=new T.Euler(),M=new T.Matrix4(),rows=new Map();
  const worn=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.023,roughness:.95});
  const shrubMat=new T.MeshStandardMaterial({map:grain,roughness:.96,side:T.DoubleSide,vertexColors:true});
  const flag=new T.DodecahedronGeometry(.5,0),split=new T.BoxGeometry(1,1,1);
  function add(key,geometry,material,x,z,dy,wx,wy,wz,color,yaw=0,rx=0,rz=0){
    if(!rows.has(key))rows.set(key,{geometry,material,a:[]});
    M.compose(P.set(x,height(x,z)+dy,z),Q.setFromEuler(E.set(rx,yaw,rz,'YXZ')),S.set(wx,wy,wz));
    rows.get(key).a.push([M.clone(),new T.Color(color)]);
  }
  const a='Valley link: fallen boundary stone';
  add(a,flag,worn,-4.20,126.58,.024,1.08,.36,.64,0x787775,-.50,.10,.06);
  add(a,flag,worn,-3.92,126.79,.122,.62,.49,.48,0x969385,-.61,-.11,.27);
  add(a,flag,worn,-4.59,126.49,.051,.68,.31,.46,0x666862,-.53,.18,-.24);
  add(a,flag,worn,-3.77,126.45,.059,.42,.26,.43,0x74736a,.53,-.10,.30);
  add('Valley link: boundary stone limestone seam',split,worn,-3.94,126.70,.254,.49,.042,.043,0x9f9577,-.54,.08,-.34);
  // Layered low grass in grouped edges, well away from both old and new
  // wheel strips; path shoulders retain asymmetric negative space.
  const leaf=new T.BufferGeometry(),p=[],u=[],c=[],i=[];
  for(let j=0;j<7;j++){
    const a=j*2.391,dx=Math.cos(a),dz=Math.sin(a),N=p.length/3,h=.67+.29*Math.sin(j*1.9)**2,w=.025+.039*Math.sin(j*3.2)**2;
    p.push(0,0,0,dx*.29-dz*w,h*.55,dz*.29+dx*w,dx*.34+dz*w,h*.61,dz*.34-dx*w,dx*(.39+.13*Math.cos(j*2)),h,dz*(.39+.13*Math.cos(j*2)));
    u.push(.5,0,0,.55,1,.61,.5,1);i.push(N,N+1,N+2,N+1,N+3,N+2);
    for(let k=0;k<4;k++){const y=.72+.08*k;c.push(y*.95,y,y*.91);}
  }
  leaf.setAttribute('position',new T.Float32BufferAttribute(p,3));leaf.setAttribute('uv',new T.Float32BufferAttribute(u,2));
  leaf.setAttribute('color',new T.Float32BufferAttribute(c,3));leaf.setIndex(i);leaf.computeVertexNormals();
  for(const [x,z,rx,rz,n] of [[-19.24,122.5,1.70,.54,40],[-11.17,120.5,1.01,.72,29],[-7.48,125.28,1.09,.86,31],
    [-4.11,126.65,1.31,.63,37],[-1.50,131.98,.99,.53,33],[5.16,129.28,1.22,.67,44],[8.0,137.68,.80,1.27,25],[13.71,140.65,1.09,.62,29]]){
    for(let j=0;j<n;j++){
      const b=random()*6.2831853,k=Math.sqrt(random()),X=x+Math.cos(b)*k*rx,Z=z+Math.sin(b)*k*rz;
      if(valleyLinkDistance(X,Z)<1.38||roadDistance(X,Z)<1.55)continue;
      const th=.28+.57*random(),w=.23+.41*random();
      add('Valley link: wind-softened verge',leaf,shrubMat,X,Z,-.022,w,th,w,
        [0x667d57,0x7c8155,0x7d7950,0x8a875b,0x667457][j%5],random()*6.28,0,.081*Math.sin(j));
    }
  }
  for(const [name,{geometry,material,a}] of rows){
    const o=new T.InstancedMesh(geometry,material,a.length);o.name=name;o.receiveShadow=true;
    a.forEach(([M,C],j)=>{o.setMatrixAt(j,M);o.setColorAt(j,C);});group.add(o);
  }
}
