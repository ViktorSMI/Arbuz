import {addProduceStall} from './produce-stall.js';
import {createMarketWaylamp} from './market-waylamp.js';
// The small square occupies the island between two walkable village lanes.
// Bounding circle of the authored stonework, including the staggered coping.
export const MARKET_WELL=Object.freeze({x:-31.8,z:117.8,radius:1.42});
export const MARKET_STALLS=Object.freeze([
  Object.freeze({x:-29.5,z:112.5,yaw:.36,w:3.45,d:2.55,tint:0x8b5540}),
  Object.freeze({x:-29.9,z:115.2,yaw:.68,w:2.70,d:1.91,tint:0x696f5d})
]);
export function createVillageMarket(T,group,{height,grain}){
  createMarketWaylamp(T,group,{height,grain});
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler(),M=new T.Matrix4();
  const box=new T.BoxGeometry(1,1,1),roof=new T.BufferGeometry(),pieces=new Map();
  const roofPos=[-.57,.02,-.53,.57,.02,-.53,0,.40,-.53,-.57,.02,.53,.57,.02,.53,0,.40,.53];
  roof.setAttribute('position',new T.Float32BufferAttribute(roofPos,3));
  roof.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,.2,0,1,1,1,.5,.8],2));
  roof.setIndex([0,3,5,0,5,2,1,2,5,1,5,4,0,2,1,3,4,5]);roof.computeVertexNormals();
  const defaultMat=new T.MeshStandardMaterial({map:grain,roughness:.87});
  const cloth=new T.MeshStandardMaterial({map:grain,roughness:.94,side:T.DoubleSide});
  const glow=new T.MeshStandardMaterial({color:0xffffff,emissive:0xfaa265,emissiveIntensity:1.0});
  const slate=[0x707669,0x555d56,0x626a63,0x7d7d6e,0x504f46];
  const timber=0x4c3b30;
  function add(key,px,py,pz,sx,sy,sz,color,yaw=0,roll=0,shape=box,mat=defaultMat){
    if(!pieces.has(key))pieces.set(key,{shape,mat,items:[]});
    M.compose(p.set(px,py,pz),q.setFromEuler(e.set(0,yaw,roll)),s.set(sx,sy,sz));
    pieces.get(key).items.push([M.clone(),new T.Color(color)]);
  }
  const {x,z}=MARKET_WELL,y=height(x,z);
  // Battered ring with staggered courses, split coping, and a slim roof
  // silhouette. The island, not the travel lanes, holds all solid props.
  for(let row=0;row<4;row++)for(let j=0;j<13;j++){
    const a=(j+row*.5)*2*Math.PI/13,r=(row===3?1.12:1.06)+.022*Math.cos(j*3.34);
    add('Market: ring and coping',x+Math.sin(a)*r,y+.095+row*.23,z+Math.cos(a)*r,.52+.047*Math.sin(j*2.83),row===3?.205:.229,row===3?.49:.35,slate[(row*3+j)%5],a,.05*Math.sin(row+j*3));
  }
  const w=new T.Mesh(new T.CircleGeometry(.99,24),new T.MeshStandardMaterial({color:0x1d3637,roughness:.36,metalness:.15}));
  w.name='Market: still well water';w.rotation.x=-Math.PI/2;w.position.set(x,y+.345,z);group.add(w);
  for(const sign of [-1,1]){
    add('Market: well timber',x+sign*.97,y+1.48,z,.204,2.75,.19,timber,0,sign*.065);
    add('Market: well timber',x+sign*.65,y+2.16,z,.14,1.08,.16,timber,0,sign*.71);
    add('Market: well timber',x+sign*.93,y+2.83,z,.17,.19,2.72,timber);
  }
  add('Market: roof',x,y+2.72,z,2.37,1.33,2.46,0x546263,0,0,roof);
  add('Market: well timber',x,y+3.26,z,.13,.145,2.68,0x404b4b);
  add('Market: well timber',x+.5,y+1.73,z-.17,.065,.60,.065,0x2d261e);
  add('Market: ironwork',x+.50,y+1.44,z-.17,.27,.244,.27,0x384443);
  for(const sign of [-1,1]){
    const px=x+sign*.93,pz=z-.24;
    add('Market: ironwork',px,y+1.83,pz,.21,.35,.20,0x3c3d35);
    add('Market: amber glass',px,y+1.83,pz-.11,.115,.20,.025,0xffd89c,0,0,box,glow);
  }
  // Irregular stone apron, fade by thinning near the edge. Use the same
  // height function as locomotion (tops at most 3cm above it).
  for(let iz=-7;iz<=7;iz++)for(let ix=-8;ix<=8;ix++){
    const ox=ix*.47+.10*Math.sin(ix*2+iz),oz=iz*.53+.075*Math.cos(iz*2.81+ix);
    const r=Math.hypot(ox/4.0,oz/4.1);
    const skip=(Math.sin(ix*12.8+iz*81.3)*40426)%1;
    if(r>.995||r<.33||Math.abs(skip)<r*r*.48)continue;
    const px=x+ox,pz=z+oz,py=height(px,pz);
    add('Market: wet apron',px,py-.021,pz,.38+.045*Math.cos(ix*.67+iz),.075,.43+.06*Math.cos(iz*2+ix),
      slate[(ix*5+iz+61)%5],.22*Math.sin(ix+2.51*iz),.044*Math.sin(iz*1.34+ix));
  }
  for(const S of MARKET_STALLS){
    const B=height(S.x,S.z),c=Math.cos(S.yaw),s=Math.sin(S.yaw);
    const part=(key,a,b,dy,sx,sy,sz,tint,roll=0,g=box,mat=defaultMat)=>add(key,S.x+c*a+s*b,B+dy,S.z-s*a+c*b,sx,sy,sz,tint,S.yaw,roll,g,mat);
    if(S===MARKET_STALLS[0]){addProduceStall(T,part,S);continue;}
    for(const a of [-1,1])for(const b of [-1,1])part('Market: timber',a*(S.w*.45),b*(S.d*.42),1.05,.117,2.20,.133,timber);
    part('Market: faded linen',0,0,1.97,S.w*1.08,.88,S.d,S.tint,0,roof,cloth);
    for(let j=0;j<7;j++)part('Market: faded linen',(j-3)*S.w*.145,-S.d*.523,1.95,.269,.29,.037,j%2?S.tint:0x8b816a,.044*Math.sin(j),box,cloth);
    part('Market: timber',0,-S.d*.25,.78,S.w*.86,.095,.56,0x6e5a45);
    part('Market: timber',0,+S.d*.36,.29,S.w*.88,.57,.118,timber);
    for(let i=0;i<3;i++)part('Market: crates and jars',S.w*(.29-i*.28),.23,.24,.52,.48,.53,[0x715d49,0x5f5949,0x80694b][i],.027*i);
  }
  for(const [name,{shape,mat,items}] of pieces){
    const mesh=new T.InstancedMesh(shape,mat,items.length);mesh.name=name;mesh.receiveShadow=true;
    for(let i=0;i<items.length;i++){mesh.setMatrixAt(i,items[i][0]);mesh.setColorAt(i,items[i][1]);}
    group.add(mesh);
  }
}
