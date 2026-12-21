import {creekAcoustics,createCreekSound} from './creek-audio.js';
const V=(x,a,b)=>Math.max(a,Math.min(b,x));
export function makeSound(){
  let ac,bus,noise,air,creek,saddle,begun=false;
  function ready(){
    if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      ac=new C();bus=ac.createGain();bus.gain.value=.32;bus.connect(ac.destination);
      const count=ac.sampleRate*2;noise=ac.createBuffer(1,count,ac.sampleRate);
      const w=noise.getChannelData(0);let a=0;for(let i=0;i<count;i++){a=.54*a+(.5-Math.random())*.61;w[i]=a;}
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    if(!begun){begun=true;air=ac.createBufferSource();air.buffer=noise;air.loop=true;
      const filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=680;filter.Q.value=.85;
      const gain=ac.createGain();gain.gain.value=.105;air.connect(filter);filter.connect(gain);gain.connect(bus);air.start();
      tone(49,48,.045,2.4,'sine');
    }
  }
  function tone(hz,to,volume,sec,type='triangle',delay=0){
    if(!ac)return;const when=ac.currentTime+delay;
    const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(hz,when);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),when+sec);
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(V(volume,.0001,1),when+Math.min(.05,sec*.24));g.gain.exponentialRampToValueAtTime(.0001,when+sec);
    o.connect(g);g.connect(bus);o.start(when);o.stop(when+sec+.015);
  }
  function hiss(a,b,volume,sec,delay=0){
    if(!ac)return;const when=ac.currentTime+delay,source=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    source.buffer=noise;f.type='bandpass';f.Q.value=.66;f.frequency.setValueAtTime(a,when);f.frequency.exponentialRampToValueAtTime(b,when+sec);
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(volume,when+Math.min(.03,sec*.2));g.gain.exponentialRampToValueAtTime(.0001,when+sec);
    source.connect(f);f.connect(g);g.connect(bus);source.start(when,Math.random());source.stop(when+sec);
  }
  function event(id){
    if(id==='swing')hiss(580,2500,.44,.19);
    else if(id==='hero-hit'){tone(168,83,.55,.20);hiss(1300,450,.65,.16);tone(610,377,.14,.24);}
    else if(id==='parry'){tone(542,520,.33,.28,'sine');tone(1360,1100,.28,.36,'sine');hiss(2400,4160,.39,.075);}
    else if(id==='block'){tone(205,100,.35,.19);hiss(1100,420,.38,.18);}
    else if(id==='roll'){hiss(440,168,.64,.38);tone(135,57,.23,.28);}
    else if(id==='windup'){tone(64,87,.50,.51,'triangle');hiss(225,670,.26,.65);}
    else if(id==='boss-swing'){hiss(138,1420,.60,.28);tone(98,32,.50,.26);}
    else if(id==='hurt'||id==='defeat'){tone(100,37,.54,.45,'triangle');hiss(600,220,.47,.33);}
    else if(id==='victory'){tone(110,55,.48,.9,'sine');hiss(840,102,.44,.66);[146.83,220,293.66].forEach((h,i)=>tone(h,h,.12,1.35,'sine',.38+i*.17));}
    else if(id==='ending'){[196,293.66,392,493.88].forEach((h,i)=>tone(h,h,.17,1.7,'sine',i*.22));}
    else if(id==='ember-rest'){tone(196,196,.14,.32,'sine');tone(294,294,.09,.44,'sine',.11);}
    else if(id==='crypt-enter'||id==='crypt-exit'){hiss(201,370,.31,.68);tone(51,37,.25,.78,'sine');}
    else if(id==='crypt-awake'){hiss(350,730,.22,.62);tone(77,61,.31,.68);}
    else if(id==='crypt-windup'){tone(82,112,.24,.43,'triangle');hiss(270,580,.17,.55);}
    else if(id==='crypt-clear'){tone(114,59,.38,.79);hiss(1300,270,.46,.56);tone(196,197,.14,1.04,'sine',.27);}
    else if(id==='crypt-loot'){[294,440,587].forEach((h,i)=>tone(h,h,.125,.63,'sine',i*.09));}
    else if(id==='cache-open'){tone(139,101,.19,.24);hiss(370,184,.32,.58);tone(290,240,.12,.14,'sine',.42);}
    else if(id==='cache-bracer'){tone(510,495,.12,.26,'sine');tone(763,742,.10,.39,'sine',.085);}
    else if(id==='fork-breach'){hiss(1050,340,.63,.27);tone(123,62,.34,.22);hiss(2280,640,.24,.24,.07);}
    else if(id==='tarn-signal'){
      tone(238,237,.25,1.55,'sine');tone(497,494,.14,1.27,'sine');
      tone(743,733,.08,.82,'sine');tone(1034,1025,.045,.34,'sine');hiss(1680,920,.17,.13);
    }
    else if(id==='sentinel-wake'){hiss(185,630,.33,.58);tone(76,95,.19,.48);}
    else if(id==='sentinel-relic'){tone(392,392,.15,.28,'sine');tone(587.33,587.33,.10,.49,'sine',.09);}
    else if(id==='wet-step'){
      // A brief splash followed by the lower weight of the boot.
      hiss(2050,650,.22,.135);hiss(620,250,.14,.105,.018);
    }
    else if(id==='step')hiss(390+Math.random()*150,130,.22,.11);
  }
  function environment(x,z,yaw,exploring,pressure=0){
    if(!ac)return;
    const target=creekAcoustics(x,z,yaw,exploring);
    if(!creek&&target.level>0)creek=createCreekSound(ac,bus);
    creek?.update(target,!exploring);
    const next=exploring?V(pressure,0,1):0;
    if(!saddle&&next>.01){
      const source=ac.createBufferSource();source.buffer=noise;source.loop=true;
      const low=ac.createBiquadFilter();low.type='bandpass';low.frequency.value=410;low.Q.value=.46;
      const gain=ac.createGain();gain.gain.value=0;
      const pan=ac.createStereoPanner?.();
      source.connect(low);low.connect(gain);
      if(pan){gain.connect(pan);pan.connect(bus);}else gain.connect(bus);
      source.start();saddle={gain,pan,level:0,bearing:0};
    }
    if(saddle){
      const level=.26*next,bearing=.63*Math.cos(yaw);
      if(Math.abs(level-saddle.level)>.009||!level&&saddle.level){
        saddle.gain.gain.setTargetAtTime(level,ac.currentTime,.16);saddle.level=level;
      }
      if(saddle.pan&&Math.abs(bearing-saddle.bearing)>.035){
        saddle.pan.pan.setTargetAtTime(bearing,ac.currentTime,.18);saddle.bearing=bearing;
      }
    }
  }
  return {ready,event,environment};
}
