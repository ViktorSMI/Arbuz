// Analytic bowl and fitted water/masonry share district height, offline.
export const SLATE_TARN=Object.freeze({x:-23.7,z:213.6,rx:8.9,rz:12.2,level:2.17});
export const SLATE_ARCH=Object.freeze({x:-10.10,z:210.40,halfOpening:2.35});
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const tarnRadius=(x,z)=>Math.hypot((x-SLATE_TARN.x)/SLATE_TARN.rx,(z-SLATE_TARN.z)/SLATE_TARN.rz)+.024*Math.sin(x*1.02+z*.36)+.036*Math.sin(z*.58-x*.26);
export function tarnGround(x,z,h){
  const r=tarnRadius(x,z),weight=1-smooth(.48,1.28,r);
  const basin=SLATE_TARN.level-1.23+1.83*smooth(.47,1.01,r);
  return h+(basin-h)*weight;
}
export function createSlateTarn(T,zone,{height,grain}){
  const {x,z,rx,rz,level}=SLATE_TARN;
  const uv=[],v=[],col=[],normals=[],id=[],n=34,m=42;
  const deep=new T.Color(0x263f4a),middle=new T.Color(0x465c5e);
  const shelf=new T.Color(0x686a52),slate=new T.Color(0x475357),sky=new T.Color(0x677b81);
  const c=new T.Color(),silts=new T.Color(),N=new T.Vector3();
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const px=x+(2*i/n-1)*rx,pz=z+(2*j/m-1)*rz;
    const y=level+.009*Math.sin(px*2.71+pz*1.83),depth=Math.max(0,y-height(px,pz));
    const dx=px-x,dz=pz-z,q=.34*dx+.94*dz,w=-.94*dx+.34*dz;
    // Survey the actual submerged ground. Broad sediment shelves follow
    // the shore cut instead of tracing a painted circular waterline.
    const silt=.47+.28*Math.sin(.45*w-.19*q)+.18*Math.sin(.73*w+.31*q);
    silts.copy(shelf).lerp(slate,silt);
    c.copy(silts).lerp(middle,smooth(.035,.35,depth)).lerp(deep,smooth(.29,1.05,depth));
    const w1=1.72*q+.57*Math.sin(.56*w)+.19*Math.sin(1.07*w-.28*q);
    const w2=2.66*q+.43*w+.51*Math.sin(.33*q+.32*w);
    const edge=smooth(.07,.48,depth);
    const wind=smooth(.22,.77,.49+.33*Math.sin(.24*w+.26*q)+.15*Math.cos(.53*q-.16*w));
    const fold=(Math.cos(w1)+.43*Math.cos(w2))/1.43;
    const skyLane=Math.exp(-.065*(q+.42*w-.82*Math.sin(.42*w))**2);
    c.lerp(sky,edge*(.028+.24*skyLane*wind)*smooth(.08,.88,fold));
    c.multiplyScalar(1+edge*wind*.084*fold);
    v.push(px,y,pz);uv.push(i/n,j/m);col.push(c.r,c.g,c.b);
    // Shading normals suggest low wind-driven ripples without expanding
    // the mesh, moving the waterline, or animating buffers each frame.
    const ridge=edge*(.052*Math.sin(w1)+.021*Math.sin(w2));
    const shear=edge*.017*(Math.sin(.84*w+.54*q)+.36*Math.sin(w2));
    N.set(-.34*ridge+.94*shear,1,-.94*ridge-.34*shear).normalize();
    normals.push(N.x,N.y,N.z);
    if(i<n&&j<m){const a=j*(n+1)+i,b=a+n+1;id.push(a,b,a+1,a+1,b,b+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setIndex(id);
  // The continuous carved basin hides the mesh's rectangular rim below ground.
  const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.21,emissive:0x285352,emissiveIntensity:.21});
  const phase={value:0};
  surface.onBeforeCompile=shader=>{
    shader.uniforms.arbuzTarnTime=phase;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 vTarnXZ;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvTarnXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec2 vTarnXZ; uniform float arbuzTarnTime;')
      .replace('#include <opaque_fragment>',`
        // Analytic sky sheen only: no reflection target, screen read, or map.
        vec2 d=vTarnXZ-vec2(-23.7,213.6);
        float q=dot(d,vec2(.34,.94)), w=dot(d,vec2(-.94,.34));
        float wind=sin(q*5.72+1.51*sin(w*1.82-q*.38)-arbuzTarnTime*.92);
        float crosswind=cos(q*3.26+w*3.91+.79*sin(w*.53+q*.90)+arbuzTarnTime*.56);
        float gust=.35+.65*smoothstep(-.57,.61,sin(w*.91+q*.32)*sin(q*.58-w*.72));
        vec3 skew=gust*mat3(viewMatrix)*vec3(.028*wind-.033*crosswind,0.0,.036*wind+.020*crosswind);
        vec3 rippleNormal=normalize(normal+skew);
        vec3 viewDir=normalize(vViewPosition);
        float cosView=clamp(dot(viewDir,rippleNormal),0.0,1.0);
        float edge=1.0-cosView;
        float reflectY=dot(reflect(-viewDir,rippleNormal),mat3(viewMatrix)*vec3(0.0,1.0,0.0));
        float ridge=smoothstep(.23,.65,reflectY+gust*(.041*wind+.031*crosswind));
        float reach=1.0-smoothstep(2.8,9.0,abs(q+w*.40+.82*sin(w*.42)));
        vec3 skyTone=mix(vec3(.055,.104,.128),vec3(.191,.276,.307),ridge);
        float fresnel=.16+.66*edge*edge*edge;
        outgoingLight=mix(outgoingLight,skyTone,fresnel*(.31+.69*reach));
        #include <opaque_fragment>`);
  };
  surface.customProgramCacheKey=()=> 'arbuz-tarn-sky-sheen-1';
  const water=new T.Mesh(geo,surface);
  water.name='Slate tarn: water under the banks';zone.add(water);

  const box=new T.BoxGeometry(1,1,1),archStone=new T.MeshStandardMaterial({map:grain,roughness:.85}),pieces=[],coal=[];
  const p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),M=new T.Matrix4();
  const add=(array,x,y,z,w,h,d,color,roll=0,yaw=0)=>{
    M.compose(p.set(x,y,z),q.setFromEuler(e.set(0,yaw,roll)),s.set(w,h,d));
    array.push([M.clone(),new T.Color(color)]);
  };
  const A=SLATE_ARCH,Y=height(A.x,A.z),P=[0x505954,0x646d62,0x71776c,0x55615d,0x7c7d69];
  // Staggered ashlar piers and successive stone rings read like weathered
  // aqueduct masonry. Only the upper arch enters the centerline.
  for(const side of [-1,1]){
    const cx=A.x+side*3.10;
    for(let row=0;row<9;row++)for(const [offset,w] of (row%2?[[0,1.43]]:[[-.38,.66],[.36,.69]])){
      const f=row/8,px=cx+offset+(1-f)*side*.14;
      add(pieces,px,Y-.20+row*.42,A.z+.035*Math.sin(row*4.8+side),w+.25*(1-f),.403,1.21+.33*(1-f),P[(row*3+(side+1)+Math.round(offset*3)+6)%5],.016*Math.cos(row*2.4),.021*Math.sin(row+side));
    }
    for(let i=0;i<5;i++){
      const px=A.x+side*(4.01+i*.59),pz=A.z+.22+.45*Math.sin(i*.5);
      const py=height(px,pz),r=.32+.27*Math.cos(i*.7);
      add(pieces,px,py+Math.max(.12,r*.48),pz,.57+r*.38,.45+r*.52,.80,P[i%5],side*.12*Math.sin(i*.61),.10);
    }
    const px=A.x+side*3.07;
    add(pieces,px,Y+1.98,A.z-.69,.37,.59,.22,0x292c29,side*.09);
    add(coal,px,Y+2.00,A.z-.83,.132,.34,.08,0xffc175,side*.09);
  }
  for(let i=0;i<15;i++){
    const a=(i+.5)/15*Math.PI,rad=2.68,y=Y+3.10+Math.sin(a)*rad,px=A.x+Math.cos(a)*rad;
    add(pieces,px,y,A.z,.79,.55+(i===7?.1:0),1.18,P[(i*3)%5],a,.017*Math.sin(i*3.9));
    if(i!==2&&i!==12)add(pieces,A.x+Math.cos(a)*3.10,Y+3.10+Math.sin(a)*3.10,A.z+.02,.25,.56,1.04,P[(i+3)%5],a);
  }
  const mesh=(name,mat,items)=>{
    const o=new T.InstancedMesh(box,mat,items.length);o.name=name;o.receiveShadow=true;
    for(let i=0;i<items.length;i++){o.setMatrixAt(i,items[i][0]);o.setColorAt(i,items[i][1]);}
    zone.add(o);
  };
  mesh('Slate tarn: aqueduct masonry',archStone,pieces);
  mesh('Slate tarn: distant amber niches',new T.MeshStandardMaterial({color:0xffffff,emissive:0xff9d57,emissiveIntensity:.83}),coal);
  return {update(t){phase.value=t;}};
}
