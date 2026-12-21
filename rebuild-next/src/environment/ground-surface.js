// Deterministic offline surface layers. One texture array (linear, mipmapped)
// packs world-relief slope XY, albedo value, and exposed clast coverage.
const SIZE=192,LAYERS=4;
const clamp=x=>Math.max(0,Math.min(1,x));
const s=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const wrap=(n,w)=>(n%w+w)%w;
function hash(x,y,k){
  let a=Math.imul(x+971,0x9e3779b1)^Math.imul(y+337,0x85ebca6b)^Math.imul(k+7,0x27d4eb2f);
  a=Math.imul(a^(a>>>15),0x2c1b3c6d);a=Math.imul(a^(a>>>12),0x297a2d39);
  return ((a^(a>>>15))>>>0)/4294967296;
}
function noise(u,v,n,k){
  const px=u*n,py=v*n,i=Math.floor(px),j=Math.floor(py),f=s(0,1,px-i),g=s(0,1,py-j);
  const x=wrap(i,n),y=wrap(j,n),X=wrap(i+1,n),Y=wrap(j+1,n);
  return lerp(lerp(hash(x,y,k),hash(X,y,k),f),lerp(hash(x,Y,k),hash(X,Y,k),f),g);
}
function cells(u,v,n,k){
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);
  let best=Infinity,next=Infinity,r=.5,dx=0,dy=0;
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
    const X=i+a,Y=j+b,ix=wrap(X,n),iy=wrap(Y,n);
    const d=X+.12+.76*hash(ix,iy,k)-x,e=Y+.12+.76*hash(ix,iy,k+2)-y,D=d*d+e*e;
    if(D<best){next=best;best=D;r=hash(ix,iy,k+6);dx=d;dy=e;}
    else if(D<next)next=D;
  }
  return {r,edge:Math.sqrt(next)-Math.sqrt(best),dist:Math.sqrt(best),dx,dy};
}

