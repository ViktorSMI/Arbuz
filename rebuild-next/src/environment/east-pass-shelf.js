// Replacement for the single west-side crag and its companion in the
// approach to the east pass. The skirts follow the original height field.
export function createEastPassShelf(T,parent,{height,grain}){
  const p=[],rgb=[],uv=[],C=new T.Color();
  const ox=18.28,oz=92.74;
  let seed=0x9470a371;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function tri(a,b,c,col,k){
    C.setHex(col).multiplyScalar(k);
    for(const v of [a,b,c]){
      p.push(...v);rgb.push(C.r,C.g,C.b);uv.push(v[0]*.72+v[2]*.17,v[1]*1.14+v[2]*.32);
    }
  }
  function quad(a,b,c,d,col,k){tri(a,b,c,col,k);tri(b,d,c,col,k*(.94+.09*r()));}
  // Each contour runs from the low long toe to the broken west ramp. The
  // sharp bevel/dark reveal is narrower than the sandstone bands around it.
  const contour=[
    [-2.72,-.93,.56],[-1.97,-2.11,.64],[-.57,-2.31,.93],[.37,-2.00,.68],
    [1.63,-1.43,.48],[2.14,-.62,.49],[1.98,-.12,.64],[1.79,.07,.55],
    [1.86,.19,.79],[1.84,.99,.85],[.73,1.84,1.21],[-.10,2.17,1.20],
    [-1.25,2.19,1.41],[-2.51,1.41,1.32],[-2.88,.30,.83],
  ];
  const rows=[
    [1.10,-.23,0,0],
    [1.00,.09,-.01,-.09],
    [.92,.36,-.04,-.12],
    [.90,.43,-.04,-.13],
    [.86,.45,-.01,-.08],
    [.75,.69,-.15,-.06],
    [.74,.75,-.15,-.06],
    [.67,.78,-.21,-.13],
    [.59,.98,-.28,-.16],
  ].map(([width,y,sx,sz],row)=>contour.map(([x,z,rise],i)=>{
    const split=Math.sin(i*.91+row*.63), chip=Math.min(0,Math.sin(i*2.1+row*.65));
    const rag=row>=2?.10*split+.14*chip:0;
    const u=x*(width+rag)+sx,v=z*(width+.60*rag)+sz;
    const X=ox+u,Z=oz+v;
    const dip=.124*z-.071*x, fracture=.092*Math.sin(i*1.92+row*.35)+.083*Math.sin(i*.74+row*.83);
    return [X,height(X,Z)+(row?Math.max(.025,rise*y+dip*(y+.20)+fracture):y),Z];
  }));
  const bands=[0x434840,0x626b69,0x737872,0x555f5a,0x646961,0x70756a,0x59635d,0x646e66];
  const n=contour.length;
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const q=(i+1)%n,a=rows[j-1][i],b=rows[j-1][q],c=rows[j][i],d=rows[j][q];
    const weather=.90+.085*Math.cos(i*.71+j*.22)+r()*.06;
    const exposure=(Math.cos(i*.61+j*.25)+.55*Math.sin(i*1.26-j*.60));
    // Some seams disappear entirely, and exposed breaks wander between layers.
    let tone=bands[j-1];
    if(j===4&&exposure>.10)tone=0x697169;
    if(j===7&&exposure<.38)tone=0x666f65;
    const crack=((i===5&&j>=4)||(i===6&&j===3)||(i===7&&j===2));
    quad(a,b,c,d,tone,weather*(crack?.76:1));
  }
  const cap=rows.at(-1);
  const mid=[ox-.69,height(ox-.69,oz+.30)+1.17,oz+.30];
  for(let i=0;i<n;i++){
    const a=cap[i],b=cap[(i+1)%n];
    tri(a,b,mid, i===4||i===5?0x5e6862:0x6b746a,.91+.14*r());
  }
  for(let i=0;i<42;i++){
    const a=r()*Math.PI*2,d=.81+r()*.41,x=ox+Math.cos(a)*2.30*d,z=oz+Math.sin(a)*1.71*d,w=.11+r()*.27,l=.08+r()*.24;
    const A=[x-w,height(x-w,z)-.040,z],B=[x+w*.62,height(x+w*.62,z-l*.52)-.031,z-l*.52];
    const D=[x+w*.37,height(x+w*.37,z+l)-.034,z+l],tip=[x-.08*w,height(x-.08*w,z+.15*l)+w*.28,z+.15*l];
    const tint=i%5===0?0x777764:0x56605a;
    tri(A,B,tip,tint,.89);tri(B,D,tip,tint,1.04);tri(D,A,tip,tint,.91);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:grain??null,bumpMap:grain??null,bumpScale:.047,roughness:.93,side:T.DoubleSide}));
  m.name='East pass: fractured seated west shelf';m.receiveShadow=true;parent.add(m);return m;
}
