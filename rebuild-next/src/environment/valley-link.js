import {valleyLinkDistance} from './valley-link-layout.js';

// Local trail wear and modest traces of an older crossing. None of these
// pieces becomes a hidden obstacle: a chipped marker beside the path,
// low setts sunk into the surface, and scrub on the two glade shoulders.
export function createValleyLink(T,group,{height,grain,roadDistance}){
  let seed=0x74726169;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const xyz=[],uv=[],rgb=[],idx=[],tone=new T.Color();
  const rockColors=[0x777875,0x827969,0x6b716a,0x8e8470,0x727065,0x646b65];
  function chip(x,z,rx,rz,yaw,dy=0.029,tint){
    const n=6+(random()>.55?1:0),N=xyz.length/3,C=Math.cos(yaw),S=Math.sin(yaw);
    tone.setHex(tint??rockColors[Math.floor(random()*rockColors.length)]);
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
  // A broken pitched-stone throat picks out the east turn from the
  // market lane. Stones become patchier as the route leaves the village.
  // Reuse the settled surface batch and preserve prior verge randomness.
  const oldSeed=seed;seed=0x4a554e43;
  const lip=[0xaa9c83,0x9d927c,0x8d8371,0x9a8c73,0xaaa08b];
  for(let j=0;j<28;j++){
    const u=(j+.22*random())/27,x=-25.44+6.96*u;
    const z=x<-22.4?119.4+(x+26.08)*1.25/3.68:120.65+(x+22.4)*.37/5.10;
    for(const side of [-1,1]){
      if((j>13&&random()<.32)||(j>19&&side===-1&&j%3!==0))continue;
      const spread=.43+.38*u+.07*Math.sin(j*.54),zz=z+side*spread+.06*(random()-.5);
      if(roadDistance(x,zz)<1.31)continue;
      chip(x,zz,.139+.098*random(),.15+.12*random(),.48+1.1*random(),.021+.014*random(),lip[(j+2*(side+1))%lip.length]);
    }
    if(j%4===1&&j<23&&roadDistance(x,z)>1.32)
      chip(x+.1,z+.15*(random()-.5),.09+.2*random(),.10+.13*random(),1.1,.020,lip[(j+2)%lip.length]);
  }
  seed=oldSeed;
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
  // Remains of a cut-road boundary niche, not another painted sign.
  // The rear and risers are real shapes; the inset is quiet amber rather
  // than lighting, so neighboring plants/materials are not re-exposed.
  // A low ruined road stand, well beyond the wheel strip. Its notch
  // frames an old terracotta socket rather than acting as a lamp.
  const a='Valley link: fallen boundary stone',mx=-1.87,mz=127.34;
  const yaw=-1.15,fx=Math.sin(yaw),fz=Math.cos(yaw),ux=Math.cos(yaw),uz=-Math.sin(yaw);
  const foot=height(mx,mz),place=(name,shape,mat,u,v,y,w,h,d,tint,lean=0)=>{
    const x=mx+u*ux+v*fx,z=mz+u*uz+v*fz;
    add(name,shape,mat,x,z,y+foot-height(x,z),w,h,d,tint,yaw,0,lean);
  };
  place(a,flag,worn,-.48,.04,.08,.80,.34,.66,0x837765,.09);
  place(a,flag,worn,.52,-.015,.07,.66,.39,.64,0x71695e,-.17);
  place(a,flag,worn,-.33,.24,.031,.51,.18,.48,0x756e60,.14);
  place(a,flag,worn,.66,-.20,-.015,.59,.25,.39,0x6e6d58,-.10);
  const marker='Valley link: road niche dressed masonry',B=(...args)=>place(marker,split,worn,...args);
  B(0,0,.117,.85,.25,.58,0x8b7c68,-.02);
  B(-.222,0,.345,.39,.26,.51,0x968570,.043);
  B(.235,-.04,.36,.29,.24,.50,0x817467,-.048);
  B(-.265,.014,.59,.261,.26,.44,0x95846d,.047);
  B(.231,-.011,.604,.237,.27,.48,0x897760,-.054);
  B(0,-.13,.56,.38,.31,.17,0x473b32);
  B(-.03,-.009,.769,.70,.16,.53,0xa69476,-.068);
  place(a,flag,worn,-.214,-.062,.854,.49,.25,.42,0xaa9a81,-.09);
  const ochre=new T.MeshStandardMaterial({color:0xe4a367,roughness:.95,emissive:0x734125,emissiveIntensity:.66});
  place('Valley link: recessed ochre ceramic',split,ochre,.003,-.016,.567,.26,.244,.13,0xe4a367,-.04);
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
