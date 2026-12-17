import {SLATE_TARN} from './environment/slate-tarn.js';

const POOL=12, LIFE=.48;
export function shallowTarn(x,z,height,tarn=SLATE_TARN){
  if(Math.abs(x-tarn.x)>tarn.rx||Math.abs(z-tarn.z)>tarn.rz)return false;
  const depth=tarn.level-height(x,z);
  return depth>.025&&depth<.78;
}

// Use the solved player displacement: blocked input, idling and teleports
// cannot leave a stream of effects. Sample across the narrow sloped bank.
export function createTarnSampler(height,emit){
  let lastX=NaN,lastZ=NaN,progress=0,wet=false;
  function reset(){lastX=lastZ=NaN;progress=0;wet=false;}
  function update(x,z,rolling,airborne=false){
    if(airborne){lastX=x;lastZ=z;progress=0;wet=false;return;}
    const ax=lastX,az=lastZ,dx=x-ax,dz=z-az,d=Math.hypot(dx,dz);
    lastX=x;lastZ=z;
    if(!Number.isFinite(d)||d>1.35){progress=0;wet=false;return;}
    if(d<1e-5)return;
    if(Math.abs(x-SLATE_TARN.x)>SLATE_TARN.rx+d||Math.abs(z-SLATE_TARN.z)>SLATE_TARN.rz+d){
      progress=0;wet=false;return;
    }
    const n=Math.ceil(d/.09),spacing=rolling?.30:.55;
    for(let i=1;i<=n;i++){
      const qx=ax+dx*(i/n),qz=az+dz*(i/n);
      if(!shallowTarn(qx,qz,height)){
        progress=0;wet=false;continue;
      }
      progress+=d/n;
      if(!wet||progress>=spacing){emit(qx,qz,rolling);progress=0;}
      wet=true;
    }
  }
  return {update,reset};
}

export function createTarnContacts(T,scene,height){
  const geometry=new T.PlaneGeometry(2,2);geometry.rotateX(-Math.PI*.5);
  const fade=new T.InstancedBufferAttribute(new Float32Array(POOL),1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('rippleLife',fade);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`
      attribute float rippleLife;
      varying vec2 ringUV;
      varying float life;
      void main(){
        ringUV=uv;life=rippleLife;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 ringUV;
      varying float life;
      void main(){
        float r=length(ringUV*2.-1.),x=ringUV.x*2.-1.;
        float crest=1.-smoothstep(.014,.080,abs(r-.80+.026*x));
        float echo=1.-smoothstep(.012,.047,abs(r-.60));
        float opacity=(crest*.61+echo*.22)*life;
        if(opacity<.014)discard;
        gl_FragColor=vec4(.50,.78,.79,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new T.InstancedMesh(geometry,material,POOL);
  mesh.name='Shallow-water contact wakes';mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
  const wakes=Array.from({length:POOL},()=>({age:LIFE,x:0,z:0,rolling:false}));
  const transform=new T.Matrix4();
  let cursor=0,total=0;
  const sampler=createTarnSampler(height,(x,z,rolling)=>{
    const wake=wakes[cursor];cursor=(cursor+1)%POOL;
    wake.age=0;wake.x=x;wake.z=z;wake.rolling=rolling;
    total++;
  });
  function update(dt){
    const was=mesh.count;let live=0;
    for(const w of wakes)if(w.age<LIFE){
      w.age+=dt;if(w.age>=LIFE)continue;
      const t=w.age/LIFE,extent=(w.rolling?.20:.14)+(w.rolling?.93:.65)*t;
      transform.makeScale(extent,1,extent);
      transform.setPosition(w.x,SLATE_TARN.level+.019,w.z);
      mesh.setMatrixAt(live,transform);
      fade.setX(live,(1-t)*(1-t)*Math.min(1,t*13));
      live++;
    }
    mesh.count=live;mesh.visible=live>0;
    if(was||live){mesh.instanceMatrix.needsUpdate=true;fade.needsUpdate=true;}
  }
  function reset(){sampler.reset();for(const w of wakes)w.age=LIFE;mesh.count=0;mesh.visible=false;total=0;}
  return {sample:sampler.update,update,reset,stats:()=>({active:mesh.count,emitted:total})};
}
