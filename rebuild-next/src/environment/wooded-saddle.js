/* One short crossing over the first fixed creek, authored offline. Analytic
   terrain height follows the deck; rendered water only occupies both banks. */
export function createCreek(T,group,{height,streamHeight,streamCourse,grade,grain}){
  const stone=new T.MeshStandardMaterial({map:grain,roughness:.91});
  // No sampled scene reflection: a narrow analytic sky lobe over a
  // tint of the submerged bed. It cannot blow out like the old metal film.
  const pool=new T.ShaderMaterial({
    fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{uCreekTime:{value:0}}]),
    vertexShader:`
      attribute vec3 creekProfile;
      varying vec3 vCreekPoint;
      varying vec3 vCreekBank;
      #include <fog_pars_vertex>
      void main(){
        vCreekPoint=(modelMatrix*vec4(position,1.)).xyz;
        vCreekBank=creekProfile;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform float uCreekTime;
      varying vec3 vCreekPoint;
      varying vec3 vCreekBank;
      #include <fog_pars_fragment>
      float wave(float phase){
        return sin(phase)*(1.-smoothstep(.74,2.81,fwidth(phase)));
      }
      void main(){
        vec3 p=vCreekPoint;
        float across=vCreekBank.x,d=clamp(vCreekBank.y/.37,0.,1.);
        float bank=1.-smoothstep(.78,1.,abs(across));
        float end=smoothstep(.02,.67,vCreekBank.z);
        float core=(.28+.72*bank)*end;
        float t=uCreekTime;
        // The ford slopes down toward negative world x. Positive phase
        // rates below move the wave pattern in that same direction.
        float slide=sin(p.x*1.41+across*4.3)*.74+sin(p.x*3.48-across*7.8)*.32;
        float wash=wave(p.x*6.6+across*5.3+slide+t*5.4);
        float cap=wave(p.x*18.2-across*8.1+slide*1.47+t*13.8);
        float crossWave=wave(p.x*11.6+across*18.1-slide*.38+t*6.9);
        float drift=wave(p.x*2.44+across*7.5+t*1.68);
        float granule=wave(p.x*17.2+p.z*19.6)*wave(p.x*24.9-p.z*13.1);
        float stone=smoothstep(.23,.89,granule*.57+wave(p.x*11.3+p.z*8.9)*.32+.13);
        vec3 silt=mix(vec3(.035,.052,.045),vec3(.060,.061,.047),.34+.22*wave(p.x*2.9+across*5.1));
        silt*=.81+.39*stone;
        vec3 bed=mix(silt,vec3(.014,.029,.028),d*(.57+.43*bank));
        bed*=.91+.12*drift+.059*wash;
        vec3 up=normalize(vec3(-.014+.043*wash+.024*cap,1.,.034*crossWave+.025*drift));
        vec3 eye=normalize(cameraPosition-p);
        float view=clamp(dot(up,eye),0.,1.);
        float fres=pow(1.-view,3.25);
        vec3 ray=reflect(-eye,up);
        float sky=pow(clamp(dot(ray,normalize(vec3(.12,.60,-.69))),0.,1.),23.);
        float shade=.52+.48*smoothstep(-.51,.72,drift*.71+crossWave*.27);
        float riffle=wave(p.x*4.62-across*8.4+slide+t*2.10);
        float ripple=pow(clamp(.50+ .50*(.72*wash+.28*cap),0.,1.),7.)*
          smoothstep(-.22,.66,crossWave*.74+riffle*.26)*(.52+.48*bank);
        vec3 water=bed+vec3(.033,.060,.073)*fres*core+vec3(.084,.118,.141)*sky*shade*core;
        water+=vec3(.054,.092,.103)*ripple*core;
        float shore=1.-smoothstep(.88,1.,abs(across));
        gl_FragColor=vec4(water,core*shore*(.91+.07*fres));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  pool.name='Ford creek: shallow run with downhill ripples';
  const bed=[],profile=[],ids=[];
  for(const [a,b] of [[-3.5,13.95],[20.55,39.1]]){
    const n=Math.ceil((b-a)/.40),from=bed.length/3;
    for(let i=0;i<=n;i++){
      const x=a+(b-a)*i/n,z=streamCourse(x);
      const end=Math.min(1,i*.18,(n-i)*.18),width=(1.17+.35*Math.sin(x*.51+1.15)+.35*Math.cos(x*.731))*end;
      for(let j=0;j<5;j++){
        const u=(j-2)/2, zz=z+u*Math.max(.035,width);
        const floor=height(x,zz);
        const y=Math.max(floor+.018,streamHeight(x)+.016*Math.sin(x*3.0+j*1.66));
        bed.push(x,y,zz);profile.push(u,Math.max(0,y-floor-.018),end);
        if(i<n&&j<4){const a=from+i*5+j,b=a+5;ids.push(a,a+1,b,a+1,b+1,b);}
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(bed,3));geo.setAttribute('creekProfile',new T.Float32BufferAttribute(profile,3));geo.setIndex(ids);geo.computeVertexNormals();
  const water=new T.Mesh(geo,pool);water.name='Wooded saddle: shallow creek';water.receiveShadow=true;group.add(water);

  const block=new T.BoxGeometry(1,1,1),pieces=[];
  const mat=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  // The road is nearly straight at the ford; point rows toward the rise so
  // the stone sill looks deliberately laid, not snapped across world axes.
  const at=(z,dx)=>[17-.295*(z-152.8)+dx,z+.265*dx];
  function stoneAt(z,dx,sy,sx,sz,tint,dY,r=0){
    const [x,qz]=at(z,dx);
    p.set(x,grade(z)+dY,qz);s.set(sx,sy,sz);q.setFromEuler(e.set(0,-.265+r,0));mat.compose(p,q,s);
    pieces.push([mat.clone(),new T.Color(tint)]);
  }
  for(let row=0;row<10;row++)for(let col=0;col<6;col++){
    const z=150.52+row*.442,dx=(col-2.5)*.625+(row%2?.055:-.030);
    stoneAt(z,dx,.14,.598,.419,[0x55625b,0x657168,0x7a8274,0x626761,0x515c56][(row*7+col*3)%5],-.016+.017*Math.sin(col*4.2+row),.021*Math.sin(col*2+row));
  }
  // Broken, low edge blocks are deliberately outside the main travel strip.
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const z=150.51+i*.67,dx=side*(1.94+.065*Math.sin(i*3.1));
    stoneAt(z,dx,i===2||i===6?.27:.47,.40,.60,0x56635d,.14,.05*Math.sin(i*2.63));
    if(i%2===0)stoneAt(z,dx,.55,.47,.55,0x425450,-.34,.02);
  }
  const deck=new T.InstancedMesh(block,stone,pieces.length);deck.name='Wooded saddle: dressed stone ford';deck.receiveShadow=true;
  for(let i=0;i<pieces.length;i++){deck.setMatrixAt(i,pieces[i][0]);deck.setColorAt(i,pieces[i][1]);}
  group.add(deck);
  return {fordSurface:deck.material,update(t){pool.uniforms.uCreekTime.value=t;}};
}
