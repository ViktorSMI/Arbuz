// Clip the chase arm against the opaque houses, not against the walker's
// circle. The roof prism is separate so a clear angle above it stays clear.
const FRONT_CLEARANCE=.26, RECOVER=.15, EPS=1e-8;

function enterHull(u,y,v,du,dy,dv,planes,limit){
  let first=0,last=limit;
  for(const [a,b,c,h] of planes){
    const room=h-(a*u+b*y+c*v),speed=a*du+b*dy+c*dv;
    if(Math.abs(speed)<EPS){
      if(room<0)return limit;
    }else if(speed<0)first=Math.max(first,room/speed);
    else last=Math.min(last,room/speed);
    if(first>last)return limit;
  }
  // An anchor inside the conservative hull is not an obstacle in front
  // of that anchor. Ordinary walk/roll collision keeps the anchor out.
  return first>EPS?first:limit;
}

export function createLodgeCameraGuard(houses,height,flatSolids=[]){
  const volumes=houses.map(([x,z,w,d,h,,yaw])=>{
    const u=w*.5,v=d*.5;
    const base=[
      [1,0,0,u],[-1,0,0,u],[0,0,1,v],[0,0,-1,v],[0,1,0,h],[0,-1,0,.4]
    ];
    const eaves=h-.02,half=w*.57,roofDepth=d*.55,peak=h*.88*.46;
    const slope=peak/half;
    const roof=[
      [0,0,1,roofDepth],[0,0,-1,roofDepth],[1,0,0,half],[-1,0,0,half],
      [0,-1,0,-eaves],
      [slope,1,0,eaves+peak],
      [-slope,1,0,eaves+peak],
    ];
    return {x,z,low:height(x,z),s:Math.sin(yaw),c:Math.cos(yaw),base,roof};
  });
  for(const b of flatSolids){
    const {x,z,width,depth,yaw,top}=b,u=width*.5,v=depth*.5;
    const base=[[1,0,0,u],[-1,0,0,u],[0,0,1,v],[0,0,-1,v],[0,1,0,top],[0,-1,0,.28]];
    volumes.push({x,z,low:height(x,z),s:Math.sin(yaw),c:Math.cos(yaw),base,roof:null});
  }
  let retained=1, lastX=NaN,lastZ=NaN;
  return {
    reset(){retained=1;lastX=lastZ=NaN;},
    place(focus,eye,dt,out){
      if(Math.hypot(focus.x-lastX,focus.z-lastZ)>1.75)retained=1;
      lastX=focus.x;lastZ=focus.z;
      const dx=eye.x-focus.x,dy=eye.y-focus.y,dz=eye.z-focus.z;
      let limit=1;
      for(const {x,z,low,s,c,base,roof} of volumes){
        const fx=focus.x-x,fz=focus.z-z, u=fx*c-fz*s,v=fx*s+fz*c, y=focus.y-low;
        const du=dx*c-dz*s,dv=dx*s+dz*c;
        limit=enterHull(u,y,v,du,dy,dv,base,limit);
        if(roof)limit=enterHull(u,y,v,du,dy,dv,roof,limit);
      }
      if(limit<1)limit=Math.max(.05,limit-FRONT_CLEARANCE/Math.max(.1,Math.hypot(dx,dy,dz)));
      if(limit<retained)retained=limit;
      else retained=limit+(retained-limit)*Math.exp(-Math.min(.065,dt)/RECOVER);
      if(Math.abs(limit-retained)<.001)retained=limit;
      if(retained===1)out.copy(eye);
      else out.set(focus.x+dx*retained,focus.y+dy*retained,focus.z+dz*retained);
      return retained;
    }
  };
}
