import {wetReflectionPatches,installWetReflectionWindow} from './reflection-window.js';
/* A thin wet film on the existing arena pavers and the existing planar mirror. */
export function createArenaWater(T, pavingMaterial, tiles) {
  const span=21.6,x0=-span*.5,z0=25-span*.5,res=320;
  const pixels=new Uint8Array(res*res*4);
  const tileGrid=new Map(tiles.map(tile=>[tile.row*32+tile.col,tile]));
  const unit=(v)=>Math.min(1,Math.max(0,v));
  const sm=(a,b,x)=>{const n=unit((x-a)/(b-a));return n*n*(3-2*n);};
  const pCold=[[3.1,23.05,1.95,1.38,.14],[-4.6,21.43,1.55,1.91,-.49],[-3.4,29.25,1.25,1.70,-.13],[5.10,28.2,1.63,2.02,.43],[1.47,30.4,1.1,.87,.2]]
    .map(([x,z,rx,rz,phi])=>{
      const a=Math.cos(phi),b=Math.sin(phi);
      const dx=1.29*Math.hypot(a*rx,b*rz),dz=1.29*Math.hypot(b*rx,a*rz);
      return {x,z,rx,rz,a,b,left:x-dx,right:x+dx,front:z-dz,back:z+dz};
    });
  const bin=(x,y)=>{let k=Math.imul(x+134,1640531527)^Math.imul(y+71,3266489917);k=Math.imul(k^(k>>>16),2246822519);return ((k^(k>>>13))>>>0)/4294967296;};
  const noise=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),u=sm(0,1,x-i),v=sm(0,1,y-j);
    return (bin(i,j)*(1-u)+bin(i+1,j)*u)*(1-v)+(bin(i,j+1)*(1-u)+bin(i+1,j+1)*u)*v;
  };
  for(let v=0;v<res;v++)for(let u=0;u<res;u++){
    const x=x0+span*(u+.5)/res,z=z0+span*(v+.5)/res,index=(v*res+u)*4;
    const r=Math.hypot(x,z-25), edge=1-sm(9.25,9.87,r);
    pixels[index+3]=255;
    // Outside the film all color channels are zero. Farther than the
    // largest possible noise expansion of every puddle, only green film
    // remains; it does not depend on the paver joints.
    if(edge===0)continue;
    let possible=false;
    for(let i=0;i<pCold.length;i++){
      const p=pCold[i];
      if(x>=p.left&&x<=p.right&&z>=p.front&&z<=p.back){possible=true;break;}
    }
    if(!possible){pixels[index+1]=Math.round(255*unit(edge*.095));continue;}
    const n=noise(x*1.9+17,z*1.36),micro=noise(x*8.4,z*7.3);
    let D=0;
    for(let i=0;i<pCold.length;i++){
      const p=pCold[i];
      if(x<p.left||x>p.right||z<p.front||z>p.back)continue;
      const xOffset=x-p.x,zOffset=z-p.z;
      const xx=(p.a*xOffset-p.b*zOffset)/p.rx,zz=(p.b*xOffset+p.a*zOffset)/p.rz;
      D=Math.max(D,1-Math.hypot(xx,zz)+.34*(n-.5)+.22*(micro-.5));
    }
    if(D<=.01){pixels[index+1]=Math.round(255*unit(edge*.095));continue;}
    const clear=sm(1.84,4.0,Math.hypot(x*.98,(z-24.9)*.87));
    let dist=4,top=-.025;
    const row=Math.round((z-25)/.86);
    for(let j=row-1;j<=row+1;j++){
      const col=Math.round((x-(j%2?.46:0))/.98);
      for(let k=col-1;k<=col+1;k++){
        const tile=tileGrid.get(j*32+k);if(!tile)continue;
        const lx=x-tile.x,lz=z-tile.z,px=tile.c*lx-tile.s*lz,pz=tile.s*lx+tile.c*lz;
        const sx=Math.abs(px)-tile.sx*.48,sz=Math.abs(pz)-tile.sz*.462;
        const center=Math.min(0,Math.max(sx,sz))+Math.hypot(Math.max(0,sx),Math.max(0,sz));
        if(center<dist){dist=center;top=tile.top;}
      }
    }
    const seam=sm(-.115,.030,dist),low=1-sm(-.020,.013,top);
    // Prefer to finish along a joint: a wet paver gives way to a matte paver
    // at one shared edge. Closely spaced pavers can still share pooled water.
    const shallow=D+.30*seam+.16*low;
    const pooled=sm(.24,.72,shallow)*sm(.035,.33,D);
    const jointWater=seam*sm(.17,.66,D)*(.58+.42*low);
    const edgeFilm=sm(.01,.38,D)*(.48+.35*n);
    const film=edge*(.095+.37*edgeFilm+.38*pooled+.22*jointWater);
    const reflection=edge*clear*(.10*edgeFilm+.47*pooled+.25*jointWater)*(.58+.42*sm(.05,.83,n));
    pixels[index]=Math.round(255*unit(reflection));pixels[index+1]=Math.round(255*unit(film));
    pixels[index+2]=Math.round(255*unit(pooled));
  }
  const mask=new T.DataTexture(pixels,res,res,T.RGBAFormat);mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true;
  const coordinates='vec2((vWetWorld.x+10.8)/21.6,(vWetWorld.z-14.2)/21.6)';
  pavingMaterial.onBeforeCompile=(shader)=>{
    shader.uniforms.rainMask={value:mask};
    shader.vertexShader='varying vec3 vWetWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vec4 wetPosition=vec4(transformed,1.0);
       #ifdef USE_INSTANCING
       wetPosition=instanceMatrix*wetPosition;
       #endif
       vWetWorld=(modelMatrix*wetPosition).xyz;
    `);
    shader.fragmentShader='uniform sampler2D rainMask;varying vec3 vWetWorld;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float localWet=texture2D(rainMask,${coordinates}).g;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.65,.75,.77),localWet);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.25,smoothstep(.11,.78,localWet));
      `);
  };
  pavingMaterial.customProgramCacheKey=()=> 'arbuz-paver-waterfilm-1';

  // Called explicitly by the owner of the already-existing planar reflection.
  // Keep its virtual camera and target resolution; crop only unused texels.
  function configureReflection(mirror,scene,mainCamera){
    const old=mirror.geometry;
    const plane=new T.PlaneGeometry(span,span);plane.translate(0,-25,0);
    mirror.geometry=plane;old.dispose();
    mirror.position.y=.031;
    const a=mirror.material;
    a.uniforms.rainMask={value:mask};
    a.fragmentShader=`
      uniform sampler2D tDiffuse;uniform sampler2D rainMask;uniform float elapsed;
      varying vec4 q; varying vec3 w;
      void main(){
        vec3 water=texture2D(rainMask,vec2((w.x+10.8)/21.6,(w.z-14.2)/21.6)).rgb;
        if(water.r<.008)discard;
        float flow=w.x*15.13+w.z*9.8+elapsed*.93;
        float ripple=sin(flow+1.4*sin(w.z*3.42-w.x*1.33+elapsed*.28));
        vec2 wave=vec2(ripple,cos(w.x*8.3-w.z*12.11-elapsed*.76));
        vec3 N=normalize(vec3(wave.x*.037,1.,wave.y*.028));
        float cosView=clamp(dot(normalize(cameraPosition-w),N),0.,1.);
        float grazing=pow(1.-cosView,3.);
        vec2 uv=clamp(q.xy/q.w+wave*(.00058+.0010*water.b),vec2(.003),vec2(.997));
        vec2 b=vec2(.00145,.0012)*(1.1-.59*water.b);
        vec3 ray=texture2D(tDiffuse,uv).rgb*.51;
        ray+=texture2D(tDiffuse,clamp(uv+b,vec2(.003),vec2(.997))).rgb*.245;
        ray+=texture2D(tDiffuse,clamp(uv-b,vec2(.003),vec2(.997))).rgb*.245;
        vec3 wetColor=mix(ray,ray*vec3(.74,.87,.87),.27+.30*water.b);
        gl_FragColor=vec4(wetColor, min(.57,water.r*(.40+.70*grazing)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;
    a.needsUpdate=true;
    if(scene)installWetReflectionWindow(T,scene,mirror,wetReflectionPatches(T,mask,span),mainCamera);
  }
  return {configureReflection};
}

