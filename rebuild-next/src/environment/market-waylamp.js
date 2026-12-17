// An old waylamp on the shoulder across from the market well. Its warm pool
// touches the turn but none of the masonry or iron enters the walking lane.
export const MARKET_WAYLAMP=Object.freeze({x:-26.35,z:124.85});
export function createMarketWaylamp(T,group,{height,grain}){
  const {x,z}=MARKET_WAYLAMP,y=height(x,z);
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),m=new T.Matrix4();
  const mats=new Map(),box=new T.BoxGeometry(1,1,1),ironRod=new T.CylinderGeometry(.50,.50,1,6);
  const stone=new T.MeshStandardMaterial({map:grain,roughness:.96});
  const metal=new T.MeshStandardMaterial({color:0xffffff,roughness:.58,metalness:.36});
  const glass=new T.MeshStandardMaterial({color:0xffd493,emissive:0xffa455,emissiveIntensity:2.40,roughness:.31});
  const trim=new T.MeshStandardMaterial({color:0xffffff,roughness:.67,metalness:.22});
  const down=new T.Vector3(0,1,0),u=new T.Vector3(),v=new T.Vector3(),dir=new T.Vector3();
  function mark(name,g,mat,color,a,b,c,sx,sy,sz,rx=0,ry=0,rz=0){
    if(!mats.has(name))mats.set(name,{g,mat,items:[]});
    m.compose(p.set(a,b,c),q.setFromEuler(new T.Euler(rx,ry,rz)),s.set(sx,sy,sz));
    mats.get(name).items.push([m.clone(),new T.Color(color)]);
  }
  function link(a,b,w,color=0x4e5047){
    const name='Waylamp: wrought iron';
    if(!mats.has(name))mats.set(name,{g:ironRod,mat:metal,items:[]});
    u.fromArray(a);v.fromArray(b);dir.subVectors(v,u);const d=dir.length();
    m.compose(u.addScaledVector(dir,.5),q.setFromUnitVectors(down,dir.multiplyScalar(1/d)),s.set(w,d,w));
    mats.get(name).items.push([m.clone(),new T.Color(color)]);
  }
  const battered=(()=>{
    const polygon=[[-.45,-.34],[-.29,-.50],[.37,-.46],[.49,-.31],[.43,.38],[.26,.49],[-.42,.40],[-.50,.23]];
    const f=new T.Shape();
    polygon.forEach(([a,b],i)=>i?f.lineTo(a,b):f.moveTo(a,b));f.closePath();
    const g=new T.ExtrudeGeometry(f,{depth:.80,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:1,steps:1});
    g.translate(0,0,-.4);g.rotateX(-Math.PI/2);return g;
  })();
  const palette=[0x505752,0x525751,0x4d554e,0x596059,0x535a51];
  for(const [i,oy,w,h,d] of [[0,.02,1.33,.54,1.22],[1,.30,1.01,.33,1.03],[2,.55,.82,.43,.78],[3,.92,.80,.45,.79],[4,1.24,.78,.29,.77],[5,1.53,.77,.42,.75],[6,1.92,.75,.46,.76],[7,2.22,.79,.24,.78],[8,2.42,.72,.27,.70],[9,2.59,.58,.20,.59]]){
    mark('Waylamp: fractured granite pier',battered,stone,palette[i%5],x+(i===8?.025:Math.sin(i*2.18)*.046),y+oy,z+.045*Math.cos(i*2.3),w,h,d,.024*Math.cos(i),.105*Math.sin(i*2.2),.044*Math.sin(i));
  }
  // North-facing anchors are kept inside the stone. A forged triangular
  // brace carries the light southwest (towards the path, not over it).
  const G=[x-.49,y+2.38,z-.68],hook=[G[0],y+3.25,G[2]];
  link([x,y+3.02,z],[x+.015,y+2.23,z],.16);
  link([x,y+3.02,z],[x-.23,y+3.22,z-.37],.082);
  link([x-.23,y+3.22,z-.37],hook,.083);
  link([x,y+2.57,z-.09],[x-.34,y+3.12,z-.49],.061);
  link(hook,[G[0],y+2.93,G[2]],.067);
  const vessel=new T.CylinderGeometry(.192,.143,.46,6,1,true);
  mark('Waylamp: amber glass',vessel,glass,0xffffff,G[0],G[1]+.27,G[2],1,1,1,0,.31);
  const cap=new T.CylinderGeometry(.108,.252,.215,6);
  mark('Waylamp: metal cap',cap,trim,0x5b674e,G[0],G[1]+.58,G[2],1,1,1,0,.31);
  const foot=new T.CylinderGeometry(.211,.094,.15,6);
  mark('Waylamp: metal foot',foot,trim,0x50534a,G[0],G[1]-.02,G[2],1,1,1,0,.31);
  for(let k=0;k<6;k++){
    const a=k*Math.PI/3+.31;
    link([G[0]+Math.sin(a)*.158,G[1]+.025,G[2]+Math.cos(a)*.158],
         [G[0]+Math.sin(a)*.201,G[1]+.503,G[2]+Math.cos(a)*.201],.026,0x625540);
  }
  for(const [name,{g,mat,items}] of mats){
    const mesh=new T.InstancedMesh(g,mat,items.length);mesh.name=name;mesh.receiveShadow=true;
    for(let i=0;i<items.length;i++){mesh.setMatrixAt(i,items[i][0]);mesh.setColorAt(i,items[i][1]);}
    group.add(mesh);
  }
  const light=new T.PointLight(0xffaa64,46,9.5,2);
  light.name='Waylamp: local spill';light.position.set(G[0],G[1]+.21,G[2]-.13);group.add(light);
}
