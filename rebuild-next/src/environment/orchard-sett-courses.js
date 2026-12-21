// The oldest roadway was dressed across its width, with long flat setts and
// a shallow dressed drain on either side. Flood scars interrupt the courses;
// their surviving ends expose where the route originally ran.
export const replantedSettRow=row=>row>=3&&row<=22;
const grain=(x,z)=>{const f=Math.sin(x*49.83+z*128.73)*41935.108;return f-Math.floor(f);};
const palette=[0x777469,0x827b6b,0x6f736a,0x8c8271,0x706b5e,0x7b8275];
const courses=[
 // [z, [signed X, widths], top depth scale, slight course skew]
 [0.88,[-1.32,.75,-.54,.74,.31,.94,1.20,.72],.69,.07],
 [1.57,[-1.36,.57,-.73,.64,.02,.81,.87,.87,1.55,.38],.66,.045],
 [2.18,[-1.32,.67,-.56,.80,.28,.79,1.08,.74],.53,.028],
 [2.72,[-.98,.65,-.19,.89,.79,1.06,1.50,.41],.46,-.025],
 [3.26,[-1.32,.69,-.58,.72,.19,.78,1.38,.48],.51,-.09],
 [3.83,[-.97,.54,.97,.73,1.61,.37],.43,-.11],
 [4.44,[-1.13,.52,1.38,.57],.45,-.13],
 [5.22,[-1.43,.57,.56,.96,1.42,.56],.60,-.067],
 [5.90,[-.96,.66,-.15,.84,.72,.79,1.51,.49],.59,-.033],
 [6.52,[-1.30,.66,-.46,.65,.34,.81,1.16,.74],.59,.019],
 [7.16,[-.75,.75,.11,.91,1.10,1.04],.64,.056],
 [7.85,[-1.28,.79,-.45,.82,.43,.87,1.20,.64],.65,.097],
 [8.50,[-1.34,.63,-.30,.79,.86,.72,1.47,.43],.52,.13],
 [9.18,[-.96,.46,1.51,.54],.45,.14],
 [9.86,[-1.11,.48,.44,.72,1.29,.80],.63,.063],
 [10.54,[-1.29,.72,-.46,.81,.45,.99,1.36,.66],.65,-.012],
 [11.30,[-.87,.79,.01,.88,.95,.96],.70,-.025],
 [12.02,[-1.34,.73,-.51,.90,.38,.91,1.22,.69],.62,.03],
 [12.65,[-1.31,.66,-.55,.68,.18,.79,1.05,.86],.54,.067],
];
// Open stretches stay exposed earth. The perimeter still reads as the old
// dressed edge, with several detached, worn lengths instead of a border line.
const drain=[[-1,1.21,.86],[-1,3.67,1.13],[-1,4.89,.84],
  [-1,5.94,.85],[-1,7.18,.97],[-1,8.53,1.19],[-1,9.94,.86],[-1,12.37,.93],
  [1,1.38,.98],[1,4.0,1.21],[1,5.57,1.20],[1,6.94,.88],
  [1,9.98,1.10],[1,11.34,1.07],[1,12.58,.79]];
export function placeOrchardSettCourses(add,height,center){
  for(const [row,[z,stones,depth,skew]] of courses.entries()){
    for(let i=0;i<stones.length;i+=2){
      const u=stones[i],w=stones[i+1],n=grain(row,i),m=grain(i,row+4);
      const zz=z+u*skew+(n-.5)*.035,x=center(zz)+u+(m-.5)*.046;
      const sy=.080+n*.025;
      const y=height(x,zz)-sy*.52+.015+(m-.5)*.009;
      add(x,y,zz,w*(.94+n*.065),sy,depth*(.92+.08*m),-Math.atan(skew)+(m-.5)*.064,palette[Math.floor(grain(i+2,row+11)*palette.length)]);
    }
  }
  for(const [side,z,depth] of drain){
    const n=grain(z,side),x=center(z)+side*(1.79+.145*(n-.5));
    const sy=.084+.018*n,y=height(x,z)-sy*.53+.014;
    add(x,y,z,.235+n*.12,sy,depth,.085*Math.cos(z*.455),palette[2+(n>.46?2:0)]);
  }
}
