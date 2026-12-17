// Hand-dressed dry goods stall. Everything stays within the first market
// canopy's established footprint; neither its neighboring stall nor the
// market water, light, navigation, or collision is involved.
export function addProduceStall(T,part,S){
  const box=new T.BoxGeometry(1,1,1),plank=0x63523f;
  const crate=new T.CylinderGeometry(.5,.46,1,9);
  const crop=new T.IcosahedronGeometry(.5,1);
  const hoop=new T.TorusGeometry(.48,.036,4,10);hoop.rotateX(Math.PI/2);
  const tissue=(()=>{
    const N=96,data=new Uint8Array(N*N*4);let seed=16861;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      seed=(Math.imul(seed,1664525)+1013904223)|0;
      const a=i/N,b=j/N,k=(i+j*N)*4;
      const fade=.61+.27*Math.sin(a*20+b*4+.6*Math.sin(b*15))**2+
        .048*Math.sin(i*2.15)+.032*Math.sin(j*2.65)+(seed>>>0)/4294967296*.10;
      data[k]=255*fade;data[k+1]=250*fade;data[k+2]=239*fade;data[k+3]=255;
    }
    const t=new T.DataTexture(data,N,N,T.RGBAFormat);t.name='Produce stall: weathered linen';
    t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t;
  })();
  const awning=new T.MeshStandardMaterial({map:tissue,bumpMap:tissue,bumpScale:.017,roughness:.96,side:T.DoubleSide,vertexColors:true});
  
  function clothStrip(front=false){
    const g=new T.BufferGeometry(),x=[],uv=[],color=[],idx=[],NX=18,NZ=front?2:9;
    const dye=[0xa5674f,0xb29265,0x9f604f,0x9b6254,0xb29465,0x995b4d,0xa46752,0xad8e65,0x9a6051];
    for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
      const u=i/NX,v=j/NZ,k=-1+2*u,f=.027*Math.sin(i*1.27)+.015*Math.sin(i*.69);
      const X=k*S.w*.548;
      const z=front?-S.d*.518-.025*Math.sin(i*1.7):(-.518+v*1.036)*S.d;
      const y=front?1.98+f-(.204+.035*Math.sin(i*2.8))*(1-v):
        1.98+.255*Math.sin(Math.PI*v)+f*(.58+.42*Math.abs(v-.5)*2)-.039*(1-k*k)*Math.sin(Math.PI*v);
      x.push(X,y,z+(front?.017*Math.sin(i*1.13):0));uv.push(u,v);
      const c=new T.Color(dye[Math.min(dye.length-1,Math.floor(i/2))]).multiplyScalar(.91+.15*Math.sin(i*.25+j*.65)**2);
      color.push(c.r,c.g,c.b);
      if(i<NX&&j<NZ){
        const a=j*(NX+1)+i,b=a+NX+1;idx.push(a,b,a+1,b,b+1,a+1);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(x,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));
    g.setIndex(idx);g.computeVertexNormals();return g;
  }
  part('Produce stall: tailored linen',0,0,0,1,1,1,0xffffff,0,clothStrip(),awning);
  part('Produce stall: folded valance',0,0,0,1,1,1,0xffffff,0,clothStrip(true),awning);
  // Side joinery, shelf boards and worn lower storage. Crown edges stay
  // irregular; vegetation and light still frame the opening.
  const timber=[0x6b5742,0x5a4b3b,0x755c44,0x665445,0x7c654c,0x594b40];
  const wood=(x,z,y,w,h,d,t,roll=0)=>part('Produce stall: timber',x,z,y,w,h,d,t,roll,box);
  for(const side of [-1,1])for(const depth of [-1,1]){
    const a=side*S.w*.436,b=depth*S.d*.410;
    wood(a,b,.987,.132,2.072,.134,timber[depth<0?0:1],side*.012);
    wood(a,b,.183,.170,.174,.169,0x494737);
    wood(a-side*.215,b,1.79,.094,.532,.094,timber[5],side*.64);
  }
  for(const edge of [-1,1])wood(0,edge*S.d*.411,1.96,S.w*.949,.113,.116,plank);
  for(const side of [-1,1])wood(side*S.w*.440,0,1.963,.111,.107,S.d*.966,plank);
  for(let i=0;i<9;i++){
    wood((i-4)*S.w*.096,-S.d*.248,.81+(i%3)*.006,S.w*.094,.100,.56+.02*Math.sin(i*1.2),timber[i%6]);
    wood((i-4)*S.w*.094,+S.d*.32,.38,S.w*.092,.76,.084,timber[(i*3+2)%6],.012*Math.sin(i));
  }
  wood(0,-S.d*.504,.71,S.w*.867,.131,.073,timber[0]);
  for(const sign of [-1,1])wood(sign*S.w*.32,-S.d*.38,.367,.102,.746,.106,timber[1]);
  // Two different baskets and a low slatted root crate, laid out at hand
  // height instead of scattering food into the travel lane.
  const fiber=0x947348;
  for(const [j,x,z,d,y] of [[0,-.93,-.67,.63,.902],[1,.82,-.66,.49,.900]]){
    part('Produce stall: reed baskets',x,z,y+.067,d,.152,d,j?0x8e7450:0x856945,0,crate);
    part('Produce stall: basket rims',x,z,y+.139,d,.81,d,fiber,0,hoop);
    part('Produce stall: basket rims',x,z,y+.028,d*.936,.68,d*.936,0x5c5036,0,hoop);
    let k=0;
    for(const [dx,dz] of [[0,0],[-.26,.05],[.22,-.14],[-.16,-.23],[.14,.23]]){
      const tint=j?[0xbc7950,0xa36542,0xb87a43][k%3]:[0x965545,0xb57353,0x9c6548][k%3];
      const r=(j?.146:.183)*(1+.16*Math.sin(k*3.2));
      part('Produce stall: apples and roots',x+dx*d,z+dz*d,y+.151+(k===0?.023:0),r,r*(j?.74:1),r,tint,.39*k,crop);k++;
    }
  }
  wood(-.037,-.65,.9,.71,.102,.41,timber[2]);
  for(const edge of [-1,1]){
    wood(-.037,-.65+edge*.20,.961,.74,.074,.035,timber[0]);
    wood(-.037+edge*.358,-.65,.961,.035,.074,.39,timber[2]);
  }
  for(let k=0;k<7;k++){
    const x=-.283+.175*(k%4),z=-.712+.16*Math.floor(k/4);
    part('Produce stall: apples and roots',x,z,1.001,.151,.105,.137,[0x9e9b63,0x868858,0xb1a066][k%3],k*.2,crop);
  }
}
