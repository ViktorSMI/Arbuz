import {createWatchPostRuin} from './watch-post-ruin.js';
// Distinct walk-up landmarks for the two short tracks at the north split.
export const WINDFALL=Object.freeze({x:-22.8,z:279.6});
export const WATCH_POST=Object.freeze({x:28.8,z:280.7});

export function createFarFork(T,group,{height,grain}){
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),M=new T.Matrix4();
  const A=new T.Vector3(),B=new T.Vector3(),D=new T.Vector3(),up=new T.Vector3(0,1,0);
  const materials=new Map();
  const wood=new T.CylinderGeometry(.54,.76,1,7,1,false);
  const root=new T.IcosahedronGeometry(1,1);
  const rock=new T.MeshStandardMaterial({map:grain,roughness:.96});
  const bark=new T.MeshStandardMaterial({map:grain,roughness:.94});
  function save(name,g,mat,color){
    if(!materials.has(name))materials.set(name,{g,mat,rows:[]});
    materials.get(name).rows.push([M.clone(),new T.Color(color)]);
  }
  function part(name,g,mat,x,y,z,a,b,c,tint,yaw=0,roll=0){
    M.compose(p.set(x,y,z),q.setFromEuler(new T.Euler(0,yaw,roll)),s.set(a,b,c));
    save(name,g,mat,tint);
  }
  function stem(name,a,b,r,g=wood,tint=0x77736a){
    A.fromArray(a);B.fromArray(b);D.subVectors(B,A);const len=D.length();
    M.compose(A.addScaledVector(D,.5),q.setFromUnitVectors(up,D.multiplyScalar(1/len)),s.set(r,len,r));
    save(name,g,bark,tint);
  }

  const X=WINDFALL.x,Z=WINDFALL.z,Y=height(X,Z),tip=[X-3.10,height(X-3.10,Z+6.84)+.44,Z+6.84];
  const roots=[X,Y+1.48,Z];
  // The upturned root plate is seen from the inside of the fork. The wide
  // split trunk and its branches fall away from the road, not across it.
  part('Windfall: exposed root plate',root,rock,X-.52,Y+1.26,Z+.31,.89,1.75,1.19,0x5d6154,-.66,-.31);
  stem('Windfall: silver driftwood',roots,tip,1.40,wood,0xa69d7f);
  stem('Windfall: silver driftwood',[X+.25,Y+1.64,Z-.08],[X-2.83,tip[1]+.26,Z+6.65],.31,wood,0xc9b590);
  for(let i=0;i<9;i++){
    const a=i*2.4,r=1.68+.31*Math.sin(i*3.17),z=Z+Math.sin(a)*r,x=X-.45-.47*Math.sin(i*2.0);
    const b=[x,height(x,z)+.10+.28*Math.max(0,Math.cos(a)),z];
    const start=[X-.48,Y+1.62+Math.cos(a)*.56,Z+Math.sin(a)*.48];
    stem('Windfall: silver driftwood',start,b,.18+.09*(i%3),wood,i%2?0x837d69:0x6f7058);
  }
  for(let i=1;i<=7;i++){
    const f=i/8,px=X-3.1*f,pz=Z+6.8*f,py=Y+1.49+(tip[1]-Y-1.49)*f,side=i%2?-1:1;
    stem('Windfall: silver driftwood',[px,py,pz],[px+side*(.71+.38*Math.cos(i*.76)),py+.67+.85*Math.sin(i*.37),pz+.67],.30-.18*f,wood,0x9b947d);
  }
  for(let i=0;i<23;i++){
    const a=i*2.39996,r=2.1+i*.12,x=X-1.42-Math.abs(Math.cos(a)*r),z=Z+Math.sin(a)*r;
    const y=height(x,z),w=.20+.34*Math.sin(i*11.7)**2;
    part('Windfall: exposed root plate',root,rock,x,y+w*.19,z,w,.40*w,.83*w,0x697065,a,.16);
  }

  createWatchPostRuin(T,group,{height,grain});

  for(const [name,{g,mat,rows}] of materials){
    const batch=new T.InstancedMesh(g,mat,rows.length);batch.name=name;batch.receiveShadow=true;
    rows.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c);});
    group.add(batch);
  }
}
