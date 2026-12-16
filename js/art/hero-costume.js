import * as THREE from 'three';
import { material } from './materials.js';
import { organicGeometry, seedGeometry, sculpt } from './sculpt.js';
import { tube } from './geometry.js';

const fabric = () => material('cloth','#bc8a83',{side:THREE.DoubleSide,roughness:.94,normalScale:new THREE.Vector2(.22,.22)});
const leather = () => material('bark','#987c68',{roughness:.82,normalScale:new THREE.Vector2(.23,.23)});
const brass = () => material('gold','#e5bb7c',{roughness:.58,metalness:.72});
const helmet = () => material('iron','#879481',{roughness:.67,metalness:.60});

function ensureUV(mesh, xAxis='x', yAxis='y') {
  const geo=mesh.geometry;
  if(geo.hasAttribute('uv')&&geo.hasAttribute('normal'))return;
  if(geo.userData.sharedModelAsset) {
    mesh.geometry=geo.clone();
    mesh.geometry.userData={...mesh.geometry.userData,sharedModelAsset:false};
  }
  const g=mesh.geometry;
  if(!g.hasAttribute('normal'))g.computeVertexNormals();
  if(g.hasAttribute('uv'))return;
  g.computeBoundingBox();
  const {min,max}=g.boundingBox, pos=g.attributes.position, uv=[];
  for(let i=0;i<pos.count;i++) {
    const sample=axis=>axis==='x'?pos.getX(i):axis==='z'?pos.getZ(i):pos.getY(i);
    uv.push((sample(xAxis)-min[xAxis])/Math.max(.01,max[xAxis]-min[xAxis]),(sample(yAxis)-min[yAxis])/Math.max(.01,max[yAxis]-min[yAxis]));
  }
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
}

function putMaterial(node,mat,x='x',y='y') {
  if(!node?.isMesh)return;
  ensureUV(node,x,y);if(node.material!==mat){if(!node.material.userData.sharedArtMaterial)node.material.dispose();node.material=mat;}
}

