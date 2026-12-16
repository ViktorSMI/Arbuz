/* Procedural, offline orchard and ruined conservatory. */
export function terrainHeight(x,z) {
  const radial=Math.hypot(x,z-25), blend=smooth(9.7,15.5,radial);
  const verge=smooth(2.1,7.0,Math.abs(x));
  return blend*(-.26+.10*Math.sin(z*.24)+verge*(.34*Math.sin(x*.33+z*.10)+.15*Math.sin(z*.37-x*.2)));
}
function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}

export function createWorld({THREE:T,scene,renderer}) {
  let seed=71337;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const rnd=(a,b)=>a+(b-a)*rng();
  const group=new T.Group(); group.name='The drowned conservatory'; scene.add(group);
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),m=new T.Matrix4(), c=new T.Color();
  const up=new T.Vector3(0,1,0);
  
  const batch=(name,g,material,{cast=true,receive=true}={})=>{
    const instances=[];
    return {add(x,y,z,sx,sy,sz,ry=0,col,rx=0,rz=0) {
      q.setFromEuler(new T.Euler(rx,ry,rz)); m.compose(p.set(x,y,z),q,s.set(sx,sy,sz));
      instances.push([m.clone(),col==null?null:new T.Color(col)]);
    }, segment(a,b,r,foot=1,col){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
      if(d.lengthSq()<1e-8)return;
      q.setFromUnitVectors(up,d.clone().normalize());
      m.compose(A.addScaledVector(d,.5),q,s.set(r,d.length(),r*foot));
      instances.push([m.clone(),col==null?null:new T.Color(col)]);
    }, finish(){if(!instances.length)return;
      const mesh=new T.InstancedMesh(g,material,instances.length);mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=receive;
      for(let i=0;i<instances.length;i++){mesh.setMatrixAt(i,instances[i][0]);if(instances[i][1])mesh.setColorAt(i,instances[i][1]);}
      group.add(mesh);return mesh;
    }};
  };
  const mat=(props)=>new T.MeshStandardMaterial(props);
  // Unique bevel-cut masonry silhouette, inexpensive repeated instances.
  const stoneShape=()=>{
    const f=new T.Shape();[[-.47,-.44],[.37,-.48],[.49,-.31],[.5,.33],[.38,.48],[-.35,.49],[-.5,.32],[-.49,-.26]].forEach(([x,y],i)=>i?f.lineTo(x,y):f.moveTo(x,y));f.closePath();
    const g=new T.ExtrudeGeometry(f,{depth:.83,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.07,bevelThickness:.07,curveSegments:1});g.translate(0,0,-.415);return g;
  };
  // Shared procedural rough color and bump. No network or canvas requirement.
  const texSize=128, data=new Uint8Array(texSize*texSize*4); 
  for(let j=0;j<texSize;j++)for(let i=0;i<texSize;i++){
    const n=Math.sin(i*.14+j*.07)*Math.sin(j*.25+Math.cos(i*.28)*2)*15+Math.sin((i+j)*.45)*10+Math.sin(j*.18)*13+rnd(-21,21);
    const k=(j*texSize+i)*4;data[k]=data[k+1]=data[k+2]=188+n;data[k+3]=255;
  }
  const grain=new T.DataTexture(data,texSize,texSize,T.RGBAFormat);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;
  const stoneMat=mat({color:0xffffff,map:grain,bumpMap:grain,bumpScale:.038,roughness:.86});
  const masonry=batch('Broken masonry',stoneShape(),stoneMat);
  const slab=batch('Wet stone setts',stoneShape(),mat({color:0xffffff,map:grain,bumpMap:grain,bumpScale:.024,roughness:.42}),{cast:false});
  const rubble=batch('Slate and fallen stone',new T.DodecahedronGeometry(1,0),mat({color:0xffffff,map:grain,roughness:.89}));
  const timber=batch('Gnarled orchard limbs',new T.CylinderGeometry(.57,1,1,7),mat({color:0xffffff,map:grain,roughness:.92}));
  const iron=batch('Wrought iron ribs',new T.CylinderGeometry(.94,1,1,6),mat({color:0x333d38,metalness:.56,roughness:.47}));
  const glass=batch('Remnant glazing',new T.BoxGeometry(1,1,1),mat({color:0xffffff,roughness:.25,metalness:.22,opacity:.55,transparent:true,depthWrite:false}),{cast:false});
  const leaves=batch('Orchard crown masses',new T.IcosahedronGeometry(1,1),mat({color:0xffffff,roughness:.92}),{cast:true});
  const leafGeom=new T.BufferGeometry();
  leafGeom.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.36,.10,.30,0,.21,.65, .39,.05,.28,0,.02,1],3));
  leafGeom.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);leafGeom.computeVertexNormals();
  const crownGeom=new T.BufferGeometry(),pv=[],pi=[],pcv=[];
  let leafSeed=17271;
  const rLeaf=()=>((leafSeed=Math.imul(leafSeed,1103515245)+12345|0)>>>0)/4294967296;
  const leafForward=new T.Vector3(),leafAcross=new T.Vector3(),leafNormal=new T.Vector3();
  const leafP=new T.Vector3(),leafV=new T.Vector3();
  for(let i=0;i<103;i++){
    const theta=rLeaf()*Math.PI*2,cy=(rLeaf()-.48)*1.84,d=Math.sqrt(1-cy*cy),r=.76+rLeaf()*.33;
    leafP.set(Math.cos(theta)*d*r,cy*r,Math.sin(theta)*d*r);
    leafForward.set(Math.cos(theta)+(rLeaf()-.5)*1.28,(rLeaf()-.61)*1.31,Math.sin(theta)+(rLeaf()-.5)*1.25).normalize();
    leafAcross.set(-leafForward.z,0,leafForward.x).normalize();
    leafNormal.crossVectors(leafForward,leafAcross).normalize();
    const l=.17+rLeaf()*.27,w=l*(.23+rLeaf()*.24),shade=.58+rLeaf()*.42,base=pv.length/3;
    for(const [u,v,h] of [[0,0,0],[.37,-1,.13],[.57,0,.31],[.38,1,.08],[1,.03,-.17]]){
      leafV.copy(leafP).addScaledVector(leafForward,u*l).addScaledVector(leafAcross,v*w).addScaledVector(leafNormal,h*l);
      pv.push(leafV.x,leafV.y,leafV.z);
      const c=shade*(v===0?1.04:.89);
      pcv.push(c*.95,c,c*.82);
    }
    pi.push(base,base+1,base+2,base,base+2,base+3,base+1,base+4,base+2,base+2,base+4,base+3);
  }
  crownGeom.setAttribute('position',new T.Float32BufferAttribute(pv,3));crownGeom.setAttribute('color',new T.Float32BufferAttribute(pcv,3));crownGeom.setIndex(pi);crownGeom.computeVertexNormals();
  const crownLeaves=batch('Individual orchard leaves',crownGeom,mat({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.69}),{cast:false});
  const leavesFine=batch('Ivy and wet leaves',leafGeom,mat({color:0xffffff,side:T.DoubleSide,roughness:.77}),{cast:false});
  const grassGeom=new T.BufferGeometry();
  grassGeom.setAttribute('position',new T.Float32BufferAttribute([-.22,0,0,.12,0,0,.28,.77,.17, -.05,0,.15,.18,0,.17,.14,.93,.37, .02,0,.1,.18,0,.1,-.23,.63,.1],3));
  grassGeom.computeVertexNormals();
  const grass=batch('Low rain-dark grass',grassGeom,mat({color:0xffffff,side:T.DoubleSide,roughness:.9}),{cast:false});
  const mossPal=[0x324133,0x53613a,0x273e34,0x48543a],stonePal=[0x6b7169,0x606d67,0x74726a,0x7f7869,0x4c5852];
  const woodPal=[0x41382d,0x513d33,0x392c29],crownPal=[0x193737,0x294039,0x435339,0x626447,0x394f43,0x4a6343];
  const pick=a=>a[Math.floor(rng()*a.length)];
  const terrainG=new T.PlaneGeometry(98,113,115,128);
  terrainG.rotateX(-Math.PI/2);terrainG.translate(0,0,23);
  const pos=terrainG.attributes.position,color=[];
  const soil=new T.Color(0x3e4231),wet=new T.Color(0x51534d),warm=new T.Color(0x6d6050);
  const route=z=>z>15?0:.48*Math.sin(z*.24);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),d=Math.abs(x-route(z)),r=Math.hypot(x,z-25);
    pos.setY(i,terrainHeight(x,z)-.015);
    let t=(1-smooth(1.30,2.35,d))*(1-smooth(35,41,z));
    c.copy(soil).lerp(wet,t).lerp(warm,(1-smooth(9.1,10.4,r))*.62);
    c.multiplyScalar(rnd(.71,1.18)+.10*Math.sin(x*1.42+z*.8));color.push(c.r,c.g,c.b);
  }
  terrainG.setAttribute('color',new T.Float32BufferAttribute(color,3));terrainG.computeVertexNormals();
  const groundTex=new T.DataTexture(data.slice(),texSize,texSize,T.RGBAFormat);
  groundTex.wrapS=groundTex.wrapT=T.RepeatWrapping;groundTex.repeat.set(26,29);
  groundTex.magFilter=T.LinearFilter;groundTex.minFilter=T.LinearMipmapLinearFilter;groundTex.generateMipmaps=true;groundTex.needsUpdate=true;
  const ground=new T.Mesh(terrainG,mat({vertexColors:true,map:groundTex,bumpMap:groundTex,bumpScale:.032,roughness:.97}));ground.receiveShadow=true;group.add(ground);
  // Dark shallow rain patches hug the height field exactly; no physics objects.
  const pp=[],pc=[];
  for(const [x,z,rx,rz,n] of [[-2.5,2,.61,1.37,11],[2.68,3.91,.77,1.56,13],[-2.15,7.9,.45,1.34,12],[2.32,10,.36,1.0,10],[-2.4,17.7,.86,1.08,12],[5.1,27.3,1.33,.46,11],[-4.8,30.9,1.59,.70,15]]){
    const ends=Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,f=rnd(.80,1.15);return [x+Math.cos(a)*rx*f,z+Math.sin(a)*rz*f];});
    for(let i=0;i<n;i++)for(const [u,v,w] of [[x,z,1], [...ends[(i+1)%n],.68], [...ends[i],.68]]){
      pp.push(u,terrainHeight(u,v)+.002,v);
      c.setHex(w===1?0x545b58:0x424c46);pc.push(c.r,c.g,c.b);
    }
  }
  const puddle=new T.BufferGeometry();puddle.setAttribute('position',new T.Float32BufferAttribute(pp,3));puddle.setAttribute('color',new T.Float32BufferAttribute(pc,3));puddle.computeVertexNormals();
  const pools=new T.Mesh(puddle,mat({vertexColors:true,roughness:.36,metalness:.12,transparent:true,opacity:.61,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));pools.receiveShadow=true;group.add(pools);
  // Embedded paving with staggered gaps and missing setts, no raised objects on route.
  for(let row=0;row<28;row++){
    const z=-1+row*.62;
    for(let i=-2;i<=2;i++)if(rng()>.12){
      const x=route(z)+i*.68+(row%2?.27:0)+rnd(-.08,.08);
      slab.add(x,terrainHeight(x,z)-.035,z,rnd(.49,.72),rnd(.08,.12),rnd(.47,.59),rnd(-.18,.18),pick(stonePal));
    }
  }
  for(let row=-10;row<=10;row++)for(let col=-9;col<=9;col++){
    const z=25+row*.86,x=col*.98+(row%2?.46:0);
    if(Math.hypot(x,z-25)>9.95||rng()<.08)continue;
    slab.add(x,-.039+rnd(-.01,.018),z+rnd(-.05,.05),rnd(.86,.98),rnd(.055,.09),rnd(.76,.84),rnd(-.05,.05),pick(stonePal));
  }
  // Oculus inlaid in the playable floor (no collision).
  const ring=(r,t,col,y=.014)=>{
    const g=new T.RingGeometry(r-t,r,96);g.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(g,mat({color:col,roughness:.50,metalness:.44}));mesh.position.set(0,y,25);mesh.receiveShadow=true; group.add(mesh);
  };
  ring(6.8,.068,0x746249);ring(6.56,.035,0x968162);ring(2.57,.04,0x968162);ring(.83,.075,0x735f45);
  for(let i=0;i<24;i++){const a=i*Math.PI/12,rad=i%3===0?6.37:6.46;
    slab.add(Math.sin(a)*rad,.001,25+Math.cos(a)*rad,.061,.027,i%3===0?.4:.16,a,0xa18c67);
  }
  // The ribs are octagonal, with the south side open. The arena disk is clear.
  const poly=[];
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;poly.push([Math.sin(a)*11.5,25-Math.cos(a)*11.5]);}
  const ivy=(x,y,z,k=55)=>{
    for(let i=0;i<k;i++){
      const ty=y+rnd(-.8,1.05),tx=x+rnd(-.43,.43),tz=z+rnd(-.48,.48),sc=rnd(.14,.37);
      leavesFine.add(tx,ty,tz,sc,sc,sc,rnd(0,6.28),pick(mossPal),rnd(-2.4,2.4),rnd(-1.2,1.2));
    }
  };
  const column=(x,z,h,w=1)=>{
    const y=terrainHeight(x,z);
    masonry.add(x,y+.17,z,w*1.38,.33,w*1.31,.02,0x555951);
    masonry.add(x,y+.44,z,w*1.23,.21,w*1.19,.02,0x7f7e6c);
    let k=.58;
    for(;k+.39<h;k+=.43)masonry.add(x+rnd(-.046,.046),y+k+.20,z+rnd(-.038,.038),w*rnd(.81,.99),rnd(.38,.43),w*rnd(.81,1.0),rnd(-.08,.08),pick(stonePal),rnd(-.042,.045),rnd(-.035,.04));
    masonry.add(x,y+k+.09,z,w*1.23,.21,w*1.21,rnd(-.065,.065),0x818071);
    if(rng()>.25) ivy(x,y+Math.min(1.65,h*.55),z);
  };
  for(let i=0;i<8;i++){let [x,z]=poly[i];column(x,z,[4.1,3.0,4.7,4.9,4.6,4.1,2.8,3.7][i],.88);}
  for(let i=0;i<8;i++){
    if(i===7)continue;
    const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%8],d=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bx-ax,bz-az);
    for(let j=1;j<9;j++){
      const f=j/9,x=ax+(bx-ax)*f,z=az+(bz-az)*f, y=terrainHeight(x,z);
      if(i===3&&Math.abs(x)<2.8)continue;
      const height=(i===3?2:j%4===0?2:1)+(rng()>.72?1:0);
      for(let k=0;k<height;k++)masonry.add(x+rnd(-.064,.064),y+.23+k*.40,z,rnd(.55,.78),rnd(.35,.40),d/9*rnd(.87,1.02),ang+rnd(-.1,.1),pick(stonePal));
      if(j%3===0){rubble.add(x+rnd(-.45,.45),y+.21,z+rnd(-.42,.42),rnd(.34,.64),.23,.31,rnd(0,7),pick(stonePal));if(rng()>.52)ivy(x,y+.46,z,18);}
    }
  }
  for(const side of [-1,1]){
    const x=side*2.88,z=35.58;column(x,z,3.52,.72);
    const y=terrainHeight(x,z);
    masonry.add(x+side*.1,y+3.59,z,.86,.13,.82,.03,0x898477);
  }
  // A distinctive pointed entrance arch, broken timber braces and orphaned glazing.
  const portalZ=13.0;column(-3.48,portalZ,3.73,1.06);column(3.48,portalZ,3.73,1.06);
  const archPoint=(sx,t)=>[sx*(3.48*(1-t)+.10*Math.sin(t*Math.PI)),3.45+3.00*Math.sin(t*Math.PI*.5),portalZ];
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const t=(i+.47)/13,[x,y,z]=archPoint(side,t),[x1,y1]=archPoint(side,t-.015),[x2,y2]=archPoint(side,t+.015);
    const theta=Math.atan2(y2-y1,x2-x1);
    masonry.add(x,y,z+rnd(-.045,.045),rnd(.33,.47),rnd(.51,.59),rnd(.68,.84),rnd(-.03,.03),pick(stonePal),0,theta);
  }
  masonry.add(0,6.47,portalZ,.56,.69,.86,0,0x87816d,0,.09);
  for(let side of [-1,1]){
    const x=side*3.63,z=portalZ;
    for(let i=0;i<7;i++)masonry.add(x+side*(i+1)*.66,terrainHeight(x,z)+.25,z+.05*i,.66,.48,.67,.04,pick(stonePal));
    timber.segment([x+side*.7,.15,z+.2],[x+side*1.45,2.0,z-.15],.068,.72,0x53402b);
    ivy(x,2.9,z-.37,80);
  }
  // Far conservatory ribs: exposed, partially fallen structure silhouetted against sky.
  for(let b=0;b<4;b++){
    const z=33.5+b*.69,width=6.7-b*.22,ha=2.15+b*.14;
    for(const side of [-1,1]){
      let prev=[side*width,terrainHeight(side*width,z)+.32,z];
      for(let j=1;j<=18;j++){
        const t=j/18,next=[side*width*Math.cos(t*Math.PI*.5),ha+4.1*Math.sin(t*Math.PI*.5),z];
        if(b===0||j<12-(b%2)*3)iron.segment(prev,next,b===0?.055:.035,1,0x657068);
        prev=next;
      }
    }
  }
  for(let j=0;j<8;j++)for(const sign of [-1,1]){
    const a=(j+1)*.14,x=sign*6.7*Math.cos(a),y=2.15+4.1*Math.sin(a);
    iron.segment([x,y,33.5],[x*.88,y+.3,36.2],.037,1,0x545f52);
    if((j+sign+3)%3===0)glass.add(x,y,34.18,.44,.62,.045,0,0x355c5b,-1.02,sign*a*.59);
  }
  // Tilted brass armillary mounted high, above play space, with broken radial ribs.
  const relic=new T.Group();relic.position.set(0,5.0,34.5);relic.rotation.set(.21,-.20,.32);
  const bronze=mat({color:0x846a40,roughness:.51,metalness:.71});
  for(const [r,t,rx,ry] of [[1.10,.05,0,0],[.82,.033,.7,0],[.92,.042,.05,1.1]]) {
     const hoop=new T.Mesh(new T.TorusGeometry(r,t,6,40),bronze);hoop.rotation.set(rx,ry,0);relic.add(hoop);
  }
  const heart=new T.Mesh(new T.IcosahedronGeometry(.15,1),mat({color:0xdda553,emissive:0xf0a13f,emissiveIntensity:1.4,roughness:.3}));relic.add(heart);group.add(relic);
  // Dark canopies flank the sight line without filling the playable route.
  const tree=(x,z,sc,dead=false)=>{
    const y=terrainHeight(x,z),lean=rnd(-.35,.35),sz=rnd(-.4,.4);
    const J=[x+lean*sc,y+2.1*sc,z+sz*sc],K=[x+lean*1.8*sc,y+3.65*sc,z+sz*1.3*sc],W=pick(woodPal);
    timber.segment([x,y-.12,z],J,.31*sc,.73,W);timber.segment(J,K,.22*sc,.8,W);
    for(let ri=0;ri<3;ri++){const a=ri*2.1+rnd(-.35,.35),ex=x+Math.cos(a)*sc*rnd(.62,.94),ez=z+Math.sin(a)*sc*rnd(.62,.94);
      timber.segment([ex,terrainHeight(ex,ez)+.03,ez],[x,y+.42*sc,z],.118*sc,1,W);
    }
    for(let i=0;i<5;i++){
      const a=i*2.39+rnd(-.43,.40),d=rnd(1.13,2.02)*sc,bb=[x+Math.cos(a)*d,y+rnd(2.95,4.10)*sc,z+Math.sin(a)*d];
      timber.segment(i<3?J:K,bb,.102*sc,.8,W);
      const cc=[bb[0]+Math.cos(a)*.78*sc,bb[1]+rnd(.38,.86)*sc,bb[2]+Math.sin(a)*.77*sc];
      timber.segment(bb,cc,.063*sc,1,W);
      if(dead)continue;
      const px=rnd(.98,1.6)*sc,py=rnd(.44,.76)*sc,pz=rnd(.9,1.42)*sc,col=pick(crownPal),rx=rnd(-.25,.25),rz=rnd(-.2,.2);
      const detailed=z<42&&Math.abs(x)<18;
      leaves.add(cc[0],cc[1],cc[2],px*(detailed?.71:1),py*(detailed?.76:1),pz*(detailed?.72:1),a,col,rx,rz);
      if(detailed)crownLeaves.add(cc[0],cc[1],cc[2],px*1.12,py*1.18,pz*1.13,a,col,rx,rz);
      leaves.add(bb[0]+rnd(-.42,.42)*sc,bb[1]+.39*sc,bb[2]+rnd(-.35,.35)*sc,rnd(.8,1.42)*sc,rnd(.44,.71)*sc,rnd(.67,1.34)*sc,a,pick(crownPal));
      if(z<34&&Math.abs(x)<13)for(let k=0;k<3;k++){
        const aa=a+rnd(-.48,.48),dist=rnd(.73,1.34)*sc,ly=cc[1]+rnd(-.36,.30)*sc;
        leaves.add(cc[0]+Math.cos(aa)*dist,ly,cc[2]+Math.sin(aa)*dist,rnd(.28,.56)*sc,rnd(.16,.27)*sc,rnd(.26,.55)*sc,aa,pick(crownPal));
        if(k===0)timber.segment(bb,[cc[0]+Math.cos(aa)*dist,ly,cc[2]+Math.sin(aa)*dist],.041*sc,1,W);
      }
    }
    if(!dead)leaves.add(K[0],K[1]+.81*sc,K[2],1.4*sc,.76*sc,1.23*sc,.06,pick(crownPal));
  };
  for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<12;i++){
    const z=-4.8+i*4.7+rnd(-1.12,1.12),x=side*(5.8+row*5.2+rnd(-1.25,1.25));
    if(Math.hypot(x,z-25)<12.8)continue;
    tree(x,z,rnd(.72,1.22),rng()>.88);
  }
  for(let i=0;i<19;i++){const x=rnd(-35,35),z=rnd(42,68);tree(x,z,rnd(.8,1.22),rng()>.86);}
  for(let i=0;i<1270;i++){
    let x=rnd(-27,27),z=rnd(-8,51);
    if(Math.abs(x-route(z))<2.15||Math.hypot(x,z-25)<10.3)continue;
    const y=terrainHeight(x,z),a=rnd(0,6.28),sc=rnd(.2,.55);
    grass.add(x,y-.01,z,sc*rnd(.87,1.4),sc,sc,a,pick(mossPal),rnd(-.21,.21),rnd(-.18,.18));
    if(i%27===0)rubble.add(x,y+.07,z,rnd(.12,.43),rnd(.09,.26),rnd(.09,.35),a,pick(stonePal));
  }
  // Amber porch lamps: lit mesh, metal cage and only a pair of local lights.
  const lampMat=mat({color:0xf5b75d,emissive:0xda8932,emissiveIntensity:2.15,roughness:.46});
  for(const side of [-1,1]){
    const x=side*3.05,z=portalZ-.51,y=1.8;
    const flame=new T.Mesh(new T.CylinderGeometry(.092,.12,.30,6),lampMat);flame.position.set(x,y,z);group.add(flame);
    masonry.add(x,y-.2,z,.29,.097,.25,0,0x4d5045);
    for(let j=0;j<4;j++){const a=j*Math.PI*.5+.75,u=x+.13*Math.cos(a),v=z+.13*Math.sin(a);iron.segment([u,y-.17,v],[u,y+.21,v],.016,1,0x6d5e4e);}
    const light=new T.PointLight(0xffbe76,16,4.8,2);light.position.set(x,y,z-.19);group.add(light);
  }
  const sparkGeo=new T.BufferGeometry(),sparks=[],positions=[];
  for(let i=0;i<36;i++){const x=rnd(-11,11),y=rnd(.3,3.7),z=rnd(7,36);sparks.push([x,y,z,rnd(0,7)]);positions.push(x,y,z);}
  sparkGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const specks=new T.Points(sparkGeo,new T.PointsMaterial({color:0xe1c895,size:.037,transparent:true,opacity:.51,depthWrite:false}));specks.name='Evening dust';group.add(specks);
  for(const b of [masonry,slab,rubble,timber,iron,glass,leaves,crownLeaves,leavesFine,grass])b.finish();
  return {group,update(dt,t){
    const p=sparkGeo.attributes.position;
    for(let i=0;i<sparks.length;i++){const [x,y,z,a]=sparks[i];p.setXYZ(i,x+.14*Math.sin(t*.63+a),y+.11*Math.sin(t*.81+a*2),z+.12*Math.cos(t*.49+a));}
    p.needsUpdate=true;
  }};
}

