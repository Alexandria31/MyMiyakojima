const path=require('path');
const assert=require('assert/strict');
const {chromium}=require('C:/Users/lexym/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const url=file=>'file:///'+path.join(root,file).replaceAll('\\','/');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const page=await browser.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  for(const width of [320,390,768,1440]) {
   await page.setViewportSize({width,height:900});
   await page.goto(url('miyakojima-tours.html'));
   const listing=page.locator('#ilove-miyakojima');
   const text=await listing.innerText();
   for(const phrase of ['minimum of 4 adults','children do not count towards this minimum','最少催行人数は大人4名','お子様は大人の最少催行人数に含まれません','AI Assistant','AIアシスタント','906-0421','¥143,000','¥100,100','November 1–May 1','Tours 1, 2, 3, 6 and 8'])assert(text.includes(phrase),phrase);
   assert(!/minimum four participants|最少催行4名|080[- ]?5188|Bodhisattva/.test(text));
   const rows=await listing.locator('.tour-price-list > div').all();
   assert.equal(rows.length,10);
   const prices=['¥9,900','¥9,900','¥16,500','¥16,500','¥16,500','¥16,500','¥40,000','¥35,000','¥27,500','¥80,000'];
   for(let i=0;i<rows.length;i++){assert((await rows[i].locator('dt').innerText()).startsWith(`Tour ${i+1} ·`));assert.equal(await rows[i].locator('dd').innerText(),prices[i]);}
   assert(await listing.locator('a[href="https://ilovemiyakojima.jp/"]').count()>=1);
   assert.equal(await listing.locator('a[href^="tel:"]').count(),0);
   await page.goto(url('recommended.html'));
   const marine=page.locator('#marine .recommend-card').first();
   const marineText=await marine.innerText();
   for(const phrase of ['Ikema Island','Ikema Fishing Port at 09:45','Ogami Island','sea turtle','fishing','beginners and nervous swimmers welcome','池間漁港に9:45集合','泳ぎに自信のない方','Yabiji ¥16,500'])assert(marineText.includes(phrase),phrase);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   const booking=marine.locator('.recommend-booking-link');
   assert.equal(await booking.evaluate(x=>getComputedStyle(x).color),'rgb(34, 78, 65)');
   assert.equal(await booking.locator('[lang="ja"]').evaluate(x=>getComputedStyle(x).color),'rgb(34, 78, 65)');
   await marine.scrollIntoViewIfNeeded();await page.waitForTimeout(700);
   if([390,1440].includes(width))await marine.screenshot({path:path.join(__dirname,`patric-card-${width}.png`)});
  }
  assert.deepEqual(errors,[]);
  console.log('Patric corrections: adult minimum, 10 numbered tours/prices, booking/AI links, address and bilingual marine details passed at 320/390/768/1440px.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
