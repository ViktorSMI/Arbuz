// Roadside dry stone: two courses of laid rubble, an interrupted crown,
// and occasional chocks. The line occupies the old garden boulder trace.
export function createDryStoneBoundary(T,group,{height,roadDistance,grain}){
  const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const random=rng(0x73746f6e);
  const sx=-22.6,sz=78.9,step=Math.hypot(.61,.30),dx=-.61/step,dz=.30/step;
  const mat=new T.MeshStandardMaterial({vertexColors:true,map:grain,bumpMap:grain,bumpScale:.029,roughness:.90});
  const widths=[.79,.47,.67,.99,.44,.66,.58,.87,.46,.73,.76];
  const B=[],p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler(),m=new T.Matrix4();
  for(let k=0;k<4;k++){
    const rnd=rng(0x53d8+77*k),n=7+k%2,rings=[];
    const points=Array.from({length:n},(_,i)=>{
      const a=(i+.27+(rnd()-.5)*.38)/n*2*Math.PI;
      return [Math.cos(a)*(.45+rnd()*.07),Math.sin(a)*(.45+rnd()*.07)];
    });
    for(const [v,scale] of [[-.50,.74],[-.33,1],[.27,.96],[.49,.67]]){
      rings.push(points.map(([x,z])=>[scale*x+(rnd()-.5)*.065,v+(rnd()-.5)*(v>0?.15:.11),scale*z+(rnd()-.5)*.066]));
    }
    const pos=[],col=[],uv=[],rock=new T.Color(),moss=new T.Color();
    function face(a,b,c,top=0){
      const shade=.84+rnd()*.24,patch=rnd();
      rock.setRGB(.88*shade,.91*shade,.89*shade);
      moss.setRGB(.60*shade,.71*shade,.36*shade);
      // Localized rubbed growth: bare fresh breaks and shaded green crescents.
      rock.lerp(moss,top*(patch>.38?.34+patch*.57:patch*.35)*(k===3?.58:1));
      for(const pt of [a,b,c]){
        pos.push(...pt);col.push(rock.r,rock.g,rock.b);
        uv.push(pt[0]*1.17+pt[2]*.47+.5,pt[1]*.69-pt[2]*.69+.5);
      }
    }
    for(let j=0;j<3;j++)for(let i=0;i<n;i++){
      const ni=(i+1)%n,[lo,hi]=[rings[j],rings[j+1]],t=j===2?.64:j===1&&i%3===1?.31:0;
      face(lo[i],hi[i],lo[ni],t);face(lo[ni],hi[i],hi[ni],t*.77);
    }
    for(let i=1;i<n-1;i++){face(rings[3][0],rings[3][i+1],rings[3][i],1);face(rings[0][0],rings[0][i],rings[0][i+1]);}
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();B.push({g,a:[]});
  }
  const base=[0x77776d,0x8b887c,0x686960,0x797563,0x8c8a7a,0x626962,0x737779,0x7f7d70];
  function stone(t,off,Y,w,h,d,tint,k,roll=0,rise=0,jitter=random()){
    const x=sx+dx*t+dz*off,z=sz+dz*t-dx*off;
    if(roadDistance(x,z)<2.92)return;
    m.compose(p.set(x,height(x,z)+Y,z),q.setFromEuler(e.set(rise,Math.atan2(-dz,dx)+(jitter-.5)*.24,roll)),s.set(w,h,d));
    B[k].a.push([m.clone(),new T.Color(tint)]);
  }
  let cursor=-.24;
  for(let i=0;i<widths.length;i++){
    const w=widths[i],t=cursor+w*.5,tint=base[(i*7+3)%base.length];
    stone(t,(random()-.5)*.085,.145,w*1.20,.40+random()*.058,.59+random()*.067,tint,i%4,(random()-.5)*.19);
    cursor+=w;
  }
  // Bedding chocks bridge the joints, sitting behind the exposed rubble faces.
  // Keep their own deterministic phase so this does not move the crown.
  cursor=-.24;
  for(let i=0;i<widths.length-1;i++){
    cursor+=widths[i];
    stone(cursor,-.002+.033*Math.sin(i*5),.116+.018*Math.cos(i*4),
      .32+.11*Math.sin(i*1.83)**2,.30,.51+.05*Math.sin(i*4.9),base[(i+2)%base.length],i%4,.065*Math.sin(i*3),0,.5+.36*Math.cos(i*7));
  }
  const spans=[.55,.78,.49,.61,.91,.38,.70,.57,.82,.52,.55,.37];
  cursor=-.20;
  for(let i=0;i<spans.length;i++){
    const w=spans[i],t=cursor+w*.5,broken=[0,5,11].includes(i);
    const top=broken?.30:.40+.063*Math.sin(i*2.3);
    stone(t,(random()-.5)*.092,top,w*1.16,broken?.20:.29+random()*.055,.41+random()*.11,base[(i*3+4)%base.length],(i*3+1)%4,(random()-.5)*.26,(random()-.5)*.17);
    if([1,3,7,9,10].includes(i)){
      const ww=w*(.62+random()*.43);
      stone(t+(random()-.5)*.17,(random()-.5)*.11,top+.166,ww,.13+random()*.055,.32+random()*.12,base[(i+1)%base.length],(i+2)%4,(random()-.5)*.29);
    }
    cursor+=w;
  }
  for(const [t,k] of [[.36,0],[1.86,2],[4.47,1],[6.26,3],[7.14,2]]){
    stone(t,k%2===1?.26:-.25,.054,.21+.22*random(),.15,.23,base[k],k,.08);
  }
  for(let k=0;k<B.length;k++){
    const {g,a}=B[k],o=new T.InstancedMesh(g,mat,a.length);
    o.name='Garden boundary: laid mossy rubble '+(k+1);o.receiveShadow=true;
    a.forEach(([M,C],i)=>{o.setMatrixAt(i,M);o.setColorAt(i,C);});
    group.add(o);
  }
}