function facePlate(parent) {
  const rows=[[-.33,.86,.041],[-.25,1.06,.053],[-.04,1.15,.051],[.11,1.09,.046],[.18,.94,.037]];
  const vertices=[],uv=[],idx=[],sides=34;
  for(let i=0;i<rows.length;i++)for(let j=0;j<=sides;j++) {
    const [y,reach,offset]=rows[i],u=j/sides,theta=(u-.5)*reach*2;
    const radius=Math.sqrt(1-(y/.76)**2);
    vertices.push(Math.sin(theta)*(.77*radius+offset),y-.028*Math.sin(theta*3),Math.cos(theta)*(.625*radius+offset));
    uv.push(u,i/(rows.length-1));
    if(i+1<rows.length&&j<sides) {
      const a=i*(sides+1)+j,b=a+sides+1;
      idx.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  sculpt(parent,g,fabric());
  const edge=[[ -.63,.10,.414],[-.44,.145,.570],[-.22,.18,.645],[.015,.167,.669],[.25,.134,.646],[.48,.082,.566],[.66,.02,.402]];
  tube(parent,material('cloth','#8d5f56',{roughness:.92}),edge,.024,12);
  for (const sign of [-1,1]) {
    const dark=material('iron','#303429',{metalness:.16});
    const backing=sculpt(parent,new THREE.SphereGeometry(1,16,8),dark,[sign*.223,.257,.594],[.138,.054,.045]);
    backing.rotation.y=sign*.25;backing.rotation.z=sign*.15;
    const eyeMat=new THREE.MeshStandardMaterial({color:'#ecd293',emissive:'#8e571e',emissiveIntensity:.25,roughness:.67});
    const eye=sculpt(parent,new THREE.SphereGeometry(1,14,8),eyeMat,[sign*.221,.257,.622],[.089,.021,.027]);
    eye.rotation.y=sign*.25;eye.rotation.z=sign*.15;eye.userData.openScale=eye.scale.y;
    eye.castShadow=false;parent.userData.rigRoot.userData.eyes.push(eye);
    tube(parent,helmet(),[[sign*.087,.304,.645],[sign*.225,.322,.604],[sign*.352,.301,.542]],.028,7);
  }
}

export function tailorHero(root) {
  const joints=root.userData.joints,hip=joints.hip,body=root.userData.body;
  body.geometry=organicGeometry({lobes:10,depth:.016,taper:-.035,bend:.022,rings:32,sides:56});
  body.geometry.scale(.77,.76,.625);
  const rind=material('rind','#ededd4',{roughness:.77,normalScale:new THREE.Vector2(.25,.25)}).clone();
  rind.userData={...rind.userData,sharedArtMaterial:false};
  putMaterial(body,rind);
  hip.getObjectByName('face_mask').visible=false;
  for(const e of root.userData.eyes)e.visible=false;
  root.userData.eyes=[];
  facePlate(hip);

  const strap=[[-.70,-.22,.304],[-.50,-.29,.494],[-.26,-.307,.580],[.08,-.34,.585],[.37,-.390,.466],[.59,-.42,.319]];
  tube(hip,leather(),strap,.048,9);
  const buckle=sculpt(hip,seedGeometry(.15,.050,.012,.016),brass(),[.043,-.399,.616]);
  buckle.rotation.z=1.40;
  for(const [s,side] of [[-1,'L'],[1,'R']]) {
    const arm=joints['arm'+side], elbow=joints['elbow'+side];
    const shoulder=arm.getObjectByName('shoulder_plate');
    putMaterial(shoulder,helmet());
    if(side==='L'){
      shoulder.scale.set(1.18,1.08,1.10);
      for(let i=0;i<2;i++) {
        const lame=sculpt(arm,seedGeometry(.23-i*.035,.103-i*.014,.048,.021),helmet(),[-.044,-.223-i*.086,.084+i*.030]);
        lame.rotation.z=.60; lame.rotation.x=-.19;
      }
    } else shoulder.scale.set(.70,.79,.82);
    putMaterial(arm.getObjectByName('upper_arm'),leather());
    putMaterial(elbow.getObjectByName('forearm'),leather());
    putMaterial(joints['wrist'+side].getObjectByName('hand'),leather());
    joints['wrist'+side].getObjectByName('hand').scale.set(1.27,1.18,1.18);
    putMaterial(joints['leg'+side].getObjectByName('thigh'),leather());
    putMaterial(joints['knee'+side].getObjectByName('shin'),leather());
    putMaterial(joints['ankle'+side].getObjectByName('foot'),leather(),'x','z');
    const boot=joints['ankle'+side].getObjectByName('foot');
    boot.scale.set(1.13,1.14,.89);
  }
  putMaterial(joints.elbowL.getObjectByName('shield'),material('chitin','#a0b284',{roughness:.64,metalness:.23}),'x','z');
  putMaterial(root.userData.sword.getObjectByName('sword_blade'),material('iron','#e7ece4',{roughness:.43,metalness:.82}));
  putMaterial(root.userData.sword.getObjectByName('sword_guard'),brass(),'x','z');
  putMaterial(joints.stem.children.find(o=>o.name==='stem'),leather());
  const sprouts=joints.stem.children.filter(o=>o.name==='sprout');
  for(const [i, sprout] of sprouts.entries()){
    putMaterial(sprout,material('leaf','#b2bb71',{side:THREE.DoubleSide,roughness:.82}),'x','y');
    sprout.scale.setScalar(i===0?.71:.30);sprout.rotation.z+=i===0?.44:-.28;
  }
  const cape=root.userData.cloth[0];
  putMaterial(cape,fabric());
  const p=cape.geometry.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),t=THREE.MathUtils.clamp(-y/1.25,0,1);
    const hem=t*t*t*t*(.060*Math.sin(x*13)+.082*(x+.68));
    p.setXYZ(i,x*(.79+.24*t),y,p.getZ(i)-.084*t*t-hem*.46);
  }
  p.needsUpdate=true;cape.geometry.computeVertexNormals();cape.geometry.computeBoundingSphere();
  cape.userData.clothRest.set(p.array);
  root.userData.costume='seed-warden';
}
