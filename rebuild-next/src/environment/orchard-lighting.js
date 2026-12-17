/* Local sources for three distinct planes of the orchard composition.
   Static fixtures only: no attack state, actors, camera, shadow maps, or extra pass. */
export function installOrchardLighting(T, world, terrainHeight) {
  function beam(color,intensity,x,y,z,tx,ty,tz,angle,range){
    const l=new T.SpotLight(color,intensity,range,angle,.86,2);
    l.position.set(x,y,z);l.target.position.set(tx,ty,tz);
    world.add(l,l.target);
    return l;
  }

  // Blue rim skims the shoulder, weapon edge and damp stones; not a front fill.
  const rim=beam(0x95dafa,96,-5.7,5.0,29.9,.25,1.25,25.2,.54,17);
  rim.name='Arena: skylight through broken rib';
  // Very muted near-side light preserves the face and input feedback without
  // flattening the blue separation. Its warm-neutral tone stays distinct from
  // the warm gold of the game's telegraph.
  const key=beam(0xd6c7a5,49,3.35,4.1,21.0,-.25,1.06,24.3,.55,13.3);
  key.name='Arena: side bounce from old paving';

  // Warm focal points live on the two north gateposts, not in arena center.
  const metal=new T.MeshStandardMaterial({color:0x352d25,roughness:.62,metalness:.52});
  const ember=new T.MeshStandardMaterial({color:0x8c4b23,emissive:0xff772c,emissiveIntensity:1.25,roughness:.51});
  const metalRing=new T.CylinderGeometry(.15,.16,.044,6);
  const stem=new T.CylinderGeometry(.055,.055,.39,6);
  const chimney=new T.CylinderGeometry(.074,.101,.19,6);
  const cape=new T.CylinderGeometry(.061,.157,.106,6);
  const fixture=(geo,mat,x,y,z)=>{
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);world.add(m);
  };
  for(const side of [-1,1]){
    const x=side*2.72,z=35.05,y=terrainHeight(x,z)+1.9;
    fixture(stem,metal,x,y-.05,z+.085);
    fixture(metalRing,metal,x,y-.14,z-.06);
    fixture(chimney,ember,x,y-.04,z-.06);
    fixture(cape,metal,x,y+.1,z-.06);
    const l=new T.PointLight(0xffab62,8.8,3.8,2);
    l.name='North gate: shielded amber lantern';l.position.set(x,y-.02,z-.32);
    world.add(l);
  }
}

