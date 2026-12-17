// A traverse between the two existing village streets, bending around the
// retained pine and opening into a shared work yard roughly halfway.
export const VILLAGE_SHORTCUT=Object.freeze([
  [-27.65,90.75],[-27.25,94.7],[-27.55,98.35],[-26.83,100.35],[-24.9,101.85],[-22.05,103.5]
].map(Object.freeze));
export const VILLAGE_YARDS=Object.freeze([
  Object.freeze({x:-25.1,z:86.6,rx:2.8,rz:2.18}),  // lodge entry / drainage apron
  Object.freeze({x:-27.5,z:97.55,rx:2.82,rz:2.95}), // broad working area
  Object.freeze({x:-24.85,z:108.4,rx:2.42,rz:3.0}), // lane opening to the market
]);
// Swept-disc footprint matches the outer supports and overhang of the
// permanent woodworking bench. Full dimensions in metres, Three Y yaw.
export const VILLAGE_WORKBENCH=Object.freeze({x:-25.12,z:95.85,width:1.646,depth:.816,yaw:.46});
export const yardSmooth=(a,b,x)=>{const r=Math.min(1,Math.max(0,(x-a)/(b-a)));return r*r*(3-2*r);};
export function shortcutDistance(x,z){
  let d=Infinity;
  for(let i=1;i<VILLAGE_SHORTCUT.length;i++){
    const [x0,z0]=VILLAGE_SHORTCUT[i-1],[x1,z1]=VILLAGE_SHORTCUT[i],ux=x1-x0,uz=z1-z0;
    const t=Math.min(1,Math.max(0,((x-x0)*ux+(z-z0)*uz)/(ux*ux+uz*uz)));
    d=Math.min(d,Math.hypot(x-x0-t*ux,z-z0-t*uz));
  }
  return d;
}
export function yardCover(x,z){
  if(x<-34||x>-18||z<81||z>114)return 0;
  let d=1-yardSmooth(.88,2.27,shortcutDistance(x,z));
  for(const p of VILLAGE_YARDS){
    const r=Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz);
    d=Math.max(d,1-yardSmooth(.54,1.17,r));
  }
  return d;
}
export function gradeShortcut(x,z,ground,originalRoadDistance){
  if(x<-32||x>-18||z<88||z>107)return ground;
  const d=shortcutDistance(x,z);
  const transition=(1-yardSmooth(1.03,2.68,d))*yardSmooth(.95,2.02,originalRoadDistance);
  const gentle=1.379+.0054*(z-90.75)+.12*yardSmooth(96.8,102.5,z)+.037*yardSmooth(101.3,104,z);
  return ground+(gentle-ground)*transition;
}
