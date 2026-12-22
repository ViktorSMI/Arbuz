// A small *surface seep*, not a cut lake. Water follows the established
// hillside as a thin downhill trickle, leaving a dry stopping shelf.
export const FOREST_SEEP_TRAIL=Object.freeze([[8.78,71.49],[10.75,71.77],[12.75,72.20]].map(Object.freeze));
export const FOREST_SEEP_LOOKOUT=Object.freeze({x:12.75,z:72.20,yaw:1.91});
const sat=t=>Math.max(0,Math.min(1,t));
const s=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t);};
export function forestSeepCover(x,z){
  if(x<8.3||x>14||z<70.2||z>73.7)return 0;
  const center=71.5+.17*(x-8.7);
  const tread=(1-s(.33,1.12,Math.abs(z-center)))*s(8.6,10.7,x)*(1-s(12.77,14,x));
  return tread*.82;
}
export function createForestSeep(T,group,{height,grain}){
  const root=new T.Group();root.name='East forest: fern seep and dry bank';group.add(root);
  let seed=0x3bb0ca8e;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const color=new T.Color(),p=[],uv=[],rgb=[];
  function triangle(a,b,c,hex,k=1){
    color.setHex(hex).multiplyScalar(k);
    for(const v of [a,b,c]){p.push(...v);uv.push(.84*v[0]+.45*v[2],1.47*v[1]+.69*v[2]);rgb.push(color.r,color.g,color.b);}
  }
  function polyStone(x,z,w,l,h,angle){
    const ps=[],n=7, phase=r()*6.28, top=height(x,z)+h;
    for(let j=0;j<n;j++){
      const t=j/n*Math.PI*2,px=Math.cos(t)*w*(.38+r()*.17),pz=Math.sin(t)*l*(.39+r()*.17);
      const c=Math.cos(angle),s=Math.sin(angle),X=x+px*c-pz*s,Z=z+px*s+pz*c,Y=height(X,Z);
      ps.push([[X,Y-.08,Z],[X,Y+h*(.42+.27*r()),Z],[x+(X-x)*.74,top+.047*Math.cos(t+phase),z+(Z-z)*.74]]);
    }
    const cap=[x-.08*w,top+.027,z+.07*l],cols=[0x53625b,0x545b54,0x75817b,0x7c7b6d,0x6c7268,0x69695c],base=Math.floor(r()*cols.length);
    for(let i=0;i<n;i++){
      const j=(i+1)%n,col=cols[(base+Math.floor(i/3))%cols.length],a=ps[i],b=ps[j];
      triangle(a[0],a[1],b[0],col,.62);
      triangle(a[1],b[1],b[0],col,.69);
      triangle(a[1],a[2],b[1],col,.88);
      triangle(a[2],b[2],b[1],col,.87);
      triangle(cap,b[2],a[2],col,.97+.06*r());
    }
  }
  // Jagged source stones cluster from one direction rather than ring the water.
  for(const [x,z,w,l,h,a] of [[16.32,72.97,1.53,.78,.885,.31],[16.91,72.54,1.31,.71,.617,-.29],
    [15.56,73.03,.69,.52,.248,-.21],[17.13,71.99,.92,.55,.246,.21],[15.01,72.93,.75,.42,.196,.41],
    [14.54,72.71,.76,.35,.151,.40],[17.19,71.10,.65,.41,.178,-.53],[16.34,69.25,.93,.70,.117,.23],
    [14.18,69.42,.68,.47,.125,.65]])polyStone(x,z,w,l,h,a);
  const run=(z)=>15.16+.385*(z-71.18)+.20*Math.sin((z-70.8)*1.82);
  for(let i=0;i<30;i++){
    const z=69.18+r()*3.45,x=run(z)+(r()<.54?-1:1)*(.67+r()*.59),w=.09+.43*r();
    if(x<13.66)continue;
    polyStone(x,z,w,w*(.67+.36*r()),.030+.084*r(),r()*6.28);
  }
  const gravel=new T.BufferGeometry();
  gravel.setAttribute('position',new T.Float32BufferAttribute(p,3));gravel.setAttribute('uv',new T.Float32BufferAttribute(uv,2));gravel.setAttribute('color',new T.Float32BufferAttribute(rgb,3));gravel.computeVertexNormals();
  const km=new T.MeshStandardMaterial({map:grain??null,bumpMap:grain??null,bumpScale:.017,roughness:.78,vertexColors:true});
  const rocks=new T.Mesh(gravel,km);rocks.name='Forest seep: seated ironstone and wet gravel';rocks.receiveShadow=true;root.add(rocks);
  const pp=[],uu=[],ii=[],rows=28,cols=12;
  // Last rows follow the exposed west face of the actual source stone.
  // Rotate the cross-section into the slope so the fall is visible from
  // the dry bank, rather than raising water behind the opaque rock.
  const lip=[
    [15.46,71.96,0,.38,.04],[15.42,72.26,.028,.25,.12],
    [15.44,72.52,.12,.10,.16],[15.54,72.62,.22,.025,.16],
    [15.57,72.65,.42,.01,.15],[15.64,72.72,.62,.005,.14],
    [15.72,72.78,.78,.006,.12],[15.92,72.86,.89,.02,.12],
  ];
  for(let j=0;j<=rows;j++){
    const t=j/rows,z=68.68+4.19*t,x=run(z),tail=lip[j-21];
    const taper=Math.sin(t*Math.PI)**.49;
    const w=taper*(.36+.31*Math.exp(-(((t-.44)/.14)**2))+
      .19*Math.exp(-(((t-.75)/.13)**2))-.18*Math.exp(-(((t-.58)/.072)**2)))+.015;
    for(let i=0;i<=cols;i++){
      const v=i/cols,a=v*2-1;
      if(tail){
        const [X,Z,rise,wx,wz]=tail;
        const u=X+a*wx+.016*Math.sin(a*4.2+t*12.3),pz=Z-a*wz;
        pp.push(u,height(u,pz)+.031+rise-.018*a*a,pz);uu.push(v,t);
      }else{
        const u=x+a*w*(1+.09*Math.sin(t*18.9+a*2.71)+.06*Math.sin(t*41.9+a*4.1))+
          .025*Math.sin(t*22.1+a*8.2);
        pp.push(u,height(u,z)+.031,z);uu.push(v,t);
      }
      const idx=j*(cols+1)+i;
      if(i<cols&&j<rows)ii.push(idx,idx+cols+1,idx+1,idx+1,idx+cols+1,idx+cols+2);
    }
  }
  const wet=new T.BufferGeometry();
  wet.setAttribute('position',new T.Float32BufferAttribute(pp,3));wet.setAttribute('uv',new T.Float32BufferAttribute(uu,2));wet.setIndex(ii);wet.computeVertexNormals();
  const flow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{uTime:{value:0}}]),
    vertexShader:`
      varying vec2 wUV;
      varying vec3 wP;
      #include <fog_pars_vertex>
      void main(){
        wUV=uv;
        wP=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform float uTime;
      varying vec2 wUV;
      varying vec3 wP;
      #include <fog_pars_fragment>
      void main(){
        float dx=2.*abs(wUV.x-.5), t=wUV.y;
        float stoneWet=sin(43.*t+4.5*wUV.x)*sin(18.*t-8.1*wUV.x);
        float rimWidth=.78+.079*sin(t*39.+5.*wUV.x)+.046*sin(t*92.+9.1*wUV.x);
        float river=(1.-smoothstep(rimWidth,.992,dx))*smoothstep(.025,.16,t)*(1.-smoothstep(.975,1.,t));
        river*=.61+.39*smoothstep(-.49,.48,stoneWet);
        float spill=smoothstep(.76,.85,t)*(1.-smoothstep(.98,1.,t));
        float w1=sin(mix(wP.z*20.,wP.y*19.,spill)+uTime*5.7+2.4*sin(wP.x*8.2-wP.z*2.9));
        float w2=sin(wP.z*8.7+uTime*2.05-wP.x*7.4);
        vec3 n=normalize(vec3(w1*.075,1.,-.133+w2*.083));
        vec3 viewDir=normalize(cameraPosition-wP);
        float glint=pow(max(0.,dot(reflect(-viewDir,n),normalize(vec3(.23,.77,-.59)))),15.);
        float fresnel=pow(clamp(1.-abs(dot(n,viewDir)),0.,1.),2.6);
        float rims=pow(.5+.5*w1,12.)*.24*(.55+.45*w2);
        vec3 base=mix(vec3(.010,.026,.030),vec3(.070,.145,.162),fresnel);
        float riffle=(1.-smoothstep(.14,.24,abs(t-.74)))+(.50-.50*smoothstep(.05,.26,abs(t-.49)));
        float pinLight=pow(max(0.,w1*w2),9.)*(.10+.78*clamp(riffle,0.,1.));
        base+=vec3(.039,.072,.088)*rims+vec3(.122,.181,.197)*glint*.53+vec3(.039,.068,.083)*pinLight;
        float thread=smoothstep(.26,.89,.50+.33*sin(wUV.x*29.+w1*.87-t*8.)+.19*sin(wUV.x*61.+w2*.91+t*13.));
        float boil=1.-smoothstep(.02,.10,abs(t-.747));
        base+=spill*(.21+.73*thread)*(.78+.22*w1)*vec3(.22,.31,.35);
        base+=boil*pinLight*vec3(.16,.23,.23);
        gl_FragColor=vec4(base,river*(.57+.23*fresnel+spill*(.07+.10*thread)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const water=new T.Mesh(wet,flow);water.name='Forest seep: downhill water sheen';water.renderOrder=2;root.add(water);
  // Newly broken fern fans; crowns point outward from the water, never into the dry path.
  p.length=uv.length=rgb.length=0;
  for(const [x,z,spread] of [[14.30,70.30,.82],[15.04,69.47,.66],[17.10,72.66,.91],[14.26,73.12,.68],[16.88,70.1,.54]]) {
    const Y=height(x,z)-.018;
    for(let j=0;j<7;j++){
      const angle=j*Math.PI*2/7+.49*r(),c=Math.cos(angle),s=Math.sin(angle),L=spread*(.46+.55*r());
      for(let k=0;k<8;k++){
        const t=k/8,seg=t+.107, A=[x+c*L*t,Y+L*(.174*t+.77*Math.sin(t*2.15)),z+s*L*t],
          B=[x+c*L*seg,Y+L*(.174*seg+.77*Math.sin(seg*2.15)),z+s*L*seg];
        const col=k<3?0x51664a:k%3===0?0x879063:0x6e8459;
        for(const n of [-1,1]){
          const w=(.09+.14*Math.sin(t*Math.PI))*L*(1-t)*n,h=(.14-.11*t)*L;
          const C=[A[0]+c*h-s*w,A[1]-.017-.085*t*L,A[2]+s*h+c*w];
          triangle(A,B,C,col,.79+r()*.19);
        }
      }
    }
  }
  const ferns=new T.BufferGeometry();ferns.setAttribute('position',new T.Float32BufferAttribute(p,3));ferns.setAttribute('color',new T.Float32BufferAttribute(rgb,3));ferns.computeVertexNormals();
  const fen=new T.Mesh(ferns,new T.MeshStandardMaterial({vertexColors:true,roughness:.99,side:T.DoubleSide}));fen.name='Forest seep: bank fern fronds';fen.receiveShadow=true;root.add(fen);
  return {group:root,update(t){flow.uniforms.uTime.value=t;}};
}