export function createGroundSurface(T){
  const count=SIZE*SIZE,data=new Uint8Array(count*4*LAYERS);
  const relief=new Float32Array(count),tone=new Float32Array(count),cover=new Float32Array(count);
  const byte=v=>Math.round(clamp(v)*255);
  for(let layer=0;layer<LAYERS;layer++){
    for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
      const u=i/SIZE,v=j/SIZE,k=j*SIZE+i;
      const wide=noise(u,v,5,27+layer),medium=noise(u,v,19,41+layer);
      const grit=noise(u,v,57,12+layer),pore=noise(u,v,81,80+layer);
      const drift=noise(u,v,8,9+layer),rift=noise(u+(drift-.5)*.07,v,13,7+layer);
      const A=layer===1?
        cells(u+(wide-.5)*.068+(rift-.5)*.031,v+(drift-.5)*.072+(wide-.5)*.023,13,23):
        cells(u+(wide-.5)*.057,v+(drift-.5)*.055,[16,19,11,27][layer],10+layer*13);
      const rim=s(.032,.21,A.edge),dressed=s(.054,.255,A.edge);
      if(layer===0){
        const moss=s(.31,.71,wide*.74+drift*.26);
        const leaf=s(.53,.80,A.r)*rim*(1-s(.17,.43,Math.hypot(A.dx*1.33+A.dy*.75,A.dy*.55-A.dx*.38)));
        const sand=s(.37,.82,medium)*(.28+.66*moss);
        const fines=.055*(grit-.5)+.038*(pore-.5);
        relief[k]=.28*leaf+.25*sand+.14*medium+.12*moss+fines;
        tone[k]=.49+.20*(wide-.5)+.25*(medium-.5)+.13*(grit-.5)+.30*leaf+.044*sand-.04*moss;
        cover[k]=moss*.71+leaf*.28;
      }else if(layer===1){
        // Fractured shale pressed into the road, with flatter load-bearing
        // faces and fines caught in discontinuous seams.
        const exposed=s(.25,.67,.63*wide+.37*drift);
        const face=s(.35,.70,A.r)*s(.024,.160,A.edge)*(1-s(.43,.72,A.dist));
        const packed=face*(.76+.24*s(.30,.75,wide));
        const thread=A.dx*.59+A.dy*.81+.125*(rift-.5)-.30*(A.r-.53);
        const fault=(1-s(.013,.087,Math.abs(thread)))*s(.32,.73,medium)*face;
        const hair=(1-s(.019,.10,A.edge))*s(.52,.82,grit)*packed;
        const dust=(1-packed)*(.35+.65*drift);
        const fines=s(.53,.81,grit)*s(.30,.69,medium);
        relief[k]=exposed*(.24*packed-.095*fault-.062*hair)+(.091+.052*(1-exposed))*medium
          +.075*grit+.031*pore+.08*fines;
        tone[k]=.445+exposed*(.286*packed-.108*fault-.078*hair)+.174*(wide-.5)
          +.087*(grit-.5)+.073*dust+.061*fines;
        cover[k]=.80*packed*exposed+.13*s(.45,.87,pore)*(1-packed);
      }else if(layer===2){
        const clast=s(.21,.66,A.r)*dressed*(1-s(.36,.76,A.dist))*(.48+.52*s(.22,.74,wide));
        const split=(1-s(.013,.112,Math.abs(rift-.52)))*s(.29,.65,wide)*dressed;
        relief[k]=.56*clast+.133*medium+.10*wide-.09*split+.064*grit;
        tone[k]=.457+.33*clast+.21*(wide-.5)+.17*(medium-.5)+.094*(grit-.5)-.071*split;
        cover[k]=clast;
      }else{
        // Uniform stone substrate, but rifts/erosion use independent
        // mineral cells. No second tile grid drawn over real arena joints.
        const split=(1-s(.013,.125,Math.abs(rift-.49)))*s(.3,.75,wide);
        const porePit=s(.63,.90,pore)*(1-s(.11,.44,A.dist))*.42;
        relief[k]=.20*wide+.13*medium+.08*grit-.135*porePit-.095*split;
        tone[k]=.50+.23*(wide-.5)+.20*(medium-.5)+.11*(grit-.5)-.16*porePit-.095*split;
        cover[k]=.25+.32*A.r;
      }
    }
    for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
      const k=j*SIZE+i,t=(layer*count+k)*4;
      const x=relief[j*SIZE+wrap(i-1,SIZE)]-relief[j*SIZE+wrap(i+1,SIZE)];
      const y=relief[wrap(j-1,SIZE)*SIZE+i]-relief[wrap(j+1,SIZE)*SIZE+i];
      data[t]=byte(.5+x*2.55);data[t+1]=byte(.5+y*2.55);
      data[t+2]=byte(tone[k]);data[t+3]=byte(cover[k]);
    }
  }
  const t=new T.DataArrayTexture(data,SIZE,SIZE,LAYERS);
  t.name='World ground: loam, gravel, split scree and worn paving';
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.needsUpdate=true;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;
  return t;
}
export function installGroundSurface(material,stack,kind='terrain'){
  const key=material.customProgramCacheKey(),prior=material.onBeforeCompile;
  const tile=kind==='arena'||kind==='setts',road=kind==='road',orchard=kind==='orchard',terrain=kind==='terrain';
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.uniforms.arbuzGroundSurface={value:stack};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vArbuzGroundPos;')
      .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
        vec4 arbuzGroundPosition = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          arbuzGroundPosition = instanceMatrix * arbuzGroundPosition;
        #endif
        vArbuzGroundPos = (modelMatrix * arbuzGroundPosition).xyz;`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vArbuzGroundPos;
        uniform highp sampler2DArray arbuzGroundSurface;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 arbuzGroundXZ=vArbuzGroundPos.xz;
        mat2 arbuzGroundTurn=mat2(0.914,0.406,-0.406,0.914);
        vec2 arbuzGroundBed=arbuzGroundTurn*arbuzGroundXZ;
        float arbuzGroundReach=1.0-smoothstep(28.0,67.0,length(vViewPosition));
        float arbuzGroundZ=arbuzGroundXZ.y;
        float arbuzGroundNearRiver=smoothstep(142.,154.,arbuzGroundZ)*(1.-smoothstep(224.,235.,arbuzGroundZ));
        float arbuzGroundUp=max(smoothstep(8.8,14.,vArbuzGroundPos.y),smoothstep(257.,285.,arbuzGroundZ)*.81);
        vec4 arbuzGroundMark=vec4(0.5,0.5,0.49,0.0);
        ${tile?`
          arbuzGroundMark=texture(arbuzGroundSurface,vec3(arbuzGroundBed*${kind==='arena'?'0.50':'0.462'},3.0));
        `:road?`
          vec4 arbuzGroundRoad=texture(arbuzGroundSurface,vec3(arbuzGroundBed*0.307,1.0));
          vec4 arbuzGroundSlate=texture(arbuzGroundSurface,vec3(arbuzGroundBed*0.274,2.0));
          arbuzGroundMark=mix(arbuzGroundRoad,arbuzGroundSlate,arbuzGroundUp*.38);
        `:`
          vec4 arbuzGroundLoam=texture(arbuzGroundSurface,vec3(arbuzGroundBed*0.267,0.0));
          vec4 arbuzGroundSlate=texture(arbuzGroundSurface,vec3(arbuzGroundBed*0.257,2.0));
          // Derivatives represent actual grade in world metres, not the
          // small normal perturbation. Exposed cliffs favour split clasts;
          // flatter basins get patchy grass/loam instead of one scree carpet.
          vec3 arbuzGroundGeoNormal=normalize(cross(dFdx(vArbuzGroundPos),dFdy(vArbuzGroundPos)));
          float arbuzGroundSlopeMask=smoothstep(0.017,0.27,1.0-abs(arbuzGroundGeoNormal.y));
          float arbuzGroundMoss=smoothstep(.25,.49,arbuzGroundLoam.a);
          float arbuzGroundBasin=smoothstep(310.,334.,arbuzGroundZ)*(1.-smoothstep(387.,410.,arbuzGroundZ))
            *(1.-arbuzGroundSlopeMask*.83);
          float arbuzGroundStone=clamp(.06+arbuzGroundUp*.65+arbuzGroundNearRiver*.26+arbuzGroundSlopeMask*.25
              -arbuzGroundMoss*.23-arbuzGroundBasin*.26, 0.0, .95);
          ${orchard?`
            float orchardLane = 1.0-smoothstep(1.15,2.45,abs(arbuzGroundXZ.x-0.36*sin(arbuzGroundZ*.24)));
            float orchardFade = 1.0-smoothstep(40.0,54.78,arbuzGroundZ);
            arbuzGroundStone=max(arbuzGroundStone,orchardFade*orchardLane*.7);
          `:''}
          arbuzGroundMark=mix(arbuzGroundLoam,arbuzGroundSlate,arbuzGroundStone);
          ${terrain?`
            // Exposed pass bedding suppresses the rounded clast relief on
            // the steep walls, while keeping both original texture samples
            // completely unchanged and off the actual road strip.
            if (arbuzGroundZ>98.6 && arbuzGroundZ<118.3 && arbuzGroundXZ.x>23.0 && arbuzGroundXZ.x<53.0) {
              float dz=arbuzGroundZ-99.2, px=arbuzGroundXZ.x;
              float cx=31.4 + dz*(dz<0.0?0.6956522:0.6708861);
              if (arbuzGroundZ>115.0) cx=arbuzGroundZ<=117.0?42.0+(arbuzGroundZ-115.0)*.35
                                                                  :42.7-(arbuzGroundZ-117.0)*.1956522;
              float off=px-cx;
              float face=smoothstep(98.6,101.7,arbuzGroundZ)*(1.0-smoothstep(114.8,118.3,arbuzGroundZ))
                  *smoothstep(3.12,4.24,abs(off))*smoothstep(23.0,26.0,px)*(1.0-smoothstep(49.2,53.0,px));
              if (face>0.0) {
                float along=arbuzGroundZ-106.0 + .37*(px-36.0);
                float lift=vArbuzGroundPos.y-.135*(arbuzGroundZ-106.0)
                   +.17*sin(along*.56+.2)+.086*sin(along*1.35+off*.26);
                float buckle=smoothstep(-.23,.25,along+2.78+.17*vArbuzGroundPos.y)-
                             smoothstep(-.19,.32,along-5.07-.17*vArbuzGroundPos.y);
                float bed=(lift+.22*buckle)*1.32+.13*sin(lift*.61);
                float sheet=floor(bed), f=fract(bed);
                float drift=sin(.72*along+sheet*.93)*sin(.24*along+sheet*.61);
                float seam=(1.0-smoothstep(.009,.085+.038*drift,min(f,1.0-f)))
                    * (.48+.48*smoothstep(-.42,.76,drift));
                float shelf=smoothstep(.055,.20,f)*(1.0-smoothstep(.27,.62,f));
                float content=.500+.043*sin(sheet*1.86)+.024*drift+
                    .042*shelf-.142*seam+.245*(arbuzGroundSlate.b-.50)+.065*(arbuzGroundLoam.b-.50);
                vec2 shear=vec2(.036*sign(off),-.024)*(shelf-.65*seam);
                vec2 pressed=vec2(.50)+(arbuzGroundSlate.rg-vec2(.50))*.251 + shear;
                arbuzGroundMark.b=mix(arbuzGroundMark.b,content,face*.96);
                arbuzGroundMark.rg=mix(arbuzGroundMark.rg,pressed,face*.96);
                arbuzGroundMark.a=mix(arbuzGroundMark.a,.29+.17*arbuzGroundSlate.a,face*.78);
                diffuseColor.rgb*=mix(vec3(1.0),vec3(1.08,1.045,1.01),face);
              }
            }
          `:''}
        `}
        float arbuzGroundTone=arbuzGroundMark.b-0.50;
        float arbuzGroundTint=clamp(1.05+arbuzGroundTone*${tile?'2.08':road?'1.87':'2.06'},0.64,1.55);
        ${tile||road?`
          diffuseColor.rgb*=mix(vec3(1.0),vec3(arbuzGroundTint),arbuzGroundReach);
        `:`
          vec3 arbuzGroundHerbs=mix(vec3(1.0),vec3(0.95,1.09,0.90),
            arbuzGroundMoss*(1.0-arbuzGroundStone)*(.29+.36*arbuzGroundBasin));
          diffuseColor.rgb*=mix(vec3(1.0),arbuzGroundHerbs*arbuzGroundTint,arbuzGroundReach);
        `}
        `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+arbuzGroundReach*(.025-arbuzGroundMark.a*.11),.12,1.0);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 arbuzGroundSlope=transpose(arbuzGroundTurn)*(arbuzGroundMark.rg-vec2(0.5));
        vec3 arbuzGroundNormal=mat3(viewMatrix)*vec3(arbuzGroundSlope.x,0.0,arbuzGroundSlope.y);
        vec3 arbuzGroundTangent=arbuzGroundNormal-normal*dot(normal,arbuzGroundNormal);
        normal=normalize(normal+arbuzGroundTangent*(${tile?'1.42':road?'1.54':'1.57'}*arbuzGroundReach));`);
  };
  material.customProgramCacheKey=()=>key+'|arbuz-global-ground-v2-'+kind;
  material.needsUpdate=true;
  return material;
}
