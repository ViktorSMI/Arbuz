// A RingGeometry starts in XY. With the arena's -PI/2 X rotation,
// its -Y half lies along the Keeper's local +Z combat direction.
export function createKeeperGroundArc(T,pattern,segments=48,width=.14){
  // A full ring has no heading. Keep the original seam and triangles.
  const center=pattern.arc===Math.PI?Math.PI*.5:-Math.PI*.5;
  return new T.RingGeometry(pattern.reach-width,pattern.reach,segments,1,center-pattern.arc,2*pattern.arc);
}

// The unindexed stock icosahedron repeats identical face corners. Reuse
// only bit-identical full vertices; preserve the primitive order and seams.
function createRivetGeometry(T){
  const g=new T.IcosahedronGeometry(1,1),count=g.attributes.position.count;
  const names=Object.keys(g.attributes);
  if(g.index||count>65535||count%3||names.length!==3||
    !['position','normal','uv'].every(k=>g.attributes[k]?.array instanceof Float32Array)||
    Object.keys(g.morphAttributes).length)return g;
  const attrs=names.map(name=>{
    const a=g.attributes[name],v=a.array;
    return {name,a,bits:new Uint32Array(v.buffer,v.byteOffset,v.length)};
  });
  if(attrs.some(({a})=>a.isInterleavedBufferAttribute||a.count!==count||a.usage!==T.StaticDrawUsage))return g;
  const seen=new Map(),unique=[],indices=new Uint16Array(count);
  for(let i=0;i<count;i++){
    let key='';
    for(const {a,bits} of attrs)for(let j=0;j<a.itemSize;j++)key+=bits[i*a.itemSize+j]+':';
    if(!seen.has(key)){seen.set(key,unique.length);unique.push(i);}
    indices[i]=seen.get(key);
  }
  const stride=attrs.reduce((n,{a})=>n+a.itemSize*4,0);
  if(unique.length*stride+indices.byteLength>=count*stride)return g;
  for(const {name,a,bits} of attrs){
    const packed=new Float32Array(unique.length*a.itemSize),dst=new Uint32Array(packed.buffer);
    for(let i=0;i<unique.length;i++){
      const start=unique[i]*a.itemSize;
      dst.set(bits.subarray(start,start+a.itemSize),i*a.itemSize);
    }
    g.setAttribute(name,new T.BufferAttribute(packed,a.itemSize,a.normalized));
  }
  g.setIndex(new T.BufferAttribute(indices,1));return g;
}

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
  const chitin=skin(0x263b34,.49,.31,{...surface,bumpScale:.02});

  const skullGeometry=new THREE.SphereGeometry(1,28,17);
  const bellyGeometry=new THREE.SphereGeometry(1,30,20);
  const rivetGeometry=createRivetGeometry(THREE);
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
  head.position.set(0,1.72,.74);
  rig.add(head);
  scaled(head,skullGeometry,shell,[0,.16,.17],[.57,.49,.53]);
  const brow=mesh(head,guardPlate,oxidized,0,.22,.643);
  brow.rotation.x=-.23;brow.scale.set(.98,.87,.78);
  const jaws=[];
  for(const sign of [-1,1]) {
    const mandible=new THREE.Group();
    mandible.position.set(sign*.43,.035,.38);head.add(mandible);jaws.push(mandible);
    const fang=tube([[0,0,0],[sign*.31,.02,.23],[sign*.39,.12,.53],[sign*.25,.21,.76],[sign*.04,.23,.87]],[.123,.127,.101,.066,.008],12,29);
    mesh(mandible,fang,oxidized);
    for(let i=0;i<2;i++)mesh(mandible,tube([[sign*.35,.095+i*.03,.40+i*.19],[sign*.22,.11+i*.05,.47+i*.20],[sign*.12,.16+i*.035,.55+i*.19]],[.061,.047,.005],7,9),edge);
    // Low raked cheek spines frame the mask without reading as upright ears.
    const spur=mesh(head,scute(.63,.17,.061,.045),chitin,sign*.48,.29,.02);
    spur.rotation.set(-1.00,sign*.28,sign*.38);
    const socket=scaled(head,skullGeometry,flesh,[sign*.37,.19,.625],[.166,.072,.093]);socket.rotation.y=sign*.65;
    const iris=scaled(head,skullGeometry,eyes,[sign*.37,.19,.691],[.118,.030,.042],false);iris.rotation.y=sign*.62;
  }

  const legSegments=new THREE.Group();root.add(legSegments);
  const legs=[];
  // All scythes share the same builds; the two blade groups are rigid pincers,
  // not rubber extensions of the legs. Positive Z aims the teeth at the player.
  const talonGeometry=tube([[0,.08,0],[.025,.08,.21],[.075,.059,.39],[.066,.015,.55],[.008,-.07,.64]],[.105,.12,.093,.049,.003],10,23);
  const talonPlate=scute(.58,.39,.075,.033);
  const barbGeometry=tube([[0,0,0],[.044,.013,.09],[.006,-.013,.16]],[.047,.033,.003],7,11);

  for(let side of [-1,1])for(let i=0;i<3;i++){
    const inner=mesh(legSegments,linkGeometry,shell);
    const lower=mesh(legSegments,shinGeometry,i===0?oxidized:shell);
    const joint=mesh(legSegments,rivetGeometry,flesh);
    const heel=mesh(legSegments,skullGeometry,edge);heel.name='Keeper heel';
    let blade;
    if(i===0){
      blade=new THREE.Group();blade.name=side<0?'Left scythe':'Right scythe';legSegments.add(blade);
      const carapace=mesh(blade,talonPlate,chitin,0,.084,.17);
      carapace.rotation.x=-Math.PI/2;
      const edgeTalon=mesh(blade,talonGeometry,oxidized,side*.06,.019,.02);edgeTalon.scale.x=side;
      const innerTalon=mesh(blade,talonGeometry,chitin,-side*.07,.028,.014);innerTalon.scale.set(-side*.65,.81,.73);
      for(let n=0;n<2;n++){
        const barb=mesh(blade,barbGeometry,edge,side*(.079+n*.03),.055,.21+n*.115);
        barb.rotation.y=side*.68;
      }
    }
    legs.push({side,i,inner,lower,joint,heel,blade});
  }
  // Keep the pose nodes (including named heels) for animation and inspection.
  // Submit only the five exact geometry/material groups in all render passes.
  const legBatches=[
    ['Inner links',legs.map(leg=>leg.inner)],
    ['Front shins',legs.filter(leg=>leg.i===0).map(leg=>leg.lower)],
    ['Rear shins',legs.filter(leg=>leg.i!==0).map(leg=>leg.lower)],
    ['Joints',legs.map(leg=>leg.joint)],
    ['Heels',legs.map(leg=>leg.heel)]
  ].map(([name,parts])=>{
    const {geometry,material,castShadow,receiveShadow}=parts[0];
    const batch=new THREE.InstancedMesh(geometry,material,parts.length);
    batch.name='Keeper leg batch: '+name;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.boundingSphere=new THREE.Sphere();
    batch.castShadow=castShadow;batch.receiveShadow=receiveShadow;
    if(!geometry.boundingSphere)geometry.computeBoundingSphere();
    for(const part of parts)part.visible=false;
    legSegments.add(batch);
    return {batch,parts};
  });
  const legSphere=new THREE.Sphere();
  function packLegs(){
    for(const {batch,parts} of legBatches){
      batch.boundingSphere.makeEmpty();
      for(let i=0;i<parts.length;i++){
        const part=parts[i];
        part.updateMatrix();
        batch.setMatrixAt(i,part.matrix);
        batch.boundingSphere.union(legSphere.copy(batch.geometry.boundingSphere).applyMatrix4(part.matrix));
      }
      // Cover the Float32 matrix conversion, including clip edges.
      batch.boundingSphere.radius+=.0001;
      batch.instanceMatrix.needsUpdate=true;
    }
  }
  function link(o,a,b,thickness) {
    const axis=b.clone().sub(a);
    o.position.copy(a).addScaledVector(axis,.5);
    o.quaternion.setFromUnitVectors(Y,axis.clone().normalize());
    o.scale.set(thickness,axis.length(),thickness);
  }

  // Travel, not player distance or a wall-clock loop, advances the two
  // alternating tripods. A stance foot moves backward by exactly the
  // distance the root advances during a steady straight chase.
  const strideLength=1.02,stance=.60;
  let sampleX=NaN,sampleZ=NaN,sampleTime=NaN,previousPhase='idle';
  let gaitPhase=0,gaitWeight=0,braceWeight=0;
  function update({time=0,phase='idle',progress=0,hit=0,pattern=null,blockedAge=-1}={}) {
    const {x,z}=root.position,dt=time-sampleTime,d=Math.hypot(x-sampleX,z-sampleZ);
    if(!Number.isFinite(d)||!Number.isFinite(dt)||dt<0||d>1.4){
      gaitPhase=0;gaitWeight=0;braceWeight=0;
    }else if(phase==='idle'){
      if(previousPhase!=='idle')gaitWeight=0;
      else if(dt>0){
        gaitPhase=(gaitPhase+d/strideLength)%1;
        const active=ease(clamp(d/dt/.70,0,1));
        gaitWeight=mix(gaitWeight,active,1-Math.exp(-dt*(active>gaitWeight?17:23)));
      }
    }else if(phase==='windup'&&previousPhase==='idle')braceWeight=gaitWeight;
    if(phase!=='idle'&&phase!=='windup')gaitWeight=braceWeight=0;
    sampleX=x;sampleZ=z;sampleTime=time;previousPhase=phase;
    // Keep the travel history current while hidden so the first returning
    // frame can resume the same gait, but do not solve an invisible pose.
    if(!root.visible)return;
    const p=clamp(progress,0,1);
    const rise=(a,b)=>ease(clamp((p-a)/(b-a),0,1));
    const wind=phase==='windup'?rise(.06,.79):phase==='strike'?1-rise(0,.075/(pattern?.strike??.30)):0;
    // The game resolves contact just after 75ms; the weight must land there,
    // not at 50% of each attack. Then bleed off momentum rather than spring upright.
    const impact=.075/(pattern?.strike??.30);
    const weight=phase==='strike'?rise(0,impact)*(1-.28*rise(impact,1)):phase==='recover'?.72*(1-rise(.12,1)):0;
    // Carry the loaded brace through the very first strike frames so the body
    // doesn't jump up before the claws come down.
    const brace=phase==='windup'?rise(0,.32)*(1-.45*wind):phase==='strike'?.55*wind:0;
    const recoil=phase==='stagger'?Math.sin(p*Math.PI):0;
    // A successful parry knocks the carapace back, opening the view of
    // the contact without moving the six feet or the encounter root.
    // All contact distances and stagger timing are still owned by combat.
    const knock=phase==='stagger'?1-rise(.065,.285):0;
    const fallen=phase==='dead'?ease(p):0;
    const walk=phase==='idle'?gaitWeight:phase==='windup'?braceWeight*(1-rise(0,.175)):0;
    // The rush coils low onto planted feet once its heading locks, then
    // unloads before the normal contact pose. No change to reach or timing.
    const coil=pattern?.id==='rush'?(phase==='windup'?rise(.55,.94):phase==='strike'?wind:0):0;
    const sweep=pattern?.id==='sweep', slam=pattern?.id==='slam';
    const sweepAngle=sweep?-.44*wind+.56*weight:0;
    rig.position.set(Math.sin(time*8)*recoil*.043,.045+walk*.028*Math.sin(gaitPhase*4*Math.PI)-fallen*.245-.10*brace-.10*weight-.23*coil,-.12*wind+.14*weight-.29*coil-.14*recoil-.31*knock);
    rig.rotation.set(-wind*(slam?.42:.28)+weight*(slam?.49:.33)+fallen*.09-.22*knock,
      sweepAngle+Math.sin(gaitPhase*2*Math.PI)*.033*walk,fallen*.33+Math.sin(time*30)*recoil*.045);
    // The collision lands first. Let the upper chitin give a little against
    // the sword, without moving the encounter root or the scythe contact.
    if(blockedAge>=0&&(phase==='strike'||phase==='recover')){
      const deflect=ease(clamp(blockedAge/.083,0,1))*(1-ease(clamp((blockedAge-.115)/.18,0,1)));
      rig.position.z-=.40*deflect;
      rig.rotation.x-=.22*deflect;
    }
    head.position.y=1.72-fallen*.28;
    head.rotation.set(.06+.09*wind+.19*weight+.22*coil,-.075*Math.sin(time*.81)*(1-wind)*(1-weight),recoil*.11);
    for(let i=0;i<2;i++){
      const sign=i*2-1;
      jaws[i].rotation.y=sign*(.04+.22*wind-.15*weight);
      jaws[i].rotation.x=-.13*wind+.10*weight;
      shoulders[i].rotation.z=sign*(.14*wind-.20*weight+.15*recoil);
      shoulders[i].rotation.x=wind*.14-weight*.13;
      shellHinges[i].rotation.z=sign*(.08*walk+.17*wind+.14*fallen);
    }
    // Telegraph light lives in the eyes and seams only. Armor surface stays inert
    // even on player contact, and damage can still be read from existing hit FX.
    eyes.emissiveIntensity=(.55+wind*1.65+recoil*.32)*(1-fallen*.98);
    hot.emissiveIntensity=(.30+wind*.82+Math.max(0,hit)*1.05)*(1-fallen);
    core.scale.set(.105+.024*wind,.143+.028*wind,.08);
    rig.updateMatrix();
    for(const {side,i,inner,lower,joint,heel,blade} of legs){
      const cycle=(gaitPhase+(i%2)*.5+(side<0?.5:0))%1;
      const swinging=cycle>=stance,swing=swinging?(cycle-stance)/(1-stance):0;
      const offset=walk*strideLength*stance*(swinging?ease(swing)-.5:.5-cycle/stance);
      const lift=swinging?walk*.165*Math.pow(Math.sin(Math.PI*swing),1.3):0;
      const front=i===0,z=.88-i*.73;
      const lifted=front?wind*(slam?.82:sweep?(side>0?.48:.29):.48):0;
      // Pull the scythes outward before striking. Lateral reach returns to
      // its original value at contact; the combat simulation is untouched.
      const flare=front?wind*(sweep?(side>0?.65:.21):slam?.44:.55):0;
      const plantedBack=front?0:.10*(wind+weight);
      const thigh=v(side*(.59+i*.02),1.11,z).applyMatrix4(rig.matrix);
      const knee=v(side*(1.04+i*.075+wind*.11+fallen*.21+flare*.72)+(front?sweepAngle*.39:0),
        .83+lift*.68-fallen*.45+lifted*.86,z-.18+offset*.79+(front?.28*weight:0));
      const foot=v(side*(1.18+i*.065+fallen*.18+flare)+(front?sweepAngle*.83:0),
        .071+lift+lifted,z-.28+offset-plantedBack+(front?-.18*wind+.47*weight:0));
      link(inner,thigh,knee,front?.175:.145-i*.015);
      link(lower,knee,foot,front?.117:.107-i*.006);
      joint.position.copy(knee);joint.scale.setScalar(front?.162:.145);
      heel.position.copy(foot);heel.scale.set(.109,.074,.176);heel.rotation.y=side*.42;
      if(blade){
        blade.position.copy(foot);
        blade.rotation.set(-lifted*.77+.06*weight,side*(.18+.25*wind-.15*weight+.26*flare)+sweepAngle*.81,side*.08*wind);
      }
    }
    packLegs();
  }
  update();
  return {root,update};
}
