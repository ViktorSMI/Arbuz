// Weathered, lap-laid slate inside the original chase-guard hull.
// Every exposed seam is recessed from the stock roof plane; the same one
// instanced draw, texture and MeshStandardMaterial keep the renderer contract.
export function villageSlateRoof(T) {
  const p=[],uv=[];
  const rnd=(a,b,c)=>{const n=Math.sin(a*123.9+b*47.73+c*351.17)*41852.861;return n-Math.floor(n);};
  const x0=.57,z0=.55,cap=.46;
  function point(side,u,z,inset=0){return [side*x0*(1-u),Math.max(0,cap*u-inset),z];}
  function tri(a,b,c,phase=0){
    for(const [x,y,z] of [a,b,c]){
      p.push(x,y,z);
      uv.push(z*2.15+x*.54+phase,x*1.77+y*.56+z*.28+phase*.61);
    }
  }
  const emit=(s,a,b,c,k)=>s>0?tri(a,b,c,k):tri(a,c,b,k);
  const quad=(s,a,b,c,d,k)=>{emit(s,a,b,c,k);emit(s,a,c,d,k);};
  for(const side of [-1,1]){
    // Solid felt behind the visible interstices, not an open sawtooth crack.
    const underside=.0175;
    quad(side,point(side,0,-z0),point(side,.09,-z0,underside),point(side,.09,z0,underside),point(side,0,z0),.12);
    quad(side,point(side,.09,-z0,underside),point(side,1,-z0,underside),point(side,1,z0,underside),point(side,.09,z0,underside),.12);
    for(let row=0;row<6;row++){
      const u0=.014+row*.151, u1=u0+.142;
      let start=-z0;
      for(let j=0;j<8&&start<z0-.011;j++){
        const f=rnd(side,row,j),step=j===0?.148+(row%2)*.081:.183+f*.026;
        const end=Math.min(start+step,z0),seam=.0029+f*.0033;
        const lo=start+(start===-z0?.004:seam),hi=end-(end===z0?.004:seam);
        if(hi-lo<.022){start=end;continue;}
        const skew=(f-.5)*.017,dTop=.002+(f>.57?.007:0);
        const left=point(side,u0+Math.max(0,skew),lo,.001);
        const right=point(side,u0+Math.max(0,-skew),hi,.001+f*.004);
        const hLeft=point(side,u1,lo+(f>.65?.018:0),dTop);
        const hRight=point(side,u1,hi-(f<.34?.013:0),dTop);
        const phase=f*.78+.17*row;
        quad(side,left,hLeft,hRight,right,phase);
        // The lower slate edge shows a thick broken lip without projecting
        // beyond any stock roof plane or beyond the original roof eaves.
        const baseL=point(side,u0+Math.max(0,skew),lo,underside);
        const baseR=point(side,u0+Math.max(0,-skew),hi,underside);
        quad(side,baseL,left,right,baseR,phase+.37);
        start=end;
      }
    }
    // A flat capped fold closes the ridge while leaving the silhouette stock.
    const r=.911;
    for(let i=0;i<6;i++){
      const a=-z0+i*2*z0/6,b=-z0+(i+1)*2*z0/6;
      quad(side,point(side,r,a,.010),point(side,1,a),point(side,1,b),point(side,r,b,.010),i*.237);
    }
  }
  // Exact original gable envelope and front/back planes.
  tri([-x0,0,-z0],[0,cap,-z0],[x0,0,-z0],.41);
  tri([-x0,0,z0],[x0,0,z0],[0,cap,z0],.75);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  // The two triangular closed gables retain the original interpolated
  // normals. Flat vertical gables would lose their soft skylight response;
  // keep the weathered slate relief on the physical roof slopes only.
  const normal=g.attributes.normal,first=normal.count-6;
  const gableNormals=[
    [-.597192526,.739999413,-.309454292],[0,.922579885,-.385806113],[.597192526,.739999413,-.309454292],
    [-.526352704,.652219653,.545492768],[.526352704,.652219653,.545492768],[0,.978832126,.204664886],
  ];
  gableNormals.forEach(([x,y,z],j)=>normal.setXYZ(first+j,x,y,z));
  return g;
}
