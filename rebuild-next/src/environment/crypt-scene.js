import {packCryptRigidBoxes} from './crypt-rigid-boxes.js';
import {CRYPT_ENTRY,CRYPT_ROOMS,CRYPT_GATE,CRYPT_LOOT,cryptInterior,cryptHeight,cryptPose} from '../crypt.js';
import {createCryptPortalMasonry} from './crypt-portal-masonry.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=t=>t*t*(3-2*t);
const noise=(x,z)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);};
function mortarTexture(T){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(256,256);
  for(let z=0;z<256;z++)for(let x=0;x<256;x++){
    const i=(z*256+x)*4, s=Math.sin(x*.14+Math.sin(z*.066)*1.6)*Math.sin(z*.11+x*.018);
    const v=164+s*21+noise(x,z)*37+(noise(x>>3,z>>3)-.5)*19;
    data.data[i]=v;data.data[i+1]=v*.976;data.data[i+2]=v*.914;data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);
  const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;return map;
}
const cubeDims=[1,1,1];
function block(T,parent,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const mesh=new T.Mesh(new T.BoxGeometry(...cubeDims),mat);
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,ry,rz);
  mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
export function createCryptEntry(T,parent,height){
  const a=CRYPT_ENTRY,x=a.x,z=a.z,g=height(x,z),root=new T.Group();root.name='West village: crypt entry';parent.add(root);
  const rough=mortarTexture(T);
  const slabs=[0x676962,0x5a625e,0x7a7968,0x686458].map(color=>new T.MeshStandardMaterial({color,map:rough,roughness:.95,bumpMap:rough,bumpScale:.11}));
  const iron=new T.MeshStandardMaterial({color:0x42403a,roughness:.82,metalness:.35});
  const gap=new T.MeshStandardMaterial({color:0x191f21,roughness:.98});
  const bronze=new T.MeshStandardMaterial({color:0xac8251,metalness:.44,roughness:.62});
  const plank=new T.MeshStandardMaterial({color:0x514338,map:rough,roughness:.89});
  block(T,root,gap,x-.16,g+1.00,z,.18,1.78,1.53);
  for(let j=0;j<8;j++){
    const zz=z+(j-3.5)*.183;
    block(T,root,plank,x+.08,g+.91,zz,.15,1.57+.07*noise(j,1),.176,0,0,.026*(noise(j,6)-.5));
  }
  for(const h of [.35,1.31])block(T,root,iron,x+.177,g+h,z,.047,.075,1.47);
  const ring=new T.Mesh(new T.TorusGeometry(.131,.023,8,20),bronze);ring.rotation.y=Math.PI*.5;ring.position.set(x+.19,g+.94,z-.40);root.add(ring);
  createCryptPortalMasonry(T,root,{x,y:g,z,rough});
  block(T,root,slabs[2],x+.28,g+.012,z,1.41,.16,1.70,0,.03,.01);
  // The foundry-colored lamps read from the village path without signposts
  // or a flare. Flat, buried step-stones lead the eye to the iron ring.
  const signal=new T.MeshStandardMaterial({color:0xffb863,emissive:0xe96a29,emissiveIntensity:1.62,roughness:.62});
  for(const side of [-1,1]){
    const iz=z+side*.94;
    block(T,root,iron,x+.53,g+1.02,iz,.28,.134,.197,.03,0,.03*side);
    block(T,root,iron,x+.61,g+1.15,iz,.18,.30,.194,0,.10*side);
    block(T,root,signal,x+.706,g+1.15,iz,.028,.183,.107,0,.10*side);
    block(T,root,signal,x+.619,g+1.15,iz+side*.105,.108,.183,.019,0,.06*side);
  }
  for(let j=0;j<5;j++){
    const dx=.92+.30*j,zz=z+.20*Math.sin(j*2.4),xx=x+dx;
    block(T,root,slabs[(j+2)%4],xx,height(xx,zz)+.016,zz,.26+.082*noise(j,42),.088,.52+.14*noise(j,3),.018,noise(j,7)*.38,0);
  }
  for(const j of [0,1,2,3,4]){
    const xx=x-.68+.21*noise(j,11),zz=z-1.37+j*.65,yy=height(xx,zz);
    block(T,root,slabs[j%4],xx,yy+.33,zz,1.13,.76,.58,.15*Math.sin(j*1.2),.2*Math.sin(j*2.5),.17*Math.cos(j));
  }
  // Exterior parts share the portal's existing camera-cutout material hook.
  packCryptRigidBoxes(T,root,'Crypt exterior: rigid trim',()=>[x,g,z]);
  return root;
}

