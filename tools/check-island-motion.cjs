const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const {chromium} = require('C:/Users/lexym/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const url=file=>'file:///'+path.join(root,file).replaceAll('\\','/');
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const failures=[];
  try {
    const page=await browser.newPage();
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('https://**',r=>r.abort());
    const files=fs.readdirSync(root).filter(f=>f.endsWith('.html'));
    for(const width of [390,1440]) {
      await page.setViewportSize({width,height:900});
      for(const file of files) {
        await page.goto(url(file));
        const state=await page.evaluate(()=>({ready:document.body.classList.contains('island-motion-ready'),scripts:[...document.scripts].filter(x=>x.src.includes('island-motion.js')).length,overflow:document.documentElement.scrollWidth>innerWidth+1}));
        if(!state.ready||state.scripts!==1||state.overflow)failures.push({file,width,...state});
      }
    }
    await page.goto(url('index.html'));
    const card=page.locator('.plan-result').first();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(750);
    await card.hover({position:{x:20,y:20}});
    await page.waitForTimeout(100);
    assert(await card.evaluate(x=>x.style.getPropertyValue('--card-tilt-x')));
    assert(await card.evaluate(x=>getComputedStyle(x).transform.startsWith('matrix3d')));
    await page.locator('[data-plan-mood="taste"]').click();
    assert.equal(await page.locator('.plan-result.motion-card').count(),3);
    await page.locator('[data-plan-mood="taste"]').evaluate(x=>x.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'})));
    assert(await page.evaluate(()=>document.getAnimations().some(x=>x.id==='island-motion-feedback')));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForTimeout(100);
    assert(!await page.evaluate(()=>document.getAnimations().some(x=>x.id==='island-motion-feedback')));
    await page.locator('[data-plan-mood="sea"]').click();
    assert(!await page.evaluate(()=>document.getAnimations().some(x=>x.id==='island-motion-feedback')));
    await page.goto(url('hitotsuki.html'));
    await page.locator('#contact-info').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    assert.equal(await page.locator('.page-nav [aria-current="location"]').count(),1);
    const current=await page.locator('.page-nav [aria-current="location"]').getAttribute('href');
    assert(current && current.startsWith('#'));
    const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await mobile.route('https://**',r=>r.abort());
    await mobile.goto(url('recommended.html'));
    await mobile.locator('.recommend-card').first().evaluate(x=>x.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'touch',clientX:40,clientY:100})));
    assert.equal(await mobile.locator('.recommend-card').first().evaluate(x=>x.style.getPropertyValue('--card-tilt-x')),'');
    await mobile.close();
    console.log(JSON.stringify({pages:files.length,widths:[390,1440],effects:'desktop tilt, dynamic cards, press feedback, reduced motion, section navigation, touch safety',failures},null,2));
    assert.equal(failures.length,0);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
