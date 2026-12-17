// The hills and ford share the old rooted trunks; the immediate bank loses
// its opaque conical skirts. Seeded whorls form three irregular crown types.
export function fitsFordPines(x,z) {
  return Math.hypot((x-17.2)/15.25,(z-152.10)/10.25)<1;
}
export function createFordPines(T,group,material){
  const specs=[
    {seed:0x730701,j:[.36,.43,.53,.63,.72,.80,.873,.939],n:[3,3,4,4,4,3,2,2],span:.93,bias:.86,bend:.028},
    {seed:0xcc918e,j:[.40,.49,.57,.65,.74,.813,.88,.948],n:[3,4,4,5,3,3,3,2],span:1.08,bias:.52,bend:.063},
    {seed:0x114e22,j:[.33,.417,.507,.613,.705,.796,.88,.945],n:[4,4,4,4,4,4,3,2],span:1.03,bias:.73,bend:-.032},
  ];
  const items=specs.map(()=>[]),stored=new T.Matrix4(),v=new T.Vector3(),size=new T.Vector3();
  const q=new T.Quaternion(),up=new T.Vector3(0,1,0),c=new T.Color();
  const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  function crown(spec,name){
    const P=[],UV=[],C=[],I=[],r=random(spec.seed);
    const cx=y=>spec.bend*Math.pow(y,2.1)+.012*Math.sin(y*6.5),cz=y=>.013*Math.sin(y*9.8+spec.bias)*y;
    for(let j=0;j<spec.j.length;j++){
      const o=2.34*j+.71*r();
      for(let b=0;b<spec.n[j];b++){
        const a=o+6.28318530718*(b+.35*(r()-.5))/spec.n[j],dir=[Math.cos(a),Math.sin(a)],side=[-dir[1],dir[0]];
        const Y=spec.j[j]+.029*(r()-.5),fall=(1-Y),back=.65+.40*r();
        const len=(.026+.247*fall**.76)*spec.span*back*(1+.23*Math.cos(a+.91));
        const wide=len*(.28+.28*r());
        const crook=(r()-.5)*wide*.72,lean=(r()-.5)*.05;
        const lift=fall*(.10+.068*r()),dip=fall*(.071+.087*r())+.007;
        const tone=.81+.158*r(),off=P.length/3;
        const put=(u,w,y)=>{
          const x=side[0]*(wide*w+crook*Math.sin(u*Math.PI)),z=side[1]*(wide*w+crook*Math.sin(u*Math.PI));
          P.push(cx(Y)+dir[0]*u*len+x,Y+y+lean*w,cz(Y)+dir[1]*u*len+z);
          UV.push(u,(w+1)*.5);
          const h=tone*(.87+.23*u);
          C.push(h*(.90+.043*(b%4)),h*(.97+.035*(j%3)),h*(.91+.052*((b+j)%3)));
        };
        put(.009,0,lift*.36);put(.27,-1,lift*.59);put(.30,1,lift*.45);
        put(.50,0,lift*.73);put(.72,-1,-dip*.26);put(.69,1,-dip*.39);put(1,0,-dip);
        I.push(off,off+1,off+3,off,off+3,off+2,off+1,off+4,off+3,off+3,off+5,off+2,off+3,off+4,off+6,off+3,off+6,off+5);
      }
    }
    // Young interior shoots sit along the stalk and around the cut end
    // of the shared trunk. Their native mask keeps the central crown
    // continuous without adding a silhouette of plastic cone skirts.
    const inner=[.510,.656,.770,.839,.892,.939,.988];
    for(const [j,y] of inner.entries()){
      const n=j===3||j===4?4:3;
      for(let i=0;i<n;i++){
        const a=2.229*j+6.28318530718*i/n+.27*(r()-.5),dx=Math.cos(a),dz=Math.sin(a),first=P.length/3;
        const L=(.043+.098*(1-y))*(.80+.26*r())*(1+.10*Math.cos(a));
        const W=L*(.34+.12*r()),lift=.041+.012*r(),X=cx(y),Z=cz(y);
        function put(u,w,h){
          P.push(X+u*dx*L-w*dz*W,y+h,Z+u*dz*L+w*dx*W);
          UV.push(u,(w+1)*.5);
          C.push(.77+.041*i,.82+.031*j/6,.76+.031*i);
        }
        put(.02,0,lift*.13);put(.39,-1,lift*.51);put(.42,1,lift*.44);
        put(.62,0,lift*.63);put(.999,0,-.014+(r()-.5)*.02);
        I.push(first,first+1,first+3,first,first+3,first+2,first+1,first+4,first+3,first+2,first+3,first+4);
      }
    }
    // Small joined crown leader, no hard umbrella point.
    for(const a of [0,2.24,4.48]){
      const off=P.length/3,dx=Math.cos(a),dz=Math.sin(a);
      P.push(cx(.92)-dz*.015,.922,cz(.92)+dx*.015,cx(.92)+dz*.018,.916,cz(.92)-dx*.018,
        cx(1.02)+dx*.020,1.011,cz(1.02)+dz*.020,cx(1.057)+dx*.028,1.067,cz(1.057)+dz*.030);
      UV.push(0,0,0,1,.68,.5,1,.5);C.push(.72,.80,.72,.76,.84,.76,.83,.89,.82,.81,.89,.82);
      I.push(off,off+1,off+2,off,off+2,off+3);
    }
    const g=new T.BufferGeometry();g.name=name;
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  function add(x,y,z,H,turn,index){
    const r=random(0x73bf1d^Math.imul(Math.round(index*1024),0x4219c93));
    const choice=Math.min(2,Math.floor(r()*3)),h=.95+r()*.066;
    stored.compose(v.set(x,y,z),q.setFromAxisAngle(up,turn+(r()-.50)*.49),
      size.set(H*(.90+.18*r()),H*h,H*(.87+.19*r())));
    c.setHex([0x39594b,0x435d4c,0x425e54,0x476653,0x4b6358,0x49634c][Math.floor(r()*6)]);
    items[choice].push([stored.clone(),c.clone()]);
  }
  function finish(){
    for(const [i,list] of items.entries()){
      if(!list.length)continue;
      const mesh=new T.InstancedMesh(crown(specs[i],'Ford fluted bough type '+i),material,list.length);
      mesh.name='Pine branches';mesh.receiveShadow=true;
      list.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,c);});
      mesh.computeBoundingSphere();group.add(mesh);
    }
  }
  return {add,finish};
}
