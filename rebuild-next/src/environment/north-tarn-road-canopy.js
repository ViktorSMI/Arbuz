// North shore of the slate tarn. Replace only stock solid cones along the
// established road; the separate shoreline grove and all stems stay intact.
export function fitsNorthTarnRoadCanopy(x,z,d){
  return z>=219.5&&z<=240&&x>=-22&&x<=16&&d<=16.5;
}
const rand=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
const types=[
  {base:.438,span:.95,turn:.34,lean:.039,tiers:[.0,.094,.177,.279,.357,.456,.510],counts:[3,4,3,4,3,3,2],seed:0x9962941f,tips:.064},
  {base:.362,span:1.30,turn:2.10,lean:-.050,tiers:[.0,.105,.211,.307,.385,.478,.548],counts:[4,4,4,4,3,3,2],seed:0x3aa477d3,tips:.049},
  {base:.404,span:1.16,turn:4.17,lean:.082,tiers:[.0,.071,.194,.277,.374,.459,.531],counts:[3,3,4,3,4,3,2],seed:0x150ae79b,tips:.083},
];
function profile(T,opt,index){
  const P=[],Uvs=[],Colors=[],Faces=[],r=rand(opt.seed);
  const drift=y=>[opt.lean*(y-.17)*Math.sin(y*1.6),.023*Math.sin(y*4.6+index)*y];
  function fan(x,y,z,a,l,w,fall,rise,roll,light){
    const id=P.length/3,dx=Math.cos(a),dz=Math.sin(a);
    function v(u,k,t){
      const curl=w*(k+(.19*Math.sin(Math.PI*u)));
      P.push(x+dx*l*u-dz*curl,y+t+roll*k,z+dz*l*u+dx*curl);
      Uvs.push(u,(k+1)/2);
      const s=light*(.875+.12*u+.044*(1-Math.abs(k)));
      Colors.push(s*(.86+index*.025),s*(.94+.02*u),s*(.91+.024*u));
    }
    v(.01,0,0);v(.303,-1,rise*.63);v(.382,1,rise*.35);v(.55,0,rise);
    v(.722,-.65,-fall*.16);v(.786,.72,-fall*.40);v(.997,0,-fall);
    Faces.push(id,id+1,id+3,id,id+3,id+2,id+1,id+4,id+3,id+3,id+5,id+2,id+4,id+6,id+3,id+3,id+6,id+5);
  }
  for(const [i,h] of opt.tiers.entries()){
    const n=opt.counts[i],heading=opt.turn+i*2.37+r()*.60;
    for(let j=0;j<n;j++){
      const y=opt.base+h+(r()-.50)*.080,a=heading+2*Math.PI*(j+(r()-.5)*.44)/n;
      const taper=(Math.max(.02,1-y))**.81;
      const wind=1+.28*Math.cos(a-opt.turn);
      const reach=(.03+.325*taper)*opt.span*wind*(.77+.43*r());
      const spread=reach*(.36+.29*r()),lift=(.019+.053*taper)*(.80+.46*r());
      const sag=(.012+.132*taper)*(.63+.66*r());
      const [x,z]=drift(y);
      fan(x,y,z,a,reach,spread,sag,lift,(r()-.5)*.032,.78+.18*r());
      // Irregular thin sprays break visible margins. These inherit the
      // needle mask; no opaque hull is introduced into the near camera.
      if(i<5&&(j+i)%2===0){
        const fork=a+(r()<.49?-1:1)*(.42+.36*r()),q=.25+.18*r();
        fan(x+Math.cos(a)*reach*q,y+lift*.29,z+Math.sin(a)*reach*q,
          fork,reach*(.38+.09*r()),spread*.65,sag*.68,lift*.70,.008,.86+.12*r());
      }
    }
  }
  // Uneven hanging sprays behind the oldest lower branch unions. They
  // frame gaps between crowns and do not form a low continuous tier.
  for(let i=0;i<(index===0?3:5);i++){
    const a=opt.turn+2.27*i+.28*r();
    const y=opt.base-.023-.074*r(),[x,z]=drift(y);
    const clump=[.164,.224,.198][index]*(.84+.27*r());
    fan(x,y,z,a,clump,clump*(.46+.18*r()),.059+.047*r(),.029,.013*(r()-.5),.81+.13*r());
  }
  for(let i=0;i<3;i++){
    const a=opt.turn+i*2.15,base=.925+.017*i,[x,z]=drift(base);
    fan(x,base,z,a,opt.tips*(.88+.24*r()),.025,.008,.087+.018*r(),.003,.92);
  }
  const g=new T.BufferGeometry();
  g.name='North tarn fir: split whorls '+index;
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(Uvs,2));
  g.setAttribute('color',new T.Float32BufferAttribute(Colors,3));
  g.setIndex(Faces);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function createNorthTarnRoadCanopy(T,group,needleMaterial){
  const rows=types.map(()=>[]),m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion();
  const scale=new T.Vector3(),up=new T.Vector3(0,1,0),color=new T.Color();
  const tones=[0x506456,0x4d6255,0x586d5e,0x52695f,0x435b55,0x596b5d];
  function add(x,y,z,H,turn,index,d){
    const r=rand(0x357f1c41^Math.imul(Math.round(1000*index),0x45d9f3b));
    const i=Math.min(2,Math.floor(r()*3)),verge=Math.min(1,Math.max(.74,.74+(d-3.1)*.19));
    m.compose(p.set(x,y,z),q.setFromAxisAngle(up,turn+(r()-.5)*.73),
      scale.set(H*verge*(.87+.22*r()),H*(.953+.097*r()),H*verge*(.87+.24*r())));
    color.setHex(tones[Math.floor(r()*tones.length)]);
    rows[i].push([m.clone(),color.clone()]);
  }
  function finish(){
    for(const [i,list] of rows.entries()){
      if(!list.length)continue;
      const b=new T.InstancedMesh(profile(T,types[i],i),needleMaterial,list.length);
      b.name='Pine branches';b.receiveShadow=true;
      list.forEach(([m,c],j)=>{b.setMatrixAt(j,m);b.setColorAt(j,c);});
      b.computeBoundingSphere();group.add(b);
    }
  }
  return {add,finish};
}
