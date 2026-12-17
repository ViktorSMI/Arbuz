// Old village road through the low western saddle. Keep the original
// rooted stems, distant silhouettes and authored yard clearings.
export function fitsVillageCanopy(x,z,d){
  return x> -42.8&&x< -8.1&&z>=73&&z<=113&&d<12.4-.042*Math.abs(z-92.3);
}
export function createVillageCanopy(T,group,leaf){
  const cards=[
    {heading:.6,bend:.062,levels:[.43,.508,.58,.671,.748,.817,.891,.949],counts:[3,3,4,4,4,3,3,2],rise:.82,span:.91,seed:0xb372a1},
    {heading:1.55,bend:-.052,levels:[.365,.443,.534,.631,.717,.802,.892,.946],counts:[4,4,5,4,4,3,3,2],rise:.66,span:1.10,seed:0x38b977},
    {heading:2.3,bend:.092,levels:[.42,.515,.599,.675,.771,.840,.905,.955],counts:[4,3,4,4,3,3,3,2],rise:1.06,span:.89,seed:0x27f34b}
  ];
  const batches=cards.map(()=>[]),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),M=new T.Matrix4(),U=new T.Vector3(0,1,0),c=new T.Color();
  const rand=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  function foliage(spec,type){
    const points=[],uv=[],col=[],I=[],r=rand(spec.seed);
    const xBase=Y=>spec.bend*Y**1.73+.005*Math.sin(9.4*Y);
    const zBase=Y=>.014*Math.sin(Y*4.9+type);
    function fan(Y,a,L,W,h,fall,roll,shade,asym) {
      const A=points.length/3,ux=Math.cos(a),uz=Math.sin(a);
      const x=xBase(Y),z=zBase(Y);
      function pt(t,v,y){
        const side=W*v+asym*Math.sin(t*Math.PI),
          x1=x+ux*t*L-uz*side,z1=z+uz*t*L+ux*side;
        points.push(x1,Y+y+roll*v,z1);uv.push(t,(v+1)*.5);
        const rate=shade*(.86+.19*t+.052*(1-Math.abs(v)));
        col.push(rate*(.89+.04*type),rate*(.965+.025*(1-t)),rate*(.875+.073*t));
      }
      pt(.014,0,h*.18);
      pt(.28,-1,h*.66);pt(.33,1,h*.40);
      pt(.555,0,h);pt(.71,-1,-fall*.20);pt(.74,1,-fall*.40);
      pt(.998,0,-fall);
      I.push(A,A+1,A+3,A,A+3,A+2,A+1,A+4,A+3,A+3,A+5,A+2,A+3,A+4,A+6,A+3,A+6,A+5);
    }
    for(const [j,y] of spec.levels.entries()){
      const n=spec.counts[j],angle=spec.heading+j*2.299+.51*r();
      for(let i=0;i<n;i++){
        const a=angle+(i+(r()-.5)*.43)*Math.PI*2/n,Y=y+.046*(r()-.5);
        const sideWind=.90+.31*Math.cos(a-spec.heading), taper=(1-Y)**.81;
        const spread=[1.19,1.28,1.21][type],shoulder=spread+.13*(1-Y);
        const L=(.039+.276*taper)*spec.span*shoulder*sideWind*(.76+.42*r());
        const W=L*(.308+.285*r()),h=spec.rise*(.011+taper*(.052+.035*r())),drop=.010+(1-Y)*(.045+.103*r());
        fan(Y,a,L,W,h,drop,(r()-.5)*.028,.79+.17*r(),(r()-.5)*W*.65);
      }
    }
    // A sparse crown extension sits over the stock trunk top; lower bands
    // stay open and skeleton branches show through at eye level.
    for(const [j,y] of [.725,.803,.867,.913,.960].entries())for(let i=0;i<(j===2?3:2);i++){
      const a=i*2.37+j*1.68+spec.heading,L=(.103-.009*j)*(.79+.29*r());
      fan(y,a,L,L*.46,.027,.019,(r()-.5)*.012,.90+.07*r(),(r()-.5)*L*.13);
    }
    for(const a of [0,2.8,5.1]){
      const o=points.length/3,X=xBase(1),Z=zBase(1),ux=Math.cos(a),uz=Math.sin(a);
      points.push(X-uz*.016,.953,Z+ux*.016,X+uz*.020,.949,Z-ux*.020,
        X+.048*ux,1.031,Z+.048*uz,X+.051*ux,1.067,Z+.051*uz);
      uv.push(0,0,0,1,.76,.50,1,.5);col.push(.69,.82,.71,.73,.87,.71,.78,.88,.77,.81,.90,.77);
      I.push(o,o+1,o+2,o+1,o+3,o+2);
    }
    const g=new T.BufferGeometry();g.name='Village road canopy: irregular profile '+type;
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(I);
    g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  function add(x,y,z,H,turn,index){
    const r=rand(0x6ae3bf13^Math.imul(Math.round(930*index),0x1773407));
    const type=Math.min(2,Math.floor(r()*3)),age=.96+.079*r();
    // Stems lean at most a few degrees; crown bases tolerate that existing
    // variation without displacing any original trunk.
    M.compose(p.set(x,y,z),q.setFromAxisAngle(U,turn+(r()-.5)*.72),s.set(H*(.91+.19*r()),H*age,H*(.90+.18*r())));
    c.setHex([0x4a6252,0x516955,0x456252,0x506754,0x516e5a,0x455f50][Math.floor(6*r())]);
    batches[type].push([M.clone(),c.clone()]);
  }
  function finish(){
    for(const [i,list] of batches.entries()){
      if(!list.length)continue;
      const o=new T.InstancedMesh(foliage(cards[i],i),leaf,list.length);
      o.name='Pine branches';o.receiveShadow=true;
      list.forEach(([M,c],j)=>{o.setMatrixAt(j,M);o.setColorAt(j,c);});
      o.computeBoundingSphere();group.add(o);
    }
  }
  return {add,finish};
}
