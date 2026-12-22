// Shape for the existing creek-bank glacial scars: a broad face split by a
// sloping fracture. Local bounds stay within the old ellipsoid's envelope.
export function kilnBankStone(T){
  const points=[],pos=[],uv=[],n=10;
  // Angular asymmetric footprint with a long shoulder facing the kiln.
  const plan=[[.92,.06],[.63,.64],[.15,.93],[-.53,.73],[-.90,.30],
    [-.89,-.35],[-.58,-.69],[.04,-.94],[.62,-.67],[.83,-.36]];
  for(const [j,[y,sx,sz,cx,cz]] of [[-.90,.60,.62,-.01,.03],[-.14,1,1,0,0],
    [.31,.91,.82,-.065,.085],[.70,.71,.64,-.145,.09]].entries()){
    for(const [i,[x,z]] of plan.entries()){
      const bend=[.017,.096,-.062,-.079,.063,.028,-.057,.055,.081,-.029][i];
      points.push([x*sx+cx,y+(j>1?.20*x-.10*z+bend:bend*.6),z*sz+cz]);
    }
  }
  function face(i,k,j){
    const P=[points[i],points[k],points[j]];
    const nx=(P[1][1]-P[0][1])*(P[2][2]-P[0][2])-(P[1][2]-P[0][2])*(P[2][1]-P[0][1]);
    const ny=(P[1][2]-P[0][2])*(P[2][0]-P[0][0])-(P[1][0]-P[0][0])*(P[2][2]-P[0][2]);
    const nz=(P[1][0]-P[0][0])*(P[2][1]-P[0][1])-(P[1][1]-P[0][1])*(P[2][0]-P[0][0]);
    for(const [x,y,z] of P){
      pos.push(x,y,z);
      if(Math.abs(ny)>Math.max(Math.abs(nx),Math.abs(nz)))uv.push(.55+x*.44+z*.26,.39+y*.48+z*.17);
      else if(Math.abs(nx)>Math.abs(nz))uv.push(.48+z*.87,.44+y*.54);
      else uv.push(.48+x*.87,.44+y*.54);
    }
  }
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;face(a,c,b);face(b,c,d);
  }
  for(let i=1;i<n-1;i++){face(0,i,i+1);face(3*n,3*n+i+1,3*n+i);}
  const g=new T.BufferGeometry();
  g.name='Creek-bank fractured slate';
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  return g;
}


// Color-only microtexture. Existing stone lighting and sampler workload
// are unchanged; the breakup is in the baked mineral and pits, not a shader.
export function kilnSlateMap(T){
  const n=128,rgba=new Uint8Array(4*n*n);
  const hash=(x,y)=>((Math.imul(x+203,1597334677)^Math.imul(y+721,2246822519))>>>0);
  function noise(x,y){
    const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y;
    const a=u*u*(3-2*u),b=v*v*(3-2*v),F=(i,j)=>{
      let h=hash(i,j);h=Math.imul(h^(h>>>16),2246822519);return ((h^(h>>>13))>>>0)/4294967296;
    };
    return (F(X,Y)*(1-a)+F(X+1,Y)*a)*(1-b)+(F(X,Y+1)*(1-a)+F(X+1,Y+1)*a)*b;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n;
    const grain=noise(x*.57,y*.63),spall=noise(u*25.6,v*32.0),mottle=noise(u*4.3+2,v*5.8);
    const bed=v+.024*Math.sin(u*8.7)+.022*(noise(u*7,v*3)-.5);
    const seam=Math.exp(-(((bed-.32)*68)**2))+.75*Math.exp(-(((bed-.58)*57)**2))+.47*Math.exp(-(((bed-.66)*84)**2));
    const flank=.28+.72*noise(u*4.4+.8,v*1.8);
    const stain=Math.max(0,(mottle-.44)*2.0)*(.57+.43*spall);
    const pore=Math.max(0,(.31-grain)*104);
    const k=(y*n+x)*4,gray=142+43*grain+42*spall+41*mottle-pore-61*seam*flank;
    rgba[k]=Math.min(255,gray+26*stain);rgba[k+1]=Math.min(255,gray+12*stain);
    rgba[k+2]=Math.min(255,gray-13*stain);rgba[k+3]=255;
  }
  const map=new T.DataTexture(rgba,n,n,T.RGBAFormat);
  map.name='Baked creek slate grain and fractures';
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
