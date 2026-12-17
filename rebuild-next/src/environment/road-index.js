// An ordered bounded-nearest query. Each cell lists segments whose expanded
// footprint meets it; a sample reselects its own cell, including normal offsets.
export function createRoadIndex(routes,{cellSize=16,radius=8,isExtension=()=>false,isLegacy=()=>true}={}){
  const columns=new Map(),segments=[];
  const maxHalo=radius+1e-8; // conservative including rounded grid boundaries
  const cell=p=>Math.floor(p/cellSize);
  for(let i=0;i<routes.length;i++)for(let j=1;j<routes[i].length;j++){
    const [ax,az]=routes[i][j-1],[bx,bz]=routes[i][j];
    const dx=bx-ax,dz=bz-az,den=dx*dx+dz*dz;
    const s={ax,az,dx,dz,den,extension:isExtension(i,j),legacy:isLegacy(i,j)};
    segments.push(s);
    // Index only the diagonal corridor in each expanded z-row, not a large
    // rectangle: long diagonal roads occupy linearly many cells.
    const minZ=Math.min(az,bz),maxZ=Math.max(az,bz);
    for(let iz=cell(minZ-maxHalo);iz<=cell(maxZ+maxHalo);iz++){
      const lo=Math.max(minZ,iz*cellSize-maxHalo),hi=Math.min(maxZ,(iz+1)*cellSize+maxHalo);
      const a=dz===0?ax:ax+dx*((lo-az)/dz);
      const b=dz===0?bx:ax+dx*((hi-az)/dz);
      let row=columns.get(iz);
      if(!row)columns.set(iz,row=new Map());
      for(let ix=cell(Math.min(a,b)-maxHalo);ix<=cell(Math.max(a,b)+maxHalo);ix++){
        let list=row.get(ix);
        if(!list)row.set(ix,list=[]);
        list.push(s);
      }
    }
  }
  const empty=[],candidates=(x,z)=>columns.get(cell(z))?.get(cell(x))??empty;
  function nearest(list,x,z,legacy,limit){
    let best=Infinity,xNear=0,zNear=0,extension=false;
    for(const s of list){
      if(legacy&&!s.legacy)continue;
      const t=Math.max(0,Math.min(1,((x-s.ax)*s.dx+(z-s.az)*s.dz)/s.den));
      const u=s.ax+s.dx*t,v=s.az+s.dz*t,d=Math.hypot(x-u,z-v);
      if(d<=limit&&d<best){best=d;xNear=u;zNear=v;extension=s.extension;}
    }
    return {d:best,x:xNear,z:zNear,extension};
  }
  function near(x,z,legacy=false){return nearest(candidates(x,z),x,z,legacy,radius);}
  // Keep the exported global distance true beyond the terrain influence
  // radius, but don't use that exceptional scan in the terrain hot path.
  function exact(x,z){
    const local=near(x,z);
    return local.d<Infinity?local:nearest(segments,x,z,false,Infinity);
  }
  return {near,exact,segmentCount:segments.length,candidateCount:(x,z)=>candidates(x,z).length};
}
