import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';

const engine=process.env.ENGINE || 'webkit';
const mode=process.env.RENDER_FIXTURE || 'normal';
const compatibility=mode==='no-hdr' || mode==='incomplete-fbo';
const rejectPointerLock=process.env.POINTER_FIXTURE === 'reject-lock';
const browser=engine==='chromium'
  ? await chromium.launch({ executablePath:process.env.CHROMIUM_BIN,
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
  : await webkit.launch();

try {
  const page=await browser.newPage({viewport:{width:576,height:384},deviceScaleFactor:.66});
  const failures=[], external=[];
  page.on('request',r=>{ if(/^https?:/.test(r.url())) external.push(r.url()); });
  page.on('pageerror',e=>failures.push(e.message));
  page.on('console',m=>{
    if(m.type()==='error' || /FRAMEBUFFER_INCOMPLETE|INVALID_FRAMEBUFFER_OPERATION|framebuffer is incomplete/i.test(m.text()))
      failures.push(m.text());
  });
  if(rejectPointerLock) await page.addInitScript(()=>{
    HTMLElement.prototype.requestPointerLock=()=>Promise.reject(new DOMException('Synthetic pointer lock rejection','NotAllowedError'));
  });
  if(compatibility) await page.addInitScript((fixture)=>{
    const p=WebGL2RenderingContext.prototype;
    if(fixture==='no-hdr') {
      const original=p.getExtension;
      p.getExtension=function(name) {
        if(/^EXT_color_buffer_(?:half_)?float$/i.test(name)) return null;
        return original.call(this,name);
      };
    } else {
      // Keep the extension advertised but reject the first bound draw framebuffer.
      const original=p.checkFramebufferStatus;
      let rejected=false;
      p.checkFramebufferStatus=function(target) {
        if(!rejected && target===this.DRAW_FRAMEBUFFER && this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)){
          rejected=true;
          return this.FRAMEBUFFER_UNSUPPORTED;
        }
        return original.call(this,target);
      };
    }
  },mode);
  const url=pathToFileURL(resolve(process.argv[2] || 'index.html'));
  url.hash='art-review';
  await page.goto(url.href,{timeout:120000});
  const until=(f,a)=>page.waitForFunction(f,a,{polling:180,timeout:120000});
  await until(()=>!!window.__arbuzReview&&!document.getElementById('loading-screen'));
  await page.locator('#btn-play').click({timeout:120000});
  await until(()=>window.__arbuzReview.read().state==='playing');
  // Pixels are taken from the WebGL canvas, not a screenshot with an opaque HUD.
  const snapshot=await page.evaluate(async()=>{
    const review=window.__arbuzReview;
    try{
      const picture=new Image();
      picture.src=review.freezeFrame();
      await picture.decode();
      const smaller=document.createElement('canvas');
      smaller.width=64;smaller.height=40;
      const ctx=smaller.getContext('2d');
      ctx.drawImage(picture,0,0,64,40);
      const bytes=ctx.getImageData(0,0,64,40).data;
      let dark=0;const tones=new Set();
      for(let i=0;i<bytes.length;i+=4){
        if(Math.max(bytes[i],bytes[i+1],bytes[i+2])<14)dark++;
        tones.add((bytes[i]>>4)*256+(bytes[i+1]>>4)*16+(bytes[i+2]>>4));
      }
      return {dark,tones:tones.size,mode:review.read().renderMode,reflections:review.inspect().world.reflectionPasses};
    }finally{review.resumeFrame();}
  });
  assert(snapshot.dark<200 && snapshot.tones>15,JSON.stringify(snapshot));
  if(compatibility)assert.equal(snapshot.mode,'compatible');
  const yaw=await page.evaluate(()=>window.__arbuzReview.read().cameraYaw);
  await page.mouse.move(270,170);
  await page.mouse.move(330,170,{steps:3});
  await until(before=>Math.abs(window.__arbuzReview.read().cameraYaw-before)>.04,yaw);
  if(rejectPointerLock) assert.equal(await page.evaluate(()=>window.__arbuzReview.read().pointerLocked),false);
  await page.keyboard.down('w');
  await until(()=>Math.hypot(...[0,2].map(i=>window.__arbuzReview.read().position[i]))>.25);
  await page.keyboard.up('w');
  await page.keyboard.down('Shift');
  await until(()=>window.__arbuzReview.read().animation==='dodge');
  await page.keyboard.up('Shift');
  assert.deepEqual(failures,[]);
  assert.deepEqual(external,[]);
  console.log(JSON.stringify({engine,fixture:mode,...snapshot,offline:true,looked:true,moved:true,dodged:true}));
} finally {
  await browser.close();
}
