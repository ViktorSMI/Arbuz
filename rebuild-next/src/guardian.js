export function createGuardian(THREE) {
  const root=new THREE.Group();
  root.name='The Drowned Keeper';
  const rig=new THREE.Group();
  rig.name='Cephalothorax';
  root.add(rig);
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const Y=v(0,1,0);
  const clamp=THREE.MathUtils.clamp;
  const mix=THREE.MathUtils.lerp;
  const ease=x=>x*x*(3-2*x);
  const skin=(color,roughness,metalness,rest={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...rest});

  function patina() {
    if(typeof document==='undefined') return {};
    const size=256, canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    const image=ctx.createImageData(size,size), height=ctx.createImageData(size,size);
    function mineral(u,w,n,seed=4){
      const x=u*n,y=w*n,i=Math.floor(x),j=Math.floor(y);
      const hash=(a,b)=>{
        const v=Math.imul((a+n)%n+seed,374761393)^Math.imul((b+n)%n+91,668265263);
        return ((Math.imul(v^(v>>>13),1274126177)>>>0)&65535)/65535;
      };
      return mix(mix(hash(i,j),hash(i+1,j),ease(x-i)),mix(hash(i,j+1),hash(i+1,j+1),ease(x-i)),ease(y-j));
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size,w=y/size,idx=(y*size+x)*4;
      const pitting=mineral(u,w,72,9),grain=mineral(u,w,128,5);
      const scale=mineral(u,w,9,1)*.57+mineral(u,w,29,18)*.33+pitting*.10;
      const corrosion=ease(clamp((scale-.37)*2,0,1));
      const brushed=Math.sin((u*34+w*6+mineral(u,w,7,8)*.7)*Math.PI*2);
      const wear=(pitting>.79 && grain>.56) ? 25 : 0;
      const luma=205+11*brushed+17*(grain-.5)+wear;
      image.data[idx]=luma-corrosion*106;
      image.data[idx+1]=luma-corrosion*17;
      image.data[idx+2]=luma-corrosion*22;
      image.data[idx+3]=255;
      const bump=142+brushed*5+(grain-.5)*16-corrosion*23+(pitting>.77?20:0);
      height.data[idx]=height.data[idx+1]=height.data[idx+2]=bump; height.data[idx+3]=255;
    }
    ctx.putImageData(image,0,0);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const grit=document.createElement('canvas');grit.width=grit.height=size;
    grit.getContext('2d').putImageData(height,0,0);
    const bumpMap=new THREE.CanvasTexture(grit);bumpMap.anisotropy=4;
    for(const tex of [map,bumpMap])tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    return {map,bumpMap};
  }
  const surface=patina();
  const shell=skin(0x31554c,.41,.30,{...surface,bumpScale:.019});
  const oxidized=skin(0x947051,.52,.34,{...surface,bumpScale:.015});
  const edge=skin(0xb9915a,.35,.49,{...surface,bumpScale:.012});
  const lacquer=skin(0x6a3329,.42,.2,{...surface,bumpScale:.019});
  const flesh=skin(0x1c2924,.67,.08,{...surface,bumpScale:.012});
  const eyes=skin(0xad4923,.37,.05,{emissive:0xf05312,emissiveIntensity:.68});
  const hot=skin(0xa04e29,.43,.2,{emissive:0xbd411b,emissiveIntensity:.36});
  const materials=[shell,oxidized,edge,lacquer,flesh];

  const skullGeometry=new THREE.SphereGeometry(1,28,17);
  const bellyGeometry=new THREE.SphereGeometry(1,30,20);
  const rivetGeometry=new THREE.IcosahedronGeometry(1,1);
  const linkGeometry=new THREE.CylinderGeometry(.78,1,1,9);
  const shinGeometry=new THREE.CylinderGeometry(.54,1,1,8);

  function mesh(parent,g,material,x=0,y=0,z=0,shadows=true) {
    const obj=new THREE.Mesh(g,material);
    obj.position.set(x,y,z);obj.castShadow=shadows;obj.receiveShadow=true;
    parent.add(obj);return obj;
  }
  function scaled(parent,g,m,p,s,shadows=true) {
    const o=mesh(parent,g,m,...p,shadows);o.scale.set(...s);return o;
  }
  function tube(points,radii,sides=10,steps=24) {
    const track=new THREE.CatmullRomCurve3(points.map(p=>v(...p)),false,'centripetal');
    const frames=track.computeFrenetFrames(steps,false);
    const pos=[],uv=[],idx=[];
    for(let k=0;k<=steps;k++){
      const u=k/steps,p=track.getPointAt(u),rr=u*(radii.length-1),q=Math.min(radii.length-2,Math.floor(rr));
      const r=mix(radii[q],radii[q+1],rr-q);
      for(let j=0;j<=sides;j++){
        const a=j/sides*2*Math.PI;
        const n=p.clone().addScaledVector(frames.normals[k],Math.cos(a)*r)
          .addScaledVector(frames.binormals[k],Math.sin(a)*r*.84);
        pos.push(n.x,n.y,n.z);uv.push(j/sides,u);
        if(k<steps&&j<sides){
          const i=k*(sides+1)+j, next=i+sides+1;
          idx.push(i,i+1,next,i+1,next+1,next);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  // One vane has a central keel, undercut edges, chipping and curved shoulders.
  function scute(length,width,arch,thickness) {
    const shape=new THREE.Shape();
    shape.moveTo(0,-length*.55);
    shape.bezierCurveTo(-width*.26,-length*.46,-width*.63,-length*.13,-width*.53,length*.15);
    shape.lineTo(-width*.51,length*.26);shape.lineTo(-width*.56,length*.30);
    shape.bezierCurveTo(-width*.42,length*.46,-width*.34,length*.51,0,length*.49);
    shape.bezierCurveTo(width*.38,length*.48,width*.51,length*.40,width*.53,length*.21);
    shape.bezierCurveTo(width*.58,-length*.05,width*.35,-length*.38,0,-length*.55);
    const g=new THREE.ExtrudeGeometry(shape,{depth:thickness,steps:1,bevelEnabled:true,bevelThickness:thickness*.3,bevelSize:thickness*.45,bevelSegments:2,curveSegments:14});
    const p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),xn=x/(width*.62),yn=y/length;
      p.setZ(i,p.getZ(i)+arch*(1-xn*xn)*(.8+.2*Math.cos(yn*Math.PI*2))+.026*Math.sin(yn*18)*(1-Math.abs(xn)));
      uv.setXY(i,.5+x/width,.5+y/length);
    }
    p.needsUpdate=true;g.computeVertexNormals();return g;
  }

  scaled(rig,bellyGeometry,flesh,[0,1.02,-.17],[.83,.62,1.04]);
  scaled(rig,bellyGeometry,shell,[0,1.44,.44],[.73,.70,.62]);
  const abdomenLid=scute(1.91,.88,.14,.062),shoulderPlate=scute(.96,.63,.17,.09);
  const collarPlate=scute(1.35,1.03,.11,.076),guardPlate=scute(.91,.79,.12,.043);
  const chest=mesh(rig,collarPlate,oxidized,0,1.48,.90);
  chest.rotation.x=-.25;
  const breast=mesh(rig,guardPlate,shell,0,1.48,1.055);breast.rotation.x=-.23;
  // The amber weak seam lies underneath the breastplate, not in front of it.
  const core=scaled(rig,skullGeometry,hot,[0,1.125,1.183],[.11,.15,.11],false);
  const shellHinges=[], shoulders=[];
  const rivets=[];
  for (const sign of [-1,1]) {
    const hinge=new THREE.Group();hinge.position.set(sign*.09,1.45,-.60);rig.add(hinge);shellHinges.push(hinge);
    const lid=mesh(hinge,abdomenLid,shell,sign*.44,.08,-.12);
    lid.rotation.x=-Math.PI/2+.13;lid.rotation.y=sign*.31;
    const lidKeel=mesh(hinge,tube([[sign*.15,.23,.45],[sign*.43,.35,.10],[sign*.57,.25,-.42],[sign*.44,.05,-.98]],[.028,.036,.026,.008],8,21),edge);lidKeel.castShadow=false;
    const pauldron=new THREE.Group();pauldron.position.set(sign*.77,1.64,.51);rig.add(pauldron);shoulders.push(pauldron);
    const upper=mesh(pauldron,shoulderPlate,oxidized,sign*.05,.04,0);upper.rotation.z=sign*.46;upper.rotation.y=sign*.37;
    const lower=mesh(pauldron,guardPlate,shell,sign*.03,-.27,.032);lower.scale.set(.75,.72,.75);lower.rotation.z=sign*.35;
    const hook=mesh(pauldron,tube([[sign*.18,.12,.02],[sign*.28,.36,-.08],[sign*.31,.52,-.28],[sign*.21,.57,-.43]],[.12,.10,.063,.008],10,23),oxidized);
    for(let i=0;i<5;i++)rivets.push([sign*(.31+.014*i),1.02+.164*i,1.016+.082*Math.sin(.68*i)]);
    for(let i=0;i<3;i++)rivets.push([sign*(.38+.16*i),1.71+.11*Math.cos(i),.82-.12*i]);
    const vein=mesh(rig,tube([[sign*.17,.95,.56],[sign*.25,1.15,.78],[sign*.20,1.36,.95],[sign*.053,1.52,1.05]],[.030,.042,.029,.008],7,15),lacquer);
    vein.castShadow=false;
  }
  const hardware=new THREE.InstancedMesh(rivetGeometry,edge,rivets.length);
  const matrix=new THREE.Matrix4(), quaternion=new THREE.Quaternion();
  for(let i=0;i<rivets.length;i++)matrix.compose(v(...rivets[i]),quaternion,v(.048,.048,.038)),hardware.setMatrixAt(i,matrix);
  hardware.instanceMatrix.needsUpdate=true;rig.add(hardware);

  const head=new THREE.Group();
  head.position.set(0,1.86,.67);
  rig.add(head);
  scaled(head,skullGeometry,shell,[0,.16,.17],[.57,.49,.53]);
  const brow=mesh(head,guardPlate,oxidized,0,.22,.643);
  brow.rotation.x=-.23;brow.scale.set(.98,.87,.78);
  const jaws=[],horns=[];
  for(const sign of [-1,1]) {
    const mandible=new THREE.Group();
    mandible.position.set(sign*.43,.035,.38);head.add(mandible);jaws.push(mandible);
    const fang=tube([[0,0,0],[sign*.31,.02,.23],[sign*.39,.12,.53],[sign*.25,.21,.76],[sign*.04,.23,.87]],[.123,.127,.101,.066,.008],12,29);
    mesh(mandible,fang,oxidized);
    for(let i=0;i<2;i++)mesh(mandible,tube([[sign*.35,.095+i*.03,.40+i*.19],[sign*.22,.11+i*.05,.47+i*.20],[sign*.12,.16+i*.035,.55+i*.19]],[.061,.047,.005],7,9),edge);
    const hornPivot=new THREE.Group();hornPivot.position.set(sign*.28,.43,.19);head.add(hornPivot);horns.push(hornPivot);
    const horn=tube([[0,0,0],[sign*.24,.23,.11],[sign*.32,.53,.09],[sign*.29,.81,.07],[sign*.18,1.01,.17],[sign*.093,1.07,.28]],[.163,.145,.130,.10,.062,.004],12,33);
    mesh(hornPivot,horn,oxidized);
    mesh(hornPivot,tube([[sign*.27,.37,.098],[sign*.49,.54,.14],[sign*.60,.77,.21],[sign*.61,.86,.29]],[.108,.081,.051,.004],9,19),edge);
    mesh(hornPivot,tube([[sign*.31,.58,.108],[sign*.17,.68,.28],[sign*.13,.80,.33]],[.085,.049,.005],9,14),oxidized);
    const socket=scaled(head,skullGeometry,flesh,[sign*.37,.19,.625],[.166,.072,.093]);socket.rotation.y=sign*.65;
    const iris=scaled(head,skullGeometry,eyes,[sign*.37,.19,.691],[.118,.030,.042],false);iris.rotation.y=sign*.62;
  }

  const legSegments=new THREE.Group();root.add(legSegments);
  const legs=[];
  for(let side of [-1,1])for(let i=0;i<3;i++){
    const inner=mesh(legSegments,linkGeometry,shell);
    const lower=mesh(legSegments,shinGeometry,i===0?oxidized:shell);
    const joint=mesh(legSegments,rivetGeometry,flesh);
    const heel=mesh(legSegments,skullGeometry,edge);
    legs.push({side,i,inner,lower,joint,heel});
  }
  function link(o,a,b,thickness) {
    const axis=b.clone().sub(a);
    o.position.copy(a).addScaledVector(axis,.5);
    o.quaternion.setFromUnitVectors(Y,axis.clone().normalize());
    o.scale.set(thickness,axis.length(),thickness);
  }

  function update({time=0,dt=0,move=0,phase='idle',progress=0,hit=0}={}) {
    const p=clamp(progress,0,1), gait=t=>Math.sin(t);
    const wind=phase==='windup'?ease(p):phase==='strike'?1-ease(clamp(p*2,0,1)):0;
    const slam=phase==='strike'?Math.sin(p*Math.PI):phase==='recover'?1-ease(p):0;
    const fatigue=phase==='recover'?Math.sin(p*Math.PI)*.5:0;
    const recoil=phase==='stagger'?Math.sin(p*Math.PI):0;
    const fallen=phase==='dead'?ease(p):0;
    const walk=clamp(move,0,1)*(1-wind*.75)*(1-fallen);
    rig.position.set(Math.sin(time*8)*recoil*.056,.045+walk*.034*gait(time*12)-fallen*.245,.084*slam-.14*recoil);
    rig.rotation.set(-wind*.29+slam*.45+fallen*.09,Math.sin(time*5)*.055*walk,fallen*.33+Math.sin(time*30)*recoil*.045);
    rig.scale.set(1+slam*.055,1+wind*.075-slam*.08-fallen*.12,1+slam*.068);
    head.position.y=1.86-fallen*.28;
    head.rotation.set(-wind*.26+slam*.31+fatigue*.17,-.075*Math.sin(time*.81)*(1-wind)*(1-slam),recoil*.11);
    for(let i=0;i<2;i++){
      const sign=i*2-1;
      jaws[i].rotation.y=sign*(.09+.53*wind-.38*slam+.21*fatigue);
      jaws[i].rotation.x=-.17*wind+.27*slam;
      shoulders[i].rotation.z=sign*(.20*wind-.34*slam+.15*recoil);
      shoulders[i].rotation.x=wind*.19-slam*.13;
      shellHinges[i].rotation.z=sign*(.11*walk+.29*wind+.14*fallen);
      horns[i].rotation.z=sign*(-.075*wind+.049*slam);
    }
    eyes.emissiveIntensity=(.55+wind*2.1+recoil*.45)*(1-fallen*.98);
    hot.emissiveIntensity=(.30+fatigue*.72+Math.max(0,hit)*1.05)*(1-fallen);
    core.scale.set(.105+fatigue*.032,.143+fatigue*.04,.08);
    rig.updateMatrix();
    for(const {side,i,inner,lower,joint,heel} of legs){
      const t=time*8.5+(i%2)*Math.PI+(side<0?Math.PI:0),s=Math.sin(t),c=Math.cos(t);
      const z=.88-i*.73;
      const thigh=v(side*(.59+i*.02),1.11,z).applyMatrix4(rig.matrix);
      const knee=v(side*(1.04+i*.075+wind*.09+fallen*.21),.83+.16*walk*Math.max(0,s)-fallen*.45,z-.18+walk*c*.34+.17*slam);
      const foot=v(side*(1.18+i*.065+fallen*.18),.049+.17*walk*Math.pow(Math.max(0,s),1.5),z-.28+walk*c*.40+slam*.12);
      link(inner,thigh,knee,.145-i*.015);
      link(lower,knee,foot,.107-i*.006);
      joint.position.copy(knee);joint.scale.setScalar(.145);
      heel.position.copy(foot);heel.scale.set(.109,.074,.176);heel.rotation.y=side*.42;
    }
    const flash=Math.max(0,hit)*(1-fallen);
    for(const m of materials){
      m.emissive.setHex(0xbf3522);
      m.emissiveIntensity=flash*.45;
    }
  }
  update();
  return {root,update};
}
