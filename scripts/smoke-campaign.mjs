import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,headless:true,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl']});
const ctx=await browser.newContext({viewport:{width:570,height:360},deviceScaleFactor:.67,offline:true});
const page=await ctx.newPage(), errors=[], network=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
await page.addInitScript(()=>localStorage.setItem('arbuz_souls_settings',JSON.stringify({quality:'low',bloomEnabled:false,masterVolume:0,sfxVolume:0})));
const url=pathToFileURL(resolve('index.html')).href+'#art-review';
const until=(fn,arg,ms=85000)=>page.waitForFunction(fn,arg,{polling:160,timeout:ms});
const press=k=>page.keyboard.press(k);
const state=()=>page.evaluate(()=>window.__arbuzReview.read());
const teleport=(x,z)=>page.evaluate(([a,b])=>window.__arbuzReview.teleport(a,b),[x,z]);
const report=(s,v)=>console.log(s,JSON.stringify(v));
try{
  await page.goto(url,{timeout:90000});
  await until(()=>!!window.__arbuzReview&&!!window.__ARBZ_MODEL_ASSETS__?.ready&&!document.getElementById('loading-screen'));
  assert.equal(await page.locator('#game-title').textContent(),'Арбузило');
  assert.equal(await page.locator('#blocker details').count(),0);
  assert.equal(await page.locator('#mission-card').isVisible(),false);
  assert.equal(await page.locator('#compass').isVisible(),false);
  const hero=await page.evaluate(()=>window.__arbuzReview.show('hero',0));
  assert.equal(hero.costume,'seed-warden');assert.equal(hero.modelAsset,'hero_arbuzilla.glb');
  await page.evaluate(()=>window.__arbuzReview.close());
  await page.locator('#btn-play').click({timeout:90000});
  await until(()=>window.__arbuzReview.read().state==='playing');
  assert.equal((await state()).location,1);
  report('campaign started',{hero:hero.costume,location:1});
  await page.keyboard.down('w');
  await until(()=>Math.hypot(...[0,2].map(i=>window.__arbuzReview.read().position[i]))>.55);
  await page.keyboard.up('w');
  await page.keyboard.down('Shift');
  await until(()=>window.__arbuzReview.read().animation==='dodge');
  await page.keyboard.up('Shift');
  report('movement and dodge',await state());
  // Only the walk to the arena and healing are skipped. Boss damage, portal and saving use normal controls.
  await teleport(120,117);
  await page.locator('#boss-hp').waitFor({state:'visible',timeout:90000});
  assert.match(await page.locator('#boss-hp').textContent(),/ХРУЩ/i);
  await until(()=>window.__arbuzReview.read().guardian?.alive);
  const baseline=(await state()).guardian.hp;
  let lowest=baseline;
  await page.mouse.down({button:'left'});
  try {
    for(let i=0;i<260;i++){
      const guardian=await page.evaluate(()=>{
        const review=window.__arbuzReview, g=review.read().guardian;
        // Keep the player in range and alive; every hit and death still uses the game engine.
        if(g?.hp>0) { review.teleport(g.x,g.z-.7);review.refill(); }
        return g;
      });
      if(guardian&&guardian.hp<lowest){lowest=guardian.hp;report('first guardian hp',lowest);}
      if(guardian?.hp<=0)break;
      await page.waitForTimeout(300);
    }
  } finally { await page.mouse.up({button:'left'}); }
  assert.ok(lowest<=0,'Normal attacks must defeat the first guardian');
  await until(()=>window.__arbuzReview.read().guardian?.defeated);
  const upgrade=page.locator('.upgr-btn[data-stat="hp"]');
  if(await upgrade.isVisible())await upgrade.click();
  await teleport(120,120);
  await page.locator('#portal-prompt').waitFor({state:'visible',timeout:75000});
  await page.keyboard.down('e');
  await until(()=>window.__arbuzReview.read().location===2);
  await page.keyboard.up('e');
  report('guardian defeated and portal used',{location:2});
  await press('Escape');
  await page.locator('#settings-panel').waitFor({state:'visible',timeout:90000});
  await page.locator('#btn-save-now').click();
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('arbuz_souls_save')));
  assert.equal(save.gameLocation,2);assert.equal(save.bossIndex,1);assert.ok(save.player.kills>=1);
  await page.reload({timeout:90000});
  await until(()=>!!window.__arbuzReview&&!document.getElementById('loading-screen'));
  await page.locator('#btn-continue').click({timeout:90000});
  await until(()=>window.__arbuzReview.read().state==='playing'&&window.__arbuzReview.read().location===2);
  assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
  report('saved and continued',{location:2,network,errors});
} finally {await browser.close();}
