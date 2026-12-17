import {SLATE_TARN} from './slate-tarn.js';

// Dry, shore-following spur and the short gap between the shelter supports.
export const TARN_LANDING_TRAIL=Object.freeze([
  [-8,216.7],[-11.35,218.28],[-15.25,219.83],[-18.85,220.90],[-20.32,221.61],[-22.0,222.90],[-23.65,223.2],[-25.13,223.23]
].map(Object.freeze));
export const TARN_LANDING_INTERIOR=Object.freeze([
  TARN_LANDING_TRAIL.at(-2),Object.freeze([-24.40,223.79]),Object.freeze([-24.40,224.28])
]);
export const TARN_SHELTER_SOLIDS=Object.freeze([
  {id:'windbreak',x:-24.33,z:225.43,width:3.98,depth:.82,yaw:0},
  {id:'west post',x:-25.96,z:224.18,width:.32,depth:.34,yaw:0},
  {id:'east post',x:-22.70,z:224.18,width:.32,depth:.34,yaw:0}
].map(Object.freeze));
const s=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
function pathDistance(x,z,trail){
  let d=Infinity;
  for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[c,f]=trail[i],u=c-a,v=f-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    d=Math.min(d,Math.hypot(x-a-t*u,z-b-t*v));
  }
  return d;
}
const shelf=(x,z)=>Math.hypot((x+24.02)/2.95,(z-224.55)/1.71);
export function tarnLandingDistance(x,z){return Math.min(pathDistance(x,z,TARN_LANDING_TRAIL),pathDistance(x,z,TARN_LANDING_INTERIOR));}
export function tarnLandingCover(x,z){
  if(x<-29||x>-7.8||z<215||z>227)return 0;
  return Math.max(1-s(.60,1.88,tarnLandingDistance(x,z)),1-s(.55,1.16,shelf(x,z)));
}
export function gradeTarnLanding(x,z,h,road){
  if(x<-30||x>-6||z<213.5||z>229||h<=SLATE_TARN.level||road<=.95)return h;
  const offset=tarnLandingDistance(x,z);
  const travel=1-s(.92,3.85,offset);
  const shed=(1-s(.67,1.33,shelf(x,z)))*(1-s(-22.45,-20.8,x));
  const weight=Math.max(travel,shed)*s(.95,2.65,road)*s(SLATE_TARN.level,SLATE_TARN.level+.25,h);
  const u=Math.max(0,Math.min(1,(x+25.73)/17.73));
  const grade=2.49+2.40*(1-(1-u)**1.59);
  const inside=2.84+.095*(x+24.33)+.038*(z-224.75);
  const y=grade+(inside-grade)*shed*s(223.69,224.66,z);
  // Near the waterline, bound the fill and cut by the dry shelf already
  // above the basin. A narrow wet cross-slope cannot inherit the elevated
  // path grade on the other side of the shoreline.
  const room=h-SLATE_TARN.level;
  const delta=Math.max(-room*.85,Math.min(room*(.22+3.80*s(219.72,220.68,z)),y-h));
  return h+delta*weight;
}
