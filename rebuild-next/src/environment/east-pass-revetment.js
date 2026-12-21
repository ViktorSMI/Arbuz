// Continuous broken bedding in the eastern road cut. Skirts and rear
// edge are buried; shallow ledges, rather than detached boulders, catch light.
export function createEastPassRevetment(T,parent,{height,shade,material}){
  const zSections=[90.9,91.8,92.55,93.3,94.11,94.8,95.49,96.25,96.87,97.35,98.22,98.94,99.65,100.31,101.10,101.92,102.65,103.4,104.18];
  const cross=[
    [-.39,-.48],[-.19,.063],[.01,.225],[.18,.37],[.42,.35],
    [.52,.58],[.73,.57],[.90,.48],[1.21,.31],[1.64,.14],[1.91,-.40]
  ];
  const center=z=>z<99.2?25+(z-90)*6.4/9.2:31.4+(z-99.2)*10.6/15.8;
  const taper=(z)=>Math.max(0,Math.min(1,(z-zSections[0])/1.8,(zSections.at(-1)-z)/2.15));
  const grid=zSections.map((z,i)=>{
    const base=center(z)+3.96+.21*Math.sin((z-91)*.84)+.11*Math.cos(z*1.8);
    const gap=Math.max(0,Math.sin((i-.33)*2.1))*.19,crest=.92+.14*Math.cos(i*.86)+.10*Math.sin(i*1.96);
    return cross.map(([offset,lift],j)=>{
      const x=base+offset+.084*Math.sin(i*.94+j*.72);
      const Z=z+.084*Math.sin(i*.57+j*.63);
      const h=height(x,Z);
      const rise=lift>0?Math.max(-.08,(lift*crest-gap*(j>2&&j<8?1:.45))*taper(z))-.27*(1-taper(z)):lift;
      return [x,h+rise,Z];
    });
  });
  const p=[],uv=[],colors=[],indices=[],c=new T.Color();
  const tones=[.90,.96,1.02,.95,1.03,1.10,.94,1.04,1.03,.94,.92];
  for(let i=0;i<grid.length;i++)for(let j=0;j<cross.length;j++){
    const [x,y,z]=grid[i][j],tone=tones[j]*(.97+.067*Math.cos(i*.83+j*.29));
    shade(x,z,height(x,z),c);c.multiplyScalar(tone);
    p.push(x,y,z);colors.push(c.r,c.g,c.b);uv.push(x*.22,z*.22);
  }
  for(let i=0;i<grid.length-1;i++)for(let j=0;j<cross.length-1;j++){
    const a=i*cross.length+j,b=a+cross.length,c=a+1,d=b+1;
    if((i+j)&1)indices.push(a,b,c,c,b,d);
    else indices.push(a,b,d,a,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.receiveShadow=true;mesh.name='East pass: stepped road cut';parent.add(mesh);return mesh;
}
