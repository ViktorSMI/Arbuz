// Shared determinism only: the game owns whether/how gust displacement is
// applied. This file adds no collider, height change, trigger or HUD.
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t);};
export const WIND_LEE=Object.freeze({x:4.90,z:406.80,minX:3.80,maxX:5.65,minZ:403.80,maxZ:410.20});
export function windSaddleGust(t){
  const a=.50+.36*Math.sin(t*1.27+.36)+.15*Math.sin(t*.66-1.17)+.08*Math.sin(t*2.74);
  return .12+.88*smooth(.225,.92,a);
}
export function windLeeWeight(x,z){
  return smooth(3.8,4.48,x)*(1-smooth(5.28,5.65,x))*smooth(403.80,404.80,z)*(1-smooth(408.80,410.20,z));
}
export function windSaddleExposure(x,z){
  return smooth(384.9,390.8,z)*(1-smooth(411.6,417.2,z))
    *smooth(-13,-7,x)*(1-smooth(12,19,x))*(1-.88*windLeeWeight(x,z));
}

export function createWindGusts(T,group,{height,grain}){
  const root=new T.Group();root.name='Wind saddle: windbreak pennants and passing grit';group.add(root);
  const wood=new T.MeshStandardMaterial({color:0x786951,map:grain,bumpMap:grain,bumpScale:.026,roughness:.95});
  const iron=new T.MeshStandardMaterial({color:0x635a4c,map:grain,roughness:.89,metalness:.17});
  const clothMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96});
  const pole=new T.CylinderGeometry(.045,.076,1,7),grip=new T.CylinderGeometry(.073,.078,1,8);
  const timberA=[],ironA=[],flags=[];
  const M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),R=new T.Euler(),S=new T.Vector3();
  function instance(target,x,y,z,w,h,d,rz=0){
    M.compose(P.set(x,y,z),Q.setFromEuler(R.set(0,0,rz)),S.set(w,h,d));target.push(M.clone());
  }
  function pennant(x,z,hh,length,span,lee,lean,topTuck){
    const bottom=height(x,z)+topTuck;
    instance(timberA,x+.5*Math.sin(lean)*hh,bottom+.5*hh,z,1,hh+.13,1,-lean);
    const X=x+Math.sin(lean)*hh,Y=bottom+hh-.115;
    instance(ironA,X,Y+.052,z,1,.10,1,-lean);
    instance(ironA,X-.010,Y-span*.69,z,.91,.082,.91,-lean);
    const N=19,V=6,pos=new Float32Array((N+1)*(V+1)*3),col=[],uv=[],I=[];
    const base=new T.Color(lee?0x9a8262:0x956951),edge=new T.Color(lee?0xba9c78:0xc1986c);
    for(let j=0;j<=V;j++)for(let i=0;i<=N;i++){
      const u=i/N,v=j/V,out=(j*(N+1)+i)*3;
      pos[out]=X-u*length;pos[out+1]=Y-v*span;pos[out+2]=z;
      const streak=.94+.021*Math.sin(i*3.7+j*.47)+.017*Math.cos(j*4.4+i*.32);
      const c=base.clone().lerp(edge,smooth(.67,.99,v)*.72).multiplyScalar(streak);
      col.push(c.r,c.g,c.b);uv.push(u,v);
      if(j<V&&i<N){const k=j*(N+1)+i,l=k+N+1;I.push(k,k+1,l,k+1,l+1,l);}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();
    // Explicit envelope: animated tips stay within it and batches can
    // frustum-cull without rescanning a dynamic vertex array each frame.
    g.boundingSphere=new T.Sphere(new T.Vector3(X-length*.49,Y-span*.58,z),Math.hypot(length*.64,span+.32,.49));
    const mesh=new T.Mesh(g,clothMat);mesh.name=lee?'Wind saddle: slack lee cloth':'Wind saddle: exposed weather pennant';
    mesh.receiveShadow=true;root.add(mesh);
    flags.push({g,X,Y,z,length,span,lee,N,V});
  }
  pennant(.79,397.16,2.24,1.52,.63,false,-.07,-.08);
  pennant(6.52,406.82,1.94,.87,.42,true,.07,.03);
  for(const [name,g,mat,items] of [['Wind saddle: tied ashwood posts',pole,wood,timberA],['Wind saddle: pole iron ties',grip,iron,ironA]]){
    const o=new T.InstancedMesh(g,mat,items.length);o.name=name;o.receiveShadow=true;
    items.forEach((m,i)=>o.setMatrixAt(i,m));root.add(o);
  }

  const dustCount=54,steps=22,flow=[],dust=new T.BufferGeometry(),xyz=new Float32Array(dustCount*3),weights=new Float32Array(dustCount);
  let seed=0x57494e44;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  for(let j=0;j<dustCount;j++){
    const a=rand(),z=389.45+24.92*rand(),start=5.55+4.2*rand(),len=9.3+4.9*rand(),size=.037+.078*rand();
    const y=[];
    for(let k=0;k<=steps;k++)y[k]=height(start-len*k/steps,z);
    flow.push({z,start,len,y,a,size,wobble:.03+.09*rand(),pace:.062+.092*rand()});
  }
  dust.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage));
  dust.setAttribute('aGrit',new T.BufferAttribute(weights,1).setUsage(T.DynamicDrawUsage));
  dust.boundingSphere=new T.Sphere(new T.Vector3(0,13,402.0),20.0);
  const mDust=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{projectedSize:{value:485}},
    vertexShader:`
      attribute float aGrit;
      uniform float projectedSize;
      varying float amount;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.0);
        float z=max(1.0,-p.z);
        amount=aGrit*(1.0-smoothstep(18.0,31.0,z));
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(projectedSize*.080/z,1.0,4.0);
      }`,
    fragmentShader:`
      varying float amount;
      void main(){
        vec2 p=(gl_PointCoord-.50)*vec2(1.0,2.2);
        float a=(1.0-smoothstep(.05,.52,length(p)))*amount;
        if(a<.012)discard;
        gl_FragColor=vec4(.49,.48,.41,.64*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const grit=new T.Points(dust,mDust);grit.name='Wind saddle: ground-skimming grit';root.add(grit);

  function update(t,player,exploring=true){
    if(!exploring){root.visible=false;return;}
    if(player){root.visible=player.z>365&&player.z<421.4;if(!root.visible)return;}
    const gust=windSaddleGust(t);
    for(const {g,X,Y,z,length,span,lee,N,V} of flags){
      const d=lee?.19:1,wind=gust*d,attr=g.attributes.position;
      for(let j=0;j<=V;j++)for(let i=0;i<=N;i++){
        const u=i/N,v=j/V,k=j*(N+1)+i;
        // Same stationary tied edge throughout. The trailing cloth lifts in
        // the crosswind; different uneven cuts fray the opposite side.
        const fringe=(1-smooth(.64,1.0,u))*.02+smooth(.60,1.,u)*(.061*Math.sin(v*18.)+.029*Math.cos(v*31.));
        const near=Math.sin(u*Math.PI*.51),fall=u*u*(.154+.276*(1-wind))*(lee?1.22:1);
        const flutter=Math.sin(t*(4.62+2.61*wind)-u*13.0+v*1.14);
        const rise=near*wind*.165+near*flutter*(.019+.073*wind);
        const lean=u*length*(.70+.30*wind);
        const q=z+near*(Math.sin(t*(4.1+wind*2.2)-u*9.3+v*.7)*(.037+.109*wind)+.105*wind);
        attr.setXYZ(k,X-lean+fringe,Y-v*span-fall+rise,q);
      }
      attr.needsUpdate=true;g.computeVertexNormals();
    }
    for(let j=0;j<dustCount;j++){
      const {z,start,len,y,a,wobble,pace}=flow[j];
      const travel=t*pace+a + .033*Math.sin(t*.64+a*6.28318),f=travel-Math.floor(travel),s=Math.min(f*steps,steps-1e-6),k=Math.floor(s);
      const x=start-len*f,ground=y[k]+(y[k+1]-y[k])*(s-k);
      dust.attributes.position.setXYZ(j,x,ground+.055+wobble*(.66+.28*Math.sin(t*3.6+a*27.0)),z+.09*Math.sin(a*8.8+t*.90));
      const edge=smooth(0,.17,f)*(1-smooth(.79,1.,f));
      weights[j]=edge*windSaddleExposure(x,z)*(.055+.43*gust)*(.52+.48*Math.cos(t*2.49+a*38)**2);
    }
    dust.attributes.position.needsUpdate=true;dust.attributes.aGrit.needsUpdate=true;
  }
  update(0);
  // Preparing buffers must not turn a distant effect on before the first
  // exploration tick. The arena mirror can see farther than the main view.
  root.visible=false;
  return {root,update};
}
