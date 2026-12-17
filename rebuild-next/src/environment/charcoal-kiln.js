import {CHARCOAL_KILN_WALLS,charcoalSpurDistance} from './charcoal-kiln-layout.js';

// A spent charcoal clamp, open to the east. The rear and two short side
// walls occupy their exported swept-disk bounds exactly; the throat stays
// open. Ash, split fuel and the fallen wheel are low floor dressing only.
export function createCharcoalKiln(T,group,{height,grain,roadDistance}){
  const stoneMat=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.022,roughness:.94,vertexColors:true});
  const woodMat=new T.MeshStandardMaterial({map:grain,roughness:.97});
  const ironMat=new T.MeshStandardMaterial({map:grain,roughness:.81,metalness:.22});
  const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler(),c=new T.Color();
  const batches=new Map(),box=new T.BoxGeometry(1,1,1),log=new T.CylinderGeometry(.47,.50,1,8);
  let seed=0x436c616d;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function stoneGeo(){
    const pos=[],uv=[],co=[],points=[],N=8;
    for(let i=0;i<N;i++){
      const a=(i+.42+(rnd()-.5)*.31)*Math.PI*2/N;
      points.push([.49*Math.cos(a)*(.91+rnd()*.09),.49*Math.sin(a)*(.91+rnd()*.09)]);
    }
    const rings=[[-.47,.78],[-.36,1],[.31,.98],[.48,.70]].map(([h,s])=>points.map(([x,z])=>[x*s+(rnd()-.5)*.05,h+(rnd()-.5)*.075,z*s+(rnd()-.5)*.05]));
    function face(a,b,d,bright){
      for(const v of [a,b,d]){
        pos.push(...v);uv.push(v[0]+.53*v[2]+.5,v[1]+.42*v[2]+.5);co.push(bright,bright*.984,bright*.97);
      }
    }
    for(let k=0;k<3;k++)for(let i=0;i<N;i++){
      const j=(i+1)%N,L=rings[k],H=rings[k+1],t=.71+.28*rnd()+.10*k;
      face(L[i],H[i],L[j],t);face(L[j],H[i],H[j],t*(.90+.14*rnd()));
    }
    for(let i=1;i<N-1;i++){
      face(rings[3][0],rings[3][i+1],rings[3][i],.88+.19*rnd());
      face(rings[0][0],rings[0][i],rings[0][i+1],.68);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.computeVertexNormals();
    return g;
  }
  const rocks=[stoneGeo(),stoneGeo(),stoneGeo()];
  const stock=[0x777063,0x80735e,0x635d52,0x866d54,0x5d5d54,0x947c60,0x73695d,0x6b655a];
  const kilnBurn=[0x5b5047,0x635043,0x736052,0x654e3d,0x484640,0x775644];
  function put(key,g,mat,x,y,z,w,h,d,tint,yaw=0,roll=0,pitch=0){
    m.compose(p.set(x,y,z),q.setFromEuler(e.set(pitch,yaw,roll,'YXZ')),s.set(w,h,d));
    if(!batches.has(key))batches.set(key,{g,mat,a:[]});
    batches.get(key).a.push([m.clone(),new T.Color(tint)]);
  }
  function rock(x,y,z,sx,sy,sz,tint,i,ry=0,rz=0){
    const k=((i%3)+3)%3;put('Charcoal kiln: chipped masonry '+k,rocks[k],stoneMat,x,y,z,sx,sy,sz,tint,ry,rz);
  }
  // Courses are stretched along each wall but their extrusions are clamped
  // to its thin physical box. The staggered broken crown makes the rear tall
  // and the south arm low, preserving views into the actual empty space.
  for(const W of CHARCOAL_KILN_WALLS){
    const rear=W.id==='rear',L=rear?W.depth:W.width,rows=rear?8:W.id==='north'?5:4;
    const baseY=height(W.x,W.z)-.025;
    for(let row=0;row<rows;row++){
      let t=-L*.475,k=0,rem=L*.95;
      while(rem>.095){
        const span=Math.min(rem,.270+.40*rnd());rem-=span;
        const along=t+span*.5;
        const ratio=(along+L*.5)/L;
        t+=span;
        if(row>=2){
          const crowns=rear?(4.6+2.2*Math.exp(-((ratio-.46)**2)*9)+1.3*Math.sin(ratio*6.5)**2):
            W.id==='north'?3.9-.9*ratio+.48*Math.sin(ratio*15):2.35+1.10*(1-ratio)+.36*Math.cos(ratio*12);
          if(row>crowns||row>2&&rnd()>.94){k++;continue;}
        }
        const offset=(rnd()-.5)*.050,hh=.221+rnd()*.08;
        const x=W.x+(rear?offset:along),z=W.z+(rear?along:offset);
        const y=baseY+.075+row*.229+.030*Math.sin(k*3.72+row);
        const soot=rear&&Math.abs(along)<.98&&row<5 || !rear&&ratio<.34&&row<3;
        const tint=(soot?kilnBurn:stock)[(k*3+row+Math.floor(rnd()*4))%(soot?kilnBurn.length:stock.length)];
        const major=Math.min(span*1.16,L*.96-2*Math.abs(along)),minor=(rear?W.width:W.depth)*(.80+.077*rnd());
        rock(x,y,z,rear?minor:major,hh,rear?major:minor,tint,k+row,0,.045*Math.sin(k*3+row));
        k++;
      }
    }
  }
  // Few coarse baked fragments mark the apron and traffic edges. Their
  // positions do not become invisible blockers in the walking strip.
  const chipVertex=new T.Vector3();
  for(const [X,Z,a,n] of [[6.8,164.58,-.77,8],[4.80,166.05,-1.03,10],[5.45,164.35,-1.21,6],[3.86,164.31,.30,5]]){
    for(let i=0;i<n;i++){
      const l=.20*(i-(n-1)*.5),x=X+Math.sin(a)*l+.07*Math.sin(i*6.4),z=Z+Math.cos(a)*l;
      if(charcoalSpurDistance(x,z)<.82||roadDistance(x,z)<1.3)continue;
      rock(x,height(x,z)-.006,z,.19+.32*rnd(),.070+.18*rnd(),.18+.22*rnd(),stock[i%stock.length],i,i*.93);
      // Keep old toppled fragments seated across the newly graded bank;
      // this only changes a loose chip's Y, not its plan or the walls.
      const batch=batches.get('Charcoal kiln: chipped masonry '+i%3),pose=batch.a.at(-1)[0];
      const V=batch.g.attributes.position;
      let top=-Infinity;
      for(let j=0;j<V.count;j++){
        chipVertex.fromBufferAttribute(V,j).applyMatrix4(pose);
        top=Math.max(top,chipVertex.y-height(chipVertex.x,chipVertex.z));
      }
      if(top>.144)pose.elements[13]-=top-.135;
    }
  }

  const pos=[],uv=[],co=[],I=[];
  function ground(cx,cz,rx,rz,drop,colors,alpha){
    const N=22,K=4,start=pos.length/3;
    for(let j=0;j<=K;j++)for(let i=0;i<N;i++){
      const a=i/N*6.2831853,d=j/K*(.95+.055*Math.sin(i*4.8)+.049*Math.cos(i*1.4));
      const x=cx+rx*Math.cos(a)*d,z=cz+rz*Math.sin(a)*d;
      pos.push(x,height(x,z)+drop,z);uv.push(x*.96,z*.96);
      c.setHex(colors[Math.min(colors.length-1,Math.floor(rnd()*colors.length))]);
      co.push(c.r,c.g,c.b,alpha*(1-(j/K)**1.75));
      if(j<K){const b=start+j*N+i,h=start+j*N+(i+1)%N;I.push(b,h+N,b+N,b,h,h+N);}
    }
  }
  ground(3.12,165.21,2.58,1.43,.019,[0x3d3530,0x53453b,0x52463d,0x4c4540],.88);
  ground(4.10,166.30,1.31,.76,.020,[0x695a45,0x7e684d,0x655742],.73);
  ground(7.65,163.88,1.42,.96,.020,[0x635a4b,0x776453,0x635342],.61);
  ground(10.52,161.93,1.36,.68,.020,[0x685e4e,0x7c6e59,0x71614c],.66);
  // Thin slate fragments expose a broken, asymmetric edge of the
  // forward track. Same apron batch; no standing pieces or colliders.
  let scatter=0x464c414b;
  const sample=()=>((scatter=(Math.imul(scatter,1664525)+1013904223)|0)>>>0)/4294967296;
  const fragment=[0xa49a89,0xa99d90,0x978b7b,0x8b8175,0xb5a999,0x9c9486];
  function flake(x,z,w,d,turn,gray){
    const start=pos.length/3,N=6,C=Math.cos(turn),S=Math.sin(turn);
    c.setHex(gray);
    for(let k=0;k<N;k++){
      const a=(k+.20*sample())/N*Math.PI*2,t=.68+.31*sample(),u=Math.cos(a)*w*t,v=Math.sin(a)*d*t;
      const X=x+C*u+S*v,Z=z-S*u+C*v;
      pos.push(X,height(X,Z)+.019,Z);uv.push(X*.98,Z*.98);co.push(c.r,c.g,c.b,.69+.19*sample());
    }
    pos.push(x,height(x,z)+.026,z);uv.push(x*.98,z*.98);co.push(c.r*1.04,c.g*1.03,c.b*1.02,.91);
    for(let k=0;k<N;k++)I.push(start+N,start+(k+1)%N,start+k);
  }
  for(const [cx,cz,rx,rz,N,turn] of [
    [6.19,166.06,.63,.43,8,.28],[5.93,167.65,.36,.70,10,-.49],
    [6.81,168.57,.53,.65,8,.57],[7.28,169.40,.56,.48,6,1.2],
  ]){
    for(let k=0;k<N;k++){
      const a=sample()*Math.PI*2,r=Math.sqrt(sample()),x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz;
      if(roadDistance(x,z)<1.33)continue;
      flake(x,z,.064+sample()*.168,.068+sample()*.115,turn+.9*(sample()-.5),fragment[k%fragment.length]);
    }
  }
  const soot=new T.BufferGeometry();
  soot.setAttribute('position',new T.Float32BufferAttribute(pos,3));soot.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  soot.setAttribute('color',new T.Float32BufferAttribute(co,4));soot.setIndex(I);soot.computeVertexNormals();
  const apron=new T.Mesh(soot,new T.MeshStandardMaterial({map:grain,vertexColors:true,roughness:.97,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  apron.name='Charcoal kiln: ashy work surface';apron.receiveShadow=true;apron.renderOrder=2;group.add(apron);
  // Charring happens in a patch at the rear rather than piles across the
  // doorway; old split fuel is left at the outside bench of the north arm.
  for(let i=0;i<13;i++){
    const x=i<6?2.01+(i%2)*.21:3.66+Math.sin(i*2.9)*.36;
    const z=i<6?165.18+Math.sin(i*4.1)*.53:167.13+(rnd()-.5)*.37;
    const w=.081+.14*rnd(),l=.24+.47*rnd();
    put('Charcoal kiln: abandoned split fuel',log,woodMat,x,height(x,z)+w*.24,z,w,l,w,
      i<6?[0x352f2a,0x4c3e34,0x403733][i%3]:[0x7e654a,0x705a45,0x8c7658][i%3],i<6?i*.9:.9+i*.17,Math.PI*.5);
  }
  const torus=new T.TorusGeometry(.414,.035,4,18);torus.rotateX(Math.PI*.5);
  const xw=4.74,zw=166.84,yw=height(xw,zw)+.044;
  put('Charcoal kiln: fallen hoop',torus,ironMat,xw,yw,zw,1,.65,1,0x544a40);
  for(let i=0;i<4;i++){
    put('Charcoal kiln: rotten wheel spokes',box,woodMat,xw,yw-.005,zw,.86,.074,.073,
      [0x735e45,0x887155,0x5f5143,0x837359][i],i*Math.PI*.25,.035*Math.sin(i));
  }
  for(const [name,{g,mat,a}] of batches){
    const o=new T.InstancedMesh(g,mat,a.length);o.name=name;o.receiveShadow=true;
    a.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c);});group.add(o);
  }
}
