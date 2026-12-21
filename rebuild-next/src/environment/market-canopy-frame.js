// The old market's north edge has open-grown, wind-pruned firs. The district
// retains each original rooted stem and seed position behind the square.
export function fitsMarketCanopyFrame(x,z,d){
  return x>=-44.1&&x<=-21.9&&z>=123.35&&z<=131.7&&d>=4.8&&d<=11;
}
const variants=[
 {lean:.089,heading:.7,levels:[.418,.517,.638,.726,.814,.901,.963],n:[3,3,5,5,4,3,2],weight:1.08,seed:0xe775a8f1},
 {lean:-.053,heading:2.48,levels:[.456,.571,.676,.765,.839,.917,.961],n:[2,4,5,4,4,3,2],weight:.98,seed:0x364fc821},
 {lean:.064,heading:4.37,levels:[.384,.494,.595,.703,.797,.874,.946],n:[3,3,4,5,4,3,3],weight:1.22,seed:0xf35ccaf3}
];
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
function makeCrown(T,s,kind){
  const ray=rng(s.seed),p=[],uv=[],rgb=[],I=[];
  function localStem(h){
    return [s.lean*h**1.75,.031*Math.sin(h*4.0+kind)*h];
  }
  function frond(x,y,z,a,L,W,lift,tip,twist,tone){
    const A=p.length/3,u=Math.cos(a),v=Math.sin(a);
    function point(t,side,dy){
      const f=side*W+(Math.sin(Math.PI*t)*W*.36);
      p.push(x+L*u*t-v*f,y+dy+twist*side,z+L*v*t+u*f);uv.push(t,(side+1)*.50);
      const l=tone*(.86+.15*t+.047*(1-Math.abs(side)));
      rgb.push(l*(.90+kind*.018),l*(.96+.017*t),l*(.96-.047*t));
    }
    point(.012,0,0);point(.24,-1,lift*.21+tip*.19);point(.34,1,lift*.47+tip*.21);
    point(.51,0,lift*.83+tip*.22);point(.70,-.83,lift*.29+tip*.46);
    point(.782,.77,lift*.21+tip*.55);point(.991,0,tip);
    I.push(A,A+1,A+3,A,A+3,A+2,A+1,A+4,A+3,A+3,A+5,A+2,A+3,A+4,A+6,A+3,A+6,A+5);
  }
  for(let band=0;band<s.levels.length;band++){
    const y0=s.levels[band],n=s.n[band],start=s.heading+band*2.173+ray()*.37;
    for(let j=0;j<n;j++){
      const h=y0+(ray()-.5)*.095,a=start+(j+.46*(ray()-.5))*6.2831853/n;
      const openWind=.68+.43*(.50+.50*Math.cos(a-s.heading))+.33*(.50+.50*Math.sin(a-s.heading+.9));
      const taper=(1-h)**.70;
      const L=(.027+.335*taper)*s.weight*openWind*(.74+.39*ray()),W=L*(.37+.22*ray());
      const lift=(.013+taper*.070)*(.68+.65*ray());
      const tip=-(.044+.156*taper)*(.57+.66*ray())*(band===0?1.10:.94);
      const [x,z]=localStem(h),tone=.70+.20*ray()+.11*band/6;
      frond(x,h,z,a,L,W,lift,tip,.063*(ray()-.5),tone);
      // Overhanging secondary sprays fork off the larger upturned branches.
      // Some whorls stay mostly open rather than filling all azimuths.
      if(band<5&&(j%3!==0||kind===2&&j%2===0)){
        const t=.34+.21*ray(),d=(j%2?-1:1)*(.54+.35*ray());
        const f=L*(.55+.28*ray());
        frond(x+Math.cos(a)*L*t,h+lift*.43+tip*.27,z+Math.sin(a)*L*t,a+d,f,W*.78,lift*.64,tip*.56-.060,
          .035*(ray()-.5),tone*.94);
      }
    }
  }
  for(let i=0;i<3;i++){
    const h=.924+.019*i,[x,z]=localStem(h),a=i*2.23+s.heading;
    frond(x,h,z,a,.049-.006*i,.019,.048,.12+.007*(i&1),.005,.94);
  }
  const g=new T.BufferGeometry();g.name='Market perimeter: open-grown fir architecture '+kind;
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function createMarketCanopyFrame(T,group,needles){
  const lists=variants.map(()=>[]),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),M=new T.Matrix4(),up=new T.Vector3(0,1,0),color=new T.Color();
  const tones=[0x59705b,0x465d50,0x516c56,0x5b705d,0x4b6558,0x60715b];
  function add(x,y,z,H,turn,index){
    const r=rng(0x4671aa25^Math.imul(Math.round(index*1237),0x2b817b9d));
    const i=Math.floor(3*r()),a=turn*.68+(i===1?.63:-.58)+(r()-.5)*.42;
    M.compose(p.set(x,y,z),q.setFromAxisAngle(up,a),s.set(H*(.87+.13*r()),H*(.92+.10*r()),H*(.86+.18*r())));
    color.setHex(tones[Math.floor(r()*tones.length)]);
    lists[i].push([M.clone(),color.clone()]);
  }
  function finish(){
    for(const [i,list] of lists.entries()){
      if(!list.length)continue;
      const m=new T.InstancedMesh(makeCrown(T,variants[i],i),needles,list.length);
      m.name='Pine branches';m.receiveShadow=true;
      list.forEach(([p,c],j)=>{m.setMatrixAt(j,p);m.setColorAt(j,c);});m.computeBoundingSphere();group.add(m);
    }
  }
  return {add,finish};
}
