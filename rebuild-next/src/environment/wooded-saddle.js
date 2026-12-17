/* One short crossing over the first fixed creek, authored offline. Analytic
   terrain height follows the deck; rendered water only occupies both banks. */
export function createCreek(T,group,{height,streamHeight,streamCourse,grade,grain}){
  const stone=new T.MeshStandardMaterial({map:grain,roughness:.91});
  const pool=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.14,
    emissive:0x203b40,emissiveIntensity:.29,side:T.DoubleSide});
  const bed=[],tone=[],uv=[],ids=[];
  const pale=new T.Color(0x486d67),deep=new T.Color(0x263c41);
  for(const [a,b] of [[-3.5,13.95],[20.55,39.1]]){
    const n=Math.ceil((b-a)/.40),from=bed.length/3;
    for(let i=0;i<=n;i++){
      const x=a+(b-a)*i/n,z=streamCourse(x);
      const end=Math.min(1,i*.18,(n-i)*.18),width=(1.17+.35*Math.sin(x*.51+1.15)+.35*Math.cos(x*.731))*end;
      for(let j=0;j<5;j++){
        const u=(j-2)/2, zz=z+u*Math.max(.035,width);
        const y=Math.max(height(x,zz)+.018,streamHeight(x)+.016*Math.sin(x*3.0+j*1.66));
        bed.push(x,y,zz);uv.push(x*.13,zz*.16);
        const c=deep.clone().lerp(pale,.26+.34*Math.abs(u)+.22*Math.sin(x*2.7+u*.7));tone.push(c.r,c.g,c.b);
        if(i<n&&j<4){const a=from+i*5+j,b=a+5;ids.push(a,a+1,b,a+1,b+1,b);}
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(bed,3));geo.setAttribute('color',new T.Float32BufferAttribute(tone,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);geo.computeVertexNormals();
  const water=new T.Mesh(geo,pool);water.name='Wooded saddle: shallow creek';water.receiveShadow=true;group.add(water);

  const block=new T.BoxGeometry(1,1,1),pieces=[];
  const mat=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  // The road is nearly straight at the ford; point rows toward the rise so
  // the stone sill looks deliberately laid, not snapped across world axes.
  const at=(z,dx)=>[17-.295*(z-152.8)+dx,z+.265*dx];
  function stoneAt(z,dx,sy,sx,sz,tint,dY,r=0){
    const [x,qz]=at(z,dx);
    p.set(x,grade(z)+dY,qz);s.set(sx,sy,sz);q.setFromEuler(e.set(0,-.265+r,0));mat.compose(p,q,s);
    pieces.push([mat.clone(),new T.Color(tint)]);
  }
  for(let row=0;row<10;row++)for(let col=0;col<6;col++){
    const z=150.52+row*.442,dx=(col-2.5)*.625+(row%2?.055:-.030);
    stoneAt(z,dx,.14,.598,.419,[0x55625b,0x657168,0x7a8274,0x626761,0x515c56][(row*7+col*3)%5],-.016+.017*Math.sin(col*4.2+row),.021*Math.sin(col*2+row));
  }
  // Broken, low edge blocks are deliberately outside the main travel strip.
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const z=150.51+i*.67,dx=side*(1.94+.065*Math.sin(i*3.1));
    stoneAt(z,dx,i===2||i===6?.27:.47,.40,.60,0x56635d,.14,.05*Math.sin(i*2.63));
    if(i%2===0)stoneAt(z,dx,.55,.47,.55,0x425450,-.34,.02);
  }
  const deck=new T.InstancedMesh(block,stone,pieces.length);deck.name='Wooded saddle: dressed stone ford';deck.receiveShadow=true;
  for(let i=0;i<pieces.length;i++){deck.setMatrixAt(i,pieces[i][0]);deck.setColorAt(i,pieces[i][1]);}
  group.add(deck);
  return deck.material;
}
