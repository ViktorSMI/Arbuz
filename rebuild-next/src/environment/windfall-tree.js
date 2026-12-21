// A single uprooted tree with the wood and attached soil in the same two
// opaque batches as before. The trunk still falls away from both trails.
export function createWindfallTree(T,group,{x:X,z:Z,height,grain}){
  const Y=height(X,Z),wood={p:[],uv:[],index:[]},earth={p:[],uv:[],index:[]};
  const tau=2*Math.PI,n=96,img=new Uint8Array(n*n*4);
  let seed=0x4e9a263;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n;
    const fibre=Math.sin(u*tau*17+.51*Math.sin(v*9.3)+.33*Math.sin(v*38+u*11));
    const split=Math.max(0,Math.sin(u*tau*9+.39*Math.sin(v*18.7)))**9;
    const ridge=Math.sin(u*tau*4+.45*Math.sin(v*8.6));
    const strata=(rnd()-.5)*15+fibre*14+ridge*10-split*22;
    const stripped=v>.70,base=stripped?[173,151,120]:[109,91,69];
    const p=(j*n+i)*4;
    img[p]=Math.max(0,Math.min(255,base[0]+strata));img[p+1]=base[1]+strata*.91;
    img[p+2]=base[2]+strata*.82;img[p+3]=255;
  }
  const map=new T.DataTexture(img,n,n,T.RGBAFormat);
  map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  const vertex=(mesh,x,y,z,u,v)=>{const i=mesh.p.length/3;mesh.p.push(x,y,z);mesh.uv.push(u,v);return i;};
  function tube(points,sides,phase,{pale=false,splinter=false}={}){
    const center=points.map(([x,y,z])=>new T.Vector3(x,y,z)),first=wood.p.length/3;
    const u=new T.Vector3(),v=new T.Vector3(),dir=new T.Vector3(),axis=new T.Vector3(0,1,0);
    for(let j=0;j<points.length;j++){
      const p=center[j],rad=points[j][3];
      dir.subVectors(center[Math.min(points.length-1,j+1)],center[Math.max(0,j-1)]).normalize();
      if(Math.abs(dir.dot(axis))>.91)u.set(1,0,0).cross(dir).normalize();
      else u.crossVectors(axis,dir).normalize();
      v.crossVectors(dir,u);
      for(let i=0;i<=sides;i++){
        const k=i%sides,a=tau*k/sides,rough=1+.13*Math.sin(a*3+phase+j*.11)+.09*Math.cos(a*5-phase);
        const stretch=splinter&&j===points.length-1?(.15+.46*Math.max(0,Math.sin(a*2.3+phase)))*rad:0;
        const d=rad*rough*Math.cos(a),e=rad*rough*Math.sin(a);
        const long=j/(points.length-1),t=(pale?.77:.09)+long*(pale?.17:.55);
        vertex(wood,p.x+u.x*d+v.x*e+dir.x*stretch,p.y+u.y*d+v.y*e+dir.y*stretch,
          p.z+u.z*d+v.z*e+dir.z*stretch,i/sides,t);
      }
    }
    const stride=sides+1;
    for(let j=0;j<points.length-1;j++)for(let i=0;i<sides;i++){
      const a=first+j*stride+i,b=a+stride;
      wood.index.push(a,a+1,b,a+1,b+1,b);
    }
    const cap=center.at(-1),rim=first+(points.length-1)*stride,c=vertex(wood,cap.x,cap.y,cap.z,.53,.88);
    for(let i=0;i<sides;i++)wood.index.push(rim+i,rim+i+1,c);
  }
  const stem=[
    [-.21,.08,1.07,.90],[-.76,1.28,.71,.78],[-1.42,2.78,.56,.63],
    [-2.12,4.03,.41,.52],[-2.53,5.56,.32,.41],[-3.60,7.08,.21,.29],
  ].map(([dx,dz,y,r])=>[X+dx,height(X+dx,Z+dz)+y,Z+dz,r]);
  tube(stem,15,.9,{splinter:true});
  // A torn strip sits in the upper bark, following the same curved axis.
  tube(stem.slice(1).map(([x,y,z,r],i)=>[x+.17*r,y+r*(.85-.045*i),z+.029,r*(.29-.030*i)]),
    8,1.7,{pale:true,splinter:true});
  const arms=[
    [1,1.14,.52,.65],[2,-1.35,.86,.87],[3,.84,-.07,1.47],[4,-1.58,-.03,1.07],
    [4,.26,.62,.92],[2,-.34,1.63,.43]
  ];
  for(const [i,dx,dy,dz] of arms){
    const [x,y,z,r]=stem[i],tip=[x+dx,y+dy,z+dz],b=[(x+tip[0])*.5,y+dy*.7+.19,(z+tip[2])*.5];
    tube([[x,y+r*.25,z,r*.38],[...b,r*.23],[...tip,r*.095]],7,i+dx,{splinter:true});
    if(i===2||i===4)tube([[...b,r*.16],[b[0]+dx*.48,b[1]+.20,b[2]-.49,r*.08]],6,i-.9,{splinter:true});
  }
  // Draw a bent skirt of attached soil, with lips staggered under the roots.
  const ox=X-.65,oz=Z-.20,rows=5,sides=20;
  for(let j=0;j<rows;j++){
    const f=j/(rows-1),x=ox-.87+f*1.52;
    for(let i=0;i<sides;i++){
      const a=i/sides*tau,rag=.87+.17*Math.sin(i*2.16+j*.64)+.083*Math.cos(i*3.1-j*.42);
      const span=1.64*rag*Math.sin(a)*(.74+.26*Math.sin(f*Math.PI)),z=oz+span+.16*Math.sin(j*.66);
      const y=Y+.81+.33*f+1.37*Math.cos(a)*rag;
      const buried=height(x,z)-.16;
      const z0=(i/sides)*3.1;
      vertex(earth,x,Math.cos(a)<-.38?Math.min(buried,y):Math.max(buried,y),z,x*.42+z0,y*.74-z*.29);
    }
  }
  for(let j=0;j<rows-1;j++)for(let i=0;i<sides;i++){
    const q=(i+1)%sides,a=j*sides+i,b=j*sides+q,c=a+sides,d=b+sides;
    earth.index.push(a,b,c,b,d,c);
  }
  for(const j of [0,rows-1]){
    const x=ox-.87+j/(rows-1)*1.52,c=vertex(earth,x,Y+1.05,oz,x*.51,Y*.7);
    for(let i=0;i<sides;i++){const a=j*sides+i,b=j*sides+(i+1)%sides;earth.index.push(a,j?b:c,j?c:b);}
  }
  // Two tapered tear-out strips connect the root ball to exposed earth,
  // instead of scattering detached stones all around the slope.
  for(const [dx,dz,span] of [[-1.01,-1.30,1.12],[-1.70,.61,.89]]){
    const base=earth.p.length/3;
    for(let j=0;j<9;j++)for(let i=0;i<5;i++){
      const t=j/8,u=(i-2)/2,x=X+dx-t*3.30+.29*u*Math.sin(t*5.8);
      const z=Z+dz+t*2.35+u*span*Math.sin(.26+t*2.82)+.19*Math.sin(t*7.2);
      const lip=.12*Math.sin(t*Math.PI)*(1-u*u)+.033*Math.sin(j*2.42+i*.81)-.061;
      vertex(earth,x,height(x,z)+lip,z,x*.76,z*.66);
    }
    for(let j=0;j<8;j++)for(let i=0;i<4;i++){
      const a=base+j*5+i,b=a+5;earth.index.push(a,b,a+1,a+1,b,b+1);
    }
  }
  for(const [i,a] of [-2.89,-2.41,-1.68,-.87,-.31,.60,1.58,2.42].entries()){
    const rz=1.43+.74*Math.sin(i*1.84)**2,z=Z+Math.sin(a)*rz;
    const x=X-.84+.94*Math.cos(i*2.2)-.20*i/11;
    const y=height(x,z),stemY=Y+1.23+.65*Math.cos(a);
    tube([[X-.40,Y+1.14,Z,.24],[X-.70+Math.cos(a)*.38,stemY,Z+Math.sin(a)*.94,.19],
      [x-.23,y+.36,z-.08,.136],[x,y-.14,z,.065]],7,i*.7,{splinter:false});
  }
  // Exposed wood on the road-facing break: the roots spread from the
  // same broken core and disappear back into soil at different depths.
  for(const [i,[zOffset,span,rise,radius]] of [[-.65,-1.08,.90,.22],[.30,1.35,1.35,.18],[.43,1.66,.46,.16]].entries()){
    const x=X+.14,z=Z+span;
    tube([[X+.12,Y+.95,Z+.04,.16],[X+.07,Y+rise,Z+zOffset,radius],
      [X+.06,height(x,z)+.37,z-.17,radius*.61],[x,height(x,z)-.13,z,radius*.30]],
      8,.63+i*.41,{pale:i===1});
  }
  function draw(name,raw,material,color){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(raw.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(raw.uv,2));
    g.setIndex(raw.index);g.computeVertexNormals();
    const mesh=new T.InstancedMesh(g,material,1);
    mesh.name=name;mesh.receiveShadow=true;mesh.setMatrixAt(0,new T.Matrix4());mesh.setColorAt(0,new T.Color(color));group.add(mesh);
  }
  draw('Windfall: exposed root plate',earth,new T.MeshStandardMaterial({map:grain,roughness:.96,side:T.FrontSide}),0x75664f);
  draw('Windfall: silver driftwood',wood,new T.MeshStandardMaterial({map,roughness:.94,side:T.FrontSide}),0xd7c7ab);
}
