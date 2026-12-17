// One local sound source at the existing plank crossing, not a new wind bed.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>x*x*(3-2*x);
export function creekAcoustics(x,z,yaw,exploring){
  const dx=17-x,dz=152.8-z,d=Math.hypot(dx,dz);
  if(!exploring||d>=25)return {level:0,pan:0,cutoff:600};
  const close=1-ease(clamp((d-3)/22,0,1));
  // Camera right is negative world X at yaw zero, like the D key.
  const lateral=-dx*Math.cos(yaw)+dz*Math.sin(yaw);
  return {level:.17*close,pan:.80*clamp(lateral/Math.max(5,d*.70),-1,1),cutoff:620+2110*close};
}

export function createCreekSound(ctx,dest){
  const duration=6,n=ctx.sampleRate*duration;
  const loop=ctx.createBuffer(1,n,ctx.sampleRate),data=loop.getChannelData(0);
  let seed=0x63726565,last=0,dark=0;
  // Repeatable filtered noise and two incommensurate-looking periodic ripples.
  // The circular preroll makes the loop seam continuous under its filters.
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296*2-1;
  for(let i=0;i<n;i++){
    const p=i/n*Math.PI*2;
    const rush=.70+.12*Math.sin(p*7+.4*Math.sin(p*3))+.10*Math.sin(p*19+.9*Math.cos(p*11));
    data[i]=random()*rush;
  }
  for(let i=-2048;i<n;i++){
    const j=(i+n)%n,raw=data[j];
    last=.74*last+.26*raw;dark=.985*dark+.015*last;
    if(i>=0)data[j]=(last-dark)*1.32+raw*.12;
  }
  const source=ctx.createBufferSource(),low=ctx.createBiquadFilter(),
    high=ctx.createBiquadFilter(),volume=ctx.createGain();
  source.buffer=loop;source.loop=true;
  high.type='highpass';high.frequency.value=155;high.Q.value=.5;
  low.type='lowpass';low.frequency.value=600;low.Q.value=.55;
  volume.gain.value=0;
  const spread=ctx.createStereoPanner?.();
  source.connect(high);high.connect(low);low.connect(volume);
  if(spread){volume.connect(spread);spread.connect(dest);}else volume.connect(dest);
  source.start();
  let lastLevel=-1,lastCutoff=-1,lastPan=2;
  function update({level,pan,cutoff},immediate=false){
    const t=ctx.currentTime;
    if(immediate){
      volume.gain.cancelScheduledValues(t);volume.gain.setValueAtTime(level,t);
      lastLevel=level;
    }else if(Math.abs(level-lastLevel)>.0002||level===0&&lastLevel!==0){
      volume.gain.setTargetAtTime(level,t,level>lastLevel?.12:.19);lastLevel=level;
    }
    if(Math.abs(cutoff-lastCutoff)>5){low.frequency.setTargetAtTime(cutoff,t,.14);lastCutoff=cutoff;}
    if(spread&&Math.abs(pan-lastPan)>.007){spread.pan.setTargetAtTime(pan,t,.12);lastPan=pan;}
  }
  return {update};
}
