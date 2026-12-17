// A real optional reward at the end of the established kiln spur.
// No text overlay or effect on the bypass road.
export const KILN_EMBER=Object.freeze({x:2.63,z:165.19,radius:.96,heal:35});

export function createKilnEmber(T,parent,height){
  const {x,z}=KILN_EMBER,g=new T.Group();
  g.name='Old kiln: ember refuge';g.position.set(x,height(x,z)+.015,z);parent.add(g);
  const rim=new T.Mesh(new T.TorusGeometry(.31,.044,6,18),new T.MeshStandardMaterial({color:0x66544a,roughness:.97}));
  rim.rotation.x=-Math.PI/2;rim.position.y=.055;g.add(rim);
  const coalGeo=new T.DodecahedronGeometry(.086),coalMat=new T.MeshStandardMaterial({color:0x813925,emissive:0xf05217,emissiveIntensity:.62,roughness:.91});
  const coals=new T.InstancedMesh(coalGeo,coalMat,9),o=new T.Object3D();
  for(let i=0;i<9;i++){
    const a=i*2.4,r=.245*Math.sqrt((i+.3)/9),f=.69+.19*Math.sin(i*4.7)**2;
    o.position.set(r*Math.cos(a),.052+.016*Math.cos(i*4.9),r*Math.sin(a));
    o.rotation.set(i*.8,i*.6,.7*Math.sin(i));o.scale.set(f,1.01-f*.5,f*.79);o.updateMatrix();coals.setMatrixAt(i,o.matrix);
  }
  g.add(coals);
  // An unlit inset sigil and low baked-looking glow, no shadow light.
  const m=new T.MeshBasicMaterial({color:0xff9b47,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide});
  const pulse=new T.Mesh(new T.RingGeometry(.165,.181,28),m);
  pulse.rotation.x=-Math.PI/2;pulse.position.y=.076;g.add(pulse);
  function update(time,used){
    const a=.56+.16*Math.sin(time*5.6)+.09*Math.cos(time*8.9);
    coalMat.emissiveIntensity=used?.13:.45+.66*a;
    m.opacity=used?.09:.27+.43*a;
    pulse.scale.setScalar(.86+.24*a);
  }
  return {update};
}
