const path = require('path');
const assert = require('assert/strict');
const {chromium} = require('C:/Users/lexym/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const url=file=>'file:///'+path.join(root,file).replaceAll('\\','/');
async function inspect(page) {
  return page.evaluate(()=>{
    const orphans=[];
    const segmenter=new Intl.Segmenter('ja',{granularity:'grapheme'});
    const jp=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
    const walker=document.createTreeWalker(document.querySelector('.next-year-edit'),NodeFilter.SHOW_TEXT);
    while(walker.nextNode()) {
      const node=walker.currentNode,parent=node.parentElement,text=node.textContent.trimEnd();
      if(!parent || parent.closest('.jp-keep-tail') || !parent.getClientRects().length || !jp.test(text))continue;
      const parts=[...segmenter.segment(text)]; if(parts.length<4)continue;
      const range=document.createRange();let top;const tail=[];
      for(let i=parts.length-1;i>=Math.max(0,parts.length-8);i--){const part=parts[i];range.setStart(node,part.index);range.setEnd(node,part.index+part.segment.length);const r=range.getBoundingClientRect();if(!r.width||!r.height)continue;if(top===undefined)top=r.top;if(Math.abs(top-r.top)>3)break;tail.unshift(part.segment);}
      const letters=tail.filter(x=>! /^[\s\p{Punctuation}]+$/u.test(x));
      if(letters.length===1&&jp.test(letters[0]))orphans.push(text);
    }
    return {overflow:document.documentElement.scrollWidth>innerWidth+1,orphans,clipped:[...document.querySelectorAll('.next-year-edit button,.next-year-edit h2,.next-year-edit h3')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(x=>x.textContent)};
  });
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const errors=[];
 try {
  const page=await browser.newPage();
  await page.route('https://**',r=>r.abort());
  page.on('pageerror',e=>errors.push(e.message));
  for(const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    await page.goto(url('index.html'));
    await page.locator('.next-year-edit').scrollIntoViewIfNeeded();
    for(const tab of await page.locator('.next-year-tabs button').all()) {
      await tab.click(); await page.waitForTimeout(700);
      assert.equal(await page.locator('.next-year-panel:visible').count(),1);
      assert.equal(await page.locator('.next-year-tabs [aria-selected="true"]').count(),1);
      const state=await inspect(page);
      assert(!state.overflow&&!state.orphans.length&&!state.clipped.length,JSON.stringify({width,...state}));
      await page.locator('.next-year-panel:visible img').evaluate(x=>x.decode());
    }
    await page.locator('#year-tab-season').focus();await page.keyboard.press('Home');
    assert.equal(await page.locator('#year-tab-people').getAttribute('aria-selected'),'true');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#year-tab-explore').getAttribute('aria-selected'),'true');
    if([390,1440].includes(width))await page.locator('.next-year-edit').screenshot({path:path.join(__dirname,`year-preview-${width}.png`)});
    await page.goto(url('collaborations.html'));
    const feature=page.locator('.portrait-akira-feature');
    await feature.scrollIntoViewIfNeeded();
    const colours=await feature.evaluate(x=>({background:getComputedStyle(x).backgroundColor,text:getComputedStyle(x.querySelector('h3')).color}));
    assert.equal(colours.background,'rgb(32, 62, 82)');assert.equal(colours.text,'rgb(248, 248, 241)');
    if([390,1440].includes(width))await feature.screenshot({path:path.join(__dirname,`akira-feature-${width}.png`)});
  }
  await page.goto(url('index.html'));await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#year-tab-season').click();
  assert(!await page.evaluate(()=>document.getAnimations().some(x=>x.id==='year-preview')));
  assert.deepEqual(errors,[]);
  console.log('2027 tabs, keyboard navigation, all three Japanese panels, images, reduced motion and indigo feature passed at 320/390/768/1440px.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
