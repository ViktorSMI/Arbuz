// Old shore recall station. This module only owns the visible mechanism;
// combat owns the per-run activation/checkpoint and hands us its state.
export const TARN_SIGNAL_BELL=Object.freeze({
  x:-23.54,z:224.92,hitX:-23.79,hitZ:224.36,range:1.35,
  returnX:-23.65,returnZ:223.20,returnYaw:1.72,
});

export function createTarnSignal(T,group,{height,grain}){
  const root=new T.Group();
  root.name='Slate tarn: ferryman’s signal bell and shore lights';
  group.add(root);
  const A=TARN_SIGNAL_BELL,base=height(A.x,A.z),pivotY=base+2.30;
  const hook=new T.Group();hook.name='Tarn signal: counterweighted bronze bell';
  hook.position.set(A.x,pivotY,A.z);root.add(hook);

  const wood=new T.MeshStandardMaterial({color:0x60594b,map:grain,bumpMap:grain,bumpScale:.022,roughness:.95});
  const rust=new T.MeshStandardMaterial({color:0x65574c,map:grain,bumpMap:grain,bumpScale:.015,roughness:.84,metalness:.28});
  const bronze=new T.MeshStandardMaterial({color:0xa48b61,map:grain,bumpMap:grain,bumpScale:.024,roughness:.63,metalness:.39});
  const rim=new T.MeshStandardMaterial({color:0xb6a178,map:grain,roughness:.64,metalness:.43});
  const clapper=new T.MeshStandardMaterial({color:0x514b41,roughness:.80,metalness:.35});
  const lampMaterial=new T.MeshStandardMaterial({color:0x4e4541,emissive:0xf6a95e,emissiveIntensity:.03,roughness:.52});
  const lampCore=new T.MeshStandardMaterial({color:0x664b3c,emissive:0xffb975,emissiveIntensity:.025,roughness:.65});
  const box=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(.5,.5,1,8);
  const add=(where,name,geo,mat,x,y,z,w,h,d,yaw=0,tilt=0,roll=0)=>{
    const o=new T.Mesh(geo,mat);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(tilt,yaw,roll,'YXZ');
    o.receiveShadow=true;where.add(o);return o;
  };
  const bracket=(x,z,y,dx,dz)=>{
    add(root,'Tarn signal: tarred oak mounting plate',box,wood,x,y-.10,z,.22,.43,.11);
    add(root,'Tarn signal: hooked mounting arm',box,rust,x+dx*.5,y+.075,z+dz*.5,.068,.072,Math.hypot(dx,dz),Math.atan2(dx,dz));
    add(root,'Tarn signal: arm securing pin',rod,rim,x+dx,y+.075,z+dz,.105,.092,.105);
  };
  bracket(A.x,225.23,pivotY,0,A.z-225.23);
  // Continuous outer wall, turned lip and a true hollow under the bell.
  // Profile is bottom-in -> crown -> outer mouth -> inner mouth, not a
  // closed opaque cone. The underside stays readable in a normal orbit.
  const profile=[
    [.045,-.035],[.073,-.045],[.100,-.066],[.151,-.102],[.181,-.159],
    [.202,-.245],[.217,-.358],[.238,-.424],[.274,-.481],[.304,-.505],
    [.309,-.530],[.292,-.551],[.264,-.550],[.257,-.526],[.227,-.492],
    [.204,-.437],[.183,-.342],[.163,-.239],[.138,-.161],[.091,-.120],[.063,-.124],
  ].slice().reverse().map(([r,y])=>new T.Vector2(r,y));
  const bell=new T.LatheGeometry(profile,29);
  add(hook,'Tarn signal: cast bell',bell,bronze,0,0,0,1,1,1);
  const ring=new T.TorusGeometry(.253,.011,6,29);ring.rotateX(Math.PI*.5);
  add(hook,'Tarn signal: warm worn strike lip',ring,rim,0,-.458,0,1,1,1);
  for(const [Y,R] of [[-.206,.199],[-.286,.212]]){
    const fillet=new T.TorusGeometry(R,.006,5,29);fillet.rotateX(Math.PI*.5);
    add(hook,'Tarn signal: hairline casting ring',fillet,rim,0,Y,0,1,1,1);
  }
  add(hook,'Tarn signal: forged suspension',rod,rust,0,.012,0,.068,.12,.068);
  add(hook,'Tarn signal: swinging iron tongue',rod,clapper,0,-.346,.010,.033,.467,.033);
  add(hook,'Tarn signal: tongue weight',new T.DodecahedronGeometry(.5,0),clapper,0,-.553,.01,.106,.113,.100);

  const beaconZ=224.18,beaconX=-22.70,poleTop=height(beaconX,beaconZ)+2.40;
  // The near lamp is attached to the established post, not a new pole
  // in the opening. Its high, visible warm rectangle marks home on return.
  const beacons=[
    [beaconX,beaconZ-.23,poleTop-.35,1],
    [-22.73,225.21,height(-22.73,225.21)+2.14,.72],
  ];
  const lanterns=new T.Group();lanterns.name='Tarn signal: two shuttered recall lanterns';root.add(lanterns);
  function lantern(x,z,y,scale,i){
    const Y=y+.21*scale;
    if(i===0)bracket(beaconX,beaconZ,Y,0,z-beaconZ);
    else bracket(x,225.36,Y,0,z-225.36);
    const hood=new T.CylinderGeometry(.043,.17,.093,6);
    function piece(name,g,m,ox,oy,oz,w,h,d,yaw=0){
      return add(lanterns,name,g,m,x+ox*scale,y+oy*scale,z+oz*scale,w*scale,h*scale,d*scale,yaw);
    }
    piece('Tarn signal: folded hood',hood,rust,0,.184,0,1,1,1);
    piece('Tarn signal: stoveglass',box,lampMaterial,0,.004,0,.176,.258,.176,.05);
    piece('Tarn signal: raised flame',box,lampCore,0,.019,0,.11,.167,.189,.05);
    for(const side of [-1,1])for(const back of [-1,1])
      piece('Tarn signal: wind cage',box,rust,side*.101,0,back*.101,.023,.306,.023);
    piece('Tarn signal: folded lantern foot',box,rust,0,-.154,0,.242,.036,.245,.055);
  }
  beacons.forEach((b,i)=>lantern(...b,i));

  // Static boxes/fasteners share draws. Only the bell group swings;
  // all lantern lenses can vary together through their shared materials.
  const bins=new Map(),hull=new T.Matrix4();
  const staticPieces=[...root.children.filter(o=>o.isMesh),...lanterns.children];
  for(const node of staticPieces){
    const key=node.geometry.id+':'+node.material.id;
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(node);
  }
  for(const items of bins.values()){
    if(items.length===1)continue;
    const seed=items[0],m=new T.InstancedMesh(seed.geometry,seed.material,items.length);
    m.name=seed.name;m.receiveShadow=true;
    items.forEach((o,i)=>{o.updateMatrix();hull.copy(o.matrix);m.setMatrixAt(i,hull);o.removeFromParent();});
    root.add(m);
  }

  const cold=new T.Color(0x534840),warm=new T.Color(0xf3a867),coldCore=new T.Color(0x654b3d),warmCore=new T.Color(0xffc487);
  return {
    root,
    update(t,lit,litAt=0){
      const age=lit?Math.max(0,t-litAt):0;
      const rise=lit?1-Math.exp(-6*age):0;
      const spread=lit?Math.exp(-1.21*age):0;
      hook.rotation.x=.39*spread*Math.sin(age*12.8);
      hook.rotation.z=.07*spread*Math.sin(age*11.3);
      const drift=rise*(.95+.052*Math.sin(t*4.6)+.021*Math.cos(t*9.27));
      lampMaterial.color.copy(cold).lerp(warm,.78*rise);
      lampMaterial.emissiveIntensity=.022+drift*1.19;
      lampCore.color.copy(coldCore).lerp(warmCore,rise);
      lampCore.emissiveIntensity=.015+drift*1.70;
    },
  };
}
