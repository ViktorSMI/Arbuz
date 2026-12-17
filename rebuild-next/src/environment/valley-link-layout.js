// Interior walking link from the market's return lane to the old east
// saddle road. It does not change the old road index or the creek/ford.
export const VALLEY_LINK=Object.freeze([
  [-26.08,119.4],[-22.4,120.65],[-17.3,121.02],[-13.7,121.1],[-10,123.8],[-7.35,126.7],
  [-4.9,128.65],[-.75,130.51],[3.7,130.70],[7.25,133.3],[8.6,136.7],[9.3,139.95],
  [12.3,142.15],[15.8,144.65],[18.8,145.6]
].map(Object.freeze));
const smooth=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k);};
const segments=VALLEY_LINK.slice(1).map(([x,z],j)=>{
  const [ax,az]=VALLEY_LINK[j],dx=x-ax,dz=z-az;
  return [ax,az,dx,dz,1/(dx*dx+dz*dz)];
});
export function valleyLinkDistance(x,z){
  let best=Infinity;
  for(const [ax,az,dx,dz,inv] of segments){
    const u=x-ax,v=z-az,t=Math.max(0,Math.min(1,(u*dx+v*dz)*inv));
    const px=u-t*dx,pz=v-t*dz;best=Math.min(best,px*px+pz*pz);
  }
  return Math.sqrt(best);
}
export function valleyLinkCover(x,z){
  if(x<-27||x>19.6||z<117||z>148)return 0;
  const body=1-smooth(.75,2.45,valleyLinkDistance(x,z));
  return body*smooth(-26.18,-24.20,x)*(1-smooth(17.25,19.03,x));
}
export function gradeValleyLink(x,z,h,roadDistance){
  if(x<-28||x>20.5||z<116||z>148.9||roadDistance<=.95)return h;
  const d=valleyLinkDistance(x,z);
  const fade=(1-smooth(1.06,4.31,d))*smooth(.95,3.09,roadDistance)
    *smooth(-26.03,-24.10,x)*(1-smooth(146.95,148.88,z));
  const surface=3.00-.46*smooth(-25.8,-13.2,x)+5.43*smooth(-11.30,18.80,x);
  return h+(surface-h)*fade;
}
