// A ruined survey arch above the loop. Only the masonry changes: the
// road, collision envelope and playable approach stay south of the ruin.
export const RIDGE_LOOKOUT=Object.freeze({x:2.30,z:306.0});

export function createRidgeLookout(T,group,{height,grain}){
  // Seat the surviving arch on the back of the crest, beyond orbit distance
  // from the junction. RIDGE_LOOKOUT still identifies the viewing area.
  const x=RIDGE_LOOKOUT.x-1.10,z=RIDGE_LOOKOUT.z+3.50;
  const a=.12,c=Math.cos(a),s=Math.sin(a);
  const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
  const color=new T.Color(),positions=[],uv=[],colors=[];
  const ash=[0xafa494,0x999788,0xaaab97,0xb9b0a2,0x898c7c,0xaead99];
  function tri(A,B,C,tint,tone){
    color.setHex(tint).multiplyScalar(tone);
    for(const [u,Y,v] of [A,B,C]){
      const [X,Z]=point(u,v);positions.push(X,Y,Z);
      uv.push(u*.41+v*.86,Y*.63+v*.44);
      colors.push(color.r,color.g,color.b);
    }
  }
  function quad(A,B,C,D,tint,tone){tri(A,B,C,tint,tone);tri(A,C,D,tint,tone);}
  // The front and back each have a dressed face and a chipped shoulder.
  // Linear local coordinates keep the masonry away from the chase lane.
  function stone(face,depth,tint){
    const center=face.reduce(([u,Y],[x,y])=>[u+x/face.length,Y+y/face.length],[0,0]);
    const rings=[[-.5,.934],[-.385,1],[.36,.988],[.5,.925]].map(([v,k],j)=>
      face.map(([u,Y],i)=>[center[0]+(u-center[0])*k,Y+(Y-center[1])*(k-1),v*depth+.011*Math.sin(i*2.42+j*2.64)]));
    const n=face.length;
    for(let j=0;j<3;j++)for(let i=0;i<n;i++){
      const next=(i+1)%n;
      quad(rings[j][i],rings[j][next],rings[j+1][next],rings[j+1][i],tint,[.795,.887,.826][j]);
    }
    for(let i=1;i<n-1;i++){
      tri(rings[0][0],rings[0][i+1],rings[0][i],tint,.96);
      tri(rings[3][0],rings[3][i],rings[3][i+1],tint,.88);
    }
  }
  // Staggered bases widen into the hillside. The old travel opening is
  // framed rather than filled, with the taller surviving pier on the left.
  const pierTop=[];
  for(const side of [-1,1]){
    const u=side*1.57,[X,Z]=point(u,0),base=height(X,Z)-.20;
    pierTop.push(base+1.98);
    for(const [i,bottom,top,w,d] of [[0,0,.51,1.16,1.14],[1,.46,.94,.91,.97],
      [2,.89,1.31,.83,.86],[3,1.27,1.69,.77,.77],[4,1.64,2.02,.72,.74]]){
      const U=u+side*.026*Math.sin((i+1)*2.42),L=U-w*.5,R=U+w*.5,Y=base+bottom,H=base+top;
      stone([[L+.047,Y],[R-.031,Y+.013],[R,Y+.082],[R-.035,H-.045],
        [U+.13,H+.013],[L+.046,H-.019],[L,Y+.092]],d,ash[(2*i+2+(side===1))%ash.length]);
    }
  }
  // Individually tapered voussoirs, not identical blocks placed around a
  // circle. One arch shoulder fell away; its opposite end is torn and dark.
  // On a sloping ridge the two imposts do not share one level. Anchor
  // the actual arc in both last courses rather than hanging it above a pier.
  const spring=u=>pierTop[0]+(pierTop[1]-pierTop[0])*Math.max(0,Math.min(1,(u+1.57)/3.14));
  function arch(t,outer,notch=0){
    const d=.045*Math.sin(t*3.13)+.034*Math.cos(t*9.19);
    const u=Math.cos(t)*(outer?1.95+d:1.21+.04*Math.cos(t*4.9));
    const Y=spring(u)+Math.sin(t)*(outer?2.19+d:1.62);
    return [u,Y+notch];
  }
  for(const [i,A,B] of [[0,-.068,.19],[1,.184,.363],
    [2,.695,.884],[3,.879,1.074],[4,1.069,1.281],[5,1.275,1.49],[6,1.484,1.674],
    [7,1.668,1.895],[8,1.889,2.127],[9,2.121,2.357],[10,2.351,2.59],
    [11,2.584,2.837],[12,2.831,3.041],[13,3.035,3.2]]){
    const mid=(A+B)*.5;
    const fracture=i===2?.071:i===1?-.057:0;
    stone([arch(B,false),arch(A,false,fracture),arch(A,true,-fracture),arch(mid,true,.023*Math.sin(i*5)),arch(B,true)],
      .74+.10*Math.sin(i*1.71)**2,ash[(5*i+1)%ash.length]);
  }
  // A single receiver batch preserves the opening and the old three-pass
  // budget; there is no flashing marker, extra lamp or shadow pass.
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({map:grain,vertexColors:true,roughness:.94,emissive:0x343025,emissiveIntensity:.17});
  const ruin=new T.Mesh(g,mat);ruin.name='Ridge: fractured meridian arch';ruin.receiveShadow=true;group.add(ruin);

  const rock=new T.IcosahedronGeometry(1,1),rubbleMat=new T.MeshStandardMaterial({map:grain,roughness:.95});
  const debris=[];
  for(let i=0;i<19;i++){
    const t=i*2.39,r=1.9+i*.17,X=x+Math.sin(t)*r,Z=z+1+.63*Math.cos(t)*r;
    if(Z<z-.35)continue;
    const H=.18+.19*Math.sin(i*2.8)**2,Y=height(X,Z);
    debris.push([X,Y+H*.11,Z,H*1.55,H,H*1.4,t,.28*Math.cos(i*1.27),ash[i%ash.length]]);
  }
  const batch=new T.InstancedMesh(rock,rubbleMat,debris.length),tmp=new T.Object3D();batch.name='Ridge: waystone debris';batch.receiveShadow=true;
  debris.forEach(([X,Y,Z,W,H,D,t,roll,tint],i)=>{
    tmp.position.set(X,Y,Z);tmp.scale.set(W,H,D);tmp.rotation.set(.24*Math.sin(i*2.31),t,roll);tmp.updateMatrix();
    batch.setMatrixAt(i,tmp.matrix);batch.setColorAt(i,color.setHex(tint));
  });
  group.add(batch);
}
