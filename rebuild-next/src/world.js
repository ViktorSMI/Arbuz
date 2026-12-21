import {placeOrchardSettCourses,replantedSettRow} from './environment/orchard-sett-courses.js';
import {createGroundSurface,installGroundSurface} from './environment/ground-surface.js';
import {createNorthDistrict,northDistrictHeight,orchardFeederCenter,ORCHARD_SEAM_Z} from './environment/north-district.js';
import {createArenaWater} from './environment/arena-water.js';
import {installOrchardLighting} from './environment/orchard-lighting.js';
import {createOrchardEdgeGround} from './environment/orchard-edge-ground.js';
/* Procedural, offline orchard and ruined conservatory. */
export function terrainHeight(x,z) {
  // Beyond the seam the orchard weight is zero for every world query.
  if(z>=ORCHARD_SEAM_Z)return northDistrictHeight(x,z);
  const radial=Math.hypot(x,z-25), blend=smooth(9.7,15.5,radial);
  const verge=smooth(2.1,7.0,Math.abs(x));
  const old=blend*(-.26+.10*Math.sin(z*.24)+verge*(.34*Math.sin(x*.33+z*.10)+.15*Math.sin(z*.37-x*.2)));
  if(z<=42)return old;
  const transition=smooth(42,ORCHARD_SEAM_Z,z);
  return old*(1-transition)+northDistrictHeight(x,z)*transition;
}
function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}

