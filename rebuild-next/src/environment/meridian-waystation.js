import {MERIDIAN_WAYSTATION_WALLS,meridianWaystationDistance} from './meridian-waystation-layout.js';

// A weather-beaten roadside court. The standing architecture sits inside
// the four exported wall boxes; both ends of the court remain walk-through.
export function createMeridianWaystation(T,group,{height,grain}){
  const stone=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.028,roughness:.94,vertexColors:true});
  const wood=new T.MeshStandardMaterial({map:grain,roughness:.96});
  const iron=new T.MeshStandardMaterial({map:grain,roughness:.87,metalness:.19});
  const box=new T.BoxGeometry(1,1,1);
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler(),M=new T.Matrix4();
  let seed=0x7368656c;
  const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)|0)>>>0)/4294967296;
  const mats=new Map(),c=new T.Color();
  function stoneForm(P){
    const xyz=[],rgb=[],uv=[],idx=[],N=8,angles=[];
    for(let i=0;i<N;i++){
      const a=(i+.19+(rng()-.5)*.21)*Math.PI*2/N;
      angles.push([Math.cos(a)*(.456+.028*rng()),Math.sin(a)*(.456+.028*rng())]);
    }
    const rings=[[-.48,.83],[-.31,1],[.30,1],[.488,.84]];
    for(let j=0;j<rings.length;j++)for(let i=0;i<N;i++){
      const [r,t]=rings[j],[u,v]=angles[i],x=u*t+.009*Math.sin(P+j*1.7+i),z=v*t+.011*Math.cos(P+j+i*3);
      const y=r+.025*Math.sin(i*2.73+j*.94+P);
      xyz.push(x,y,z);uv.push(x+z*.52+.5,y+z*.43+.5);
      const shade=.82+.16*rng()+.053*j;
      rgb.push(shade,shade*.983,shade*.949);
      if(j+1<rings.length){
        const x=j*N+i,b=j*N+(i+1)%N;
        idx.push(x,x+N,b,b,x+N,b+N);
      }
    }
    for(let k=1;k<N-1;k++){idx.push(3*N,3*N+k+1,3*N+k,0,k,k+1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  const shapes=[stoneForm(.3),stoneForm(4.8),stoneForm(8.1)];
  const pale=[0x98978b,0x8f8c7f,0xa59e8c,0x7f837c,0xa4a18e,0x857e72,0x767b74,0x939382];
  const inner=[0x7c7267,0x72675f,0x615b56,0x5c5350,0x8b7a6b];
  const masonry=['Waystation: fractured masonry A','Waystation: fractured masonry B','Waystation: fractured masonry C'];
  function part(name,geometry,material,color,x,y,z,w,h,d,pitch=0,yaw=0,roll=0,wall=false){
    M.compose(p.set(x,y,z),q.setFromEuler(e.set(pitch,yaw,roll,'YXZ')),s.set(w,h,d));
    if(!mats.has(name))mats.set(name,{geometry,material,a:[]});
    mats.get(name).a.push([M.clone(),new T.Color(color),wall?1:0]);
  }
  function rock(variant,tint,x,y,z,w,h,d,pitch=0,roll=0,wall=false){
    const k=variant%3;part(masonry[k],shapes[k],stone,tint,x,y,z,w,h,d,pitch,0,roll,wall);
  }
  const hearthZ=343.21,hearthBase=height(24.33,hearthZ)-.033;
  // Staggered building-sized ashlar with a fractured gable at the rear of
  // the side hearth. Two low remnants mark the opposite wall and outdoor sill.
  for(const [wallIndex,B] of MERIDIAN_WAYSTATION_WALLS.entries()){
    const front=wallIndex<=1,L=front?B.depth:B.width,W=front?B.width:B.depth;
    const rows=B.id==='east'?12:B.id==='west'?5:5;
    for(let row=0;row<rows;row++){
      let cursor=-L*.482,left=L*.964,j=0;
      while(left>.11){
        const d=Math.min(left,.459+rng()*.54),u=cursor+d*.5;cursor+=d;left-=d;
        const l=(u+L*.5)/L;
        const x=B.x+(front?0:u),z=B.z+(front?u:0),delta=(rng()-.5)*.039;
        const g=B.id==='east'?hearthBase:height(x,z)-.064;
        const y=g+.067+row*.237+.038*Math.sin(j*2.55+row*.96);
        let crest;
        if(B.id==='east')crest=4.50+5.43*Math.exp(-((l-.385)**2)*13)+.65*Math.sin(l*9.7);
        else if(B.id==='west')crest=2.25+1.81*Math.sin(l*3.14)**1.45+.23*Math.sin(l*11.2);
        else crest=B.id==='north-west'?3.69-1.39*l+.42*Math.sin(l*7):2.76+.98*l;
        if(row>crest||row>=2&&row>crest-.30&&rng()<.35){j++;continue;}
        // Build the fireplace as a real cavity in the replacement masonry;
        // its narrow opening cannot fit the character through the wall.
        const halfH=(row===0?.34:.267+rng()*.047)*.5;
        if(B.id==='east'){
          const halfOpening=y-hearthBase<.73?.485:Math.sqrt(Math.max(0,.485**2-(y-hearthBase-.73)**2));
          if(y+halfH>hearthBase+.20&&y-halfH<hearthBase+1.08&&Math.abs(z-hearthZ)<halfOpening+d*.46){j++;continue;}
          if(row>=6&&row<8&&l>.69&&l<.89){j++;continue;}
        }
        const big=Math.min(d*1.22,L*.986-2*Math.abs(u)),depth=W*(.79+.10*rng());
        const color=(B.id==='east'&&Math.abs(z-hearthZ)<.78&&row<7?inner:pale);
        rock((j+row+wallIndex)%3,color[(j*3+row*5+wallIndex)%color.length],x+(front?delta:0),y,z+(front?0:delta),front?depth:big,2*halfH,front?big:depth,
          .033*Math.sin(j+row*1.23),.027*Math.cos(j*3.61+wallIndex),true);
        j++;
      }
    }
  }
  const ash='Waystation: blackened hearth back',hx=24.59;
  // The fitted back leaves a deep, dark wall face. Stone arch and charcoal-
  // stained firebox are visible from both entrances without adding a light.
  part(ash,box,wood,0x373532,hx,hearthBase+.62,hearthZ,.186,.92,.93,0,0);
  part(ash,box,wood,0x4f4542,hx+.018,hearthBase+.915,hearthZ,.231,.355,.845);
  for(const side of [-1,1]){
    for(let k=0;k<4;k++){
      rock(k%3,inner[(k+side+inner.length)%inner.length],24.427,hearthBase+.141+k*.164,hearthZ+side*.515,.557,.203,.181,0,.012*side);
    }
  }
  for(let k=0;k<9;k++){
    const a=(k+.5)/9*Math.PI,z=hearthZ+Math.cos(a)*.535,y=hearthBase+.711+Math.sin(a)*.55;
    rock(k%3,[0x918477,0x83756b,0x9a8b78][k%3],24.448,y,z,.599,.234,.248,Math.PI*.5-a,.015*Math.sin(k*1.63));
  }
  for(const x of [24.36,24.62]){
    part('Waystation: old fireplace iron',box,iron,0x48433b,x,hearthBase+.177,hearthZ,.11,.049,.711);
    for(let i=0;i<4;i++)part('Waystation: old fireplace iron',box,iron,0x514b44,x,hearthBase+.183,hearthZ+(i-1.5)*.16,.31,.037,.038);
  }
  // Fragments retain the impression of a working yard. All low detached
  // material stays out of the open door and majority of the courtyard.
  const timber='Waystation: collapsed joists and bench';
  for(const [x,z,w,d,h,dy,yaw,t] of [[20.29,343.95,.31,1.61,.12,.116,-.06,0x6f634e],
    [20.23,343.1,.33,.89,.092,.13,.13,0x655944],[20.16,344.26,.34,.183,.26,.075,.12,0x564b3c],
    [20.22,343.31,.236,.159,.273,.07,-.06,0x6c5e4b],[25.04,342.45,.15,1.04,.13,.026,-.58,0x5a5042],
    [24.97,343.53,.25,1.29,.181,.018,.43,0x675a45],[19.15,341.87,.219,.99,.179,.011,-.45,0x625441]]){
    const y=height(x,z)+dy;part(timber,box,wood,t,x,y,z,w,h,d,0,yaw,.024*Math.sin(x*4));
  }
  for(let i=0;i<14;i++){
    const x=(i<7?19.29:25.14)+.46*Math.sin(i*5.289),z=(i<7?343.31:342.04)+.96*Math.sin(i*3.09);
    if(meridianWaystationDistance(x,z)<1.29)continue;
    rock(i%3,pale[i%pale.length],x,height(x,z)+.033,z,.25+.34*rng(),.13+.24*rng(),.25+.25*rng(),.27*Math.sin(i),.13*Math.cos(i*4.5));
  }

  // Sparse contact-flush fragments of a clay yard, substantial beside
  // the hearth but never a second elevated floor plane under the actor.
  const pos=[],u=[],rgb=[],ids=[];
  function sett(x,z,w,d,tint,angle){
    const k=pos.length/3,N=6,ca=Math.cos(angle),sa=Math.sin(angle),h=.014+.017*rng();
    c.setHex(tint);
    for(let i=0;i<N;i++){
      const a=(i+.20*(rng()-.5))/N*6.28,r=.83+.12*rng(),u0=Math.cos(a)*w*r,v0=Math.sin(a)*d*r;
      const px=x+ca*u0+sa*v0,pz=z-sa*u0+ca*v0;
      pos.push(px,height(px,pz)+h*.59,pz);u.push(px*.89,pz*.89);rgb.push(c.r,c.g,c.b);
    }
    pos.push(x,height(x,z)+h,z);u.push(x*.89,z*.89);rgb.push(c.r*1.06,c.g*1.03,c.b*1.02);
    for(let i=0;i<N;i++)ids.push(k+N,k+(i+1)%N,k+i);
  }
  for(const [X,Z,rx,rz,n] of [[21.49,341.38,1.05,.72,38],[23.62,343.25,.69,1.16,56],
    [20.78,343.18,.67,1.06,40],[22.62,345.54,.69,1.12,36],[20.12,346.94,1.14,.61,23]]){
    for(let j=0;j<n;j++){
      const a=rng()*6.28,r=Math.sqrt(rng()),x=X+rx*r*Math.cos(a),z=Z+rz*r*Math.sin(a);
      const w=.078+.182*rng(),d=w*(.62+.58*rng());
      sett(x,z,w,d,[0x777566,0x8d816d,0x8e7766,0x6d6a61,0x8f897b][j%5],.37*Math.sin(j*5.36));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ids);g.computeVertexNormals();
  const floor=new T.Mesh(g,new T.MeshStandardMaterial({map:grain,vertexColors:true,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  floor.name='Waystation: worn hearth and threshold setts';floor.receiveShadow=true;group.add(floor);
  for(const [name,{geometry,material,a}] of mats){
    if(masonry.includes(name))geometry.setAttribute('arbuzWaystationWall',new T.InstancedBufferAttribute(Float32Array.from(a,row=>row[2]),1));
    const o=new T.InstancedMesh(geometry,material,a.length);o.name=name;o.receiveShadow=true;
    a.forEach(([M,C],i)=>{o.setMatrixAt(i,M);o.setColorAt(i,C);});group.add(o);
  }
}
