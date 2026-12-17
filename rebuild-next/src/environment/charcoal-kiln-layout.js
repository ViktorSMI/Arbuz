// A short trail cuts west from the original saddle road after the ford.
// Nothing here extends the district or changes the original road strips.
export const CHARCOAL_SPUR=Object.freeze([
  [14.3,160],[12.0,161.35],[9.9,162.15],[7.45,163.7],[5.65,165.1],[3.95,165.15],[2.64,165.17]
].map(Object.freeze));
export const CHARCOAL_KILN_WALLS=Object.freeze([
  {x:1.52,z:165.25,width:.72,depth:3.66,yaw:0,id:'rear'},
  {x:2.46,z:166.74,width:1.88,depth:.62,yaw:0,id:'north'},
  {x:2.42,z:163.82,width:1.83,depth:.62,yaw:0,id:'south'}
].map(Object.freeze));
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
export function charcoalSpurDistance(x,z){
  let nearest=Infinity;
  for(let i=1;i<CHARCOAL_SPUR.length;i++){
    const [ax,az]=CHARCOAL_SPUR[i-1],[bx,bz]=CHARCOAL_SPUR[i],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    nearest=Math.min(nearest,Math.hypot(x-ax-dx*t,z-az-dz*t));
  }
  return nearest;
}
const yard=(x,z)=>Math.hypot((x-3.62)/2.71,(z-165.22)/1.86);
export function charcoalCover(x,z){
  if(x<-.75||x>15.55||z<156.4||z>169)return 0;
  return Math.max(1-smooth(.54,1.27,yard(x,z)),1-smooth(.60,1.76,charcoalSpurDistance(x,z)));
}
export function gradeCharcoalSpur(x,z,h,road){
  if(x<-.5||x>17.5||z<155.75||z>169.7||road<=.95)return h;
  const near=charcoalSpurDistance(x,z);
  const weight=Math.max(1-smooth(1.06,2.46,near),1-smooth(.71,1.39,yard(x,z)))*smooth(.95,2.65,road);
  const y=5.31+.974*smooth(7.35,15.20,x)+.45*(1-smooth(3.18,7.6,x));
  return h+(y-h)*weight;
}
