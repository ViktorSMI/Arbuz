// Counterweighted locker within the existing east hearth. The court path
// and its physical walls are completely unchanged; the hollow is a fitted
// cache, not a body-sized passage.
export const WAYSTATION_CACHE=Object.freeze({x:24.10,z:343.21,useX:23.20,useZ:343.21,range:1.00});
export function createWaystationCache(T,group,{height,grain}){
  const A=WAYSTATION_CACHE,base=height(24.33,A.z)-.033;
  const root=new T.Group(),hatch=new T.Group(),latch=new T.Group(),reward=new T.Group();
  root.name='Meridian station: counterweighted hearth locker';
  root.position.set(A.x,base,A.z);group.add(root);
  hatch.name='Waystation locker: rising wrought shutter';root.add(hatch);
  latch.name='Waystation locker: brass locking wheel';latch.position.set(-.035,.64,-.447);root.add(latch);
  reward.name='Waystation locker: lamellar bracer';reward.position.set(.141,.467,.103);reward.scale.setScalar(1.16);root.add(reward);

  const iron=new T.MeshStandardMaterial({color:0x615d52,map:grain,bumpMap:grain,bumpScale:.024,roughness:.83,metalness:.28});
  const dark=new T.MeshStandardMaterial({color:0x514b43,map:grain,roughness:.97});
  const steel=new T.MeshStandardMaterial({color:0xa2977e,map:grain,roughness:.76,metalness:.31});
  const brass=new T.MeshStandardMaterial({color:0xba9b61,map:grain,bumpMap:grain,bumpScale:.017,roughness:.65,metalness:.42});
  const bracerMetal=new T.MeshStandardMaterial({color:0xb8a889,roughness:.62,metalness:.29,emissive:0x74523a,emissiveIntensity:.23});
  const ashwood=new T.MeshStandardMaterial({color:0x7f6e57,map:grain,bumpMap:grain,bumpScale:.018,roughness:.94});
  const leather=new T.MeshStandardMaterial({color:0x594538,roughness:.95});
  const lining=new T.MeshStandardMaterial({color:0x9a7452,emissive:0x694128,emissiveIntensity:.13,roughness:.85});
  const box=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(.5,.5,1,8),riv=new T.IcosahedronGeometry(.5,0);
  const torus=new T.TorusGeometry(.173,.024,7,24);torus.rotateY(Math.PI*.5);
  function add(parent,name,g,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const o=new T.Mesh(g,mat);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,d);
    o.rotation.set(rx,ry,rz,'YXZ');o.receiveShadow=true;parent.add(o);return o;
  }
  const section=(name,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(root,name,box,mat,x,y,z,w,h,d,rx,ry,rz);
  // Recess floor, sides and attachment rails leave the old stones exposed.
  // Door goes into the established masonry pocket above the aperture.
  section('Waystation locker: inset hearth threshold',ashwood,.183,.241,0,.44,.075,.867,0,.019);
  section('Waystation locker: dark inner liner',dark,.358,.477,0,.082,.474,.799);
  for(const side of [-1,1]){
    section('Waystation locker: old guide rail',iron,.036,.651,side*.381,.134,1.015,.060,side*.013);
    section('Waystation locker: inlaid corner of recess',ashwood,.222,.469,side*.392,.337,.454,.073,.018*side);
    section('Waystation locker: iron guide clip',steel,.011,.282,side*.383,.102,.085,.081);
    section('Waystation locker: iron guide clip',steel,.009,.984,side*.384,.102,.085,.081);
  }
  for(let i=0;i<5;i++){
    const z=(i-2)*.147;
    add(hatch,'Waystation locker: wrought board',box,i%2?dark:iron,.025,.618,z,.091,.714,.144,.008*Math.sin(i*3.7),0,.013*Math.sin(i*5.2));
    add(hatch,'Waystation locker: folded raised seam',box,steel,-.027,.596,z-.035,.022,.575,.012,.011*Math.sin(i*2.2));
  }
  for(const y of [.301,.914]){
    add(hatch,'Waystation locker: hammered horizontal strap',box,iron,-.044,y,0,.034,.066,.755);
    for(let i=0;i<5;i++)
      add(hatch,'Waystation locker: strap rivets',riv,i===2?brass:steel,-.067,y,(i-2)*.144,.041,.038,.035);
  }
  add(root,'Waystation locker: latch backplate',box,iron,.019,.64,-.447,.125,.251,.205,.05,0,.027);
  add(latch,'Waystation locker: forged wheel rim',torus,brass,-.055,0,0,1,1,1);
  add(latch,'Waystation locker: axle boss',rod,brass,-.059,0,0,.106,.117,.106,0,0,Math.PI*.5);
  for(let i=0;i<4;i++){
    const f=i*Math.PI*.5+.42;
    add(latch,'Waystation locker: wheel spoke',box,brass,-.053,Math.cos(f)*.083,Math.sin(f)*.083,.036,.148,.035,f);
  }
  add(latch,'Waystation locker: polished turn grip',rod,steel,-.099,.166,0,.060,.096,.060,0,0,Math.PI*.5);
  // Leaning open cuff; handworked straps remain physically hollow.
  const cuff=new T.CylinderGeometry(.125,.096,.209,12,1,true,-1.14,4.63);
  const edge=new T.TorusGeometry(.111,.010,7,18,4.81);edge.rotateX(Math.PI*.5);
  const cradle=new T.Group();cradle.name='Waystation locker: recovered guard bracer';
  cradle.rotation.set(.78,.48,.28,'YXZ');reward.add(cradle);
  add(cradle,'Waystation locker: aged leather bracer',cuff,leather,0,.019,0,1,1,1);
  add(cradle,'Waystation locker: forged lip',edge,brass,0,.113,0,1.07,1,1.07,.010);
  add(cradle,'Waystation locker: forged lip',edge,bracerMetal,0,-.079,0,.90,1,.90,-.013);
  for(let i=0;i<6;i++){
    const a=-.65+i*.48,s=Math.sin(a),c=Math.cos(a);
    add(cradle,'Waystation locker: overlapping guard plates',box,i===2?brass:bracerMetal,s*.120,.027,c*.12,.064,.178,.029,-.109,a,.06);
    add(cradle,'Waystation locker: bracer studs',riv,brass,s*.134,.069,c*.134,.024,.026,.024,0,a);
  }
  // Tiny bit of felt makes the recovered part legible while the visible
  // world lighting stays untouched. No light source or prompt added.
  const cloth=section('Waystation locker: recovered cache lining',lining,.214,.326,.093,.35,.037,.438,.013,.041,-.013);
  cloth.visible=false;

  // Merge per material/geometry within each independently moving frame.
  for(const frame of [root,hatch,latch,cradle]){
    const bins=new Map();
    for(const child of frame.children){
      if(!child.isMesh||child===cloth)continue;
      const key=child.geometry.id+':'+child.material.id;
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push(child);
    }
    for(const same of bins.values()){
      if(same.length<2)continue;
      const seed=same[0],batch=new T.InstancedMesh(seed.geometry,seed.material,same.length);
      batch.name=seed.name;batch.receiveShadow=true;
      same.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);o.removeFromParent();});
      frame.add(batch);
    }
  }
  const ease=t=>t*t*(3-2*t),sat=t=>Math.max(0,Math.min(1,t));
  function update(t,opened,openedAt=0,claimed=false){
    const age=opened?Math.max(0,t-openedAt):0;
    const spin=opened?ease(sat(age/.32)):0;
    const lift=opened?ease(sat((age-.17)/.48)):0;
    latch.rotation.x=-spin*Math.PI*1.18;
    hatch.position.y=lift*.837;
    // The guide slopes back just above the mouth and slides the raised
    // plate under the old header, rather than leaving it on the façade.
    hatch.position.x=.252*ease(sat((lift-.18)/.78));
    reward.visible=opened&&age>=.46&&!claimed;
    cloth.visible=opened&&age>=.38;
  }
  update(0,false);
  return {root,update};
}
