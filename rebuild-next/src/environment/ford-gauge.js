// Dry bank loop and an abandoned stream-gauging stand. The deck follows the
// original walk surface on the bank, never spans the stream as a false bridge.
export const FORD_GAUGE_TRAIL=Object.freeze([
  [16.2,156.0],[18.2,156.18],[20.4,157.26],[21.7,157.64],
  [21.26,158.11],[19.85,158.75],[17.0,158.83],[15.1,158.4],
].map(Object.freeze));
export const FORD_GAUGE_LOOKOUT=Object.freeze({x:21.7,z:157.64,yaw:2.79});
// Tall uprights and base are contained in a single off-route footprint.
export const FORD_GAUGE_SOLIDS=Object.freeze([
  Object.freeze({id:'ford gauge bed and posts',x:21.94,z:154.70,width:1.72,depth:.88,yaw:0,top:1.69}),
]);
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t);};
const legs=FORD_GAUGE_TRAIL.slice(1).map(([x,z],i)=>{
  const [a,b]=FORD_GAUGE_TRAIL[i],u=x-a,v=z-b; return [a,b,u,v,1/(u*u+v*v)];
});
export function fordGaugeCover(x,z){
  if(x<14.1||x>24.5||z<154.4||z>160.3)return 0;
  let d=Infinity;
  for(const [a,b,u,v,g] of legs){const t=clamp(((x-a)*u+(z-b)*v)*g);d=Math.min(d,Math.hypot(x-a-u*t,z-b-v*t));}
  return (1-smooth(.47,1.24,d))*smooth(0,1.8,Math.hypot(x-16.2,z-156))*
    smooth(0,2.1,Math.hypot(x-15.1,z-158.4));
}
export function createFordGauge(T,group,{height,grain}){
  const root=new T.Group();root.name='Creek bank: abandoned water-gauging station';group.add(root);
  const box=new T.BoxGeometry(1,1,1),M=new T.Matrix4(),P=new T.Vector3(),S=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler();
  let seed=0x1e3af706;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const wood=[],metal=[],stone=[],C=FORD_GAUGE_SOLIDS[0],base=height(C.x,C.z);
  function part(batch,x,y,z,w,h,d,c,ro=0,ya=0,pi=0){
    M.compose(P.set(x,y,z),Q.setFromEuler(E.set(pi,ya,ro)),S.set(w,h,d));
    batch.push([M.clone(),new T.Color(c)]);
  }
  // Orthostats stop a seasonal torrent undermining the instrument.
  for(let k=0;k<7;k++){
    const x=C.x+(k-3)*.225,z=C.z-.24+.045*Math.sin(k*2.6),y=height(x,z);
    part(stone,x,y+.035,z,.20+.036*r(),.19+.095*r(),.39+.085*r(),[0x747971,0x616d69,0x7e7d6c][k%3],
      (r()-.5)*.12,(r()-.5)*.28,(r()-.5)*.13);
  }
  // Pegged oak uprights and broad head, stained by wet and capped in dull lead.
  for(const [x,z] of [[C.x-.66,C.z],[C.x+.66,C.z-.045]]){
    const low=height(x,z)-.10;
    const top=base+1.56;
    part(wood,x,(low+top)*.5,z,.155,top-low,.177,0x625444);
    part(stone,x,low+.13,z,.33,.26,.344,0x74786e,.08,.12);
    part(metal,x,top-.052,z,.172,.061,.196,0x797c77);
    part(metal,x,base+1.39,z+.098,.043,.043,.021,0x574b36,Math.PI/4);
  }
  part(wood,C.x,base+1.542,C.z-.024,1.56,.146,.255,0x6e5945,.024);
  part(metal,C.x,base+1.617,C.z-.016,1.63,.055,.282,0x666f68,.024);
  part(wood,C.x+.28,base+.76,C.z-.09,.08,1.32,.078,0x433f34,-.57);
  // The brass ruler has raised alternating index cuts, never UI/text.
  part(wood,C.x-.094,base+.68,C.z+.041,.321,1.43,.103,0x3c4439,.025);
  part(metal,C.x-.094,base+.705,C.z+.099,.245,1.33,.022,0x918263,.025);
  part(metal,C.x-.094,base+.705,C.z+.116,.032,1.30,.012,0x585844,.025);
  for(let j=0;j<17;j++){
    const y=base+.087+j*.073,x=C.x-.181-.025*(y-base-.705);
    part(metal,x+(j%4===0?.045:.026),y,C.z+.12,j%4===0?.130:.063,.017,.010,j%4===0?0xcac095:0x565541,.025);
  }
  // A riveted, narrow cast shoe used to locate a removable measuring rod.
  for(const side of [-1,1])part(metal,C.x+.43+side*.07,base+.49,C.z+.043,.035,.69,.078,0x5d6559,-side*.018);
  part(metal,C.x+.43,base+.82,C.z+.067,.16,.048,.103,0x7d765d);
  // Twelve snapped crawl-deck boards: don't level the actual terrain. Keep
  // them below ankle height so the player can inspect the instrument dry.
  const up=new T.Vector3(0,1,0),localNormal=new T.Vector3(),yawAtBank=new T.Quaternion();
  for(let j=0;j<12;j++){
    const z=155.50+(j-5.5)*.113,x=C.x-.83-.18*(z-155.6),w=.58+.19*Math.sin(j*1.21)**2;
    if(j===1||j===8)continue;
    const gx=(height(x+.16,z)-height(x-.16,z))/.32,gz=(height(x,z+.12)-height(x,z-.12))/.24;
    localNormal.set(-gx,1,-gz).normalize();
    yawAtBank.setFromAxisAngle(up,.13+.09*(r()-.5));
    Q.setFromUnitVectors(up,localNormal).multiply(yawAtBank);
    M.compose(P.set(x,height(x,z)+.005,z),Q,S.set(w,.055,.10+.012*r()));
    wood.push([M.clone(),new T.Color([0x747765,0x877b66,0x625647,0x928571][j%4])]);
  }
  for(const [name,parts,roughness,bump] of [['water-worn timber',wood,.92,.022],['green bronze and lead',metal,.68,.012],['wet old footing',stone,.89,.017]]){
    const mesh=new T.InstancedMesh(box,new T.MeshStandardMaterial({map:grain??null,bumpMap:grain??null,bumpScale:bump,roughness}),parts.length);
    mesh.name='Ford gauge: '+name;mesh.receiveShadow=true;parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});root.add(mesh);
  }
  return root;
}
