import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {DISTRICT_HOUSES,LODGE_FOOTING_SCALE} from './src/environment/north-district.js';
import {MARKET_WELL} from './src/environment/village-market.js';

const engine=process.env.ENGINE||'chromium';
const isWK=engine==='webkit';
const opts=isWK?{}:{executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']};
const browser=await (isWK?webkit:chromium).launch(opts);
const captures=process.env.CAPTURE_DIR;
const routeShots=process.env.ROUTE_SHOTS?new Set(process.env.ROUTE_SHOTS.split(',')):null;
if(captures)await mkdir(captures,{recursive:true});
const ctx=await browser.newContext({viewport:{width:Number(process.env.WIDTH||720),height:Number(process.env.HEIGHT||460)},deviceScaleFactor:Number(process.env.SCALE||.74),...(!isWK?{offline:true}:{}),...(process.env.VIDEO_DIR?{recordVideo:{dir:process.env.VIDEO_DIR,size:{width:960,height:600}}}:{})});
const page=await ctx.newPage(),trace=[],errors=[],network=[],held=new Set();
if(process.env.FAST_ROUTE==='1')await page.addInitScript(()=>{
  const raw=requestAnimationFrame.bind(window);let offset=0;
  window.requestAnimationFrame=fn=>raw(t=>{
    if(window.__arbuz?.().mode==='explore')offset+=135;
    fn(t+offset);
  });
});
page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'||/GL_INVALID_FRAMEBUFFER_OPERATION/.test(e.text()))errors.push(e.text());});
page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
const read=()=>page.evaluate(()=>window.__arbuz());
const wait=(f,a,timeout=90000)=>page.waitForFunction(f,a,{polling:75,timeout});
const mode=m=>wait(e=>window.__arbuz?.().mode===e,m);
const stamp=(event,s)=>{trace.push({event,...s});console.log(JSON.stringify(trace.at(-1)));};
const keys=async(next)=>{
  for(const k of [...held])if(!next.has(k)){await page.keyboard.up(k);held.delete(k);}
  for(const k of next)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}
};
const steer=(dx,dz)=>Math.abs(dx)>Math.abs(dz)?(dx>0?'a':'d'):(dz>0?'w':'s');
async function lodgeSolid(){
  // Reach the first lodge from the road without poking the simulation.
  const [cx,cz,w,d,,,yaw]=DISTRICT_HOUSES[0];
  const [ws,ds]=LODGE_FOOTING_SCALE;
  const box=[cx,cz,w*ws*.5,d*ds*.5,Math.cos(yaw),Math.sin(yaw)];
  const closest=async(frames)=>page.evaluate(async ({frames,box})=>{
    const [cx,cz,hw,hd,c,s]=box;
    let closest=Infinity;
    for(let i=0;i<frames;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      const {x,z}=window.__arbuz().player,dx=x-cx,dz=z-cz;
      const u=Math.abs(dx*c-dz*s)-hw,v=Math.abs(dx*s+dz*c)-hd;
      closest=Math.min(closest,Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(0,Math.max(u,v)));
    }
    return closest;
  },{frames,box});
  await keys(new Set(['d']));
  await wait(()=>window.__arbuz().player.x<-25.45);
  const walked=await closest(process.env.FAST_ROUTE==='1'?8:42);
  assert(walked>=.53&&walked<=.85,'Walking did not stop at lodge wall: '+walked);
  const rolls=(await read()).rolls;
  await page.keyboard.press('Shift');
  await wait(n=>window.__arbuz().rolls===n+1,rolls);
  const rolled=await closest(process.env.FAST_ROUTE==='1'?6:36);
  assert(rolled>=.53,'Rolled through a lodge: '+rolled);
  await keys(new Set());
  await pixels('lodge-wall');
  stamp('lodge-blocks-walk-and-roll',{...(await read()),walked,rolled});
}
async function wellContact(){
  const guard=.56+MARKET_WELL.radius;
  async function watch(frames){
    return page.evaluate(async ({n,cx,cz})=>{
      let min=Infinity,clip=null,minAt=null;
      for(let i=0;i<n;i++){
        await new Promise(r=>requestAnimationFrame(r));
        const s=window.__arbuz(),r=Math.hypot(s.player.x-cx,s.player.z-cz);
        if(r<min){min=r;minAt=s.player;clip=document.querySelector('canvas').toDataURL();}
      }
      return {min,clip,minAt,end:window.__arbuz().player};
    },{n:frames,cx:MARKET_WELL.x,cz:MARKET_WELL.z});
  }
  await keys(new Set(['w']));
  const walk=await watch(6);
  await keys(new Set());
  assert(walk.min>=guard-.004&&walk.min<guard+.09,JSON.stringify(walk.minAt));
  if(captures)await writeFile(resolve(captures,'well-walk-contact.png'),Buffer.from(walk.clip.split(',')[1],'base64'));
  await keys(new Set(['s']));
  await wait(()=>window.__arbuz().player.z<114.7);
  await keys(new Set());
  await page.waitForTimeout(150);
  const before=await read(),aim=Math.atan2(MARKET_WELL.x-before.player.x,MARKET_WELL.z-before.player.z);
  const {width,height}=page.viewportSize(),center=width*.5,goal=center-Math.round(aim/.006),y=height*.56;
  async function drag(a,b){
    // Cross the 10px gesture threshold vertically so the full horizontal aim counts.
    await page.mouse.move(a,y);await page.mouse.down();await page.mouse.move(a,y+18);
    await page.mouse.move(b,y+18,{steps:3});await page.mouse.up();
  }
  if(goal!==center)await drag(center,goal);
  await wait(yaw=>Math.abs(window.__arbuz().view.yaw-yaw)<.01,aim);
  await keys(new Set(['w']));
  await page.keyboard.press('Shift');
  const roll=await watch(8);
  await keys(new Set());
  assert((await read()).rolls>before.rolls);
  assert(roll.min>=guard-.004&&roll.min<guard+.06,JSON.stringify(roll.minAt));
  if(captures)await writeFile(resolve(captures,'well-roll-contact.png'),Buffer.from(roll.clip.split(',')[1],'base64'));
  if(goal!==center)await drag(goal,center);
  await wait(()=>Math.abs(window.__arbuz().view.yaw)<.01);
  stamp('well-blocks-walk-and-roll',{...(await read()),walk:walk.min,roll:roll.min});
}
async function tarnContact(){
  await keys(new Set());
  const prior=await read(),width=page.viewportSize().width,height=page.viewportSize().height;
  assert.equal(prior.water.emitted,0,'Dry road or creek deck left a tarn wake');
  const drag=async(a,b)=>{
    await page.mouse.move(a,height*.56);
    await page.mouse.down();
    await page.mouse.move(b,height*.56,{steps:6});
    await page.mouse.up();
  };
  const start=width*.25;
  await drag(start,start+262);
  await wait(()=>Math.abs(window.__arbuz().view.yaw+1.572)<.01);
  await keys(new Set(['w']));
  const report=await page.evaluate(async ()=>{
    for(let i=0;i<210;i++){
      await new Promise(r=>requestAnimationFrame(r));
      const s=window.__arbuz();
      if(s.water.active>=1&&s.player.x<-19.94)
        return {s,png:document.querySelector('canvas').toDataURL('image/png')};
    }
    throw new Error('No visible wake during the shoreline walk');
  });
  await keys(new Set());
  assert(report.s.water.emitted>0 && report.s.water.active>0);
  const png=Buffer.from(report.png.split(',')[1],'base64');
  assert(png.length>10000);
  if(captures)await writeFile(resolve(captures,'tarn-contact.png'),png);
  stamp('tarn-water-contact',report.s);
  await wait(()=>window.__arbuz().water.active===0);
  const still=await read();
  await page.waitForTimeout(400);
  assert.equal((await read()).water.emitted,still.water.emitted,'Standing in water continued to emit');
  await drag(start+262,start);
  await wait(()=>Math.abs(window.__arbuz().view.yaw)<.01);
}
async function aimExplore(yaw){
  const current=await read(),{width,height}=page.viewportSize();
  const x=width*.5,y=height*.56,dx=Math.round(((current.view.yaw-yaw)/.006));
  if(!dx)return;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y+18);
  await page.mouse.move(x+dx,y+18,{steps:5});
  await page.mouse.up();
  await wait(({yaw,frame})=>Math.abs(window.__arbuz().view.yaw-yaw)<.006&&window.__arbuz().frame>frame+17,{yaw,frame:current.frame});
}
async function pixels(label){
  const png=await page.locator('canvas').screenshot({timeout:90000});
  if(captures)await writeFile(resolve(captures,label+'.png'),png);
  const stats=await page.evaluate(async data=>{
    const im=new Image();im.src=data;await im.decode();
    const canvas=document.createElement('canvas');canvas.width=64;canvas.height=46;const ctx=canvas.getContext('2d');
    ctx.drawImage(im,0,0,64,46);const b=ctx.getImageData(0,0,64,46).data;
    let x=0,x2=0,dark=0;const colors=new Set();
    for(let i=0;i<b.length;i+=4){const r=b[i],g=b[i+1],k=b[i+2],y=(r+g+k)/3;x+=y;x2+=y*y;if(y<9)dark++;colors.add(((r>>4)<<8)|((g>>4)<<4)|(k>>4));}
    const n=b.length/4;return {dark,colors:colors.size,variance:x2/n-(x/n)**2};
  },'data:image/png;base64,'+png.toString('base64'));
  assert(stats.colors>24&&stats.variance>90&&stats.dark<1400,JSON.stringify({label,stats}));
  return stats;
}
try{
  const url=pathToFileURL(resolve(process.argv[2]||'index.html'));url.hash='review';
  await page.goto(url.href,{timeout:95000});
  await mode('title');await wait(()=>window.__arbuz().frame>4);
  const title=await pixels('01-title');
  stamp('title',{title});
  await page.locator('#play').click();await mode('approach');
  const approach=await pixels('02-approach');
  stamp('approach',{approach});
  if(process.env.PREVIEW_ONLY==='1'){
    await page.keyboard.down('w');
    await wait(()=>window.__arbuz().player.z>5);
    await page.keyboard.up('w');await pixels('03-play');
    assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
  } else {
    let roll1=false,roll2=false,waitEvade=false,sawFight=false,sawWon=false,best=Infinity,routeIndex=0;
    const route=[
      [0,48,null],[0,60,'junction'],[-10,70,null],[-16.8,76.5,null],[-24,86,'village-approach'],[-24,84.7,'lodge-probe'],[-24,86,null],
      [-29.8,93.5,null],[-32,107,'village-upper-road'],
      [-34.4,111.8,null],[-32.6,113.8,null],[-31.80,114.8,'well-probe'],[-35.6,116.3,'village-square'],[-34.8,121.1,null],[-31.4,123.3,'village-north-turn'],[-27.4,121.4,null],
      [-24.1,116.4,null],[-23.7,111,null],[-22.05,103.5,null],[-16.4,98.6,'village-side-lane'],[-15.8,91.4,null],[-17.8,86.4,null],[-21,84,null],[-24,86,'village-loop-closed'],
      [-16.8,76.5,null],[-10,70,null],[0,60,null],
      [10,73,null],[16.5,79.4,null],[25,90,'pass-approach'],[31.4,99.2,null],[42,115,'pass-upper-road'],[42.7,117,null],[42.25,119.3,null],[40.6,121,null],[37.8,122,null],[34.1,121.8,null],[30.6,120.8,'pass-lookout'],
      [27.1,122.1,null],[24,126,null],[23,132.2,null],[21.4,138.8,null],[18.8,145.6,null],[17,152.8,'creek-crossing'],
      [15.1,158.4,null],[11.7,165.2,null],[9,169.1,'wooded-saddle'],
      [6,175,null],[3.6,181.5,null],[.3,188.8,null],[-4.2,195.1,'tarn-descent'],
      [-8.2,201.6,null],[-10,207.6,'aqueduct-approach'],[-10.2,212.5,'aqueduct-crossing'],[-8,216.7,'tarn-overlook'],[-16,219,null],[-18.5,219,'tarn-probe'],[-15.5,219,null],[-8,216.7,null],
      [-5.6,223,null],[-3.3,231,'north-shore-road'],[1.8,237,null],[5.3,244.2,null],[5.6,251.5,'north-road-cut'],[4.4,257.3,'north-cairn'],
      [0,263,null],[-6,269,null],[-13,275,null],[-18,280,'north-windthrow'],
      [-16,288,'north-ridge-west'],[-11,295,null],[-3,300,null],[6,302,'north-ridge-lookout'],
      [14,298,null],[20,292,'north-ridge-east'],[23.6,280.8,'north-watch-post'],
      [19,275.5,null],[13.5,270,null],[8.5,264.4,null],[4.4,257.3,'north-fork-east-return'],
      [5.6,251.5,null],[5.3,244.2,null],[1.8,237,null],[-3.3,231,null],[-5.6,223,null],[-8,216.7,'north-shore-return'],
      [-10.2,212.5,null],[-10,207.6,null],[-8.2,201.6,null],[-4.2,195.1,null],[.3,188.8,null],[3.6,181.5,null],[6,175,null],[9,169.1,null],
      [11.7,165.2,null],[15.1,158.4,null],[17,152.8,null],[18.8,145.6,null],[21.4,138.8,null],[23,132.2,null],[24,126,null],[27.1,122.1,null],[30.6,120.8,null],
      [34.1,121.8,null],[37.8,122,null],[40.6,121,null],[42.25,119.3,null],[42.7,117,null],[42,115,null],[31.4,99.2,null],[25,90,null],[16.5,79.4,null],[10,73,null],[0,60,null],[0,48,null],[0,33,'returned']
    ];
    const stop=Date.now()+Number(process.env.ROUTE_TIMEOUT_MS||540000);
    while(Date.now()<stop){
      const s=await read(),p=s.player,b=s.boss,k=new Set();let roll=false;
      if(s.mode==='explore'){
        assert(sawFight&&sawWon&&s.gateOpen&&b.hp===0&&s.rolls>=2&&s.attacks>0&&s.evades>0);
        const [x,z,label]=route[routeIndex];
        if(Math.hypot(x-p.x,z-p.z)<(label==='well-probe'?.31:label==='tarn-probe'?.55:label==='lodge-probe'?.65:1.20)){
          if(label==='lodge-probe')await lodgeSolid();
          else if(label==='well-probe')await wellContact();
          else if(label==='tarn-probe')await tarnContact();
          else if(label){
            await keys(new Set());
            if(!routeShots||routeShots.has(label)){
              const yaw=label==='north-windthrow'?-1.65:label==='north-watch-post'?1.59:label==='north-ridge-lookout'?-.75:0;
              if(yaw)await aimExplore(yaw);
              await pixels(label);stamp(label,await read());
              if(yaw)await aimExplore(0);
            }else stamp(label,s);
          }
          if(++routeIndex===route.length)break;
          continue;
        }
        const dx=x-p.x,dz=z-p.z,largest=Math.max(Math.abs(dx),Math.abs(dz));
        if(Math.abs(dx)>Math.max(label==='lodge-probe'||label==='tarn-probe'||label==='well-probe'?.10:.28,largest*.48))k.add(dx>0?'a':'d');
        if(Math.abs(dz)>Math.max(label==='lodge-probe'||label==='tarn-probe'||label==='well-probe'?.10:.28,largest*.48))k.add(dz>0?'w':'s');
      }
      assert.notEqual(s.mode,'death',JSON.stringify(s));
      if(s.mode==='approach'){k.add('w');if(!roll1){roll1=true;roll=true;}}
      if(s.mode==='fight'){
        if(!sawFight){stamp('arena',s);sawFight=true;}
        const dx=b.x-p.x,dz=b.z-p.z,dist=Math.hypot(dx,dz),pattern=b.pattern?.id??b.pattern,rem=({rush:.78,sweep:.92,slam:1.12}[pattern]??.78)-b.age;
        if(b.hp<best){best=b.hp;stamp('boss-health',s);}
        if(waitEvade){if(b.phase==='recover'||b.phase==='idle') waitEvade=false;}
        else if(!roll2){
          if(dist>2.2&&b.phase!=='strike')k.add(steer(dx,dz));
          if((b.phase==='windup'&&rem<=.14)||b.phase==='strike'){k.clear();roll2=true;waitEvade=true;roll=true;}
        }else if(b.phase==='strike'||(b.phase==='windup'&&rem<=.05))k.add('k');
        else if(['recover','stagger','idle'].includes(b.phase)){
          if(dist>2.2)k.add(steer(dx,dz));else if(p.stamina>=40)k.add('j');
        }
      }
      if(s.mode==='won'){
        if(!sawWon){stamp('victory',s);sawWon=true;}
        k.add(Math.abs(p.x)>.8?(p.x>0?'d':'a'):'w');
      }
      await keys(k);
      if(roll)await page.keyboard.press('Shift');
      await new Promise(r=>setTimeout(r,42));
    }
    await keys(new Set());
    const final=await read();assert.equal(routeIndex,route.length,JSON.stringify({routeIndex,final}));
    assert.equal(final.mode,'explore');assert(final.player.z<35.85);
    assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
    stamp('finished',{...final,network,errors});
  }
}finally{
  await keys(new Set()).catch(()=>{});
  if(captures)await writeFile(resolve(captures,'trace.json'),JSON.stringify({engine,trace,network,errors},null,2));
  await ctx.close();
  await browser.close();
}
