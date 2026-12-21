// A wheelwright's cart abandoned off the dry tarn road. It rests in the
// verge, not across the tread; no path, height or collision state is changed.
export const TARN_CART_POSE=Object.freeze({x:5.2,z:188.7,yaw:-.43});
export function createTarnRoadCart(T,parent,{height,grain}){
  const {x:X,z:Z,yaw}=TARN_CART_POSE,c=Math.cos(yaw),s=Math.sin(yaw);
  const root=new T.Group();root.name='Tarn approach: broken timber handcart';parent.add(root);
  const buffer=[],colours=[],uvs=[],color=new T.Color();
  const w=(x,z)=>[X+c*x+s*z,Z-s*x+c*z];
  const y0=height(X,Z),[ax,az]=w(1,0),[bx,bz]=w(0,1);
  const gx=Math.min(.38,Math.max(-.38,height(ax,az)-y0)),gz=Math.min(.38,Math.max(-.38,height(bx,bz)-y0));
  const at=([x,y,z])=>{const [Y,Z]=w(x,z);return [Y,y0+x*gx+z*gz+y-.066,Z];};
  let seed=0x83a09a20;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function triangle(a,b,c,tone,shade){
    color.setHex(tone).multiplyScalar(shade);
    for(const v of [a,b,c]){
      buffer.push(...at(v)); uvs.push(v[0]*1.2+v[1]*.78,v[2]*.36+v[1]*.53);
      colours.push(color.r,color.g,color.b);
    }
  }
  function quad(a,b,c,d,t,k){triangle(a,b,c,t,k);triangle(c,d,a,t,k);}
  const timber=[0x73573d,0x85684c,0x634f3a,0x82674b,0x705942,0x99795a];
  const iron=0x514c40;
  function timberBeam(a,b,w,d,tint){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),F=B.clone().sub(A).normalize();
    const helper=Math.abs(F.y)<.85?new T.Vector3(0,1,0):new T.Vector3(0,0,1);
    const side=new T.Vector3().crossVectors(F,helper).normalize().multiplyScalar(w/2);
    const normal=new T.Vector3().crossVectors(F,side).normalize().multiplyScalar(d/2);
    const rings=[A,B].map((v,j)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,q],i)=>v.clone()
      .addScaledVector(side,u*(.77+rnd()*.40)).addScaledVector(normal,q*(.80+rnd()*.36))
      .addScaledVector(F,(rnd()-.5)*.018).toArray()));
    for(let i=0;i<4;i++){const n=(i+1)%4;quad(rings[0][i],rings[0][n],rings[1][n],rings[1][i],tint,.82+.18*rnd());}
    quad(...rings[0],tint,1.12);quad(...rings[1].slice().reverse(),tint,1.08);
  }
  // A shallow twisted bed. A single failed axle leaves the east rear lower.
  function bedY(x,z){return .142-.046*x-.021*z;}
  const z1=-.72,z2=.60;
  for(let i=0;i<7;i++){
    if(i===4)continue;
    const x=-.61+i*.19;
    timberBeam([x,bedY(x,z1),z1+(i===5?.22:0)],[x,bedY(x,z2),z2],.174,.067,timber[i%timber.length]);
  }
  for(const x of [-.49,.50]){
    timberBeam([x,bedY(x,-.73)-.06,-.76],[x,bedY(x,.61)-.06,.72],.155,.105,timber[2]);
    timberBeam([x,bedY(x,-.37)-.04,-.35],[x*.77,bedY(x,-1.75)*.55,-1.85],.099,.092,timber[0]);
  }
  for(const z of [-.70,.59]){
    timberBeam([-.69,bedY(-.69,z)-.026,z],[.70,bedY(.70,z)-.026,z],.13,.13,timber[3]);
  }
  for(const [x,a,b] of [[-.68,-.61,.56],[.68,-.61,.14]]){
    timberBeam([x,bedY(x,a)+.13,a],[x,bedY(x,b)+.10,b],.103,.108,timber[1]);
    for(const z of [a,b])timberBeam([x,bedY(x,z)-.02,z],[x,bedY(x,z)+.13,z],.109,.106,timber[2]);
  }
  // Collapsed wheel tipped inward against the failed axle, with a missing arc.
  function wheel(x,y,z,r,broken,tilt){
    const n=18,rad=(i,rr,depth)=>{const a=2*Math.PI*i/n;
      const yy=Math.cos(a)*rr, zz=Math.sin(a)*rr;
      return [x+depth*.44+yy*tilt,y+yy*.42-depth*.88,z+zz];};
    for(let i=0;i<n;i++){
      if(broken&&i>=3&&i<=5)continue;
      const k=i+1,a=rad(i,r,-.045),b=rad(k,r,-.045),c=rad(k,r,.045),d=rad(i,r,.045);
      const aa=rad(i,r-.068,-.045),bb=rad(k,r-.068,-.045),cc=rad(k,r-.068,.045),dd=rad(i,r-.068,.045);
      quad(a,b,bb,aa,timber[(i>>1)%timber.length],.96);
      quad(d,c,cc,dd,timber[(i>>1)%timber.length],1.03);
      quad(aa,bb,cc,dd,timber[2],.84);
      quad(a,b,c,d,iron,.97);
    }
    for(let i=0;i<n;i+=3){if(broken&&i===3)continue;
      timberBeam([x,y,z],rad(i,r-.055,0),.055,.05,timber[i%timber.length]);
    }
    timberBeam([x-.105,y,z],[x+.105,y,z],.15,.15,iron);
  }
  wheel(-.82,.217,.12,.46,true,.91);
  timberBeam([-.88,.208,.12],[.76,.10,.12],.106,.106,iron);
  // Chipped split billets left where the low cart collapsed.
  for(const [x,z,h,l] of [[-.43,-.09,.07,.68],[-.19,.04,.075,.71],[.23,.18,.085,.78],[.43,.12,.07,.63]]){
    timberBeam([x,bedY(x,z)+h,z-l/2],[x+.078,bedY(x,z)+h,z+l/2],.157,.154,timber[5]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(buffer,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals();g.computeBoundingSphere();
  const cart=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,map:grain??null,bumpMap:grain??null,bumpScale:.026,vertexColors:true,roughness:.89}));
  cart.name='Tarn handcart: split wood, iron rim and exposed spokes';cart.receiveShadow=true;
  root.add(cart);return root;
}
