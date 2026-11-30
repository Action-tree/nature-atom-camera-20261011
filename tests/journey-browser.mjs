import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
async function checkTheme(page){
 const title=page.locator('.journey-theme-title');
 assert.equal(await title.count(),1,'固定主题标题应出现一次');
 assert.equal(await title.textContent(),'今日观鸟');
 assert.equal(await title.isVisible(),true);
 assert.ok(await page.locator('.journey-theme svg path').count()>=1,'使用鸟形轮廓而非字符替代');
 const bounds=await page.locator('.journey-theme').boundingBox();
 assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=page.viewportSize().width,'主题栏不越过屏幕');
 assert.equal(await page.locator('.journey-page h1').count(),1,'保留独立故事标题');
}
async function play(page){
 await page.goto(base);await page.locator('.journey-page').waitFor();await checkTheme(page);
 await page.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await checkTheme(page);
 await page.getByRole('button',{name:'按 24 公斤想象'}).click();
 await page.getByRole('button',{name:'完成这次比例想象'}).click();
 await page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 assert.match(await page.locator('.journey-story').textContent(),/4 公斤/);
 assert.match(await page.locator('.journey-story').textContent(),/纸上比例想象/);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2'))?.journey?.revision===2);
}
async function journeyRecords(page){
 return page.evaluate(async()=>{
  const {memoryRecords}=await import('/src/memory.js');
  const state=JSON.parse(localStorage.getItem('nature-atom-tern-v2'));
  return memoryRecords(state,'journey').filter(r=>r.kind==='comparison');
 });
}
try{
 const errors=[];
 const watch=page=>{page.on('pageerror',e=>errors.push(e.message));return page;};
 const skipContext=await browser.newContext();const skipPage=watch(await skipContext.newPage());
 await skipPage.goto(base);await skipPage.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await skipPage.getByRole('button',{name:'这次先不玩'}).click();
 await skipPage.waitForFunction(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2'))?.journey?.events?.at(-1)?.semantic==='skipped');
 const skipped=await skipPage.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
 assert.equal(skipped.currentNodeId,'n5');assert.equal(skipped.decisions.length,0);assert.equal(skipped.phase,'INVITATION');
 assert.equal(skipped.events.length,2);assert.deepEqual(skipped.events.map(e=>e.semantic),['started','skipped']);
 assert.equal(skipped.events[1].runId,skipped.events[0].runId);assert.equal(skipped.events[1].parentEventId,skipped.events[0].eventId);
 assert.equal(skipped.completedGameIds.length,0);assert.deepEqual(await journeyRecords(skipPage),[]);
 await skipPage.getByRole('button',{name:'墨水屏',exact:true}).click();await skipPage.locator('.field.eink .journey-page').waitFor();await checkTheme(skipPage);
 assert.equal(await skipPage.getByRole('heading',{name:'怎样抓到一条鱼'}).count(),1);
 await skipContext.close();
 const context=await browser.newContext({viewport:{width:390,height:844}});const page=watch(await context.newPage());
 await play(page);await checkTheme(page);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')));
 assert.equal(saved.journey.currentNodeId,'n17');assert.equal(saved.journey.phase,'RESOLVED');assert.equal(saved.journey.revision,2);
 assert.equal(saved.journey.events.length,2);assert.equal(saved.journey.decisions.length,1);
 assert.equal(saved.journey.events[0].source,'browser_game');assert.equal(saved.journey.events[1].truth,'fiction');
 assert.equal(saved.journey.decisions[0].basedOnEventIds[0],saved.journey.events[1].eventId);
 assert.equal(saved.chain.current,'n17');assert.equal(saved.chain.lastJourneyEventId,saved.journey.events[1].eventId);
 assert.equal(saved.journey.decisions[0].replyParams.bodyMassKg,24);assert.equal(saved.journey.decisions[0].replyParams.foodEquivalentKg,4);
 const stableIds={eventIds:saved.journey.events.map(e=>e.eventId),runIds:saved.journey.events.map(e=>e.runId),decisionIds:saved.journey.decisions.map(d=>d.decisionId)};
 for(let i=0;i<3;i++){
  await page.reload();await page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
  const again=await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
  assert.equal(again.events.length,2);assert.equal(again.decisions.length,1);assert.equal(again.revision,2);
  assert.deepEqual({eventIds:again.events.map(e=>e.eventId),runIds:again.events.map(e=>e.runId),decisionIds:again.decisions.map(d=>d.decisionId)},stableIds);
 }
 await page.getByRole('button',{name:'看看这次留下的路牌'}).click();
 await page.getByRole('button',{name:'点击路牌，回看对话与金句'}).click();
 assert.match(await page.locator('.conversation-list').textContent(),/纸上比例想象/);
 assert.match(await page.locator('.conversation-list').textContent(),/4 公斤/);
 const records=await journeyRecords(page);assert.equal(records.length,1);
 assert.equal(records[0].eventId,saved.journey.events[1].eventId);assert.equal(records[0].runId,saved.journey.events[1].runId);
 assert.equal(records[0].decisionId,saved.journey.decisions[0].decisionId);assert.equal(records[0].id,`journey:${saved.journey.decisions[0].decisionId}`);
 await page.getByRole('button',{name:'关闭回音手记'}).click();
 await page.getByRole('button',{name:/继续收集迁徙回音/}).click();
 await page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await context.close();
 const offline=await browser.newContext({viewport:{width:390,height:844}});const offPage=watch(await offline.newPage());
 await offPage.goto(base);await offPage.locator('.journey-page').waitFor();await offline.setOffline(true);
 await offPage.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await offPage.getByRole('button',{name:'按 12 公斤想象'}).click();
 await offPage.getByRole('button',{name:'完成这次比例想象'}).click();
 await offPage.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 await offPage.waitForFunction(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2'))?.journey?.revision===2);
 assert.match(await offPage.locator('.journey-story').textContent(),/2 公斤/);
 const offState=await offPage.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
 assert.equal(offState.decisions[0].mode,'rules');assert.equal(offState.decisions[0].replyParams.foodEquivalentKg,2);
 await offline.close();assert.deepEqual(errors,[]);
 console.log('JOURNEY BROWSER PASS：跳过不推进→选择4公斤纸上结果→n17→三次重开不重复→同源手账→390px无横溢；墨水屏模式保留当前相遇；已加载页面断网可完成2公斤规则闭环。未验证断网冷启动、真板、IMU、FreeNote或外部模型。');
}finally{await browser.close();}
