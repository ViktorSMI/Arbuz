import test from 'node:test';
import assert from 'node:assert/strict';
import {creekAcoustics,createCreekSound} from './src/creek-audio.js';
test('creek fades by distance and swaps ears on turning without changing loudness',()=>{
  const near=creekAcoustics(17,152.8,0,true);
  assert.equal(near.pan,0);assert.equal(near.level,.17);
  for(const p of [[17,127.7,0,true],[17,177.8,0,true],[17,152.8,0,false],[-33,121,1,true]])assert.equal(creekAcoustics(...p).level,0);
  const edge=creekAcoustics(17,173,0,true),mid=creekAcoustics(17,161,0,true);
  assert.ok(0<edge.level&&edge.level<mid.level&&mid.level<near.level);
  assert.ok(edge.cutoff<mid.cutoff&&mid.cutoff<near.cutoff);
  const a=creekAcoustics(22,152.8,0,true),b=creekAcoustics(22,152.8,Math.PI,true);
  assert.equal(a.level,b.level);assert.ok(a.pan>.5);assert.ok(b.pan<-.5);
});
function mock(stereo){
  const nodes=[];
  const param=()=>({value:0,calls:[],setTargetAtTime(...a){this.calls.push(['target',...a]);},cancelScheduledValues(...a){this.calls.push(['cancel',...a]);},setValueAtTime(...a){this.calls.push(['set',...a]);}});
  const node=kind=>{const n={kind,outs:[],connect(x){this.outs.push(x.kind);}};nodes.push(n);return n;};
  const ctx={sampleRate:8000,currentTime:1.2,
    createBuffer(_channels,size){const data=new Float32Array(size);this.data=data;return {getChannelData:()=>data};},
    createBufferSource(){return Object.assign(node('source'),{start(){this.starts=(this.starts||0)+1;}});},
    createBiquadFilter(){return Object.assign(node('filter'),{frequency:param(),Q:param()});},
    createGain(){return Object.assign(node('volume'),{gain:param()});}};
  if(stereo)ctx.createStereoPanner=()=>Object.assign(node('stereo'),{pan:param()});
  return {nodes,ctx};
}
test('one looping source and smooth gain/pan automation, with mono fallback',()=>{
  for(const stereo of [true,false]){
    const {nodes,ctx}=mock(stereo),dest={kind:'bus'};
    const a=createCreekSound(ctx,dest),[source,low,high,volume,pan]=nodes;
    assert.ok(source.loop&&source.starts===1&&ctx.data.every(Number.isFinite));
    // Adjacent samples across the loop wrap should be no rougher than the
    // tallest ordinary neighbor step elsewhere in this repeatable buffer.
    let step=0;
    for(let i=1;i<ctx.data.length;i++)step=Math.max(step,Math.abs(ctx.data[i]-ctx.data[i-1]));
    assert.ok(Math.abs(ctx.data[0]-ctx.data.at(-1))<=step);
    assert.equal(high.type,'highpass');assert.equal(low.type,'lowpass');
    assert.equal(volume.gain.value,0);assert.deepEqual(volume.outs,[stereo?'stereo':'bus']);
    if(stereo)assert.deepEqual(pan.outs,['bus']);
    const q=creekAcoustics(22,152.8,0,true);a.update(q);a.update(q);
    assert.deepEqual(volume.gain.calls,[['target',q.level,1.2,.12]]);
    if(stereo)assert.deepEqual(pan.pan.calls,[['target',q.pan,1.2,.12]]);
    a.update(creekAcoustics(38,180,0,true));
    assert.deepEqual(volume.gain.calls.at(-1),['target',0,1.2,.19]);
    a.update(creekAcoustics(17,152.8,0,false),true);
    assert.deepEqual(volume.gain.calls.slice(-2),[['cancel',1.2],['set',0,1.2]]);
    assert.equal(nodes.length,stereo?5:4);
  }
});
