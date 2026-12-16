const TAU = Math.PI * 2;
const cap = x => Math.max(0, Math.min(1, x));
const rise = x => { x = cap(x); return x*x*(3-2*x); };
const lerp = (a,b,t) => a+(b-a)*t;

export function createHero(T) {
  const root = new T.Group(), body = new T.Group();
  root.name = 'Seed Warden'; root.add(body);

  function surface(kind, c0, c1) {
    const n = 128, px = new Uint8Array(n*n*4), mask = new Uint8Array(n*n*4);
    const a = new T.Color(c0).convertLinearToSRGB(), b = new T.Color(c1).convertLinearToSRGB();
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
      const u=x/n, v=y/n, k=4*(x+n*y);
      const h=(Math.imul(x+19,73244475)^Math.imul(y+11,104395303))>>>0;
      const speck=(((h^(h>>>13))>>>8)&255)/255;
      const grain=Math.sin(TAU*(u*7+Math.sin(v*TAU*3)*.28))*Math.cos(v*TAU*4.0)*.13;
      let q, bump;
      if (kind==='rind') {
        const f=Math.sin(TAU*(u*6+Math.sin(v*TAU*1.8)*.125+Math.sin(v*TAU*4)*.032));
        q=.18+.58*rise((f+.23+(speck-.5)*.19)*1.8)+grain+(speck-.5)*.085;
        bump=.54+grain*.55+(speck-.5)*.11;
      } else if (kind==='cloth'||kind==='cape') {
        const weave=(x%4===0?.23:-.07)+(y%3===0?.20:-.05);
        q=.52+weave+grain+(speck-.5)*.13; bump=.5+weave+(speck-.5)*.09;
      } else {
        const rub=Math.sin(TAU*(u*3+v*4))*.11 + Math.cos(TAU*(u*16-v*7))*.05;
        q=.52+grain+rub+(speck-.5)*.15; bump=.53+grain*.55+(speck-.5)*.10;
      }
      q=cap(q);
      let thread=0;
      if (kind==='cape') {
        const uSide=Math.min(u,1-u);
        const line=Math.abs(uSide-.042)<.012 || Math.abs(v-.063)<.012;
        const leafY=(v-.57)/.13, leafX=(u-.50)/.10;
        const emblem=Math.abs(Math.abs(leafX)*1.4+leafY*leafY-1)<.115&&Math.abs(leafY)<.99;
        const stem=Math.abs(u-.50+Math.sin(leafY*2.7)*.009)<.010&&Math.abs(leafY)<.95;
        const vein=Math.abs(leafX)<.44&&Math.abs(leafY)<.61&&Math.abs(Math.sin(leafY*11.2-Math.abs(leafX)*3.2))<.14;
        thread=(line?.48:0)+(emblem||stem||vein?.62:0);
        thread*=.6+.4*speck;
      }
      px.set([255*lerp(lerp(a.r,b.r,q),.71,thread),255*lerp(lerp(a.g,b.g,q),.53,thread),255*lerp(lerp(a.b,b.b,q),.28,thread),255],k);
      const g=255*cap(bump);mask.set([g,g,g,255],k);
    }
    const wrap=data=>{
      const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
      tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
      tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
    };
    const map=wrap(px);map.colorSpace=T.SRGBColorSpace;
    return {map,bumpMap:wrap(mask)};
  }
  const rind=new T.MeshPhysicalMaterial({...surface('rind','#17372e','#80974a'),roughness:.57,clearcoat:.20,clearcoatRoughness:.46,bumpScale:.017});
  const brass=new T.MeshStandardMaterial({...surface('metal','#413422','#c69b53'),roughness:.54,metalness:.54,bumpScale:.009});
  const iron=new T.MeshStandardMaterial({...surface('metal','#141e20','#748481'),roughness:.46,metalness:.56,bumpScale:.008});
  const edge=new T.MeshStandardMaterial({color:0xbdcabb,metalness:.61,roughness:.36});
  const leather=new T.MeshStandardMaterial({...surface('leather','#211c19','#795738'),roughness:.87,bumpScale:.023});
  const cloth=new T.MeshStandardMaterial({...surface('cape','#301e28','#9b4135'),roughness:.91,bumpScale:.016,side:T.DoubleSide});
  const wrapMat=new T.MeshStandardMaterial({...surface('cloth','#393124','#aa9973'),roughness:.95,bumpScale:.01});
  const green=new T.MeshStandardMaterial({color:0x535e38,metalness:.18,roughness:.75,side:T.DoubleSide});
  const glint=new T.MeshStandardMaterial({color:0xf4c279,emissive:0x88381b,emissiveIntensity:.35,roughness:.64});
  const leatherDark = new T.MeshStandardMaterial({ color:0x2d2521, roughness:.93 });
  const glass=new T.MeshStandardMaterial({color:0x28453f,metalness:.45,roughness:.22});
  
  function part(p,geo,mat,x=0,y=0,z=0) {
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;
  }
  function node(p,x=0,y=0,z=0) { const g=new T.Group();g.position.set(x,y,z);p.add(g);return g; }
  const dotGeo=new T.SphereGeometry(1,10,8);
  function dot(p,m,x,y,z,sx,sy=sx,sz=sx) {const o=part(p,dotGeo,m,x,y,z);o.scale.set(sx,sy,sz);return o;}
  function cord(p,m,points,r=.018,seg=15) {
    return part(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),seg,r,6),m);
  }
  // Elliptical loft. Each authored station sets elevation, half-width,
  // half-depth, section centre and (optional) left/right shift.
  function loft(rows,{sides=36,wrinkle=0,bias=0,section=2,wobble=0}={}) {
    const p=[],uv=[],ids=[];
    for(let i=0;i<rows.length;i++) for(let j=0;j<=sides;j++) {
      const u=j/sides,t=i/(rows.length-1),a=u*TAU;
      const [y,w,d,z=0,x=0]=rows[i];
      const cx=Math.sin(a),cz=Math.cos(a);
      const f=1+wrinkle*(Math.sin(a*7+t*1.4)+.38*Math.cos(a*13-t*.6))*Math.sin(t*Math.PI);
      const ex=Math.sign(cx)*Math.abs(cx)**(2/section),ez=Math.sign(cz)*Math.abs(cz)**(2/section);
      p.push(x+ex*w*f+bias*cz,y+wobble*Math.sin(3*a+.6)*Math.sin(Math.PI*t),z+ez*d*f);
      uv.push(u,t);
      if(i+1<rows.length&&j<sides){
        const k=i*(sides+1)+j,h=k+sides+1;
        ids.push(k,k+1,h,k+1,h+1,h);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);geo.computeVertexNormals();
    const ns=geo.attributes.normal, v=new T.Vector3(),v2=new T.Vector3();
    for(let i=0;i<rows.length;i++){
      const j=i*(sides+1),k=j+sides;
      v.fromBufferAttribute(ns,j).add(v2.fromBufferAttribute(ns,k)).normalize();
      ns.setXYZ(j,v.x,v.y,v.z);ns.setXYZ(k,v.x,v.y,v.z);
    }
    geo.computeBoundingSphere();return geo;
  }
  // Sharply bevelled seed-shaped brass/steel plates retain edges under a side light.
  function plate(p,m,shape,width,height,thick,position,rotation) {
    const s=new T.Shape();
    s.moveTo(shape[0][0]*width,shape[0][1]*height);
    for(const q of shape.slice(1))s.lineTo(q[0]*width,q[1]*height);
    s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:thick,bevelEnabled:true,bevelThickness:thick*.4,bevelSize:thick*.45,bevelSegments:2,steps:1});
    const pos=g.attributes.position, a=g.attributes.uv;
    for(let i=0;i<pos.count;i++)a.setXY(i,.5+pos.getX(i)/Math.max(.1,width*1.65),.5+pos.getY(i)/Math.max(.1,height*1.7));
    const o=part(p,g,m,...position);if(rotation)o.rotation.set(...rotation);return o;
  }
  const seed=[[-.42,-.45],[-.51,-.13],[-.32,.28],[.06,.60],[.38,.23],[.48,-.15],[.32,-.50],[.01,-.63]];
  const helm=node(body,0,1.39,.10);
  part(helm,loft([[-.20,.015,.012,0],[-.16,.196,.153,.031],[-.078,.291,.187,.012],[.068,.321,.205,-.021],[.17,.28,.20,-.047],[.255,.19,.144,-.055],[.30,.05,.046,-.04],[.31,.001,.001,-.04]],{sides:48,section:2.42,wrinkle:.027}),rind);
  const maskShape=[[-.56,.10],[-.44,.36],[-.09,.39],[.22,.37],[.52,.22],[.50,-.04],[.28,-.36],[0,-.50],[-.33,-.36],[-.45,-.12]];
  plate(helm,leatherDark,maskShape,.44,.26,.025,[0,-.078,.17]);
  // The vision slit is a dark, recessed horizontal strip, not toy eyes.
  const brow=[[-.58,-.2],[-.44,.23],[-.08,.30],[.51,.14],[.58,-.06],[.23,-.16],[-.09,-.07],[-.38,-.20]];
  plate(helm,iron,brow,.48,.17,.026,[0,.044,.158],[-.085,0,-.09]);
  for(const i of [-1,1]){
    const vit=dot(helm,glint,i*.083,.009,.216,.040,.013,.012);
    vit.rotation.z=i*.14;
  }
  plate(helm,brass,seed,.069,.133,.013,[0,-.067,.201],[-.20,0,.05]);
  cord(helm,wrapMat,[[-.203,-.081,.191],[-.125,-.112,.211],[0,-.130,.211],[.12,-.113,.21],[.189,-.082,.199]],.012,14);
  cord(helm,brass,[[-.227,.092,.107],[-.155,.109,.163],[-.030,.111,.188],[.151,.085,.174],[.228,.061,.103]],.011,14);
  const crown=plate(helm,brass,seed,.097,.285,.019,[-.035,.197,.157],[-.44,0,-.19]); crown.castShadow=false;
  cord(helm,leather,[[-.02,.276,-.058],[-.061,.365,-.060],[-.110,.414,-.032]],.018,8);
  function leaf(p, m, x,y,z, scale, r) {
    const g=new T.PlaneGeometry(1,1,12,18),a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const v=a.getY(i)+.5,f=a.getX(i),w=Math.sin(Math.PI*v)**.86;
      a.setXYZ(i,f*w*(1+.052*Math.sin(v*24))+v*v*.19,v,.24*Math.sin(Math.PI*v)*(1-1.8*f*f)+.084*Math.sin(v*9)*f);
    }
    a.needsUpdate=true;g.computeVertexNormals();const o=part(p,g,m,x,y,z);o.scale.fromArray(scale);o.rotation.fromArray(r);return o;
  }
  leaf(helm,green,-.11,.404,-.037,[.14,.21,.13],[-.21,-.53,.71]);
  
  const rib=node(body,0,1.01,0);
  part(rib,loft([[-.40,.018,.018],[-.32,.19,.13,.027],[-.16,.245,.165,.034],[.025,.311,.199,.017],[.20,.336,.213,-.026],[.299,.257,.180,-.035],[.335,.113,.103,-.020],[.343,.001,.001,-.02]],{sides:44,wrinkle:.021,bias:.013,section:2.28}),rind);
  part(rib,loft([[-.255,.252,.181,.030],[-.207,.260,.185,.03],[-.157,.243,.181,.033]],{sides:42,section:2.28}),leather);
  plate(rib,brass,seed,.128,.134,.026,[.031,-.208,.220],[-.12,0,-.09]);
  cord(rib,leather,[[-.262,.212,.105],[-.253,.14,.187],[-.119,.05,.226],[.084,-.065,.233],[.255,-.164,.135]],.043,19);
  cord(rib,wrapMat,[[-.273,.235,.104],[-.264,.164,.200],[-.132,.074,.241],[.082,-.035,.249],[.239,-.132,.157]],.010,19);
  plate(rib,green,seed,.226,.297,.030,[.061,.105,.216],[-.20,.11,-.42]);
  plate(rib,iron,seed,.156,.222,.021,[.075,.113,.245],[-.17,.12,-.42]);
  dot(rib,brass,.080,.122,.282,.027,.039,.012);
  
  const arms=[],feet=[],shins=[],boots=[],soles=[];
  for(const sign of [-1,1]) {
    const sh=node(rib,sign*.317,.207,-.002);arms.push(sh);
    part(sh,loft([[-.271,.040,.052],[-.234,.113,.091,.024],[-.080,.119,.103], [.019,.073,.067]],{sides:20,section:2.25}),leather);
    const pauldron=plate(sh,iron,seed,sign<0?.299:.208,sign<0?.39:.289,.026,[sign*.047,-.053,.030],[.11,sign*.44,-sign*.57]);
    if(sign<0) {
      leaf(sh,green,-.12,-.138,.139,[.16,.30,.18],[.14,.38,.60]);
      plate(sh,brass,seed,.116,.248,.018,[-.129,-.062,.113],[-.15,-.55,.67]);
    } else {
      cord(sh,wrapMat,[[.044,.055,.079],[.10,-.034,.107],[.058,-.112,.092]],.014,11);
    }
    const fore=node(sh,sign*.049,-.244,.009);sh.userData.elbow=fore;
    part(fore,loft([[-.251,.015,.020,.032],[-.22,.093,.078,.029],[-.128,.119,.098,.022],[-.031,.104,.094], [.015,.072,.067]],{sides:24,section:2.45}),leatherDark);
    plate(fore,iron,seed,.149,.24,.025,[sign*.004,-.117,.099],[.12,sign*.08,sign*.104]);
    part(fore,loft([[-.215,.092,.083,.029],[-.19,.098,.088,.03],[-.158,.097,.088,.032]],{sides:20,section:2.5}),wrapMat);
    dot(fore,leather,0,-.254,.042,.084,.094,.086);
    
    const hip=node(body,sign*.148,.704,.014);feet.push(hip);
    part(hip,loft([[-.26,.045,.054],[-.221,.100,.087,.014],[-.113,.125,.113],[0,.111,.106]],{sides:24,section:2.4}),leather);
    const shin=node(hip,sign*.026,-.241,.017);shins.push(shin);
    part(shin,loft([[-.354,.084,.102,.024],[-.235,.088,.098,.018],[-.118,.113,.110,.01],[-.026,.113,.097,.018],[.018,.076,.065]],{sides:26,section:2.38}),leatherDark);
    plate(shin,green,seed,.150,.303,.025,[0,-.117,.121],[.13,0,sign*.06]);
    const ankle=node(shin,0,-.343,.060);boots.push(ankle);
    const boot=part(ankle,loft([[-.462,.022,.042,.062],[-.446,.123,.207,.082],[-.402,.140,.224,.079],[-.348,.116,.206,.067],[-.296,.091,.114,.027],[-.279,.066,.065,.016]],{sides:28,section:3,wrinkle:.017}),leather,0,.343,-.060);
    soles.push(boot);
    cord(ankle,brass,[[-.092,-.006,.108],[-.047,.008,.128],[.027,.014,.121],[.091,.003,.083]],.011,9);
  }
  const hand=node(arms[1].userData.elbow,.012,-.25,.028);
  const sword=node(hand);
  part(sword,new T.CylinderGeometry(.031,.036,.22,12),leather,0,.018,0);
  dot(sword,brass,0,-.103,0,.052,.043,.046);
  cord(sword,brass,[[-.143,.183,-.007],[-.069,.147,0],[.012,.135,0],[.084,.149,0],[.143,.202,-.007]],.034,14);
  const bladeRows=[[.146,-.049,.049,.027],[.31,-.083,.076,.035],[.57,-.083,.080,.028],[.80,-.062,.075,.021],[1.00,-.027,.075,.015],[1.12,.045,.045,.001]];
  const bladeGeo=new T.BufferGeometry(),bp=[],buv=[],bi=[];
  for(let i=0;i<bladeRows.length;i++){
    const [y,l,r,d]=bladeRows[i],center=(l+r)*.40;
    const ring=[[l,0],[center,d],[r,0],[center,-d]];
    ring.forEach(([x,z],j)=>{bp.push(x,y,z);buv.push(j*.25,i/(bladeRows.length-1));});
    if(i===0)continue;
    for(let j=0;j<4;j++){
      const p=(i-1)*4+j,q=(i-1)*4+(j+1)%4;
      bladeGeo.addGroup(bi.length,6,j===0||j===2?0:1);
      bi.push(p,q,p+4,q,q+4,p+4);
    }
  }
  bladeGeo.setAttribute('position',new T.Float32BufferAttribute(bp,3));
  bladeGeo.setAttribute('uv',new T.Float32BufferAttribute(buv,2));
  bladeGeo.setIndex(bi);bladeGeo.computeVertexNormals();
  part(sword,bladeGeo,[iron,edge]);

  const capeGeo=new T.PlaneGeometry(1,1,18,20), cp=capeGeo.attributes.position;
  const cape=part(rib,capeGeo,cloth,-.06,0,0);cape.frustumCulled=false;
  const pins=[];
  function clothPose(a,motion,strike) {
    for(let i=0;i<cp.count;i++) {
      const u=(i%19)/18-.5,v=Math.floor(i/19)/20;
      const w=lerp(.46,.81,rise(v))*u;
      cp.setXYZ(i,
        w-.052*v+.053*v*v*Math.sin(a*3.8+u*4.3-v*4.9),
        .245-v*(.90+.085*u)+.047*v*v*u*Math.sin(a*3.8-v*3.2)+.032*v**4*Math.cos(u*15),
        -.159-.226*v-.092*Math.sin(Math.PI*v) + .042*Math.sin(u*17)*v + v*v*(Math.sin(a*4.1-v*7.0+u*3.1)*.061-.18*motion-.105*strike));
    }
    cp.needsUpdate=true;capeGeo.computeVertexNormals();
  }
  for(const s of [-1,1]){
    pins.push(dot(rib,brass,s*.215,.192,-.149,.044,.045,.022));
  }
  
  // The tucked pose is actually modeled, including guard folds and brass ribs.
  // Dissimilar radii and an intentional asymmetry make contact change as it rolls.
  const tuck=node(root);
  const tuckedShell=loft([[-.53,.001,.001,.004],[-.500,.23,.255,.045],[-.425,.387,.373,.039],[-.29,.484,.505,-.008],[-.125,.546,.542,-.016],[.015,.552,.561,.009],[.188,.501,.551,.025],[.337,.436,.444,.011],[.448,.29,.316,-.003],[.509,.137,.175,-.014],[.531,.001,.002,-.021]],{sides:48,section:2.11,wrinkle:.036,wobble:.022});
  part(tuck,tuckedShell,rind);
  const gripPts=[];
  for(let i=0;i<=28;i++){
    const a=-2.66+i*5.10/28;
    gripPts.push([.28+.041*Math.sin(3*a),.498*Math.sin(a),.496*Math.cos(a)]);
  }
  cord(tuck,leather,gripPts,.035,30);
  cord(tuck,brass,gripPts.map(([x,y,z])=>[x-.029,y*1.026,z*1.026]),.012,28);
  plate(tuck,brass,seed,.204,.28,.024,[.238,.294,.394],[-.52,.32,-.27]);
  const shard1=leaf(tuck,green,-.36,.31,.35,[.19,.28,.20],[.48,.4,-.39]);
  const shard2=plate(tuck,iron,seed,.18,.28,.035,[-.453,.118,.200],[-.31,-.93,.28]);
  const vertices=tuckedShell.attributes.position;
  tuck.visible=false;
  clothPose(0,0,0);
  const state={stride:0,weight:0};
  function update({time=0,dt=1/60,move=0,attack=-1,dodge=-1,rollAngle=0,hit=-1,dead=false}={}) {
    move=cap(move);
    state.weight=lerp(state.weight,move,1-Math.exp(-Math.min(dt,.06)*17));
    const weight=state.weight;state.stride=(state.stride+dt*(5.4+5.4*weight)*weight)%TAU;
    const stride=state.stride, cycle=Math.sin(stride), v=Math.cos(stride);
    const tuckUp=dodge>=0 && dodge<1;
    const blend=tuckUp?rise(dodge*10)*(1-rise((dodge-.81)/.19)):0;
    const shell=tuckUp&&dodge>.095&&dodge<.885&&!dead;
    tuck.visible=shell;body.visible=!shell;
    if(shell) {
      const r=Number.isFinite(rollAngle)?rollAngle:dodge*TAU;
      const cr=Math.cos(r),sr=Math.sin(r);
      let support=0;
      for(let i=0;i<vertices.count;i++)support=Math.max(support,-cr*vertices.getY(i)+sr*vertices.getZ(i));
      tuck.position.y=support+.027;tuck.rotation.x=r;
    }
    const a=attack>=0?cap(attack):-1;
    const draw=a<0?0:a<.38?rise(a/.38)*(1-rise((a-.26)/.12)):0;
    const sweep=a<0?0:rise((a-.29)/.27)*(1-rise((a-.67)/.33));
    const recoil=hit<0?0:Math.sin(Math.PI*cap(hit))*Math.exp(-1.9*cap(hit));
    body.position.y=.018*Math.sin(time*2.35)+(Math.abs(v)-.38)*.024*weight-.059*weight-.18*blend;
    body.rotation.set(.068*weight+.19*blend-.13*recoil,0,dead?1.46:0);
    if(dead)body.position.y=.34;
    rib.rotation.set(.06*weight+.13*draw-.18*sweep-.15*recoil,-.45*draw+.57*sweep+.078*weight*cycle,.044*v*weight-.067*sweep);
    helm.rotation.set(-.048*Math.sin(time*2.1)+.11*draw-.052*sweep,.073*cycle*weight+.09*draw,-.038*v*weight);
    for(let i=0;i<2;i++){
      const sign=i?1:-1,p=sign*cycle;
      // A planted phase moves the contact straight back; the swing
      // accelerates forward above it. Solve the two links to that target.
      const phase=(stride/TAU+i*.5)%1, planted=phase<.57;
      const walkT=planted?phase/.57:(phase-.57)/.43;
      const stepZ=weight*(planted?lerp(.25,-.25,walkT):lerp(-.25,.25,rise(walkT)))+sign*.045*sweep;
      const lift=planted?0:.17*Math.sin(walkT*Math.PI)*weight;
      const a1=.241,a2=.343, targetY=-.581-body.position.y+lift+.062*blend;
      const scaled=Math.min(.582,Math.hypot(targetY,stepZ));
      const knee=Math.acos(Math.max(-1,Math.min(1,(scaled*scaled-a1*a1-a2*a2)/(2*a1*a2))));
      const thigh=Math.atan2(-stepZ,-targetY)-Math.atan2(a2*Math.sin(knee),a1+a2*Math.cos(knee));
      feet[i].rotation.set(thigh,sign*.04,sign*.025);
      shins[i].rotation.x=knee;
      boots[i].rotation.x=-(thigh+knee)+(planted?0:.19*Math.sin(walkT*TAU)*weight);
      feet[i].position.y=.705;
      arms[i].rotation.set(-p*.34*weight+.16*blend,sign*.10,sign*(.18+.03*weight));
      arms[i].userData.elbow.rotation.set(-.28-Math.max(0,p)*.43*weight,-sign*.03,sign*.04);
    }
    if(!shell&&!dead) {
      body.updateWorldMatrix(true,true);
      let bottom=Infinity;
      for (const mesh of soles) {
        const mat=mesh.matrixWorld.elements, pos=mesh.geometry.attributes.position;
        // The bottom rings include the heel and toe, not just a pivot.
        for(let i=0;i<pos.count;i++){
          if(pos.getY(i)>-.346)continue;
          bottom=Math.min(bottom,mat[1]*pos.getX(i)+mat[5]*pos.getY(i)+mat[9]*pos.getZ(i)+mat[13]);
        }
      }
      body.position.y+=Math.max(-.026,Math.min(.045,.004-(bottom-root.matrixWorld.elements[13])));
    }
    arms[1].rotation.x+=-.78*draw-.87*sweep;
    arms[1].rotation.y+=-.75*draw+1.55*sweep;
    arms[1].rotation.z+=.52*draw-.64*sweep;
    arms[1].userData.elbow.rotation.x+=-.72*draw+.29*sweep;
    arms[0].rotation.x+=-.29*draw+.19*sweep;
    arms[0].rotation.z-=.18*sweep;
    sword.rotation.set(-.18-.33*weight+.88*draw+1.09*sweep,.58-.89*sweep,-.80+1.18*draw+1.46*sweep);
    if(!shell)clothPose(time,weight,sweep);
  }
  update();
  return {root,update};
}
