// Roofless east watch post: two open sides around a small skyline court.
export const WATCH_POST_TRAIL=Object.freeze([
  [22.3,279.5],[24.8,279.0],[27.2,278.98],[28.85,279.66],[28.95,280.74],
  [29.06,282.43],[28.4,283.95],[26.3,284.55],[24.25,284.18],[22.5,284.2]
].map(Object.freeze));
export const WATCH_POST_LOOK=Object.freeze({x:29.06,z:282.43,yaw:.96});
export const WATCH_POST_WALLS=Object.freeze([
  Object.freeze({id:'watch ruin western slit pier',x:27.29,z:280.63,width:1.60,depth:1.02,yaw:0,top:3.45}),
  Object.freeze({id:'watch ruin eastern split pier',x:30.81,z:280.56,width:1.46,depth:.99,yaw:0,top:2.055}),
  Object.freeze({id:'watch ruin outer view parapet',x:31.80,z:282.57,width:.68,depth:2.64,yaw:0,top:.82}),
]);
const sat=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t);};
const legs=WATCH_POST_TRAIL.slice(1).map(([x,z],i)=>{
  const [a,b]=WATCH_POST_TRAIL[i],u=x-a,v=z-b;return [a,b,u,v,1/(u*u+v*v)];
});
export function watchPostCover(x,z){
  if(x<21.3||x>32.3||z<277.4||z>286.12)return 0;
  let d=Infinity;
  for(const [a,b,u,v,k] of legs){const t=sat(((x-a)*u+(z-b)*v)*k);d=Math.min(d,Math.hypot(x-a-u*t,z-b-v*t));}
  const ends=smooth(.14,1.8,Math.hypot(x-22.3,z-279.5))*smooth(.14,2.1,Math.hypot(x-22.5,z-284.2));
  const yard=(1-smooth(.55,1.4,Math.hypot((x-29.15)/1.9,(z-282.54)/1.64)))*.81;
  return Math.max((1-smooth(.52,1.28,d))*ends,yard);
}
export function createWatchPostRuin(T,group,{height,grain}){
  const root=new T.Group();root.name='Watch post: roofless lantern court';group.add(root);
  const limestone=new T.MeshStandardMaterial({vertexColors:true,map:grain??null,bumpMap:grain??null,bumpScale:.028,roughness:.91});
  const slitMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const p=[],uv=[],rgb=[],mP=[],mUV=[],mRGB=[],color=new T.Color();
  const stone=[0x898d80,0x777d73,0x9a9887,0x9f9e90,0x879381,0x7c8279,0xa29b83,0x888981];
  const cold=[0x6d786b,0x717a6b,0x75806e,0x7b7c69];
  let seed=0x5328ec11;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  function tri(a,b,c,hex,amount=1,lit=false){
    const P=lit?mP:p, U=lit?mUV:uv,K=lit?mRGB:rgb;
    color.setHex(hex).multiplyScalar(amount);
    for(const v of [a,b,c]){
      P.push(...v); U.push(v[0]*1.16+v[2]*.46,v[1]*1.9+v[2]*.57); K.push(color.r,color.g,color.b);
    }
  }
  function quad(a,b,c,d,hex,v=1,lit=false){tri(a,b,c,hex,v,lit);tri(a,c,d,hex,v*.96,lit);}
  // Slightly overlapping rough wedge faces, staggered repairs and erosion,
  // with lighter chisel-struck margins rather than hard cube outlines.
  function ash(x,y,z,w,h,d,hex,i,profile=0){
    const bevel=.08+.072*r(),v=.038+.053*r(),rings=[];
    for(const [j,k] of [.92-bevel*.2,1,.988,.917-bevel*.68].entries()){
      const Y=[-.49,-.39,.37,.49][j]*h;
      rings.push([[-.465,-.388],[-.302,-.478],[.303,-.48],[.479,-.323],[.472,.303],[.28,.487],[-.31,.468],[-.48,.29]].map(([a,b],m)=>{
        const s=Math.sin(i*3.1+m*4.43)*v, l=.027*Math.sin(i*7.6+m*2.67+j*3.27)
          +.012*Math.sin(i*3.38+m*1.68);
        return [x+(a*k+s*.88)*w,y+Y+l+h*profile*a,z+(b*k+v*.56*Math.cos(i*4.72+m*6.4))*d];
      }));
    }
    for(let j=0;j<3;j++)for(let i=0;i<8;i++){
      const b=(i+1)%8;
      quad(rings[j][i],rings[j+1][i],rings[j+1][b],rings[j][b],hex,[.78,.96,.88][j]+.072*r());
    }
    for(let i=1;i<7;i++)tri(rings[3][0],rings[3][i+1],rings[3][i],hex,.97+.06*r());
  }
  for(const [j,B] of WATCH_POST_WALLS.entries()){
    const y=height(B.x,B.z),N=j===0?11:j===1?7:3,dy=j===2?.252:j===1?.29:.31;
    for(let n=0;n<N;n++){
      const top=n===N-1;
      if(j!==2){
        const shrink=(j===0?.12:.17)*smooth(5,N,n),left=B.x-B.width*.47+(j===1?shrink:shrink*.45),right=B.x+B.width*.47-(j===0?shrink:shrink*.31);
        const z=B.z+.029*Math.sin(n*3.24+j),d=B.depth*(.85-.077*n/N);
        const e=y+(n+.4)*dy+.017*Math.sin(n*1.78)+.014*Math.sin(n*3.39);
        const joint=.21+.49*Math.sin(n*1.82+j*.69)**2, step=right-left;
        const hVariation=top?0:.031*Math.sin(n*2.47+j);
        let spans=n%3===0?[[left,left+step*joint],[left+step*joint-.031,right]]:
          n%3===1?[[left,left+step*(.23+joint*.12)],[left+step*(.21+joint*.12),left+step*(.63+joint*.15)],[left+step*(.60+joint*.15),right]]:
          [[left+.020,right-.012]];
        if(j===0&&n>=3&&n<=6)spans=[[left,B.x-.153-.014*Math.sin(n)],[B.x+.150+.011*Math.sin(n*1.23),right]];
        if(top)spans=j===0?[[left+.07,left+.42*step],[left+.49*step,right-.17]]:[[left+.24*step,right-.091]];
        for(const [i,[a,b]] of spans.entries()){
          const c=n<2?cold[(n*3+i)%4]:stone[(i*7+n*3+j*2)%8];
          ash((a+b)*.5,e+.032*Math.sin(i*3.5+n)-(.025*(top&&i===1)),z,(b-a)*.996,
            dy*(1.042+.069*r())+hVariation,d,c,19*n+i+j*200,.18*Math.sin(i*1.21+n));
        }
      }else{
        const spans=n%2?[[281.333,281.81],[281.78,282.44],[282.39,282.94],[282.89,283.68]]:
          [[281.28,281.863],[281.82,282.52],[282.47,283.12],[283.08,283.79]];
        for(const [i,[a,b]] of spans.entries()){
          if(n===2&&(i===0||i===3))continue;
          const z=(a+b)*.5,x=B.x+.017*Math.cos(n+i),y=height(x,z)+(n+.40)*dy;
          ash(x,y,z,B.width*(.89-.07*n),dy*1.12,(b-a)*1.03,n<1?cold[i%4]:stone[(i+n*3)%8],i+n*19+500);
        }
      }
    }
  }
  // The former bright slit is now a real shallow recess. Its lamp is
  // tucked inside rather than painted over the main viewing aperture.
  const W=WATCH_POST_WALLS[0],Y=height(W.x,W.z),X=W.x,Z=W.z;
  const pane=(x0,x1,y0,y1,z,t)=>quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],t,1,true);
  // Dark rear face, not an emissive orange rectangle; fitted iron oil
  // bowl and narrow lamp-lens appear behind the thick jamb apertures.
  pane(X-.158,X+.158,Y+.85,Y+2.14,Z+.185,0x29251f);
  ash(X,Y+2.17,Z-.043,.403,.225,.854,0x918671,641,-.15);
  ash(X,Y+.855,Z-.024,.432,.199,.858,0x7f7867,642,.14);
  ash(X,Y+1.091,Z+.019,.212,.076,.224,0x777065,651,.11);
  ash(X,Y+1.398,Z+.018,.192,.066,.209,0x555650,652,-.02);
  for(const d of [-1,1])for(const v of [-1,1])ash(X+d*.069,Y+1.243,Z+.018+v*.067,.016,.277,.021,0x4e534e,655+d+v,.02);
  for(let k=0;k<4;k++){
    const a=k*1.5708+.7854,b=a+1.5708;
    const A=[X+.057*Math.cos(a),Y+1.113,Z+.018+.057*Math.sin(a)],B=[X+.057*Math.cos(b),Y+1.113,Z+.018+.057*Math.sin(b)];
    const C=[X+.042*Math.cos(b),Y+1.326,Z+.018+.042*Math.sin(b)],D=[X+.042*Math.cos(a),Y+1.326,Z+.018+.042*Math.sin(a)];
    quad(A,B,C,D,k%2?0x9e6837:0xc07e42,.96,true);
    tri(A,[X,Y+1.127,Z+.018],[X+.023*Math.cos(a),Y+1.306,Z+.018+.023*Math.sin(a)],0xe3a451,.9,true);
  }
  const tops=WATCH_POST_WALLS.map(w=>height(w.x,w.z)+w.top);
  for(let i=0;i<p.length;i+=3){
    const Z=p[i+2],X=p[i],j=Z>281.16?2:X<29?0:1,w=WATCH_POST_WALLS[j];
    const inset=.010;
    p[i]=Math.max(w.x-w.width*.5+inset,Math.min(w.x+w.width*.5-inset,X));
    p[i+1]=Math.min(tops[j]-inset,p[i+1]);
    p[i+2]=Math.max(w.z-w.depth*.5+inset,Math.min(w.z+w.depth*.5-inset,Z));
  }
  function place(P,U,C,material,name){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    g.computeVertexNormals();const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;root.add(m);
  }
  place(p,uv,rgb,limestone,'Watch post: chipped coursed limestone');
  place(mP,mUV,mRGB,slitMat,'Watch post: amber slit recess');
  return root;
}
