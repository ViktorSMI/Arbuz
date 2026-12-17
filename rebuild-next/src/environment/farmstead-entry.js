// Dressing for the original roadside lodge; every low piece hugs the old
// footing. No extra collision or path changes, and the door is visibly shut.
export function createFarmsteadEntry(T,group,{height,grain,spec}){
  const [x,z,w,d,h,,turn]=spec,Y=height(x,z),C=Math.cos(turn),S=Math.sin(turn);
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler();
  const m=new T.Matrix4(),box=new T.BoxGeometry(1,1,1),batches=new Map();
  const rim=new T.CylinderGeometry(.49,.53,1,8);
  const woodTex=(()=>{
    const N=128,img=new Uint8Array(N*N*4);let state=68720341;
    function rnd(){return ((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const u=i/N*Math.PI*2,v=j/N*Math.PI*2;
      const grainA=u*26+.67*Math.sin(v*2+.8*Math.sin(u*2))+.37*Math.sin(v*7+u*9);
      const fibers=14*Math.sin(grainA)+9*Math.sin(u*54+.82*Math.sin(v*4))+
        9*Math.sin(u*7+.53*Math.sin(v*2))+(rnd()-.5)*23;
      const valley=Math.max(0,Math.sin(grainA*.5+.48))**13*17;
      const value=198+fibers-valley,k=(j*N+i)*4;
      img[k]=value;img[k+1]=value*.97;img[k+2]=value*.91;img[k+3]=255;
    }
    const t=new T.DataTexture(img,N,N,T.RGBAFormat);t.name='Farmstead: offline split wood fiber';
    t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t;
  })();
  const wood=new T.MeshStandardMaterial({map:woodTex,bumpMap:woodTex,bumpScale:.021,roughness:.94});
  const edge=new T.MeshStandardMaterial({map:grain,roughness:.90});
  const iron=new T.MeshStandardMaterial({map:grain,metalness:.32,roughness:.63});
  const fire=new T.MeshStandardMaterial({color:0xffffff,emissive:0xd88542,emissiveIntensity:.81,roughness:.55});
  const glass=new T.MeshStandardMaterial({color:0xffce95,emissive:0xfba050,emissiveIntensity:1.0,roughness:.54});
  function piece(key,g,mat,u,v,y,w,h,d,tint,angle=0,roll=0,pitch=0){
    if(!batches.has(key))batches.set(key,{g,mat,a:[]});
    m.compose(p.set(x+C*u+S*v,Y+y,z-S*u+C*v),q.setFromEuler(e.set(pitch,turn+angle,roll)),s.set(w,h,d));
    batches.get(key).a.push([m.clone(),new T.Color(tint)]);
  }
  const F=-d*.5, R=w*.5;
  const planks=[0x796b53,0x6c604d,0x8b7c61,0x7c715d,0x685f4f,0x87735b];
  for(let i=0;i<24;i++){
    const u=-w*.474+i*w*.0409,dy=.041*Math.sin(i*3.19);
    piece('Farmstead entry: split boards',box,wood,u,F-.020,h*.50+dy,w*.0391,h*.952+.038*Math.sin(i*2.01),.048+.008*Math.sin(i*3.1),planks[(i*5+1)%planks.length],.012*Math.sin(i*3.5),.008*Math.sin(i*.6));
  }
  for(let i=0;i<23;i++){
    const v=-d*.468+i*d*.0427,dy=.035*Math.sin(i*5.17);
    piece('Farmstead entry: split boards',box,wood,R+.020,v,h*.50+dy,d*.041,h*.946+.048*Math.sin(i*2.7),.048+.009*Math.sin(i*.23),planks[(i*3+2)%planks.length],Math.PI/2,.006*Math.sin(i*3.2));
  }
  const timber=0x4f4136,bleach=0x897558;
  for(const u of [-w*.474,w*.474]){
    piece('Farmstead entry: frame and mullions',box,wood,u,F-.063,h*.50,.126,h*.98,.132,timber);
  }
  for(const level of [.19,2.36]){
    piece('Farmstead entry: frame and mullions',box,wood,0,F-.048,level,w*.988,.133,.129,timber);
    piece('Farmstead entry: frame and mullions',box,wood,R+.050,level>2?-.115:0,level,d*(level>2?.925:.988),.130,.132,timber,Math.PI/2);
  }
  // Closed door into the illuminated lodge, with a shallow recessed opening,
  // split vertical planks, real cross-bracing and dark forged hardware.
  const entrance=(key,g,mat,u,v,y,w,h,d,tint,angle=0,roll=0,pitch=0)=>{
    piece(key,g,mat,R-(v-F)*.54,.36+u,y,w,h,d*.54,tint,-Math.PI/2+angle,roll,pitch);
  };
  const DU=-.16,DY=.13,DW=.93,DH=1.94;
  entrance('Farmstead entry: dark recesses',box,edge,DU,F-.068,DY+DH*.5,DW+.30,DH+.15,.114,0x302921);
  for(let i=0;i<7;i++){
    const u=DU+(i-3)*DW/7;
    entrance('Farmstead entry: split boards',box,wood,u,F-.133,DY+DH*.5,DW*.136,DH-.024,.054,[0x5b4835,0x684f38,0x725842,0x5f4c3c,0x6d5541,0x62503a,0x77604a][i]);
  }
  for(const side of [-1,1]){
    entrance('Farmstead entry: frame and mullions',box,wood,DU+side*.527,F-.122,DY+DH*.50,.13,DH+.18,.171,side<0?bleach:0x746148,0,side*.020);
  }
  entrance('Farmstead entry: frame and mullions',box,wood,DU,F-.137,2.153,1.38,.19,.26,bleach,0,-.025);
  entrance('Farmstead entry: frame and mullions',box,wood,DU,F-.168,.67,.935,.10,.060,timber,0,.041);
  entrance('Farmstead entry: frame and mullions',box,wood,DU,F-.164,1.24,.104,1.31,.058,0x594a3d,0,-.58);
  for(const yy of [.48,1.66]){
    entrance('Farmstead entry: forged iron',box,iron,DU-.30,F-.184,yy,.31,.047,.025,0x444946,0,.037*Math.sin(yy*5));
  }
  entrance('Farmstead entry: forged pin',rim,iron,DU+.274,F-.213,1.07,.105,.049,.104,0x8e7759,0,0,Math.PI/2);
  const sideU=R+.025,sideV=.36+DU;
  const [px,pz]=[x+C*sideU+S*sideV,z-S*sideU+C*sideV];
  const slabY=Math.max(-.115,Math.min(.095,height(px,pz)-Y+.09));
  entrance('Farmstead entry: stone threshold',box,edge,DU,F-.062,slabY,1.34,.188,.245,0x88877a,0,-.030);
  entrance('Farmstead entry: stone threshold',box,edge,DU-.54,F-.037,.26,.21,.177,.22,0x706d61);
  entrance('Farmstead entry: stone threshold',box,edge,DU+.59,F-.035,.24,.22,.139,.20,0x727367);
  function window(u,v,level,angle=0,large=true){
    const W=large?.77:.59,H=large?.77:.61;
    const at=(a,forward)=>[u+Math.cos(angle)*a+Math.sin(angle)*forward,v-Math.sin(angle)*a+Math.cos(angle)*forward];
    const spec=(key,mat,x,dy,deep,w,h,d,tint)=>{const inset=angle===0?1:.54,[a,b]=at(x,deep*inset);piece(key,box,mat,a,b,level+dy,w,h,d*inset,tint,angle);};
    spec('Farmstead entry: dark recesses',edge,0,0,-.046,W+.26,H+.28,.111,0x3a2f28);
    for(const ix of [-1,1])for(const iy of [-1,1]){
      spec('Farmstead entry: window glow',fire,ix*W*.246,iy*H*.246,-.108,W*.438,H*.437,.038,ix+iy<0?0xce9a5d:0xffcf8a);
    }
    for(const dx of [-1,1]){
      spec('Farmstead entry: frame and mullions',wood,dx*(W*.55),0,-.127,.091,H+.15,.141,0x65533d);
    }
    spec('Farmstead entry: frame and mullions',wood,0,H*.538,-.132,W+.24,.104,.151,bleach);
    spec('Farmstead entry: frame and mullions',wood,0,-H*.58,-.148,W+.24,.086,.194,0x6d5e4a);
    spec('Farmstead entry: frame and mullions',wood,0,0,-.136,.041,H+.014,.051,0x5b4a36);
    spec('Farmstead entry: frame and mullions',wood,0,0,-.133,W+.02,.042,.048,0x665139);
  }
  window(-1.34,F,1.41);
  window(1.22,F,1.56);
  window(R,-1.23,1.52,-Math.PI/2);
  window(R,1.48,1.53,-Math.PI/2,false);
  // A light under the timber eave, small enough to stay a physical prop,
  // not an extra magical wash of light on the whole road.
  entrance('Farmstead entry: forged iron',box,iron,.63,F-.142,1.98,.075,.06,.23,0x4c4f43);
  entrance('Farmstead entry: forged iron',box,iron,.63,F-.239,1.85,.073,.335,.065,0x41413b);
  entrance('Farmstead entry: threshold lantern',box,glass,.63,F-.247,1.73,.151,.197,.131,0xfbc089);
  entrance('Farmstead entry: forged iron',box,iron,.63,F-.248,1.849,.207,.056,.190,0x4e493a);
  entrance('Farmstead entry: forged iron',box,iron,.63,F-.247,1.617,.183,.041,.170,0x504839);

  for(const [name,{g,mat,a}] of batches){
    const o=new T.InstancedMesh(g,mat,a.length);o.name=name;o.receiveShadow=true;
    a.forEach(([M,C],i)=>{o.setMatrixAt(i,M);o.setColorAt(i,C);});
    group.add(o);
  }
}
