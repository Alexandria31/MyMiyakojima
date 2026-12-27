const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const {chromium} = require('C:/Users/lexym/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname,'..');
const url = file => 'file:///' + path.join(root,file).replaceAll('\\','/');
(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  const failures = [];
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.clock.install({time:new Date('2026-12-27T10:00:00+09:00')});
    await page.route('https://**',r=>r.abort());
    page.on('pageerror',error=>failures.push({error:error.message}));
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900});
      for (const file of ['index.html','recommended.html','collaborations.html','contact.html','discover-miyakojima.html','miyakojima-tours.html','events.html','creative-akira-yonehama.html','creative-mutsumi-kouno.html','hitotsuki.html']) {
        await page.goto(url(file));
        await page.waitForTimeout(700);
        assert.equal(await page.locator('link[href^="winter-edit.css"]').count(),1,file);
        const overflow = await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
        if(overflow) failures.push({file,width,overflow});
        if([390,1440].includes(width) && ['index.html','collaborations.html','creative-akira-yonehama.html','miyakojima-tours.html'].includes(file)) {
          await page.screenshot({path:path.join(__dirname,`december-${file.replace('.html','')}-${width}.png`)});
        }
      }
      await page.goto(url('index.html'));
      assert.equal(await page.locator('.plan-result').count(),3);
      await page.locator('[data-plan-mood="taste"]').click();
      assert.equal(await page.locator('.plan-result').first().getAttribute('href'),'gare-385.html');
      for(const image of await page.locator('.plan-result img').all()) await image.evaluate(x=>x.decode());
      await page.locator('#save-island-plan').click();
      await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__sharedPlan=data;}}));
      await page.locator('#share-island-plan').click();
      assert.equal(await page.evaluate(()=>new URL(window.__sharedPlan.url).searchParams.get('plan')),'taste');
      await page.reload();
      assert.equal(await page.locator('[data-plan-mood="taste"]').getAttribute('aria-pressed'),'true');
      await page.goto(url('index.html')+'?plan=slow');
      assert.equal(await page.locator('[data-plan-mood="slow"]').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.plan-result').first().getAttribute('href'),'lomilomi-pono.html');
      await page.goto(url('events.html'));
      assert.equal(await page.locator('.events-card:visible').count(),5);
      await page.locator('#event-search-input').fill('CHOMA');
      assert.equal(await page.locator('.events-card:visible').count(),1);
      await page.locator('#event-search-input').fill('存在しない予定');
      assert.equal(await page.locator('.events-card:visible').count(),0);
      await page.locator('#event-search-input').fill('');
      assert.equal(await page.locator('.events-card:visible').count(),5);
      await page.goto(url('creative-akira-yonehama.html'));
      await page.locator('.akira-photo img').click();
      assert(await page.locator('.photo-viewer').isVisible());
      await page.keyboard.press('Escape');
      assert(!await page.locator('.photo-viewer').isVisible());
      assert(await page.locator('.akira-photo img').evaluate(x=>x===document.activeElement));
    }
    await page.clock.setFixedTime(new Date('2027-01-01T10:00:00+09:00'));
    await page.goto(url('events.html'));
    assert(!await page.locator('#seawood-countdown').isVisible());
    assert.equal(await page.locator('.events-card:visible').count(),4);
    await page.clock.setFixedTime(new Date('2027-01-12T10:00:00+09:00'));
    await page.goto(url('events.html'));
    assert.equal(await page.locator('.events-card:visible').count(),1);
    for(const file of ['miyakojima-tours.html','recommended.html','js/island-discovery.js']) {
      const source=fs.readFileSync(path.join(root,file),'utf8');
      assert(!/Bodhisattva|ボーディサットヴァ|080[- ]?5188|Max 10 Guests|up to 10 guests/.test(source),file);
    }
    console.log(JSON.stringify({responsiveWidths:[320,390,768,1440],features:'planner, persistence, shared plan, photo dialog, event search and expiry',failures},null,2));
    assert.equal(failures.length,0);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
