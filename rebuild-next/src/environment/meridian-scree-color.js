// An exposed tongue of bedrock and ochre talus on the eastern slope.
// Both terrain LODs sample the same field; there is no decal or extra draw.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function createMeridianScreeShade(T){
  const slate=new T.Color(0x637179),sandstone=new T.Color(0xc0a37d);
  const damp=new T.Color(0x745343),quartz=new T.Color(0xd9c399);
  return function shade(x,z,y,color){
    if(x<22||x>54||z<304||z>369)return;
    const margin=22+3.2*smooth(331,338,z); // leave room around the station loop
    if(x<=margin)return;
    const down=48-x,center=318.1+down*.78+2.1*Math.sin(down*.19);
    const cross=(z-center)/(8.4+.30*down);
    const slope=smooth(margin,margin+4.8,x)*(1-smooth(46,54,x))*(1-smooth(.48,1.12,Math.abs(cross)));
    if(slope<=0)return;
    // Bedding follows the sloping shale planes; subordinate gravel tongues
    // branch away from the main scar instead of drawing parallel stripes.
    const bed=.86*y+.14*x-.031*z;
    const fracture=.50+.28*Math.sin(bed+.51*Math.sin(z*.20))+.15*Math.sin(x*.43+z*.26);
    const layer=smooth(.25,.76,fracture),bar=smooth(.18,.71,.52+.35*Math.sin(cross*9.4+x*.13));
    color.lerp(slate,slope*(.49-.33*layer));
    color.lerp(damp,slope*(.57-.33*bar));
    color.lerp(sandstone,slope*(.46+.40*bar));
    color.lerp(quartz,slope*bar*layer*.55);
  };
}
