// Built on the original east shoulder of the basin. Two open thresholds
// connect the courtyard to the road without changing height or road bounds.
export const MERIDIAN_WAYSTATION_TRAIL=Object.freeze([
  [16.353,338.60],[18.8,339.85],[21.5,340.92],[22.35,343.25],
  [22.62,346.30],[20.52,346.92],[17.4,347.30],[13.2,347.70]
].map(Object.freeze));
export const MERIDIAN_WAYSTATION_WALLS=Object.freeze([
  {id:'west',x:19.78,z:343.39,width:.68,depth:3.74,yaw:0},
  {id:'east',x:24.55,z:343.65,width:.81,depth:4.02,yaw:0},
  {id:'north-west',x:20.6,z:345.34,width:1.75,depth:.64,yaw:0},
  {id:'north-east',x:24.34,z:345.4,width:1.20,depth:.70,yaw:0}
].map(Object.freeze));
export const MERIDIAN_WAYSTATION_COURT=Object.freeze({x:22.32,z:343.11});
const S=(a,b,x)=>{const p=Math.min(1,Math.max(0,(x-a)/(b-a)));return p*p*(3-2*p);};
export function meridianWaystationDistance(x,z){
  let near=Infinity;
  for(let i=1;i<MERIDIAN_WAYSTATION_TRAIL.length;i++){
    const [a,b]=MERIDIAN_WAYSTATION_TRAIL[i-1],[c,d]=MERIDIAN_WAYSTATION_TRAIL[i],u=c-a,v=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    near=Math.min(near,Math.hypot(x-a-u*t,z-b-v*t));
  }
  return near;
}
export function meridianWaystationCover(x,z){
  if(x<13||x>26.8||z<337.0||z>350)return 0;
  const path=1-S(.68,1.70,meridianWaystationDistance(x,z));
  const court=1-S(.52,1.14,Math.hypot((x-22.32)/2.35,(z-343.11)/2.18));
  return Math.max(court,path*S(0,2.10,Math.hypot(x-16.353,z-338.6))*S(0,2.10,Math.hypot(x-13.2,z-347.7)));
}
