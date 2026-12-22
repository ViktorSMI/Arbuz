import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const cap = x => Math.max(0, Math.min(1, x));
const rise = x => { x = cap(x); return x*x*(3-2*x); };
const lerp = (a,b,t) => a+(b-a)*t;

// The orchard uses its original gait, but a collision can leave the
// requested velocity high after the solved position has stopped.
export function heroTravelWeight(mode,p) {
  const speed=Math.hypot(p.vx,p.vz);
  const orchard=mode==='approach'||mode==='fight'||mode==='won';
  const walking=orchard&&p.airTime<0&&p.roll<0&&p.attack<0&&p.hit<=0;
  return cap((walking?Math.min(speed,p.walkTravel):speed)/5.3);
}

export function createHero(T) {
  const root = new T.Group(), body = new T.Group();
  root.name = 'Watermelon Knight'; root.add(body);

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
        if(kind==='closed plate'){
          // Taper the raised, polished crease out before the cuffs.
          const crease=(1-rise((Math.abs(u-.50)-.013)/.038))*rise((v-.10)/.13)*(1-rise((v-.83)/.12));
          const cuffs=(1-rise((Math.min(Math.abs(v-.16),Math.abs(v-.82))-.013)/.046))
            *rise((.35-Math.abs(u-.50))/.21);
          q=lerp(q,.94,Math.min(.83,crease*.60+cuffs*.29));
          bump+=crease*.14+cuffs*.065;
        }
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
  // The standing head uses a fresher rind glaze; the existing dodge shell
  // retains its own muted material and contact mesh.
  const headRind=new T.MeshPhysicalMaterial({...surface('rind','#0c392a','#8ba33f'),roughness:.38,clearcoat:.35,clearcoatRoughness:.38,bumpScale:.012});
  const steel=new T.MeshStandardMaterial({...surface('metal','#394549','#a2aaa5'),roughness:.39,metalness:.56,bumpScale:.007});
  // Add diffuse fill and a quiet rim to the closed sleeves only.
  const closedPlate=new T.MeshStandardMaterial({...surface('closed plate','#566168','#c4cdc8'),roughness:.46,metalness:.39,bumpScale:.006});
  const darkSteel=new T.MeshStandardMaterial({...surface('metal','#292c30','#6b7672'),roughness:.46,metalness:.56,bumpScale:.008});
  const brass=new T.MeshStandardMaterial({...surface('metal','#413422','#c69b53'),roughness:.54,metalness:.54,bumpScale:.009});
  const iron=new T.MeshStandardMaterial({...surface('metal','#141e20','#748481'),roughness:.46,metalness:.56,bumpScale:.008});
  const edge=new T.MeshStandardMaterial({color:0xbdcabb,metalness:.61,roughness:.36});
  const leather=new T.MeshStandardMaterial({...surface('leather','#211c19','#795738'),roughness:.87,bumpScale:.023});
  const cloth=new T.MeshStandardMaterial({...surface('cape','#301e28','#9b4135'),roughness:.91,bumpScale:.016,side:T.DoubleSide});
  const wrapMat=new T.MeshStandardMaterial({...surface('cloth','#393124','#aa9973'),roughness:.95,bumpScale:.01});
  const green=new T.MeshStandardMaterial({color:0x535e38,metalness:.18,roughness:.75,side:T.DoubleSide});
  const leatherDark = new T.MeshStandardMaterial({ color:0x2d2521, roughness:.93 });
  
  function part(p,geo,mat,x=0,y=0,z=0) {
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;
  }
  // All listed parts are rigid relative to their shared animated joint.
  // Keep the first part's pivot and draw state; bake once, not per frame.
  function joinRigid(first,...rest) {
    first.updateMatrix();
    const inverse=first.matrix.clone().invert();
    const local=new T.Matrix4();
    const copies=rest.map(o=>{
      o.updateMatrix();
      return o.geometry.clone().applyMatrix4(local.multiplyMatrices(inverse,o.matrix));
    });
    const merged=mergeGeometries([first.geometry,...copies],false);
    for(const g of copies)g.dispose();
    if(!merged)return;
    first.geometry=merged;
    for(const o of rest)o.removeFromParent();
  }
  function node(p,x=0,y=0,z=0) { const g=new T.Group();g.position.set(x,y,z);p.add(g);return g; }
  const dotGeo=new T.SphereGeometry(1,10,8);
  function dot(p,m,x,y,z,sx,sy=sx,sz=sx) {const o=part(p,dotGeo,m,x,y,z);o.scale.set(sx,sy,sz);return o;}
  function cordGeometry(points,r=.018,seg=15) {
    return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),seg,r,6);
  }
  function cord(p,m,points,r,seg) { return part(p,cordGeometry(points,r,seg),m); }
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
  // No helmet or metal face: this is a whole oval melon seated above a gorget.
  const helm=node(body,0,1.716,.026);
  const fruit=part(helm,loft([[-.217,.001,.001,.006],[-.204,.081,.073,.008],[-.180,.136,.122,.009],[-.139,.177,.155,.009],[-.082,.208,.174,.004],[-.016,.220,.182,0],[.051,.215,.178,-.005],[.113,.197,.163,-.010],[.162,.155,.130,-.014],[.198,.096,.088,-.022],[.218,.042,.038,-.025],[.227,.001,.001,-.027]],{sides:48,section:2.06,wrinkle:.013}),headRind);
  fruit.name='Whole striped watermelon'; fruit.rotation.set(-.12,-.29,-.10);
  const stemMount=node(helm,-.022,.214,-.029);
  cord(stemMount,leather,[[0,0,0],[-.018,.034,.002],[-.044,.063,.009],[-.060,.055,.026]],.015,12);
  function leaf(p, m, x,y,z, scale, r) {
    const g=new T.PlaneGeometry(1,1,12,18),a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const v=a.getY(i)+.5,f=a.getX(i),w=Math.sin(Math.PI*v)**.86;
      a.setXYZ(i,f*w*(1+.052*Math.sin(v*24))+v*v*.19,v,.24*Math.sin(Math.PI*v)*(1-1.8*f*f)+.084*Math.sin(v*9)*f);
    }
    a.needsUpdate=true;g.computeVertexNormals();const o=part(p,g,m,x,y,z);o.scale.fromArray(scale);o.rotation.fromArray(r);return o;
  }
  leaf(stemMount,green,-.044,.054,.014,[.058,.079,.058],[.44,-.28,.85]);

  const rib=node(body,0,1.185,0);
  // Convex breastplate and backplate share one solid, articulated shell.
  const cuirass=part(rib,loft([[-.23,.163,.120,.010],[-.19,.174,.128,.010],[-.107,.171,.133,.007],[-.018,.192,.146,.007],[.057,.226,.161,.012],[.154,.254,.157,.005],[.212,.250,.135,-.013],[.257,.204,.118,-.015],[.283,.102,.088,-.005],[.292,.004,.004,-.002]],{sides:44,section:2.42}),steel);
  cuirass.name='Tempered-steel cuirass';
  // Raised center ridge and brass bindings follow the curved steel instead
  // of a flat decal. Upper flare leaves a black gap below the melon.
  // The six tubes are already authored in rib-local coordinates. Keep
  // their original indexed surfaces and combine only matching materials.
  const edgeTubes=[cordGeometry([[0,-.165,.129],[0,-.057,.155],[0,.045,.172],[0,.139,.171],[0,.210,.142]],.010,18)];
  const brassTubes=[];
  for(const sign of [-1,1]){
    brassTubes.push(cordGeometry([[0,.197,.151],[sign*.095,.218,.135],[sign*.161,.246,.094],[sign*.199,.239,.052]],.012,13));
    edgeTubes.push(cordGeometry([[sign*.062,-.175,-.126],[sign*.157,-.088,-.114],[sign*.197,.070,-.120],[sign*.205,.190,-.105]],.010,13));
  }
  edgeTubes.push(cordGeometry([[-.104,.318,.048],[-.064,.328,.084],[0,.329,.096],[.064,.328,.084],[.104,.318,.048]],.009,13));
  part(rib,mergeGeometries(edgeTubes,false),edge);
  const chestBands=part(rib,mergeGeometries(brassTubes,false),brass);
  const collar=part(rib,loft([[.251,.127,.107],[.273,.143,.114],[.313,.127,.101],[.339,.092,.085]],{sides:30,section:2.15}),darkSteel);
  const fauld=loft([[-.393,.213,.158],[-.368,.213,.152],[-.342,.200,.145],[-.298,.192,.135]],{sides:38,section:2.28});
  joinRigid(collar,part(rib,fauld,darkSteel,0,.045,0));
  joinRigid(cuirass,part(rib,fauld,steel,0,.083,0));
  part(rib,loft([[-.257,.191,.138],[-.224,.182,.132],[-.198,.177,.125]],{sides:34,section:2.28}),leather);
  plate(rib,brass,[[-.5,-.42],[-.49,.4],[.5,.4],[.49,-.42]],.100,.083,.023,[0,-.224,.139]);
  const flared=[[-.42,-.49],[-.56,.10],[-.48,.45],[.48,.45],[.55,.1],[.41,-.49],[0,-.58]];
  const shoulderCap=loft([[-.127,.103,.107],[-.075,.133,.131],[-.012,.144,.146],[.054,.121,.129],[.090,.062,.080],[.099,.004,.004]],{sides:28,section:2.35});
  const shoulderLame=loft([[-.071,.101,.100],[-.047,.123,.114],[-.010,.132,.118],[.035,.115,.108]],{sides:24,section:2.20});
  joinRigid(...[-1,1].map(sign=>plate(rib,steel,flared,.148,.179,.022,[sign*.104,-.337,.125],[-.20,sign*.35,sign*.09])));

  const arms=[],feet=[],shins=[],boots=[],soles=[];
  for(const sign of [-1,1]) {
    const sh=node(rib,sign*.249,.225,0);arms.push(sh);
    const capPlate=part(sh,shoulderCap,steel,sign*.038,-.005,0);
    capPlate.rotation.z=sign*.19;
    joinRigid(capPlate,part(sh,shoulderLame,steel,sign*.048,-.095,.004));
    const lowerLame=part(sh,shoulderLame,darkSteel,sign*.036,-.139,.004);
    cord(sh,edge,[[sign*.129,-.057,-.085],[sign*.148,-.062,0],[sign*.120,-.059,.096],[sign*.056,-.071,.127]],.008,14);
    joinRigid(lowerLame,part(sh,loft([[-.274,.042,.050],[-.231,.073,.066,.009],[-.135,.084,.078],[-.027,.062,.061]],{sides:20,section:2.15}),darkSteel));
    const fore=node(sh,sign*.016,-.268,.008);sh.userData.elbow=fore;
    dot(fore,steel,sign*.022,.003,.040,.078,.069,.069);
    const vambrace=part(fore,loft([[-.218,.054,.052,.014],[-.174,.062,.065,.006],[-.087,.078,.081],[-.036,.077,.077], [.009,.057,.056]],{sides:24,section:2.25}),closedPlate);
    vambrace.name='Steel vambrace';
    cord(fore,edge,[[0,-.041,.081],[0,-.102,.078],[0,-.174,.058],[0,-.201,.053]],.008,12);
    dot(fore,leatherDark,0,-.235,.030,.060,.074,.068);
    plate(fore,steel,flared,.090,.096,.012,[sign*.006,-.241,.073],[.18,0,sign*.04]);

    const hip=node(body,sign*.109,.867,.014);feet.push(hip);
    part(hip,loft([[-.318,.047,.052],[-.277,.073,.074,.008],[-.143,.090,.083],[0,.091,.089]],{sides:24,section:2.26}),darkSteel);
    plate(hip,steel,flared,.125,.251,.021,[sign*.002,-.156,.075],[-.06,sign*.07,0]);
    const shin=node(hip,sign*.014,-.314,.016);shins.push(shin);
    const greave=part(shin,loft([[-.426,.056,.067,.018],[-.355,.060,.071,.013],[-.241,.070,.076,.009],[-.141,.091,.089],[-.070,.089,.087,.008],[.008,.062,.065,.016]],{sides:26,section:2.32}),closedPlate);
    greave.name='Steel greave';
    dot(shin,steel,0,-.009,.061,.084,.080,.064);
    cord(shin,edge,[[0,-.085,.099],[0,-.160,.091],[0,-.250,.083],[0,-.379,.081]],.009,12);
    const ankle=node(shin,0,-.425,.044);boots.push(ankle);
    const boot=part(ankle,loft([[-.462,.022,.042,.062],[-.446,.074,.145,.051],[-.402,.082,.161,.058],[-.348,.072,.146,.046],[-.296,.061,.081,.021],[-.279,.053,.055,.012]],{sides:28,section:2.72,wrinkle:.014}),darkSteel,0,.343,-.060);
    soles.push(boot);
    cord(ankle,edge,[[-.057,-.006,.071],[-.030,.008,.089],[.021,.014,.085],[.058,.003,.058]],.008,9);
  }
  const hand=node(arms[1].userData.elbow,.012,-.236,.028);
  const sword=node(hand);
  part(sword,new T.CylinderGeometry(.031,.036,.22,12),leather,0,.018,0);
  const swordPommel=dot(sword,brass,0,-.103,0,.052,.043,.046);
  const crossguard=cord(sword,brass,[[-.143,.183,-.007],[-.069,.147,0],[.012,.135,0],[.084,.149,0],[.143,.202,-.007]],.034,14);
  joinRigid(crossguard,swordPommel);
  const bladeRows=[[.146,-.049,.049,.027],[.31,-.083,.076,.035],[.57,-.083,.080,.028],[.80,-.062,.075,.021],[1.00,-.027,.075,.015],[1.12,.045,.045,.001]];
  const bladeGeo=new T.BufferGeometry(),bp=[],buv=[],bi=[],bladeFaces=[[],[]];
  for(let i=0;i<bladeRows.length;i++){
    const [y,l,r,d]=bladeRows[i],center=(l+r)*.40;
    const ring=[[l,0],[center,d],[r,0],[center,-d]];
    ring.forEach(([x,z],j)=>{bp.push(x,y,z);buv.push(j*.25,i/(bladeRows.length-1));});
    if(i===0)continue;
    for(let j=0;j<4;j++){
      const p=(i-1)*4+j,q=(i-1)*4+(j+1)%4;
      const quad=[p,q,p+4,q,q+4,p+4];
      bi.push(...quad);
      bladeFaces[j%2].push(...quad);
    }
  }
  bladeGeo.setAttribute('position',new T.Float32BufferAttribute(bp,3));
  bladeGeo.setAttribute('uv',new T.Float32BufferAttribute(buv,2));
  // Keep the original normal accumulation order. Both finishes are opaque;
  // draw each finish once instead of submitting every bevel quad separately.
  bladeGeo.setIndex(bi);bladeGeo.computeVertexNormals();
  bladeGeo.setIndex(bladeFaces.flat());
  bladeGeo.addGroup(0,bladeFaces[0].length,0);
  bladeGeo.addGroup(bladeFaces[0].length,bladeFaces[1].length,1);
  part(sword,bladeGeo,[iron,edge]);

  const capeColumns=19,capeRows=21;
  const capeGeo=new T.PlaneGeometry(1,1,capeColumns-1,capeRows-1), cp=capeGeo.attributes.position;
  // Precompute only the time-independent factors in the cloth field. Use
  // doubles until writing each vertex, just as in the original pose formula.
  const capeGrid=new Float64Array(cp.count*5);
  const capeU=Array.from({length:capeColumns},(_,i)=>i/(capeColumns-1)-.5);
  const capeV=Array.from({length:capeRows},(_,j)=>j/(capeRows-1));
  for(let j=0;j<capeRows;j++)for(let i=0;i<capeColumns;i++) {
    const k=5*(j*capeColumns+i),u=capeU[i],v=capeV[j];
    capeGrid[k]=lerp(.34,.53,rise(v))*u-.077*v;
    capeGrid[k+1]=.195-v*(.79+.16*u);
    capeGrid[k+2]=.047*v*v*u;
    capeGrid[k+3]=.032*v**4*Math.cos(u*15);
    capeGrid[k+4]=-.141-.197*v-.092*Math.sin(Math.PI*v)+.042*Math.sin(u*17)*v;
  }
  const capeNormal=capeGeo.attributes.normal;
  const capeFaces=capeGeo.index.array.map(index=>index*3);
  function capeNormals() {
    const p=cp.array,n=capeNormal.array;
    n.fill(0);
    // Same ordered, area-weighted triangle sums and Float32 rounding as
    // BufferGeometry.computeVertexNormals, directly on this fixed grid.
    for(let i=0;i<capeFaces.length;i+=3) {
      const a=capeFaces[i],b=capeFaces[i+1],c=capeFaces[i+2];
      const ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2];
      const vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      n[a]+=x;n[a+1]+=y;n[a+2]+=z;
      n[b]+=x;n[b+1]+=y;n[b+2]+=z;
      n[c]+=x;n[c+1]+=y;n[c+2]+=z;
    }
    for(let i=0;i<n.length;i+=3) {
      const x=n[i],y=n[i+1],z=n[i+2];
      const inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
      n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv;
    }
    capeNormal.needsUpdate=true;
  }
  const cape=part(rib,capeGeo,cloth,-.088,0,0);cape.frustumCulled=false;cape.name='Knight cape';
  const capeDrift={yaw:NaN,x:NaN,z:NaN,side:0};
  function capeTurn(dt,weight,tucked,dead){
    const {x,z}=root.position,yaw=root.rotation.y;
    const jump=Math.hypot(x-capeDrift.x,z-capeDrift.z);
    capeDrift.x=x;capeDrift.z=z;
    if(!Number.isFinite(jump)||jump>1.25||dead){
      capeDrift.yaw=yaw;capeDrift.side=0;return 0;
    }
    const h=Math.min(dt,.10);
    if(tucked){
      // Ease out the hem during the visible fold and don't keep a stale
      // world heading to fling it outward when the knight stands up again.
      capeDrift.yaw=yaw;
      capeDrift.side*=Math.exp(-h/.065);
      return capeDrift.side;
    }
    const e=Math.atan2(Math.sin(capeDrift.yaw-yaw),Math.cos(capeDrift.yaw-yaw));
    capeDrift.yaw=yaw+e*Math.exp(-h/.115);
    // Project the older heading onto the current right axis. Keep the
    // effect lateral so the edge can't swing through the torso from behind.
    const lateral=-.22*Math.sin(Math.max(-Math.PI*.5,Math.min(Math.PI*.5,e)))*rise(weight/.48);
    capeDrift.side=lerp(capeDrift.side,lateral,1-Math.exp(-h/.043));
    return capeDrift.side;
  }
  function clothPose(a,motion,strike,trail=0,gust=0) {
    const yaw=root.rotation.y;
    // The saddle pushes along world -X. A headwind must not push the
    // cape through the torso: only side and rear projections bend the hem.
    const side=-Math.cos(yaw)*.33*gust,back=-Math.max(0,Math.sin(yaw))*.24*gust;
    const lift=.18*Math.abs(side)+.24*Math.abs(back);
    const phaseX=a*3.8,phaseZ=a*4.1,travelBend=.18*motion,strikeBend=.105*strike;
    for(let j=0,i=0,k=0;j<capeRows;j++) {
      const v=capeV[j],vv=v*v,vertical=Math.sin(phaseX-v*3.2),zPhase=phaseZ-v*7.0;
      for(let c=0;c<capeColumns;c++,i++,k+=5) {
        const u=capeU[c];
        cp.setXYZ(i,
          capeGrid[k]+vv*(.053*Math.sin(phaseX+u*4.3-v*4.9)+trail+side),
          capeGrid[k+1]+capeGrid[k+2]*vertical+capeGrid[k+3]+lift*v*v,
          capeGrid[k+4]+vv*(Math.sin(zPhase+u*3.1)*.061-travelBend-strikeBend+back));
      }
    }
    cp.needsUpdate=true;capeNormals();
  }
  joinRigid(chestBands,...[-1,1].map(s=>dot(rib,brass,s*.151,.185,-.139,.034,.035,.016)));
  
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
  tuck.name='Rolling rind';
  body.name='Knight suit';
  // Support height of the actual hull projected into the rolling plane.
  // Contact's forward speed about X is -omega * support. Integrate that
  // support to map distance to angle, rather than assuming a round wheel.
  const samples=720,angleStep=TAU/samples;
  const supportByAngle=new Float64Array(samples+1), arcDistance=new Float64Array(samples+1);
  for(let j=0;j<=samples;j++){
    const r=j*angleStep,cr=Math.cos(r),sr=Math.sin(r);
    let support=0;
    for(let i=0;i<vertices.count;i++)support=Math.max(support,-cr*vertices.getY(i)+sr*vertices.getZ(i));
    supportByAngle[j]=support;
    if(j)arcDistance[j]=arcDistance[j-1]+.5*(supportByAngle[j-1]+support)*angleStep;
  }
  const circumference=arcDistance[samples];
  function rollInterval(d){
    const passes=Math.floor(d/circumference),end=d-passes*circumference;
    let lo=0,hi=samples;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(arcDistance[mid]<end)lo=mid;else hi=mid;}
    const f=(end-arcDistance[lo])/(arcDistance[hi]-arcDistance[lo]);
    return [(passes*samples+lo+f)*angleStep,lerp(supportByAngle[lo],supportByAngle[hi],f)];
  }
  const cloakCycle={lastDistance:NaN,lastDodge:-1,rindDistance:0};
  const curlAnchor=new T.Vector3();
  tuck.visible=false;
  clothPose(0,0,0);
  const state={stride:0,weight:0,guard:0,sprint:0};
  // The attack is a connected weight shift, not two additive sine poses.
  // Columns: time, load, drive, torso yaw, sword-arm pitch/yaw/roll,
  // elbow pitch, blade direction relative to the player's facing.
  // .30–.52 is a visible path through the target lane, NOT a hit guarantee.
  const cuts=[
    [0,    0,   0,    0,     0,    0,    0,    0,    0,    0,    1],
    [.105,.43,  0,  .30,   .19,  .12,  .29, -.37,  .76,  .58, -.28],
    [.225,  1,  0,  .63,   .28,  .10,  .62, -.67,  .84,  .53, -.39],
    [.285,.74,.12,  .41,  -.16,  .10,  .65, -.51,  .92,  .30,  .28],
    [.335,.13,.75, -.10,  -.76,  .09,  .51, -.12,  .62,  .14,  .77],
    [.425,  0,  1, -.48, -1.17,  .03,  .20,  .16, -.19, -.11,  .98],
    [.54,   0,.77, -.68,  -.99, -.16, -.12, -.08, -.70, -.28,  .61],
    [.67,   0,.55, -.61,  -.79, -.19, -.22, -.28, -.86, -.35,  .32],
    [.79,   0,.26, -.28,  -.40, -.10, -.10, -.20, -.56, -.23,  .55],
    [1,     0,   0,   0,     0,    0,    0,    0,    0,    0,    1]
  ];
  const attackPose=new Float32Array(cuts[0].length);
  const bladeAxis=new T.Vector3(0,1,0), aimedBlade=new T.Vector3(), currentBlade=new T.Vector3();
  const handInverse=new T.Quaternion(), swordAim=new T.Quaternion();
  const guardBladeY=new T.Vector3(-.77,.53,.36).normalize();
  const guardBladeZ=new T.Vector3(0,0,1).addScaledVector(guardBladeY,-guardBladeY.z).normalize();
  const guardBladeX=new T.Vector3().crossVectors(guardBladeY,guardBladeZ);
  const guardBlade=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(guardBladeX,guardBladeY,guardBladeZ));
  // Carry the blade outside the right hip, trailing rather than making
  // each stride read as a raised strike. The target lives in player space.
  const sprintBladeY=new T.Vector3(.53,.16,-.83).normalize();
  const sprintBladeZ=new T.Vector3(0,1,0).addScaledVector(sprintBladeY,-sprintBladeY.y).normalize();
  const sprintBladeX=new T.Vector3().crossVectors(sprintBladeY,sprintBladeZ);
  const sprintBlade=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(sprintBladeX,sprintBladeY,sprintBladeZ));
  function poseCut(a){
    let i=1;
    while(i<cuts.length-1 && a>cuts[i][0])i++;
    const l=cuts[i-1],r=cuts[i],f=rise((a-l[0])/(r[0]-l[0]));
    for(let j=1;j<attackPose.length;j++)attackPose[j]=lerp(l[j],r[j],f);
    return attackPose;
  }
  // Collision/ground pose only reads the sole chains. The renderer later
  // updates the whole knight once; there is no need to traverse the cape,
  // weapon and armor on every IK pass.
  function updateSoleMatrices(){
    soles[0].updateWorldMatrix(true,false);
    soles[1].updateWorldMatrix(true,false);
  }
  const legIntent=[{},{}], ankleWorld=new T.Vector3(), solePoint=new T.Vector3();
  const heelA=new T.Vector3(),heelB=new T.Vector3();
  const bound=(x,abs)=>Math.max(-abs,Math.min(abs,x));
  const legA=.314,legB=.425;
  // The sole is a loft. Sample the low heel/toe rings and their perimeter,
  // not the ankle pivot: a pitched boot can be below ground at just one end.
  const soleContact=soles.map(({geometry:g})=>{
    const a=g.attributes.position,indices=[];
    for(let i=0;i<a.count;i+=2)if(a.getY(i)<=-.346)indices.push(i);
    return indices;
  });
  const travel={x:NaN,z:NaN,phase:0,blend:0,speed:0,duty:.5,dx:0,dz:1,
    feet:[{},{}]};
  function advanceTravel(active,dt){
    const x=root.position.x,z=root.position.z;
    const dx=x-travel.x,dz=z-travel.z,delta=Math.hypot(dx,dz);
    travel.x=x;travel.z=z;
    if(!active||!Number.isFinite(delta)||delta>1.26){
      travel.phase=0;travel.speed=0;travel.blend=0;
      for(const shoe of travel.feet)shoe.phase=undefined;
      return;
    }
    travel.speed=lerp(travel.speed,delta/Math.max(dt,.001),1-Math.exp(-dt*20));
    const run=rise((travel.speed-1.4)/4.15);
    travel.duty=lerp(.56,.34,run);
    travel.dt=dt;
    travel.strideLength=lerp(.91,1.61,run);
    travel.phase=(travel.phase+delta/travel.strideLength)%1;
    travel.blend=rise(travel.speed/.97);
    if(delta>.001){travel.dx=dx/delta;travel.dz=dz/delta;}
    if(travel.blend<.001)for(const shoe of travel.feet)shoe.phase=undefined;
  }
  function planTravel(i,phase,duty,planted,intent){
    const foot=travel.feet[i],sign=i?1:-1,x=root.position.x,z=root.position.z,a=root.rotation.y;
    const c=Math.cos(a),s=Math.sin(a),side=sign*.136,lead=lerp(.205,.277,rise(travel.speed/5.55));
    const targetX=x+side*c+travel.dx*lead,targetZ=z-side*s+travel.dz*lead;
    // Remaining distance, not wall time, predicts touchdown. On a straight
    // the landing target stops moving; on bends it can smoothly re-aim
    // during swing and then stays in the world until toe-off.
    if(foot.phase===undefined||phase<foot.phase)foot.earlyAt=undefined;
    if(planted&&foot.planted&&foot.phase!==undefined&&phase>=foot.phase&&foot.earlyAt===undefined){
      const wx=foot.x-x,wz=foot.z-z;
      if(Math.abs(c*wx-s*wz-side)>.28||Math.abs(s*wx+c*wz-feet[i].position.z)>.403)
        foot.earlyAt=phase;
    }
    if(foot.earlyAt!==undefined){
      // A sharp pivot can make the next point unreachable. Lift the shoe
      // earlier rather than scraping its old contact sideways through the turn.
      planted=false;
      const turnProgress=(phase-foot.earlyAt)/(1-foot.earlyAt);
      const lift=.13*Math.sin(Math.PI*turnProgress)*travel.blend;
      intent.y+=lift-intent.lift;
      intent.lift=lift;
      intent.swingPitch=.10*Math.sin(turnProgress*TAU);
    }
    intent.planted=planted;
    const start=foot.earlyAt??duty;
    const easing=rise((phase-start)/(1-start));
    if(foot.phase===undefined){
      const drift=planted?lead-phase/duty*lead*2:-lead;
      foot.fromX=foot.x=x+side*c+travel.dx*drift;
      foot.fromZ=foot.z=z-side*s+travel.dz*drift;
      foot.landX=targetX;
      foot.landZ=targetZ;
    }else if(planted&&!foot.planted){
      foot.x=foot.fromX=foot.landX;
      foot.z=foot.fromZ=foot.landZ;
    }else if(!planted&&foot.planted){
      foot.fromX=foot.x;
      foot.fromZ=foot.z;
      foot.landX=targetX+(1-phase)*travel.strideLength*travel.dx;
      foot.landZ=targetZ+(1-phase)*travel.strideLength*travel.dz;
    }
    if(!planted){
      const remaining=(1-phase)*travel.strideLength;
      const follow=1-Math.exp(-travel.dt*26);
      foot.landX=lerp(foot.landX,targetX+remaining*travel.dx,follow);
      foot.landZ=lerp(foot.landZ,targetZ+remaining*travel.dz,follow);
      foot.x=lerp(foot.fromX,foot.landX,easing);
      foot.z=lerp(foot.fromZ,foot.landZ,easing);
    }
    foot.phase=phase;foot.planted=planted;
    const wx=foot.x-x,wz=foot.z-z;
    const localX=c*wx-s*wz,localZ=s*wx+c*wz;
    intent.z=lerp(intent.z,bound(localZ-feet[i].position.z,.387),travel.blend);
    intent.lateral=bound(localX-feet[i].position.x-sign*.014,.235)*travel.blend;
    intent.anchorX=x+(feet[i].position.x+sign*.014+intent.lateral)*c+(feet[i].position.z+intent.z)*s;
    intent.anchorZ=z-(feet[i].position.x+sign*.014+intent.lateral)*s+(feet[i].position.z+intent.z)*c;
  }
  function solveTerrainLeg(i,intent){
    const {z,y,pitch,bank,lateral=0}=intent, sign=i?1:-1;
    const rollFix=lateral===0?0:Math.atan2(lateral,-y);
    const reach=Math.min(.737,Math.hypot(y,z,lateral));
    const knee=Math.acos(Math.max(-1,Math.min(1,(reach*reach-legA*legA-legB*legB)/(2*legA*legB))));
    const thigh=Math.atan2(-z,Math.hypot(y,lateral))-Math.atan2(legB*Math.sin(knee),legA+legB*Math.cos(knee));
    feet[i].rotation.set(thigh,sign*.04,sign*.025+rollFix,Math.abs(lateral)>1e-7?'ZXY':'XYZ');
    shins[i].rotation.x=knee;
    boots[i].rotation.set(-(thigh+knee)+pitch-body.rotation.x,0,bank-body.rotation.z-sign*.025-rollFix);
  }
  function groundPose(ground,weight,rest,unfoldSupport=1){
    const yaw=root.rotation.y, sx=Math.sin(yaw),cx=Math.cos(yaw),x=root.position.x,z=root.position.z;
    const df=(ground(x+.32*sx,z+.32*cx)-ground(x-.32*sx,z-.32*cx))/.64;
    const dc=(ground(x+.26*cx,z-.26*sx)-ground(x-.26*cx,z+.26*sx))/.52;
    const strength=rise((Math.hypot(df,dc)-.016)/.125)*unfoldSupport;
    const support=Math.max(strength,travel.blend);
    if(!support)return;
    // Lean slightly into the slope, with a lowered pelvis that leaves reach
    // for the downhill foot instead of locking the knee straight at touchdown.
    const initialDrop=support*(.044+.077*weight+travel.blend*(.010+.009*weight));
    body.position.y-=initialDrop;
    body.rotation.x+=bound(df*.29,.13)*strength;
    body.rotation.z-=bound(dc*.22,.09)*strength;
    updateSoleMatrices();
    for(let i=0;i<2;i++){
      const intent=legIntent[i];
      ankleWorld.setFromMatrixPosition(boots[i].matrixWorld);
      const X=ankleWorld.x,Z=ankleWorld.z;
      const toe=ground(X+sx*.145,Z+cx*.145),heel=ground(X-sx*.115,Z-cx*.115);
      const outer=ground(X+cx*.073,Z-sx*.073),inner=ground(X-cx*.073,Z+sx*.073);
      const polish=intent.planted?1:lerp(.46,1,rest);
      intent.pitch=-Math.atan(bound((toe-heel)/.26,.60))*polish*strength+intent.swingPitch*(1-strength);
      intent.bank=Math.atan(bound((outer-inner)/.146,.52))*polish*strength;
      intent.y+=initialDrop;
    }
    const passes=travel.blend>.001||rest>0?5:3;
    for(let pass=0;pass<passes;pass++){
      for(let i=0;i<2;i++)solveTerrainLeg(i,legIntent[i]);
      if(pass===passes-1)break;
      updateSoleMatrices();
      let extraDrop=0;
      for(let i=0;i<2;i++){
        const intent=legIntent[i],mesh=soles[i],v=mesh.geometry.attributes.position;
        let gap=Infinity;
        for(const j of soleContact[i]){
          solePoint.fromBufferAttribute(v,j).applyMatrix4(mesh.matrixWorld);
          gap=Math.min(gap,solePoint.y-ground(solePoint.x,solePoint.z));
        }
        if(intent.planted&&travel.blend>.95){
          // The slope and pelvis correction can change the final XZ of a
          // bent leg. Close that residual against the same frozen contact.
          solePoint.fromBufferAttribute(v,0).applyMatrix4(mesh.matrixWorld);
          const dx=intent.anchorX-solePoint.x,dz=intent.anchorZ-solePoint.z;
          intent.lateral=bound(intent.lateral+bound((cx*dx-sx*dz)*.70,.075),.285);
          intent.z=bound(intent.z+bound((sx*dx+cx*dz)*.70,.075),.425);
        }
        const clearance=.012+(intent.planted?0:intent.lift*.74*(1-rest));
        const delta=bound((clearance-gap)*support,.16);
        // While moving, a swing foot only corrects impending clipping.
        // As travel settles, lower it even if the gait stopped mid-swing.
        const plantedWeight=intent.planted?1:rest;
        intent.y+=delta>0?delta:delta*plantedWeight;
        if(plantedWeight>0&&pass===0&&delta<0){
          const maxReach=Math.sqrt(Math.max(.01,.734**2-intent.z**2-(intent.lateral??0)**2));
          extraDrop=Math.max(extraDrop,(-intent.y-maxReach)*plantedWeight);
        }
      }
      extraDrop=Math.min(.12,extraDrop);
      if(extraDrop>0){
        body.position.y-=extraDrop;
        legIntent[0].y+=extraDrop;legIntent[1].y+=extraDrop;
      }
    }
  }
  // The planted heel owns its world-space anchor. When the boots pass
  // close together on a fast pivot, lift only the swinging one over it.
  function clearPivotBoot(){
    updateSoleMatrices();
    heelA.fromBufferAttribute(soles[0].geometry.attributes.position,0).applyMatrix4(soles[0].matrixWorld);
    heelB.fromBufferAttribute(soles[1].geometry.attributes.position,0).applyMatrix4(soles[1].matrixWorld);
    const a=legIntent[0],b=legIntent[1];
    if(a.planted&&b.planted)return;
    // In flight, keep the foot nearest touchdown on its original arc.
    // Selecting by current height can swap feet in a single frame.
    const swing=a.planted?1:b.planted?0:a.phase<b.phase?0:1;
    const planar=Math.hypot(heelA.x-heelB.x,heelA.z-heelB.z);
    const vertical=Math.abs(heelA.y-heelB.y);
    const lift=rise((.52-planar)/.25)*rise((.24-vertical)/.12)*rise(turnClearance/.08)*.155;
    if(lift>.0001){
      legIntent[swing].y+=lift;
      solveTerrainLeg(swing,legIntent[swing]);
    }
  }
  let turnClearance=0, rollTravelFade=1, previousFacing=NaN, rollEntryYaw=0, previousCut=-1, rollCut=-1;
  let rollBrace=0,strikeBrace=0,priorBrace=0,rollGuardPending=0,rollGuardAge=0,rollGuardVisual=-1;
  const yawAxis=new T.Vector3(0,1,0), entryTurn=new T.Quaternion();
  function update({time=0,dt=1/60,move=0,attack=-1,airCut=false,runCut=false,guard=false,guardImpact=false,guardCatch=false,guardBreak=-1,sprint=false,dodge=-1,backstep=-1,jump=-1,verticalSpeed=0,land=-1,rollAngle=0,distance=NaN,ground,hit=-1,hurtSourceX=0,hurtSourceZ=0,dead=false,wind=0}={}) {
    move=cap(move);
    // The simulation already owns guard, stamina and parry timing. This
    // blend only shows its held stance; it cannot queue or extend a block.
    const guardable=attack<0&&dodge<0&&backstep<0&&jump<0&&!dead;
    if(!guardable)state.guard=0;
    else state.guard=lerp(state.guard,guard?1:0,1-Math.exp(-Math.min(dt,.065)*(guard?17:21)));
    // A confirmed catch finishes the visual guard raise on this frame,
    // even if a very short tap was released between fixed ticks.
    if(guardable&&guardImpact)state.guard=Math.max(.84,state.guard);
    // On a failed catch, the blade yields before ordinary guard recovery.
    // A confirmed catch still owns the contact frame if hits share a render.
    const crush=guardBreak<0||guardImpact?0:rise(guardBreak/.042)*(1-rise((guardBreak-.075)/.125));
    // A dodge can finish one fixed tick before held guard is eligible.
    // Accelerate the visible raise out of the opening pose. The original
    // guard clock still owns contact and a confirmed catch stays immediate.
    const poseDt=Math.min(dt,.065);
    if(dodge<0&&cloakCycle.lastDodge>=0)rollGuardPending=.058;
    if(!guardable||guardImpact||guardCatch||hit>=0){
      rollGuardPending=0;rollGuardAge=0;rollGuardVisual=-1;
    }else if(!guard){
      rollGuardPending=Math.max(0,rollGuardPending-poseDt);
    }else if(rollGuardPending>0){
      rollGuardVisual=0;rollGuardAge=0;rollGuardPending=0;
    }
    if(rollGuardVisual>=0){
      if(guard){
        // Integrate the eased raise rate so the acceleration is not tied
        // to presentation rate. Do not catch up in one late frame.
        const tau=.055,next=rollGuardAge+poseDt;
        const advance=poseDt-tau*(Math.exp(-rollGuardAge/tau)-Math.exp(-next/tau));
        rollGuardVisual=lerp(rollGuardVisual,1,1-Math.exp(-17*advance));
        rollGuardAge=next;
      }else{
        rollGuardVisual*=Math.exp(-21*poseDt);
        rollGuardAge=0;
      }
      if(Math.abs(state.guard-rollGuardVisual)<.001)rollGuardVisual=-1;
    }
    const brace=(rollGuardVisual<0?state.guard:Math.min(state.guard,rollGuardVisual))*(1-.68*crush);
    // Starting a roll already releases the gameplay block. Let the last
    // visible brace fold into the roll instead of snapping the raised blade.
    if(dodge>=0&&cloakCycle.lastDodge<0)rollBrace=priorBrace;
    const carryGuard=dodge>=0&&!guard&&attack<0&&!dead&&jump<0?rollBrace*(1-rise(dodge/.17)):0;
    const bracing=Math.max(brace>.001?brace:0,carryGuard);
    // A new cut (including a chained cut that wrapped between two renders)
    // owns its own entry pose. Carry the released brace only during loading.
    if(attack>=0&&(previousCut<0||attack<previousCut))strikeBrace=priorBrace;
    const cutBrace=attack>=0&&!guard&&dodge<0&&hit<0&&!airCut&&!runCut&&!dead
      ?strikeBrace*(1-rise(attack/.18)):0;
    priorBrace=dodge<0?brace:0;
    // Only actually moving forward at sprint speed should lean into a run.
    // Hard-priority gestures never inherit a residual sprint rotation.
    const canSprintPose=guardable&&!guard&&!bracing&&hit<0&&land<0;
    if(!canSprintPose)state.sprint=0;
    else state.sprint=lerp(state.sprint,sprint?1:0,1-Math.exp(-Math.min(dt,.065)*(sprint?15:20)));
    const running=state.sprint>.001?state.sprint:0;
    state.weight=lerp(state.weight,move,1-Math.exp(-Math.min(dt,.06)*17));
    state.stride=(state.stride+dt*(5.4+5.4*state.weight)*state.weight)%TAU;
    const walkingDistrict=typeof ground==='function'&&!dead&&dodge<0&&jump<0&&attack<0&&hit<0;
    advanceTravel(walkingDistrict,dt);
    // A free roll has residual motion, but travel's foot locks were reset
    // every frame of the tuck. Hand the stride over from the unfolding pose
    // instead of snapping to a freshly initialized walk cycle. A roll that
    // has stopped at a wall does not start a walking transition.
    if(walkingDistrict&&cloakCycle.lastDodge>=0&&travel.speed>.42){
      rollTravelFade=0;
      travel.phase=state.stride/TAU;
    }else rollTravelFade=walkingDistrict?Math.min(1,rollTravelFade+dt/.14):1;
    let weight=walkingDistrict?Math.min(1,travel.speed/5.3):state.weight;
    let stride=walkingDistrict?travel.phase*TAU:state.stride;
    if(rollTravelFade<1){
      const handoff=rise(rollTravelFade),from=state.stride/TAU;
      const difference=(travel.phase-from+1.5)%1-.5;
      weight=lerp(state.weight,weight,handoff);
      stride=((from+difference*handoff+1)%1)*TAU;
      travel.duty=lerp(.57,travel.duty,handoff);
      travel.blend*=handoff;
    }
    const cycle=Math.sin(stride),v=Math.cos(stride);
    const tuckUp=dodge>=0 && dodge<1 && !dead;
    const observed=Math.max(0,distance-cloakCycle.lastDistance);
    const newRoll=cloakCycle.lastDodge<0 || dodge<cloakCycle.lastDodge;
    if(tuckUp){
      if(newRoll){
        const diff=previousFacing-root.rotation.y;
        rollEntryYaw=Number.isFinite(diff)?Math.atan2(Math.sin(diff),Math.cos(diff)):0;
        // A render can miss the exact simulation tick at which Shift starts.
        // Bound its initial sample by the gameplay angle for that prefix;
        // every subsequent update is driven by actual displacement only.
        const approx=.52*Math.max(0,rollAngle);
        cloakCycle.rindDistance=Number.isFinite(observed)?Math.min(observed,approx):approx;
      }else if(Number.isFinite(observed))cloakCycle.rindDistance+=observed;
      else cloakCycle.rindDistance=.52*Math.max(0,rollAngle);
    }
    // Activate on the rotation, not on a key or a sprint flag. Keep the
    // window through the crossing step, then fade it out on the new heading.
    const facingStep=root.rotation.y-previousFacing;
    const turnRate=Math.abs(Math.atan2(Math.sin(facingStep),Math.cos(facingStep)))/Math.max(.001,dt);
    if(!walkingDistrict||travel.blend<.05)turnClearance=0;
    else if(turnRate>26&&travel.speed>2.1)turnClearance=.29;
    else turnClearance=Math.max(0,turnClearance-dt);
    previousFacing=dead?NaN:root.rotation.y;
    cloakCycle.lastDistance=distance;
    cloakCycle.lastDodge=tuckUp?dodge:-1;
    const entering=rise(dodge/.236),leaving=rise((dodge-.69)/.30);
    const blend=tuckUp?entering*(1-leaving):0;
    const coil=tuckUp?rise((dodge-.048)/.168)*(1-rise((dodge-.755)/.222)):0;
    const shell=coil>.002;
    tuck.visible=shell;
    body.visible=blend<.995;
    body.scale.set(1-.78*blend,1-.89*blend,1-.78*blend);
    body.position.z=-.23*blend;
    helm.position.y=1.716-.244*blend;
    helm.position.z=.026-.147*blend+.061*running;
    helm.scale.setScalar(1-.67*coil);
    sword.scale.setScalar(1-.62*blend);
    // Simulation cancels the strike immediately. Release the last visible
    // sword pose into the tuck instead of snapping the blade to idle.
    // Keep the swing twist, not the lunge; taper out before the low follow-through.
    if(tuckUp&&newRoll)rollCut=previousCut;
    previousCut=attack>=0?cap(attack):-1;
    const carry=previousCut<0&&tuckUp&&rollCut>=0?(1-rise(dodge/.139))*(1-rise((rollCut-.429)/.052)):0;
    const a=carry>0?rollCut:previousCut;
    const [,load,strike,turn,upperX,upperY,upperZ,elbowX,bladeX,bladeY,bladeZ]=poseCut(Math.max(0,a));
    const draw=carry>0?0:load,sweep=carry>0?0:strike;
    const cutWeight=carry>0?carry:1;
    const airWind=airCut&&a>=0?rise(a/.18)*(1-rise((a-.18)/.17)):0;
    const attackBlend=a<0?0:rise(a/.125)*(1-rise((a-.71)/.29))*cutWeight;
    const airborne=jump>=0&&!dead;
    const runLean=runCut&&a>=0&&!airborne&&!tuckUp&&!dead?rise(a/.14)*(1-rise((a-.38)/.31)):0;
    body.position.z+=.083*runLean;
    const tuckKnees=airborne?rise(jump/.095)*(.30+.70*rise((verticalSpeed+4.2)/7)):0;
    const spring=land>=0&&!dead?Math.sin(Math.PI*cap(land/.16)):0;
    const stepLean=backstep<0?0:Math.sin(Math.PI*cap(backstep));
    const recoil=hit<0?0:Math.sin(Math.PI*cap(hit))*Math.exp(-1.9*cap(hit));
    body.position.y=.018*Math.sin(time*2.35)+(Math.abs(v)-.38)*.024*weight-.059*weight-.088*blend+.50*blend*blend-.074*draw-.098*sweep-.048*stepLean-.09*spring-.036*runLean;
    body.rotation.set((.068*weight)*(1-blend)+1.22*blend-.13*recoil-.035*draw+.10*sweep-.14*stepLean+.19*tuckKnees+.12*spring+.12*runLean,0,dead?1.46:.052*draw-.045*sweep);
    // Movement takes its new direction immediately. Keep the visible suit's
    // old heading through the first instant, then turn as it folds into the
    // rind. The separate rolling shell always follows the real roll heading.
    const entryYaw=tuckUp?rollEntryYaw*(1-rise(dodge/.215)):0;
    if(entryYaw!==0){
      body.quaternion.premultiply(entryTurn.setFromAxisAngle(yawAxis,entryYaw));
      body.position.x=body.position.z*Math.sin(entryYaw);
      body.position.z*=Math.cos(entryYaw);
    }else body.position.x=0;
    if(dead)body.position.y=.34;
    // Rotate only the upper body away from the landed blow. Use the
    // captured world direction even if the player turns during recovery.
    // The existing frontal pose (including the hips and feet) is unchanged.
    let hurtPitch=0,hurtRoll=0;
    if(recoil>0&&!dead&&(hurtSourceX||hurtSourceZ)){
      const cs=Math.cos(root.rotation.y),sn=Math.sin(root.rotation.y);
      const front=Math.max(-1,Math.min(1,sn*hurtSourceX+cs*hurtSourceZ));
      hurtPitch=.28*recoil*(1-front);
      hurtRoll=.49*recoil*(cs*hurtSourceX-sn*hurtSourceZ);
    }
    rib.rotation.set(.06*weight-.10*draw+.13*sweep-.15*recoil+.17*running+hurtPitch,turn*cutWeight+.078*weight*cycle*(1-.75*attackBlend),.044*v*weight+.095*draw-.11*sweep+hurtRoll);
    helm.rotation.set(-.048*Math.sin(time*2.1)+.055*draw+.064*sweep-.10*running,.073*cycle*weight-turn*cutWeight*.58,-.038*v*weight);
    for(let i=0;i<2;i++){
      const sign=i?1:-1,p=sign*cycle;
      // A planted phase moves the contact straight back; the swing
      // accelerates forward above it. Solve the two links to that target.
      const phase=(stride/TAU+i*.5)%1, shoe=travel.feet[i];
      // Deceleration widens the next stance; it must not plant a boot
      // already in swing. Use one boundary for both lift and contact.
      if(shoe.phase===undefined||phase<shoe.phase)shoe.cycleDuty=travel.duty;
      const duty=walkingDistrict?shoe.cycleDuty:.57, planted=phase<duty;
      const walkT=planted?phase/duty:(phase-duty)/(1-duty);
      const groundStepZ=weight*(planted?lerp(.25,-.25,walkT):lerp(-.25,.25,rise(walkT)))*(1-.9*attackBlend)
        -sign*(.06*draw+.135*sweep+.085*runLean);
      const groundLift=planted?0:.17*Math.sin(walkT*Math.PI)*weight*(1-.9*attackBlend)*(1-blend);
      const stepZ=airborne?tuckKnees*(i===0?.24:-.16):groundStepZ;
      const lift=airborne?tuckKnees*(i===0?.22:.14):groundLift;
      const a1=.314,a2=.425, targetY=-.735-body.position.y+lift+.137*blend;
      const scaled=Math.min(.737,Math.hypot(targetY,stepZ));
      const knee=Math.acos(Math.max(-1,Math.min(1,(scaled*scaled-a1*a1-a2*a2)/(2*a1*a2))));
      const thigh=Math.atan2(-stepZ,-targetY)-Math.atan2(a2*Math.sin(knee),a1+a2*Math.cos(knee));
      feet[i].rotation.set(thigh,sign*.04,sign*.025,'XYZ');
      shins[i].rotation.x=knee;
      boots[i].rotation.set(-(thigh+knee)+(planted?0:.19*Math.sin(walkT*TAU)*weight),0,0);
      feet[i].position.y=.867;
      const intent=legIntent[i];
      intent.phase=phase;
      intent.z=stepZ;intent.y=targetY;intent.lift=lift;intent.planted=planted;intent.lateral=0;
      intent.swingPitch=planted?0:.19*Math.sin(walkT*TAU)*weight;
      if(walkingDistrict&&travel.blend>.001)planTravel(i,phase,duty,planted,intent);
      soles[i].userData.travelSupport=walkingDistrict&&travel.blend>.95&&intent.planted;
      arms[i].rotation.set(-p*.34*weight-.46*blend+(i===0?-.38:.26)*tuckKnees,sign*.10,sign*(.18+.03*weight+.28*tuckKnees));
      arms[i].userData.elbow.rotation.set(-.28-Math.max(0,p)*.43*weight-.92*blend,-sign*.03,sign*.04);
    }
    if(body.visible&&!dead&&!airborne) {
      updateSoleMatrices();
      let bottom=Infinity;
      for (const mesh of soles) {
        const mat=mesh.matrixWorld.elements, pos=mesh.geometry.attributes.position;
        // The bottom rings include the heel and toe, not just a pivot.
        for(let i=0;i<pos.count;i++){
          if(pos.getY(i)>-.346)continue;
          bottom=Math.min(bottom,mat[1]*pos.getX(i)+mat[5]*pos.getY(i)+mat[9]*pos.getZ(i)+mat[13]);
        }
      }
      body.position.y+=(1-blend)*Math.max(-.026,Math.min(.045,.004-(bottom-root.matrixWorld.elements[13])));
    }
    const unfolding=tuckUp&&typeof ground==='function'?rise((dodge-.825)/.148):0;
    if(unfolding>0){
      // Plant the opening pose on the slope before locomotion takes over.
      // Preserve the independent rind transform as it disappears.
      if(shell){
        body.updateMatrix();
        curlAnchor.copy(helm.position).applyMatrix4(body.matrix);
      }
      const rest=(1-rise((state.weight*5.3-.025)/.55))*unfolding;
      groundPose(ground,weight,rest,unfolding);
    }
    if(walkingDistrict){
      const rest=(1-rise((travel.speed-.025)/.55))*rise(rollTravelFade);
      groundPose(ground,weight,rest);
      if(turnClearance>0)clearPivotBoot();
    }
    arms[1].rotation.x+=upperX*cutWeight-.32*airWind;
    arms[1].rotation.y+=upperY*cutWeight;
    arms[1].rotation.z+=upperZ*cutWeight;
    arms[1].userData.elbow.rotation.x+=elbowX*cutWeight;
    arms[0].rotation.x+=-.27*draw+.30*sweep;
    arms[0].rotation.z+=.12*draw-.15*sweep;
    if(running){
      const a=arms[1].rotation,e=arms[1].userData.elbow.rotation;
      a.x=lerp(a.x,.25-.17*cycle,running);
      a.z=lerp(a.z,.28,running);
      e.x=lerp(e.x,-.56,running);
      arms[0].rotation.x+=(-.11+.11*cycle)*running;
      arms[0].userData.elbow.rotation.x-=.27*running;
    }
    const armBrace=Math.max(bracing,cutBrace);
    if(armBrace){
      // The weapon hand rises forward; the offhand supports the stance
      // without pretending to grip the blade. Feet keep their solved gait.
      for(const [i,x,y,z,ex,ey,ez] of [[0,-.55,-.15,-.22,-.85,.03,-.04],[1,-.38,.05,.12,-1.09,-.04,.025]]){
        const a=arms[i].rotation,e=arms[i].userData.elbow.rotation;
        a.set(lerp(a.x,x,armBrace),lerp(a.y,y,armBrace),lerp(a.z,z,armBrace));
        e.set(lerp(e.x,ex,armBrace),lerp(e.y,ey,armBrace),lerp(e.z,ez,armBrace));
      }
    }
    sword.rotation.set(-.18-.33*weight,.58,-.80);
    if(attackBlend>0||bracing||running||cutBrace){
      // Aim the blade in player space so no compounded shoulder/wrist Euler
      // angle can pull the knife backward through the strike's contact lane.
      handInverse.copy(body.quaternion).multiply(rib.quaternion).multiply(arms[1].quaternion)
        .multiply(arms[1].userData.elbow.quaternion).multiply(hand.quaternion).invert();
      if(bracing){
        // The diagonal reads as a blade rather than an edge-on sliver.
        swordAim.copy(handInverse);
        if(carryGuard>.001&&entryYaw!==0)swordAim.multiply(entryTurn.setFromAxisAngle(yawAxis,entryYaw));
        swordAim.multiply(guardBlade);
      }else if(running){
        swordAim.copy(handInverse).multiply(sprintBlade);
      }else{
        currentBlade.copy(bladeAxis).applyQuaternion(sword.quaternion);
        aimedBlade.set(bladeX,bladeY+.81*airWind,bladeZ).normalize();
        if(carry>0&&entryYaw!==0)aimedBlade.applyAxisAngle(yawAxis,entryYaw);
        aimedBlade.applyQuaternion(handInverse);
        swordAim.setFromUnitVectors(currentBlade,aimedBlade).multiply(sword.quaternion);
      }
      sword.quaternion.slerp(swordAim,bracing||attackBlend||running);
      if(cutBrace)sword.quaternion.slerp(swordAim.copy(handInverse).multiply(guardBlade),cutBrace);
    }
    if(shell){
      const [r,support]=rollInterval(cloakCycle.rindDistance);
      // At either end the small rind sits inside the moving head volume;
      // only the full shell lives on the support plane. No second fruit at
      // the feet when the knight is already coming upright.
      if(unfolding===0){
        body.updateMatrix();
        curlAnchor.copy(helm.position).applyMatrix4(body.matrix);
      }
      const toHead=Math.pow(1-coil,1.18),contactY=support*coil+.013;
      tuck.scale.setScalar(coil);
      tuck.position.set(curlAnchor.x*toHead,lerp(contactY,Math.max(contactY,curlAnchor.y),toHead),curlAnchor.z*toHead);
      tuck.rotation.x=r;
      // The distance-to-angle table uses a flat plane. Keep that roll and
      // solve only vertical render support over the real terrain footprint.
      // Fade out as the shell moves back into the unfolding knight.
      const supportWeight=rise((coil-.58)/.36);
      // The leading edge can reach an uphill bank while the small rind is
      // still closing. Only lift an already buried hull, never pull the
      // emerging rind toward level ground or affect the unfolding pose.
      const earlySupport=dodge<.24?rise((coil-.25)/.35):0;
      if(typeof ground==='function'&&(supportWeight>0||earlySupport>0)){
        const {x,y,z}=root.position, yaw=root.rotation.y;
        const cs=Math.cos(r),sn=Math.sin(r),cy=Math.cos(yaw),sy=Math.sin(yaw);
        let clearance=Infinity;
        // Before full support, probe a subset of the hull. Its minimum
        // can only request less lift than the exact hull check; it catches
        // abrupt banks without making every roll do a second dense scan.
        const stride=supportWeight>0?1:4;
        for(let i=0;i<vertices.count;i+=stride){
          const a=vertices.getX(i)*coil+tuck.position.x,b=vertices.getY(i),c=vertices.getZ(i);
          const d=(sn*b+cs*c)*coil+tuck.position.z;
          const yy=(cs*b-sn*c)*coil+tuck.position.y+y;
          clearance=Math.min(clearance,yy-ground(x+cy*a+sy*d,z-sy*a+cy*d));
        }
        const shift=Math.max(-.16,Math.min(.48,.013-clearance));
        const earlyWeight=earlySupport*rise((-clearance-.008)/.035);
        tuck.position.y+=shift*Math.max(supportWeight,earlyWeight)*rise((Math.abs(shift)-.004)/.005);
      }
    }
    const trail=capeTurn(dt,weight,tuckUp,dead);
    if(body.visible)clothPose(time,weight,sweep,trail*(1-blend),dead?0:Math.max(0,Math.min(1,wind))*(1-blend));
  }
  update();
  function guardContact(out){
    // Beside the cutting edge at the middle of the rendered blade.
    if(state.guard<.70)return null;
    return sword.localToWorld(out.set(.063,.63,.007));
  }
  return {root,update,guardContact};
}
