// A ruined roadside catchwater beside the old tarn road. Nothing opens or
// crosses the track: the low broken edges straddle an existing damp hollow.
export function createCairnDrainageRemnant(T,parent,{height,grain}){
  const cx=1.93,cz=229.25;
  const root=new T.Group();root.name='North tarn road: ruined catchwater';parent.add(root);
  let seed=0x37dc10a9;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const stone={p:[],u:[],c:[]}, damp={p:[],u:[],c:[]},color=new T.Color();
  const center=z=>cx+.205*(z-cz)+.16*Math.sin((z-cz)*1.2);
  const grit=[0x777569,0x8b8270,0x696f62,0x948977,0x6b6f65,0x81866f];
  function tri(buf,a,b,c,t,k){
    color.setHex(t).multiplyScalar(k);
    for(const v of [a,b,c]){
      buf.p.push(...v);buf.u.push(v[0]*.82+v[1]*.47,v[2]*.79-v[1]*.36);
      buf.c.push(color.r,color.g,color.b);
    }
  }
  function quad(buf,a,b,c,d,t,k){tri(buf,a,b,c,t,k);tri(buf,c,d,a,t,k);}
  function seat(x,z,dy){return [x,height(x,z)+dy,z];}
  function block(x,z,w,l,h,yaw,tint,tilt=.07,n=8){
    const outer=[],inner=[],top=[];
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n+.17,rx=Math.cos(a)*w*(.80+.24*r()),rz=Math.sin(a)*l*(.84+.23*r());
      const X=x+rx*Math.cos(yaw)-rz*Math.sin(yaw),Z=z+rx*Math.sin(yaw)+rz*Math.cos(yaw);
      outer.push(seat(X,Z,-.08));
      inner.push(seat(X,Z,Math.max(-.03,h*(.62+.20*r())+tilt*Math.sin(a))));
      const u=x+(X-x)*.81,v=z+(Z-z)*.82;
      top.push(seat(u,v,Math.max(.009,h*(.89+.13*r())+tilt*Math.sin(a))));
    }
    const mid=seat(x+.08*w,z-.06*l,h*.94);
    for(let i=0;i<n;i++){
      const j=(i+1)%n,shade=.89+.14*r();
      quad(stone,outer[i],outer[j],inner[j],inner[i],tint,shade*.63);
      quad(stone,inner[i],inner[j],top[j],top[i],tint,shade*.90);
      tri(stone,top[i],top[j],mid,tint,shade);
    }
  }
  // Old limewashed headstones appear in pairs around the broken drain, then
  // disappear into irregular spalls instead of tracing it as a perfect curb.
  for(const [z,off,w,l,h,yaw] of [
    [227.93,-.58,.40,.32,.124,.20],[228.34,-.63,.41,.36,.202,-.02],
    [228.92,-.67,.48,.40,.279,.19],[229.48,-.67,.47,.33,.238,.16],
    [229.93,-.58,.36,.32,.162,-.17],[230.45,-.51,.29,.39,.115,.09],
    [227.96,.50,.38,.37,.113,-.24],[228.47,.64,.50,.43,.197,-.09],
    [229.02,.69,.52,.41,.288,-.09],[229.65,.65,.44,.34,.244,.16],
    [230.28,.57,.37,.30,.17,.27],[230.76,.59,.31,.34,.11,-.09]
  ])block(center(z)+off,z,w,l,h,yaw,grit[Math.floor(r()*grit.length)]);
  // Broken lintel: long stone grain, offset end, nothing upright or usable.
  block(center(228.71)+.10,228.71,.76,.25,.249,.19,0x92907b,.087);
  block(center(229.90)-.07,229.90,.30,.19,.11,-.48,0x77796a,.026);
  for(let i=0;i<13;i++){
    const z=227.1+r()*4.8,s=r()<.46?-1:1,x=center(z)+s*(.61+r()*.78),w=.055+r()*.17;
    block(x,z,w,w*(.65+r()*.48),.035+w*.30,r()*Math.PI,grit[Math.floor(r()*grit.length)],.016,5);
  }

  // Conforming moist silt, not a plane suspended over the valley. Slightly
  // lighter center and flush feathered margins provide a legible damp trace.
  const ribbon=[];
  for(let i=0;i<=34;i++){
    const u=i/34,z=226.87+5.29*u,x=center(z);
    const taper=Math.sin(Math.PI*u)**.62;
    const w=(.24+.12*Math.sin(z*2.93)+.033*Math.cos(z*6.9))*taper;
    ribbon.push([seat(x-w,z,-.037),seat(x-w*.70,z,.034+.013*taper),seat(x,z,.040+.023*taper),
      seat(x+w*.73,z,.035+.013*taper),seat(x+w,z,-.038)]);
  }
  for(let i=1;i<ribbon.length;i++)for(let j=0;j<4;j++){
    const a=ribbon[i-1][j],b=ribbon[i][j],c=ribbon[i][j+1],d=ribbon[i-1][j+1];
    const t=j===0||j===3?0x30362e:0x3f4d45;
    quad(damp,a,b,c,d,t,.84+.12*Math.sin(i*.57)+.13*r());
  }
  for(let i=0;i<7;i++){
    const z=227.1+r()*4.9,x=center(z)+(r()-.50)*.29,w=.018+r()*.025,l=.045+r()*.073;
    const a=seat(x-w,z-.04,.062),b=seat(x+w,z-.06,.062),c=seat(x+w*.34,z+l,.065);
    tri(damp,a,b,c,0x56665b,.73+r()*.16);
  }
  function mesh(buf,material,name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(buf.p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(buf.u,2));
    g.setAttribute('color',new T.Float32BufferAttribute(buf.c,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;root.add(m);
  }
  mesh(stone,new T.MeshStandardMaterial({map:grain??null,bumpMap:grain??null,bumpScale:.024,roughness:.95,vertexColors:true,side:T.DoubleSide}),'Catchwater: broken limewashed slate');
  mesh(damp,new T.MeshStandardMaterial({roughness:.77,metalness:0,vertexColors:true,side:T.DoubleSide}),'Catchwater: damp silt and narrow wet facets');
  return root;
}