export function createCryptScene(T,scene){
  const root=new T.Group();root.name='Salt crypt: buried rooms';root.visible=false;scene.add(root);
  const rough=mortarTexture(T);
  const mat=(color,bump=.073)=>new T.MeshStandardMaterial({color,map:rough,bumpMap:rough,bumpScale:bump,roughness:.93,vertexColors:true});
  const floorMat=mat(0x867c6c,.125),wallMat=mat(0x777467,.105),coal=new T.MeshStandardMaterial({color:0x272b29,roughness:.95});
  const iron=new T.MeshStandardMaterial({color:0x494a43,metalness:.56,roughness:.62});
  const agedBronze=new T.MeshStandardMaterial({color:0x9c7941,roughness:.55,metalness:.58});
  const bone=new T.MeshStandardMaterial({color:0xc8af87,map:rough,roughness:.85});
  const amber=new T.MeshStandardMaterial({color:0xffab57,emissive:0xff8a3a,emissiveIntensity:2.7,roughness:.6});
  const ruby=new T.MeshStandardMaterial({color:0xff6431,emissive:0xb9300c,emissiveIntensity:.8,roughness:.56});
  const pearl=new T.MeshStandardMaterial({color:0xb396eb,emissive:0x6341ad,emissiveIntensity:1.1,roughness:.38,metalness:.28});
  const lx=[...new Set(CRYPT_ROOMS.flatMap(a=>a.slice(0,2)))].sort((a,b)=>a-b);
  const lz=[...new Set(CRYPT_ROOMS.flatMap(a=>a.slice(2)))].sort((a,b)=>a-b);
  const wallPos=[],wallColor=[],wallUV=[], floorP=[],floorC=[],floorUV=[];
  function tri(pos,cs,uv,a,b,c,shade){
    for(const p of [a,b,c]){pos.push(...p);cs.push(shade,shade*.976,shade*.92);
      uv.push(p[0]*1.34+p[1]*.81,p[2]*1.34+p[1]*1.07);}
  }
  function quad(pos,cs,uv,a,b,c,d,shade){tri(pos,cs,uv,a,b,c,shade);tri(pos,cs,uv,a,c,d,shade);}
  function mesh(p,c,uv,material,name){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;root.add(m);return m;
  }
  function tile(a,b,c,d,j,k){
    const dx=(b-a)*.5,dz=(d-c)*.5,x=(a+b)*.5,z=(c+d)*.5,n=noise(j,k);
    const v=[[a,c],[a,d],[b,d],[b,c]].map(([u,w])=>[u,cryptHeight(u,w)-.013,w]);
    quad(floorP,floorC,floorUV,...v,.30+.24*n);
    if(dx<.12||dz<.12)return;
    const h=.024+.023*n, points=[];
    for(let i=0;i<8;i++){
      const outline=[[-.80,-1],[-1,-.68],[-1,.70],[-.63,1],[.70,1],[1,.62],[1,-.67],[.69,-1]][i];
      const X=x+dx*.94*outline[0]+.040*dx*(noise(i,j+k)-.5),Z=z+dz*.94*outline[1]+.050*dz*(noise(i+5,j-k)-.5);
      points.push([X,cryptHeight(X,Z)+h*(.84+.16*noise(i+j,k)),Z]);
    }
    const mid=[x,cryptHeight(x,z)+h,z], tone=.61+.31*n;
    for(let i=0;i<8;i++){
      const A=points[i],B=points[(i+1)%8];
      tri(floorP,floorC,floorUV,mid,A,B,tone*(.91+.09*noise(i,j+k)));
      quad(floorP,floorC,floorUV,A,[A[0],A[1]-h,A[2]],[B[0],B[1]-h,B[2]],B,tone*.55);
    }
  }
  function wall(ax,az,bx,bz,inwardX,inwardZ){
    const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length;
    // Continuous dark mortar behind the cut ashlar. It closes the corner
    // and roof joints even when an outer fog/background ray grazes them.
    const back=(x,z,y)=>{
      const px=x-inwardX*.036,pz=z-inwardZ*.036;
      return [px,cryptHeight(px,pz)+y,pz];
    };
    quad(wallPos,wallColor,wallUV,back(ax,az,-.07),back(bx,bz,-.07),back(bx,bz,3.76),back(ax,az,3.76),.295);
    for(let row=0;row<8;row++){
      let n=0,start=0;
      while(start<length-.025){
        const s0=start,s1=Math.min(length,start+.41+.53*noise(n+row*.57,ax+az));start=s1;n++;
        const inset=.02+.024*noise(n,row+ax),hi=[s0+.012,s1-.012];if(hi[1]<=hi[0])continue;
        const org=(s,y,j)=>{
          const x=ax+dx*s+inwardX*j,z=az+dz*s+inwardZ*j;
          return [x,cryptHeight(x,z)+y,z];
        };
        const base=row*.467-.032, next=base+.446+.027*noise(row,n);
        const a=org(hi[0],base,inset),b=org(hi[1],base,inset),c=org(hi[1],next,inset),d=org(hi[0],next,inset);
        const cut=.045+noise(row,n)*.05;
        const A=org(hi[0]+cut,base+.060,inset+.084),B=org(hi[1]-cut,base+.06,inset+.067),
          C=org(hi[1]-cut,next-.055,inset+.079),D=org(hi[0]+cut,next-.052,inset+.083);
        const shade=.58+.31*noise(n+az,row*4.81+bx);
        for(const [u,v,w,x,f] of [[A,B,C,D,1],[a,b,B,A,.68],[b,c,C,B,.80],[c,d,D,C,1.14],[d,a,A,D,.86]]){
          quad(wallPos,wallColor,wallUV,u,v,w,x,shade*f);
        }
      }
    }
  }
  for(let i=1;i<lx.length;i++)for(let j=1;j<lz.length;j++){
    const [a,b]=lx.slice(i-1,i+1),[c,d]=lz.slice(j-1,j+1);
    if(!cryptInterior((a+b)*.5,(c+d)*.5))continue;
    const ns=Math.ceil((b-a)/.77),ms=Math.ceil((d-c)/.79);
    for(let k=0;k<ns;k++)for(let l=0;l<ms;l++)tile(a+(b-a)*k/ns,a+(b-a)*(k+1)/ns,c+(d-c)*l/ms,c+(d-c)*(l+1)/ms,
      i*37+k,j*43+l);
    const top=(x,z)=>[x,cryptHeight(x,z)+3.71,z];
    quad(wallPos,wallColor,wallUV,top(a,c),top(b,c),top(b,d),top(a,d),.51);
    if(!cryptInterior(a-.03,(c+d)*.5))wall(a,d,a,c,1,0);
    if(!cryptInterior(b+.03,(c+d)*.5))wall(b,c,b,d,-1,0);
    if(!cryptInterior((a+b)*.5,c-.03))wall(a,c,b,c,0,1);
    if(!cryptInterior((a+b)*.5,d+.03))wall(b,d,a,d,0,-1);
  }
  floorMat.side=T.DoubleSide;wallMat.side=T.DoubleSide;
  mesh(floorP,floorC,floorUV,floorMat,'Crypt: uneven cracked limestone flags');
  mesh(wallPos,wallColor,wallUV,wallMat,'Crypt: Worn masonry and vault');
  const portalWood=new T.MeshStandardMaterial({color:0x676156,map:rough,bumpMap:rough,bumpScale:.11,roughness:.91});
  block(T,root,coal,121,cryptHeight(121,60)+1.21,60.059,1.89,2.36,.106);
  for(let i=0;i<8;i++)block(T,root,portalWood,121+(i-3.5)*.218,cryptHeight(121,60)+1.15,60.113,.208,2.27,.104,0,0,.011*Math.sin(i));
  for(const f of [.5,1.75])block(T,root,iron,121,cryptHeight(121,60)+f,60.175,1.78,.086,.06);
  const handle=new T.Mesh(new T.TorusGeometry(.127,.025,7,20),agedBronze);handle.position.set(120.53,cryptHeight(121,60)+1.19,60.23);root.add(handle);
  const gate=new T.Group(),gx=CRYPT_GATE.x,gz=CRYPT_GATE.z;gate.position.set(gx,cryptHeight(gx,gz),gz);root.add(gate);
  for(let i=0;i<13;i++)block(T,gate,iron,0,1.28,(i-6)*.314,.14,2.58,.093,-.02*Math.sin(i),.01,0);
  for(const y of [.13,1.18,2.50])block(T,gate,agedBronze,.005,y,0,.16,.096,4.07);
  // These bands are embedded at the room shell, never in the moving gate
  // opening or the solved walkable center of its corridor.
  for(const [x,z] of [[115.71,77.52],[115.71,85.74],[125.94,77.52],[125.94,87.48]]){
    const y=cryptHeight(x,z);block(T,root,portalWood,x,y+1.61,z,.41,3.28,.57,0,.02,.016);
    for(const yy of [.19,2.93])block(T,root,agedBronze,x,y+yy,z,.51,.14,.62);
  }
  const lights=[];
  for(const [x,z,side] of [[119.30,63.9,1],[122.67,68.9,-1],[117.65,73.65,1],[124.35,74.6,-1],[116.12,81.0,1],[125.52,82.0,-1],[116.3,86.5,1],[129.13,85.2,-1]]){
    const y=cryptHeight(x,z)+1.78;
    block(T,root,iron,x,y-.14,z,.28,.18,.25,0,0,.05*side);
    const crystal=new T.Mesh(new T.OctahedronGeometry(.17,0),amber);crystal.scale.set(.72,1.66,.82);crystal.position.set(x+side*.15,y+.1,z);root.add(crystal);
    const point=new T.PointLight(0xffa668,19,8.8,2);point.position.set(x+side*.42,y+.48,z);root.add(point);
    lights.push([point,crystal,noise(x,z)*10]);
  }
  const rune=new T.Group(),loot=CRYPT_LOOT,yy=cryptHeight(loot.x,loot.z);rune.position.set(loot.x,yy+.77,loot.z);root.add(rune);
  block(T,root,portalWood,loot.x+.08,yy+.18,loot.z,.63,.40,.78);
  block(T,root,iron,loot.x+.08,yy+.41,loot.z,.73,.13,.90);
  const gem=new T.Mesh(new T.OctahedronGeometry(.25,0),pearl);gem.scale.set(.85,1.30,.66);rune.add(gem);
  const foes=createCryptWarden(T,{portalWood,iron,agedBronze,bone,ruby,coal});root.add(foes.root);
  packCryptRigidBoxes(T,root,'Crypt: rigid room trim',o=>
    o.position.x>=126?[128,0,85]:o.position.z<72?[121,0,66]:[121,0,81]);
  packCryptRigidBoxes(T,gate,'Crypt: rigid gate elements');
  function update(s,t){
    const d=s.crypt,e=d.foe,k=cryptPose(e);
    root.visible=d.inside;if(!root.visible){foes.stride.reset();return;}
    const fall=d.cleared?smooth(clamp((s.t-d.clearedAt)/.61,0,1)):0;
    gate.position.y=cryptHeight(gx,gz)+2.88*fall;
    rune.visible=d.cleared&&!d.claimed;rune.rotation.y=t*.58;rune.position.y=yy+.78+.048*Math.sin(t*3.3);
    for(const [light,shape,a] of lights){light.intensity=19+2.1*Math.sin(t*6.7+a)+1.2*Math.sin(t*13.4+a*3);shape.scale.y=1.5+.2*Math.sin(t*7+a);}
    foes.root.position.set(e.x,cryptHeight(e.x,e.z),e.z);foes.root.rotation.y=e.face;
    foes.update(e,k,s.t);
  }
  return {root,update};
}
// Blade pitch/yaw/roll, chest pitch/yaw/roll/drop, free-arm pitch/roll,
// lead and back foot pitch. These are visual only; attack windows live in crypt.js.
const WARDEN_NEUTRAL=[-.26,0,0,0,0,0,0,-.16,0,0,0];
const WARDEN_ACTIONS=[
  {
    ready:[-1.69,.13,.10,-.22,.10,-.10,-.105,-.73,.19,-.06,.14],
    contact:[-.02,.07,-.10,.31,-.05,.10,-.125,.47,.12,.11,-.10],
    follow:[.46,-.17,-.15,.47,-.12,.14,-.175,.67,.23,.17,-.14]
  },
  {
    ready:[-.08,1.56,.07,.15,.39,-.18,-.145,-.72,-.39,-.13,.20],
    contact:[-.21,.35,.02,.13,-.10,.11,-.112,.26,-.16,.10,-.12],
    follow:[-.06,-1.50,-.13,.20,-.48,.28,-.156,.54,-.33,.18,-.15]
  }
];
// A deflected blade reverses off the exact contact pose instead of
// snapping to idle; the second half leaves the existing punish window open.
const WARDEN_RECOIL=[
  [-.94,-.43,.30,-.26,.23,-.18,-.11,-.60,-.35,.02,-.02],
  [-.55,1.21,.29,-.29,-.25,.19,-.12,-.51,-.42,-.03,.02]
];
const RECOIL_CREST=.18;
export function cryptWardenMotion(phase,pattern,progress,out=new Float32Array(11)){
  const a=WARDEN_ACTIONS[pattern],p=clamp(progress,0,1);
  let from=WARDEN_NEUTRAL,to=WARDEN_NEUTRAL,u=0;
  if(phase==='windup'){
    if(p<=.77){to=a.ready;u=p/.77;}
    else{from=a.ready;to=a.contact;u=(p-.77)/.23;}
  }else if(phase==='strike'){from=a.contact;to=a.follow;u=p;}
  else if(phase==='recover'){from=a.follow;u=p;}
  else if(phase==='stagger'){
    if(p<=RECOIL_CREST){from=a.contact;to=WARDEN_RECOIL[pattern];u=p/RECOIL_CREST;}
    else{from=WARDEN_RECOIL[pattern];u=(p-RECOIL_CREST)/(1-RECOIL_CREST);}
  }
  const blend=smooth(clamp(u,0,1));
  for(let j=0;j<out.length;j++)out[j]=from[j]+(to[j]-from[j])*blend;
  return out;
}
// Use solved travel rather than the chase label: the warden can want to
// advance while pinned at the stairs or by solid masonry.
export function createCryptWardenStride(){
  let x=0,z=0,clock=NaN,phase=0,weight=0;
  const reset=()=>{clock=NaN;phase=0;weight=0;};
  return {reset,sample(e,t){
    if(e.phase!=='pursue'||!e.hp){reset();return 0;}
    const dt=t-clock,dist=Math.hypot(e.x-x,e.z-z);
    if(!Number.isFinite(dt)||dt<0||dt>.30||dist>.95){
      reset();x=e.x;z=e.z;clock=t;return 0;
    }
    if(dt>0){
      const speed=dist/dt;
      const drive=smooth(clamp((speed-.045)/1.55,0,1));
      phase=(phase+dist*(9/2.83))%(Math.PI*2);
      weight+=(drive-weight)*(1-Math.exp(-dt*(drive>weight?20:28)));
      if(weight<.002)weight=0;
      x=e.x;z=e.z;clock=t;
    }
    return Math.sin(phase)*weight;
  }};
}
function createCryptWarden(T,m){
  const root=new T.Group(),body=new T.Group(),mark=new T.Group(),strike=new T.Group(),arm=new T.Group();
  root.name='Crypt warden';root.add(body,mark);body.add(strike,arm);strike.position.set(.35,1.15,.031);arm.position.set(-.34,1.15,.04);
  const blk=(p,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>block(T,p,mat,x,y,z,w,h,d,rx,ry,rz);
  blk(body,m.coal,0,.72,-.10,.50,.95,.31,.10,0,.02);
  blk(body,m.iron,0,1.0,.035,.55,.57,.39,.10,0,.04);
  for(let j=0;j<4;j++)blk(body,m.bone,0,1.04+(j-1.5)*.113,.24,.44-.031*j,.055,.081,0,0,.027*Math.sin(j));
  blk(body,m.agedBronze,0,.747,.224,.56,.093,.105);
  blk(body,m.iron,0,1.68,0,.40,.47,.36,-.08,0,.02);
  for(const x of [-.095,.095])blk(body,m.ruby,x,1.66,.199,.09,.032,.027);
  blk(body,m.agedBronze,.025,1.92,-.015,.051,.137,.28,-.15);
  for(const s of [-1,1])blk(body,m.iron,s*.36,1.265,-.01,.27,.23,.31,.12,0,s*.28);
  for(const g of [strike,arm]){
    blk(g,m.bone,0,-.18,.04,.113,.36,.127);
    blk(g,m.iron,.01,-.43,.077,.145,.23,.139,-.15);
  }
  blk(strike,m.agedBronze,.008,-.49,.26,.27,.056,.118,0,0,.04);
  blk(strike,m.iron,.008,-.46,.78,.17,.09,1.07,0,0,-.02);
  blk(strike,m.bone,.011,-.416,.86,.035,.011,.88,0,0,0);
  const legs=[];
  for(const x of [-.15,.15]){
    const g=new T.Group();g.position.set(x,.635,0);body.add(g);legs.push(g);
    blk(g,m.iron,0,-.22,0,.18,.40,.193,.08);
    blk(g,m.bone,0,-.45,.018,.118,.234,.142);
    blk(g,m.iron,0,-.55,.065,.202,.139,.316);
  }
  for(const joint of [body,strike,arm,...legs])
    packCryptRigidBoxes(T,joint,'Crypt Warden: rigid joint plates');
  const pose=new Float32Array(11);
  let lastPattern=-1;const stride=createCryptWardenStride();
  strike.rotation.order='YXZ';
  const warn=new T.Mesh(new T.RingGeometry(.98,1.035,30,1,-Math.PI*.5-.83,1.66),new T.MeshBasicMaterial({color:0xe3a669,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide}));warn.rotation.x=-Math.PI*.5;mark.add(warn);
  return {root,stride,update(e,k,t){
    const q=e.phase,progress=k.progress,step=stride.sample(e,t);
    const collapse=q==='dead'?smooth(progress):0;
    cryptWardenMotion(q,k.pattern,progress,pose);
    body.rotation.set(pose[3],pose[4],pose[5]+collapse*1.41+.12*(e.hit/.21));
    body.position.y=pose[6]-collapse*.64+Math.abs(step)*.035;
    legs[0].rotation.x=step*.37+pose[9];legs[1].rotation.x=-step*.37+pose[10];
    strike.rotation.set(pose[0],pose[1],pose[2]);
    arm.rotation.set(pose[7]+step*.25,0,pose[8]);
    mark.visible=q==='windup';mark.position.y=.038;mark.rotation.y=e.aim-e.face;
    if(mark.visible){
      if(lastPattern!==k.pattern){lastPattern=k.pattern;const arc=k.pattern?1.5:.82;warn.geometry.dispose();warn.geometry=new T.RingGeometry(.97,1.025,40,1,-Math.PI*.5-arc,2*arc);}
      const f=(k.pattern?2.88:2.43)*(.56+.45*progress);warn.scale.set(f,f,1);warn.material.opacity=.20+.29*progress;
    }
  }};
}