export function createWorld({THREE:T,scene,renderer}) {
  const groundSurface=createGroundSurface(T);
  let seed=71337;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const rnd=(a,b)=>a+(b-a)*rng();
  const group=new T.Group(); group.name='The drowned conservatory'; scene.add(group);
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),m=new T.Matrix4(), c=new T.Color();
  const up=new T.Vector3(0,1,0);
  
  const batch=(name,g,material,{cast=true,receive=true,cell=0}={})=>{
    const instances=[];
    return {add(x,y,z,sx,sy,sz,ry=0,col,rx=0,rz=0) {
      q.setFromEuler(new T.Euler(rx,ry,rz)); m.compose(p.set(x,y,z),q,s.set(sx,sy,sz));
      instances.push([m.clone(),col==null?null:new T.Color(col)]);
    }, segment(a,b,r,foot=1,col){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
      if(d.lengthSq()<1e-8)return;
      q.setFromUnitVectors(up,d.clone().normalize());
      m.compose(A.addScaledVector(d,.5),q,s.set(r,d.length(),r*foot));
      instances.push([m.clone(),col==null?null:new T.Color(col)]);
    }, finish(){if(!instances.length)return;
      const side=cell?cell:Infinity,tiles=new Map();
      for(const item of instances){
        const e=item[0].elements,key=Math.floor(e[12]/side)+':'+Math.floor(e[14]/side);
        if(!tiles.has(key))tiles.set(key,[]);
        tiles.get(key).push(item);
      }
      let first;
      for(const items of tiles.values()){
        const mesh=new T.InstancedMesh(g,material,items.length);mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=receive;
        for(let i=0;i<items.length;i++){mesh.setMatrixAt(i,items[i][0]);if(items[i][1])mesh.setColorAt(i,items[i][1]);}
        group.add(mesh);first??=mesh;
      }
      return first;
    }};
  };
  const mat=(props)=>new T.MeshStandardMaterial(props);
  // Distinct chipped profiles: dressed ashlar, sheared corner, peeled lip and
  // broken quarry face. All fit the old approximate visual block envelope.
  const stoneProfiles=[
    [[-.47,-.44],[.37,-.48],[.49,-.31],[.5,.33],[.38,.48],[-.35,.49],[-.5,.32],[-.49,-.26]],
    [[-.46,-.45],[.41,-.48],[.49,-.34],[.47,.31],[.33,.49],[-.26,.46],[-.35,.37],[-.49,.30],[-.49,-.31]],
    [[-.47,-.32],[-.35,-.46],[.24,-.48],[.40,-.38],[.49,-.31],[.48,.38],[.37,.45],[-.39,.47],[-.48,.31]],
    [[-.47,-.45],[.40,-.47],[.50,-.28],[.48,.14],[.34,.21],[.46,.31],[.23,.48],[-.28,.46],[-.46,.34]],
    [[-.49,-.34],[-.29,-.46],[.37,-.47],[.49,-.33],[.46,.36],[.34,.48],[-.34,.49],[-.49,.37]]
  ];
  const stoneShape=(v=0)=>{
    const f=new T.Shape();stoneProfiles[v].forEach(([x,y],i)=>i?f.lineTo(x,y):f.moveTo(x,y));f.closePath();
    // Narrow fractured edges on dressed blocks, wide cuts only on old rubble.
    const g=new T.ExtrudeGeometry(f,{depth:.83,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:[.07,.036,.042,.052,.031][v],bevelThickness:[.07,.045,.052,.06,.03][v],curveSegments:1});g.translate(0,0,-.415);
    if(v){
      const uv=g.attributes.uv,vert=g.attributes.position;
      for(let i=0;i<uv.count;i++){
        const x=vert.getX(i),y=vert.getY(i),z=vert.getZ(i);
        uv.setXY(i,.63+v*.17+(x*.86+z*.33)*.77,.61+v*.19+(y*.94+z*.27)*.84);
      }
    }
    return g;
  };
  // Shared procedural rough color and bump. No network or canvas requirement.
  const texSize=128, data=new Uint8Array(texSize*texSize*4); 
  for(let j=0;j<texSize;j++)for(let i=0;i<texSize;i++){
    const n=Math.sin(i*.14+j*.07)*Math.sin(j*.25+Math.cos(i*.28)*2)*15+Math.sin((i+j)*.45)*10+Math.sin(j*.18)*13+rnd(-21,21);
    const k=(j*texSize+i)*4;data[k]=data[k+1]=data[k+2]=188+n;data[k+3]=255;
  }
  const grain=new T.DataTexture(data,texSize,texSize,T.RGBAFormat);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;
  // Separate color and wetness maps. Pores affect normal relief, not broad
  // lighting ramps; passing world lights still reveal player and windup cues.
  const stoneSize=192, albedo=new Uint8Array(stoneSize*stoneSize*4), micros=new Uint8Array(albedo.length);
  const hs=(x,y)=>{let i=Math.imul(x+221,0x9e3779b1)^Math.imul(y+57,0x7feb352d);i=Math.imul(i^(i>>>16),0x846ca68b);return ((i^(i>>>16))>>>0)/4294967296;};
  const nv=(u,v,f)=>{
    const px=u*f,py=v*f,x=Math.floor(px),y=Math.floor(py),s=px-x,t=py-y;
    const i=s*s*(3-2*s),j=t*t*(3-2*t);
    const wrap=a=>(a%f+f)%f;
    const A=hs(wrap(x),wrap(y))*(1-i)+hs(wrap(x+1),wrap(y))*i;
    const B=hs(wrap(x),wrap(y+1))*(1-i)+hs(wrap(x+1),wrap(y+1))*i;
    return A*(1-j)+B*j;
  };
  for(let y=0;y<stoneSize;y++)for(let x=0;x<stoneSize;x++){
    const u=x/stoneSize,v=y/stoneSize,k=(y*stoneSize+x)*4;
    const strata=nv(u+.059*nv(u,v,9),v*.998,7), coarse=nv(u,v,22), detail=nv(u,v,72), drip=nv(u,v*.42,19);
    const damp=smooth(.40,.73,.56*strata+.28*drip+.16*coarse);
    const grit=hs(x,y),pore=smooth(.73,.99,detail*.66+grit*.34);
    const value=202+(coarse-.5)*24+(detail-.5)*13+(strata-.5)*24-pore*19-damp*22;
    albedo[k]=value+3;albedo[k+1]=value+2;albedo[k+2]=value+1+damp*4;albedo[k+3]=255;
    micros[k]=139+(coarse-.5)*38+(detail-.5)*66-pore*42;micros[k+1]=208-damp*103+detail*21;micros[k+2]=127;micros[k+3]=255;
  }
  const rockTexture=(pixels,sRGB)=>{
    const t=new T.DataTexture(pixels,stoneSize,stoneSize,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
    if(sRGB)t.colorSpace=T.SRGBColorSpace;return t;
  };
  const microMap=rockTexture(micros,false),stoneMat=mat({color:0xffffff,map:rockTexture(albedo,true),bumpMap:microMap,bumpScale:.048,roughness:.91,roughnessMap:microMap});
  const ashlar=[1,2,3,4].map((k)=>batch('Fractured ashlar profile '+k,stoneShape(k),stoneMat));
  const dampCast=new T.Color();
  const masonry={add(x,y,z,w,h,d,ry=0,oldCol,rx=0,rz=0){
    const q=hs(Math.round(x*43+y*73),Math.round(z*51+y*13)),m=hs(Math.round(z*23+x*57),Math.round(y*61));
    const weight=smooth(.05,.72,q)*(.35+.65*(1-smooth(.25,3.4,y)));
    dampCast.set(oldCol).lerp(c.setHex(0x526352),weight*.36).multiplyScalar(.87+m*.24);
    const i=q<.25?0:q<.48?1:q<.60?2:3;
    ashlar[i].add(x,y,z,w,h,d,ry,dampCast,rx,rz);
  },finish(){for(const b of ashlar)b.finish();}};
  const slab=batch('Wet stone setts',stoneShape(),installGroundSurface(mat({color:0xffffff,map:grain,bumpMap:grain,bumpScale:.024,roughness:.42}),groundSurface,'setts'),{cast:false,cell:11});
  const arenaMat=mat({color:0xffffff,map:grain,bumpMap:grain,bumpScale:.023,roughness:.58});
  const arenaSlab=batch('Rain-stained arena paving',stoneShape(),arenaMat,{cast:false,cell:11}), floorTiles=[];
  const rubble=batch('Slate and fallen stone',new T.DodecahedronGeometry(1,0),mat({color:0xffffff,map:grain,roughness:.89}));
  const timber=batch('Gnarled orchard limbs',new T.CylinderGeometry(.57,1,1,7),mat({color:0xffffff,map:grain,roughness:.92}), {cell:11});
  const iron=batch('Wrought iron ribs',new T.CylinderGeometry(.94,1,1,6),mat({color:0x333d38,metalness:.56,roughness:.47}));
  const glass=batch('Remnant glazing',new T.BoxGeometry(1,1,1),mat({color:0xffffff,roughness:.25,metalness:.22,opacity:.55,transparent:true,depthWrite:false}),{cast:false});
  // Alpha-tested foliage cards are physical, crossed twig planes. No solid crown mesh
  // beneath them, so light and distant trees remain visible through the canopy.
  let plantSeed=98731;
  const plant=()=>((plantSeed=Math.imul(plantSeed,1664525)+1013904223|0)>>>0)/4294967296;
  const pr=(a,b)=>a+(b-a)*plant();
  const chip=256, rows=4, barkAtlas=new Uint8Array(chip*chip*4);
  let atlasTile=0;
  const raster=(polygon,base,vein)=>{
    const xx=polygon.map(p=>p[0]),yy=polygon.map(p=>p[1]);
    for(let y=Math.max(atlasTile*64+2,Math.floor(Math.min(...yy)));y<=Math.min(atlasTile*64+61,Math.ceil(Math.max(...yy)));y++){
      for(let x=Math.max(0,Math.floor(Math.min(...xx)));x<=Math.min(chip-1,Math.ceil(Math.max(...xx)));x++){
        let inside=false;
        for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
          const a=polygon[i],b=polygon[j];
          if((a[1]>y+.5)!==(b[1]>y+.5)&&(x+.5)<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0])inside=!inside;
        }
        if(!inside)continue;
        const k=(y*chip+x)*4;
        let adj=(((x*23+y*37)^(x*17+y*131))&15)-7;
        if(vein){
          const [u,v,dx,dy]=vein,d=Math.abs((x-u)*dy-(y-v)*dx);
          adj+=Math.max(0,9-d*7)+4*Math.sin((x-u)*dx*.7+(y-v)*dy*.7);
        }
        for(let c=0;c<3;c++)barkAtlas[k+c]=Math.max(0,Math.min(255,base[c]+adj));
        barkAtlas[k+3]=255;
      }
    }
  };
  const twig=(x,y,a,len,w,color)=>{
    const dx=Math.cos(a),dy=Math.sin(a),nx=-dy*w,ny=dx*w;
    raster([[x+nx,y+ny],[x-nx,y-ny],[x+dx*len-nx*.23,y+dy*len-ny*.23],[x+dx*len+nx*.23,y+dy*len+ny*.23]],color);
  };
  const lamina=(x,y,a,L,W,color)=>{
    const dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx,outline=[];
    for(const [sign,reverse] of [[1,false],[-1,true]])for(let j=0;j<16;j++){
      const u=(reverse?15-j:j)/15, edge=Math.pow(Math.sin(Math.PI*u),.78)*(j%2?.94:1);
      const v=sign*W*edge+(u*u*.17)*W;
      outline.push([x+dx*u*L+nx*v,y+dy*u*L+ny*v]);
    }
    raster(outline,color,[x,y,dx,dy]);
  };
  for(let tile=0;tile<rows;tile++){
    atlasTile=tile;
    const oy=tile*64+30;
    twig(7,oy,-.005,235,1.25,[107,93,72]);
    for(let off=0;off<8;off++){
      const x0=18+off*23+pr(-7,7),dir=(off%2?1:-1)*(tile%2?-1:1),el=pr(.26,.64)*dir;
      const l=pr(24,41);
      twig(x0,oy+pr(-2,3),el,l,.74,[99,106,65]);
      for(let i=0;i<8;i++){
        const u=(i+.38)/8*l,x=x0+Math.cos(el)*u,y=oy+Math.sin(el)*u;
        const a=el+(i%2?1:-1)*pr(.44,1.16);
        const color=tile===3?[pr(126,167),pr(130,177),pr(111,149)]:[pr(142,193),pr(156,205),pr(115,165)];
        const leafLen=pr(11,21)*(1-.26*u/l);
        lamina(x,y,a,leafLen,leafLen*pr(.20,.30),color);
      }
    }
    for(let i=0;i<7;i++){
      const L=pr(13,18);
      lamina(17+i*32,oy,pr(-.75,.72),L,L*.29,[158,173,126]);
    }
  }
  const canopyMap=new T.DataTexture(barkAtlas,chip,chip,T.RGBAFormat);
  canopyMap.colorSpace=T.SRGBColorSpace;canopyMap.generateMipmaps=true;canopyMap.needsUpdate=true;
  canopyMap.magFilter=T.LinearFilter;canopyMap.minFilter=T.LinearMipmapLinearFilter;
  // Cluster pens open windows through the crown. Cross cards partly overlap, but
  // each has a root at a woody branch, not a spherical shell of floating quads.
  const twigGeometry=(far=false)=>{
    const xyz=[],uv=[],idx=[],colors=[];
    const count=far?5:10;
    for(let i=0;i<count;i++){
      const a=i*2.39996+pr(-.25,.25),x0=(pr(-.30,.18))*Math.cos(a),z0=(pr(-.16,.19))*Math.sin(a);
      const y0=pr(-.36,.40),span=pr(.66,1.30),tilt=pr(-.52,.58),roll=pr(-1.28,1.28);
      const dir=new T.Vector3(Math.cos(a),tilt,Math.sin(a)).normalize();
      const across=new T.Vector3(-Math.sin(a)*Math.cos(roll),Math.sin(roll),Math.cos(a)*Math.cos(roll)).multiplyScalar(pr(.28,.53));
      const base=xyz.length/3,tile=(i+Math.floor(plant()*3))%4;
      for(const [u,v] of [[0,-1],[1,-1],[1,1],[0,1]]){
        xyz.push(x0+dir.x*u*span+across.x*v,y0+dir.y*u*span+across.y*v,z0+dir.z*u*span+across.z*v);
        uv.push(u, (tile+(.5+v*.485))/4);
        const tint=.93+pr(-.13,.07)+(v>0?.025:-.025);
        colors.push(tint,tint,tint);
      }
      idx.push(base,base+1,base+2,base,base+2,base+3);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  };
  const canopyMat=mat({color:0xffffff,map:canopyMap,vertexColors:true,side:T.DoubleSide,alphaTest:.40,roughness:.81});
  canopyMat.emissive.setHex(0x243220);canopyMat.emissiveMap=canopyMap;canopyMat.emissiveIntensity=.34;
  const crownLeaves=batch('Layered orchard boughs',twigGeometry(),canopyMat, {cell:11});
  const farMat=canopyMat.clone();farMat.alphaTest=.31;
  const crownFar=batch('Distant orchard boughs',twigGeometry(true),farMat,{cast:false,cell:11});
  // An asymmetric folded lamina with serrations, used for clinging broadleaf ivy.
  const leafGeom=new T.BufferGeometry(), lp=[0,.09,.47], li=[];
  const leafSides=[[-.39,0,.21],[-.38,.05,.40],[-.26,.04,.49],[-.22,.01,.72],[-.12,-.01,.83],[0,-.12,1],[.16,.02,.78],[.24,.05,.70],[.27,.02,.51],[.43,0,.42],[.36,-.04,.24],[.16,.04,.19],[-.04,.0,0],[-.16,.03,.12]];
  for(const pt of leafSides)lp.push(...pt);
  for(let i=1;i<=leafSides.length;i++)li.push(0,i,i===leafSides.length?1:i+1);
  leafGeom.setAttribute('position',new T.Float32BufferAttribute(lp,3));leafGeom.setIndex(li);leafGeom.computeVertexNormals();
  const leavesFine=batch('Ivy and wet leaves',leafGeom,mat({color:0xffffff,side:T.DoubleSide,roughness:.77}),{cast:false,cell:11});
  // Articulated, differently curved blades per clump, tapering to rain-heavy tips.
  const grassGeom=new T.BufferGeometry(),gb=[],gi=[];
  for(let i=0;i<7;i++){
    const bx=pr(-.23,.23),bz=pr(-.23,.23),a=pr(0,Math.PI*2),L=pr(.40,1.08),curve=pr(.29,.62),w=pr(.019,.052),dx=Math.cos(a),dz=Math.sin(a);
    const b=gb.length/3;
    for(let j=0;j<4;j++){
      const u=j/3,y=L*(u-.20*u*u),qx=bx+dx*curve*u*u,qz=bz+dz*curve*u*u,m=w*(1-.98*u);
      gb.push(qx-dz*m,y,qz+dx*m,qx+dz*m,y+.013*(1-u),qz-dx*m);
      if(j){let k=b+j*2;gi.push(k-2,k-1,k,k,k-1,k+1);}
    }
  }
  grassGeom.setAttribute('position',new T.Float32BufferAttribute(gb,3));grassGeom.setIndex(gi);
  grassGeom.computeVertexNormals();
  const grass=batch('Arcing sedges',grassGeom,mat({color:0xffffff,side:T.DoubleSide,roughness:.74}),{cast:false,cell:11});
  const fernGeom=new T.BufferGeometry(),fp=[],fi=[];
  const fernLeaf=(u,a,L,W,h)=>{
    const dir=[Math.sin(a),Math.cos(a)],acr=[dir[1],-dir[0]],i=fp.length/3;
    for(const [p,q,r] of [[0,0,0],[.35,-1,.1],[.52,0,.3],[.41,1,.1],[1,.04,-.3]])
      fp.push(u[0]+p*L*dir[0]+q*W*acr[0],u[1]+p*h+r*W,u[2]+p*L*dir[1]+q*W*acr[1]);
    fi.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3);
  };
  for(let j=0;j<6;j++){
    const a=j*2.39996+pr(-.17,.17),L=pr(.40,.84),dy=pr(.31,.57);
    for(let k=0;k<8;k++){
      const t=(k+.3)/8,r=t*L,x=r*Math.sin(a),z=r*Math.cos(a),y=dy*Math.sin(t*2.17)+t*.09;
      for(const sign of [-1,1])fernLeaf([x,y,z],a+sign*1.03,pr(.10,.18)*(1-.66*t),.022*(1-.48*t),.032);
    }
  }
  fernGeom.setAttribute('position',new T.Float32BufferAttribute(fp,3));fernGeom.setIndex(fi);fernGeom.computeVertexNormals();
  const ferns=batch('Damp understory ferns',fernGeom,mat({color:0xffffff,side:T.DoubleSide,roughness:.67}),{cast:false,cell:11});
  const mossPal=[0x324133,0x53613a,0x273e34,0x48543a],stonePal=[0x6b7169,0x606d67,0x74726a,0x7f7869,0x4c5852];
  const woodPal=[0x41382d,0x513d33,0x392c29],crownPal=[0x193737,0x294039,0x435339,0x626447,0x394f43,0x4a6343];
  const pick=a=>a[Math.floor(rng()*a.length)];
  const terrainG=new T.PlaneGeometry(98,113,115,128);
  terrainG.rotateX(-Math.PI/2);terrainG.translate(0,0,23);
  const pos=terrainG.attributes.position,color=[];
  const soil=new T.Color(0x3e4231),wet=new T.Color(0x51534d),warm=new T.Color(0x6d6050);
  const route=z=>z>35?orchardFeederCenter(z):z>15?0:.48*Math.sin(z*.24);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),d=Math.abs(x-route(z)),r=Math.hypot(x,z-25);
    pos.setY(i,terrainHeight(x,z)-.015);
    let t=(1-smooth(1.30,2.35,d))*(z<35?1:1-smooth(54.3,ORCHARD_SEAM_Z+.01,z)*.18);
    c.copy(soil).lerp(wet,t).lerp(warm,(1-smooth(9.1,10.4,r))*.62);
    c.multiplyScalar(rnd(.71,1.18)+.10*Math.sin(x*1.42+z*.8));color.push(c.r,c.g,c.b);
  }
  terrainG.setDrawRange(0,115*100*6);
  terrainG.setAttribute('color',new T.Float32BufferAttribute(color,3));terrainG.computeVertexNormals();
  const groundTex=new T.DataTexture(data.slice(),texSize,texSize,T.RGBAFormat);
  groundTex.wrapS=groundTex.wrapT=T.RepeatWrapping;groundTex.repeat.set(26,29);
  groundTex.magFilter=T.LinearFilter;groundTex.minFilter=T.LinearMipmapLinearFilter;groundTex.generateMipmaps=true;groundTex.needsUpdate=true;
  const ground=new T.Mesh(terrainG,installGroundSurface(mat({vertexColors:true,map:groundTex,bumpMap:groundTex,bumpScale:.032,roughness:.97}),groundSurface,'orchard'));ground.receiveShadow=true;group.add(ground);
  group.add(createOrchardEdgeGround(T,terrainHeight,ground.material));
  // Dark shallow rain patches hug the height field exactly; no physics objects.
  const pp=[],pc=[];
  for(const [x,z,rx,rz,n] of [[-2.5,2,.61,1.37,11],[2.68,3.91,.77,1.56,13],[-2.15,7.9,.45,1.34,12],[2.32,10,.36,1.0,10],[-2.4,17.7,.86,1.08,12],[5.1,27.3,1.33,.46,11],[-4.8,30.9,1.59,.70,15]]){
    const ends=Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,f=rnd(.80,1.15);return [x+Math.cos(a)*rx*f,z+Math.sin(a)*rz*f];});
    if(z>18)continue; // The arena itself is one connected wet material, not decals.
    for(let i=0;i<n;i++)for(const [u,v,w] of [[x,z,1], [...ends[(i+1)%n],.68], [...ends[i],.68]]){
      pp.push(u,terrainHeight(u,v)+.002,v);
      c.setHex(w===1?0x545b58:0x424c46);pc.push(c.r,c.g,c.b);
    }
  }
  const puddle=new T.BufferGeometry();puddle.setAttribute('position',new T.Float32BufferAttribute(pp,3));puddle.setAttribute('color',new T.Float32BufferAttribute(pc,3));puddle.computeVertexNormals();
  const pools=new T.Mesh(puddle,mat({vertexColors:true,roughness:.36,metalness:.12,transparent:true,opacity:.61,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));pools.receiveShadow=true;group.add(pools);
  // Embedded paving with staggered gaps and missing setts, no raised objects on route.
  for(let row=0;row<28;row++){
    const z=-1+row*.62;
    for(let i=-2;i<=2;i++)if(rng()>.12){
      const x=route(z)+i*.68+(row%2?.27:0)+rnd(-.08,.08);
      const sx=rnd(.49,.72),sy=rnd(.08,.12),sz=rnd(.47,.59),yaw=rnd(-.18,.18),stone=pick(stonePal);
      // Preserve the original draws before replacing part of the sequence.
      if(!replantedSettRow(row))slab.add(x,terrainHeight(x,z)-.035,z,sx,sy,sz,yaw,stone);
    }
  }
  placeOrchardSettCourses(slab.add,terrainHeight,route);
  for(let row=-10;row<=10;row++)for(let col=-9;col<=9;col++){
    const z=25+row*.86,x=col*.98+(row%2?.46:0);
    if(Math.hypot(x,z-25)>9.95||rng()<.08)continue;
    const y=-.039+rnd(-.01,.018),zz=z+rnd(-.05,.05),sx=rnd(.86,.98),sy=rnd(.055,.09),sz=rnd(.76,.84),ay=rnd(-.05,.05),colr=pick(stonePal);
    arenaSlab.add(x,y,zz,sx,sy,sz,ay,colr);
    floorTiles.push({row,col,x,z:zz,sx,sz,c:Math.cos(ay),s:Math.sin(ay),top:y+sy*.55});
  }
  const water=createArenaWater(T,arenaMat,floorTiles);
  installGroundSurface(arenaMat,groundSurface,'arena');
  // Oculus inlaid in the playable floor (no collision).
  const ring=(r,t,col,y=.014)=>{
    const g=new T.RingGeometry(r-t,r,96);g.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(g,mat({color:col,roughness:.50,metalness:.44}));mesh.position.set(0,y,25);mesh.receiveShadow=true; group.add(mesh);
  };
  ring(6.8,.068,0x746249);ring(6.56,.035,0x968162);ring(2.57,.04,0x968162);ring(.83,.075,0x735f45);
  for(let i=0;i<24;i++){const a=i*Math.PI/12,rad=i%3===0?6.37:6.46;
    slab.add(Math.sin(a)*rad,.001,25+Math.cos(a)*rad,.061,.027,i%3===0?.4:.16,a,0xa18c67);
  }
  // The ribs are octagonal, with the south side open. The arena disk is clear.
  const poly=[];
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;poly.push([Math.sin(a)*11.5,25-Math.cos(a)*11.5]);}
  const ivy=(x,y,z,k=55)=>{
    // Keep the ivy on the faces and down the joints where it could grow;
    // use the old layout PRNG cadence so no wall or prop placement moves.
    const winding=pr(0,6.28),garden=z<16,stoneFace=garden?.46:.42;
    for(let i=0;i<k;i++){
      const a0=rng(),a1=rng(),a2=rng(),a3=rng(),a4=rng(),a5=rng(),a6=rng(),a7=rng();
      const braid=i%3, u=(i+.1*braid)/k,phase=braid*2.17+winding;
      const cy=y+.88-u*1.72+.105*Math.sin(u*13+phase);
      const xx=x+Math.sin(u*7+phase)*.19+(braid-1)*.15+(a1-.5)*.12;
      const zz=z-stoneFace+Math.cos(u*5+phase)*.09+(a2-.5)*.09;
      const sc=.13+a3*.15;
      leavesFine.add(xx,cy+(a0-.5)*.18,zz,sc,sc,sc,(i%2?-1:1)*(1.0+a4*.8),mossPal[(a5*mossPal.length)|0],.53+a6*.28,(a7-.5)*.7);
      if(i%9===0&&i+3<k)timber.segment([xx,cy+.11,zz+.027],[xx+.03,cy-.19,zz+.012],.013,.8,0x555941);
    }
  };
  const column=(x,z,h,w=1)=>{
    const y=terrainHeight(x,z);
    masonry.add(x,y+.17,z,w*1.38,.33,w*1.31,.02,0x555951);
    masonry.add(x,y+.44,z,w*1.23,.21,w*1.19,.02,0x7f7e6c);
    let k=.58;
    const courses=[];
    for(;k+.39<h;k+=.43)courses.push([x+rnd(-.046,.046),y+k+.20,z+rnd(-.038,.038),w*rnd(.81,.99),rnd(.38,.43),w*rnd(.81,1.0),rnd(-.08,.08),pick(stonePal),rnd(-.042,.045),rnd(-.035,.04)]);
    // Mix long structural stones with isolated short repairs. Unchanged bottoms,
    // tops and clearance; which joints survive varies around the perimeter.
    for(let i=0;i<courses.length;){
      const a=courses[i],b=courses[i+1],phase=hs(Math.round(x*27)+i*21,Math.round(z*13));
      if(b && phase>.34){
        const low=a[1]-a[4]*.5,high=b[1]+b[4]*.5;
        masonry.add((a[0]+b[0])*.5,(low+high)*.5,(a[2]+b[2])*.5,(a[3]+b[3])*.51,high-low,(a[5]+b[5])*.51,(a[6]+b[6])*.50,a[7],a[8]*.58,a[9]*.58);
        i+=2;
      }else{
        masonry.add(...a);i++;
      }
    }
    masonry.add(x,y+k+.09,z,w*1.23,.21,w*1.21,rnd(-.065,.065),0x818071);
    if(rng()>.25) ivy(x,y+Math.min(1.65,h*.55),z);
  };
  for(let i=0;i<8;i++){let [x,z]=poly[i];column(x,z,[4.1,3.0,4.7,4.9,4.6,4.1,2.8,3.7][i],.88);}
  for(let i=0;i<8;i++){
    if(i===7)continue;
    const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%8],d=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bx-ax,bz-az);
    for(let j=1;j<9;j++){
      const f=j/9,x=ax+(bx-ax)*f,z=az+(bz-az)*f, y=terrainHeight(x,z);
      if(i===3&&Math.abs(x)<2.8)continue;
      const height=(i===3?2:j%4===0?2:1)+(rng()>.72?1:0);
      for(let k=0;k<height;k++){
        const stagger=k && (j>1&&j<8) && !(i===3&&Math.abs(x)<3.4) ? Math.min(.16,d*.016)*((i+j)%2?1:-1):0;
        masonry.add(x+rnd(-.064,.064)+stagger*Math.sin(ang),y+.23+k*.40,z+stagger*Math.cos(ang),rnd(.55,.78),rnd(.35,.40),d/9*rnd(.87,1.02),ang+rnd(-.1,.1),pick(stonePal));
      }
      if(j%3===0){rubble.add(x+rnd(-.45,.45),y+.21,z+rnd(-.42,.42),rnd(.34,.64),.23,.31,rnd(0,7),pick(stonePal));if(rng()>.52)ivy(x,y+.46,z,18);}
    }
  }
  for(const side of [-1,1]){
    const x=side*2.88,z=35.58;column(x,z,3.52,.72);
    const y=terrainHeight(x,z);
    masonry.add(x+side*.1,y+3.59,z,.86,.13,.82,.03,0x898477);
  }
  // A distinctive pointed entrance arch, broken timber braces and orphaned glazing.
  const portalZ=13.0;column(-3.48,portalZ,3.73,1.06);column(3.48,portalZ,3.73,1.06);
  const archPoint=(sx,t)=>[sx*(3.48*(1-t)+.10*Math.sin(t*Math.PI)),3.45+3.00*Math.sin(t*Math.PI*.5),portalZ];
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const t=(i+.47)/13,[x,y,z]=archPoint(side,t),[x1,y1]=archPoint(side,t-.015),[x2,y2]=archPoint(side,t+.015);
    const theta=Math.atan2(y2-y1,x2-x1);
    masonry.add(x,y,z+rnd(-.045,.045),rnd(.33,.47),rnd(.51,.59),rnd(.68,.84),rnd(-.03,.03),pick(stonePal),0,theta);
  }
  masonry.add(0,6.47,portalZ,.56,.69,.86,0,0x87816d,0,.09);
  for(let side of [-1,1]){
    const x=side*3.63,z=portalZ;
    for(let i=0;i<7;i++)masonry.add(x+side*(i+1)*.66,terrainHeight(x,z)+.25,z+.05*i,.66,.48,.67,.04,pick(stonePal));
    timber.segment([x+side*.7,.15,z+.2],[x+side*1.45,2.0,z-.15],.068,.72,0x53402b);
    ivy(x,2.9,z-.37,80);
  }
  // Far conservatory ribs: exposed, partially fallen structure silhouetted against sky.
  for(let b=0;b<4;b++){
    const z=33.5+b*.69,width=6.7-b*.22,ha=2.15+b*.14;
    for(const side of [-1,1]){
      let prev=[side*width,terrainHeight(side*width,z)+.32,z];
      for(let j=1;j<=18;j++){
        const t=j/18,next=[side*width*Math.cos(t*Math.PI*.5),ha+4.1*Math.sin(t*Math.PI*.5),z];
        if(b===0||j<12-(b%2)*3)iron.segment(prev,next,b===0?.055:.035,1,0x657068);
        prev=next;
      }
    }
  }
  for(let j=0;j<8;j++)for(const sign of [-1,1]){
    const a=(j+1)*.14,x=sign*6.7*Math.cos(a),y=2.15+4.1*Math.sin(a);
    iron.segment([x,y,33.5],[x*.88,y+.3,36.2],.037,1,0x545f52);
    if((j+sign+3)%3===0)glass.add(x,y,34.18,.44,.62,.045,0,0x355c5b,-1.02,sign*a*.59);
  }
  // Tilted brass armillary mounted high, above play space, with broken radial ribs.
  const relic=new T.Group();relic.position.set(0,5.0,34.5);relic.rotation.set(.21,-.20,.32);
  const bronze=mat({color:0x846a40,roughness:.51,metalness:.71});
  for(const [r,t,rx,ry] of [[1.10,.05,0,0],[.82,.033,.7,0],[.92,.042,.05,1.1]]) {
     const hoop=new T.Mesh(new T.TorusGeometry(r,t,6,40),bronze);hoop.rotation.set(rx,ry,0);relic.add(hoop);
  }
  const heart=new T.Mesh(new T.IcosahedronGeometry(.15,1),mat({color:0xdda553,emissive:0xf0a13f,emissiveIntensity:1.4,roughness:.3}));relic.add(heart);group.add(relic);
  // Dark canopies flank the sight line without filling the playable route.
  const pickPlant=a=>a[(plant()*a.length)|0];
  const sprigShade=(col)=>col===0x626447?0x697554:col===0x193737?0x526452:0x4d644c;
  const tree=(x,z,sc,dead=false)=>{
    const y=terrainHeight(x,z),lean=rnd(-.35,.35),sz=rnd(-.4,.4);
    const J=[x+lean*sc,y+2.1*sc,z+sz*sc],K=[x+lean*1.8*sc,y+3.65*sc,z+sz*1.3*sc],W=pick(woodPal);
    timber.segment([x,y-.12,z],J,.31*sc,.73,W);timber.segment(J,K,.22*sc,.8,W);
    for(let ri=0;ri<3;ri++){const a=ri*2.1+rnd(-.35,.35),ex=x+Math.cos(a)*sc*rnd(.62,.94),ez=z+Math.sin(a)*sc*rnd(.62,.94);
      timber.segment([ex,terrainHeight(ex,ez)+.03,ez],[x,y+.42*sc,z],.118*sc,1,W);
    }
    for(let i=0;i<5;i++){
      const a=i*2.39+rnd(-.43,.40),d=rnd(1.13,2.02)*sc,bb=[x+Math.cos(a)*d,y+rnd(2.95,4.10)*sc,z+Math.sin(a)*d];
      timber.segment(i<3?J:K,bb,.102*sc,.8,W);
      const cc=[bb[0]+Math.cos(a)*.78*sc,bb[1]+rnd(.38,.86)*sc,bb[2]+Math.sin(a)*.77*sc];
      timber.segment(bb,cc,.063*sc,1,W);
      if(dead)continue;
      const px=rnd(.98,1.6)*sc,py=rnd(.44,.76)*sc,pz=rnd(.9,1.42)*sc,col=pick(crownPal),rx=rnd(-.25,.25),rz=rnd(-.2,.2);
      const detailed=z<42&&Math.abs(x)<18, f=detailed?crownLeaves:crownFar;
      const tipShade=pickPlant([0x556848,0x60714a,0x465c45,0x4a6651,0x586747]);
      const mid=cc.map((v,k)=>(v+bb[k])*.5);
      f.add(mid[0],mid[1]+.09*sc,mid[2],px*1.06,py*1.40,pz*1.00,a,tipShade,rx,rz);
      const xx=bb[0]+rnd(-.42,.42)*sc,yy=bb[1]+.39*sc,zz=bb[2]+rnd(-.35,.35)*sc;
      const ww=rnd(.8,1.42)*sc,hh=rnd(.44,.71)*sc,dd=rnd(.67,1.34)*sc;pick(crownPal);
      f.add(xx,yy,zz,ww*.96,hh*1.13,dd*.97,a+.9,sprigShade(col),rx*.5,rz*.7);
      if(z<34&&Math.abs(x)<13)for(let k=0;k<3;k++){
        const aa=a+rnd(-.48,.48),dist=rnd(.73,1.34)*sc,ly=cc[1]+rnd(-.36,.30)*sc;
        const mx=cc[0]+Math.cos(aa)*dist,mz=cc[2]+Math.sin(aa)*dist;
        const ww=rnd(.28,.56)*sc,hh=rnd(.16,.27)*sc,dd=rnd(.26,.55)*sc;pick(crownPal);
        if(k===0){
          const hinge=cc.map((v,n)=>v*.79+[mx,ly,mz][n]*.21);
          timber.segment(bb,hinge,.050*sc,1,W);
          timber.segment(hinge,[mx,ly,mz],.027*sc,1,W);
          f.add(mx-.12*sc*Math.cos(aa),ly,mz-.12*sc*Math.sin(aa),ww*2.16,hh*1.9,dd*2.12,aa,tipShade,.28,-.25);
        }
      }
    }
    if(!dead){pick(crownPal);(z<42&&Math.abs(x)<18?crownLeaves:crownFar).add(K[0],K[1]+.4*sc,K[2],1.25*sc,.81*sc,1.05*sc,.18,pickPlant([0x465e47,0x596c57,0x4f6548]));}
  };
  for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<12;i++){
    const z=-4.8+i*4.7+rnd(-1.12,1.12),x=side*(5.8+row*5.2+rnd(-1.25,1.25));
    if(Math.hypot(x,z-25)<12.8)continue;
    tree(x,z,rnd(.72,1.22),rng()>.88);
  }
  for(let i=0;i<19;i++){const x=rnd(-35,35),z=rnd(42,68);const xx=Math.abs(x)<5.5?(x<0?-1:1)*(5.5+Math.abs(x)):x;tree(xx,z,rnd(.8,1.22),rng()>.86);}
  for(let i=0;i<1270;i++){
    let x=rnd(-27,27),z=rnd(-8,51);
    if(Math.abs(x-route(z))<2.15||Math.hypot(x,z-25)<10.3)continue;
    const y=terrainHeight(x,z),a=rnd(0,6.28),sc=rnd(.2,.55);
    grass.add(x,y-.01,z,sc*rnd(.87,1.4),sc,sc,a,pick(mossPal),rnd(-.21,.21),rnd(-.18,.18));
    if(i%27===0)rubble.add(x,y+.07,z,rnd(.12,.43),rnd(.09,.26),rnd(.09,.35),a,pick(stonePal));
  }
  // Ground layers are concentrated along the visible verge and at ruined feet.
  // Keep fern and sedge roots outside the route and playable disk.
  for(const sign of [-1,1])for(let j=0;j<38;j++){
    const z=-2+j*.54+pr(-.45,.45), x=sign*pr(2.40,5.25)+route(z),r=Math.hypot(x,z-25);
    if(r<10.7 || z<15&&z>11 && Math.abs(x)<2.6)continue;
    const y=terrainHeight(x,z),sc=pr(.34,.89);
    ferns.add(x,y-.019,z,sc,sc*.88,sc,pr(0,6.28),pickPlant([0x435e47,0x5d6e46,0x556d51,0x3d5745]));
    grass.add(x+sign*.26,y-.02,z+.15,sc,sc*.86,sc,pr(0,6.28),pickPlant(mossPal));
  }
  // Amber porch lamps: lit mesh, metal cage and only a pair of local lights.
  const lampMat=mat({color:0xf5b75d,emissive:0xda8932,emissiveIntensity:1.28,roughness:.46});
  for(const side of [-1,1]){
    const x=side*3.05,z=portalZ-.51,y=1.8;
    const flame=new T.Mesh(new T.CylinderGeometry(.092,.12,.30,6),lampMat);flame.position.set(x,y,z);group.add(flame);
    masonry.add(x,y-.2,z,.29,.097,.25,0,0x4d5045);
    for(let j=0;j<4;j++){const a=j*Math.PI*.5+.75,u=x+.13*Math.cos(a),v=z+.13*Math.sin(a);iron.segment([u,y-.17,v],[u,y+.21,v],.016,1,0x6d5e4e);}
    const light=new T.PointLight(0xffae69,15,4.35,2);light.position.set(x,y,z-.19);group.add(light);
  }
  installOrchardLighting(T,group,terrainHeight);
  const sparkGeo=new T.BufferGeometry(),sparks=[],positions=[];
  for(let i=0;i<36;i++){const x=rnd(-11,11),y=rnd(.3,3.7),z=rnd(7,36);sparks.push([x,y,z,rnd(0,7)]);positions.push(x,y,z);}
  sparkGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const specks=new T.Points(sparkGeo,new T.PointsMaterial({color:0xe1c895,size:.037,transparent:true,opacity:.51,depthWrite:false}));specks.name='Evening dust';group.add(specks);
  for(const b of [masonry,slab,arenaSlab,rubble,timber,iron,glass,crownLeaves,crownFar,leavesFine,grass,ferns])b.finish();
  const district=createNorthDistrict({THREE:T,scene,height:terrainHeight,grain:groundTex,groundSurface});
  return {group,water,district,update(dt,t,player){
    district.update(player,t);
    const p=sparkGeo.attributes.position;
    for(let i=0;i<sparks.length;i++){const [x,y,z,a]=sparks[i];p.setXYZ(i,x+.14*Math.sin(t*.63+a),y+.11*Math.sin(t*.81+a*2),z+.12*Math.cos(t*.49+a));}
    p.needsUpdate=true;
  }};
}

