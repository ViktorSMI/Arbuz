// A pair of fractured survey stones mark the short north road-cut. All
// substantial slate lives on the shoulders, beyond the travel strip.
export const NORTH_CAIRN=Object.freeze({x:10.85,z:253.0});
export function createCairnCut(T,group,{height,grain}){
  const slate=new T.MeshStandardMaterial({map:grain,roughness:.92,vertexColors:true});
  const g=(()=>{
    const p=[],uv=[],index=[],colors=[];
    const rim=[[-.70,-.38],[-.35,-.64],[.40,-.57],[.64,-.30],[.53,.30],[.21,.57],[-.46,.48],[-.65,.11]],n=rim.length;
    const rings=[[0,1,0,0],[.24,.96,.035,-.05],[.69,.89,-.10,.07],[1,.61,-.18,.05]];
    const color=new T.Color();
    for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
      const [level,w,ox,oz]=rings[j],[a,b]=rim[i],l=j===0?level:level+.08*Math.sin(i*4.7+j*1.72);
      p.push(a*w+ox,l,b*w+oz);uv.push(i*.22,j*.61);
      color.setHex(j<2?0x838d85:0xa2a89b).multiplyScalar(.84+.19*Math.sin(i*2.3+j*.9)**2);
      colors.push(color.r,color.g,color.b);
      if(j<rings.length-1){const next=(i+1)%n,a=j*n+i,b=j*n+next;index.push(a,a+n,b,b,a+n,b+n);}
    }
    for(let i=1;i<n-1;i++)index.push((rings.length-1)*n,(rings.length-1)*n+i+1,(rings.length-1)*n+i);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index);geo.computeVertexNormals();
    return geo;
  })();
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),matrix=new T.Matrix4();
  function batch(name,list){
    const m=new T.InstancedMesh(g,slate,list.length);m.name=name;m.receiveShadow=true;
    list.forEach(([x,z,w,h,d,c,turn=0,lean=0],i)=>{
      p.set(x,height(x,z)-.23,z);
      q.setFromEuler(new T.Euler(.030*Math.sin(i*5.73),turn,lean));
      matrix.compose(p,q,s.set(w,h,d));m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c));
    });
    group.add(m);
  }
  const C=NORTH_CAIRN;
  batch('North cut: fractured survey cairn',[
    [C.x,C.z,2.88,1.02,2.34,0x6c7773,.18,-.08],
    [C.x+.35,C.z+.15,1.39,4.75,1.1,0xa9b6af,.35,-.19],
    [C.x-.90,C.z+.53,1.21,2.04,1.13,0x79867c,-.36,.23],
    [C.x+.99,C.z-.80,1.11,1.10,1.35,0x65716a,.76,-.34],
    [C.x-.15,C.z+1.55,1.39,.79,1.24,0x7f9281,.43,-.17],
    [-.62,250.15,1.88,2.92,1.61,0x778682,-.18,-.29],
    [-1.74,250.8,1.35,.95,1.52,0x697775,.22,-.12]
  ]);
  batch('North cut: broken bedrock',[[-9.8,232,4.2,2.8,3.2,0x727e78,.2,.07],
    [11.3,238.8,3.4,2.3,3.8,0x6d7972,.6,-.22],[-4.6,241,3.7,3.2,2.8,0x596766,-.5,.26],
    [-4.4,247,4.2,4.6,3.5,0x687470,.04,-.21],[-5.2,251.7,4.0,3.7,3.3,0x5e6d67,.35,-.27],
    [-4.1,254.9,3.2,3.5,3.2,0x697871,.84,.06],[14.3,247.8,4.4,3.5,3.5,0x758277,.29,-.22],
    [14.9,255.6,3.1,3.2,4.5,0x62746e,.46,-.13],[13.9,260.7,4.0,2.8,3.7,0x6c7b76,-.5,-.27],
    [-3.3,258.15,3.6,3.48,3.9,0x67746e,1.1,-.20]]);
}
