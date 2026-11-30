import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';
import {initialJourney,activityEvent,applyJourneyEvent,currentJourneyCard} from '../src/journey/engine.js';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
const code='a'.repeat(32);
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
async function devicePage(remote){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.addInitScript(code=>localStorage.setItem('nature-atom-device-v1',JSON.stringify({code})),code);
 const page=await context.newPage();const errors=[];const posted=[];const attempts=[];const control={failStatus:false,failPosts:false,journeyError:false};page.on('pageerror',e=>errors.push(e.message));
 await page.route(`**/api/device/${code}/status`,route=>control.failStatus?route.fulfill({status:503,json:{error:'offline'}}):route.fulfill({json:{acknowledged:true,records:[],audio:[],serverNow:Date.now(),journey:remote,card:currentJourneyCard(remote),...(control.journeyError?{journeyError:'invalid_journey'}:{})}}));
 await page.route(`**/api/device/${code}/journey/events`,async route=>{
  const event=route.request().postDataJSON();attempts.push(event);
  if(control.failPosts)return route.fulfill({status:503,json:{error:'offline'}});
  const before=remote;remote=applyJourneyEvent(remote,event);const accepted=remote!==before;
  if(accepted)posted.push(event);
  await route.fulfill({status:accepted||before.events.some(e=>e.eventId===event.eventId)?200:400,json:{accepted,journey:remote,card:currentJourneyCard(remote)}});
 });
 return {context,page,errors,posted,attempts,control,remote:()=>remote,setRemote:value=>{remote=value;}};
}
function boardRun(){
 const j=initialJourney();
 const started=activityEvent(j,{eventId:'remote-board-start',runId:'remote-board-run',gameId:'heron-meal-ratio',semantic:'started',source:'board_choice',nodeId:'n5',at:'board-ms:100'});
 const playing=applyJourneyEvent(j,started);
 const finished=activityEvent(playing,{eventId:'remote-board-finish',runId:started.runId,parentEventId:started.eventId,gameId:'heron-meal-ratio',semantic:'finished',source:'board_choice',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-12'},nodeId:'n5',at:'board-ms:200'});
 return applyJourneyEvent(playing,finished);
}
try{
 const web=await devicePage(initialJourney());await web.page.goto(base);
 await web.page.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await web.page.getByRole('button',{name:'按 24 公斤想象'}).click();
 await web.page.getByRole('button',{name:'完成这次比例想象'}).click();
 await expect.poll(()=>web.posted.length).toBe(2);
 assert.deepEqual(web.posted.map(e=>e.semantic),['started','finished']);
 assert.equal(web.posted[1].parentEventId,web.posted[0].eventId);assert.equal(web.remote().currentNodeId,'n17');
 const stable=await web.page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey.events.map(e=>e.eventId));
 await web.page.reload();await web.page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 await web.page.waitForTimeout(1200);
 const again=await web.page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
 assert.deepEqual(again.events.map(e=>e.eventId),stable);assert.equal(again.decisions.length,1);assert.equal(web.attempts.length,2);assert.deepEqual(web.errors,[]);await web.context.close();
 const forged=boardRun();forged.currentNodeId='n6';forged.lastOutcome={foodEquivalentKg:999};
 const board=await devicePage(forged);await board.page.goto(base);
 await board.page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 await board.page.waitForFunction(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2'))?.journey?.events?.length===2);
 const local=await board.page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
 assert.equal(local.currentNodeId,'n17');assert.equal(local.lastOutcome.foodEquivalentKg,2);assert.equal(local.decisions.length,1);
 assert.deepEqual(local.events.map(e=>e.source),['board_choice','board_choice']);
 const remote=boardRun();board.setRemote(remote);const started=remote.events[0];
 const late=activityEvent(remote,{eventId:'remote-board-late',runId:started.runId,parentEventId:started.eventId,gameId:'heron-meal-ratio',semantic:'finished',source:'board_choice',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-48'},nodeId:'n5',at:'board-ms:300'});
 board.setRemote(applyJourneyEvent(remote,late));
 await board.page.waitForFunction(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2'))?.journey?.events?.length===3);
 const afterLate=await board.page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
 assert.equal(afterLate.currentNodeId,'n17');assert.equal(afterLate.lastOutcome.foodEquivalentKg,2);assert.equal(afterLate.decisions.length,1);
 await board.page.waitForTimeout(1200);assert.equal(board.posted.length,0);assert.deepEqual(board.errors,[]);await board.context.close();
 const offline=await devicePage(initialJourney());offline.control.failPosts=true;await offline.page.goto(base);
 await offline.page.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await offline.page.getByRole('button',{name:'按 24 公斤想象'}).click();
 await offline.page.getByRole('button',{name:'完成这次比例想象'}).click();
 await offline.page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();await expect.poll(()=>offline.attempts.length).toBeGreaterThan(0);
 assert.equal(offline.remote().currentNodeId,'n5');offline.control.failPosts=false;
 await expect.poll(()=>offline.posted.length).toBe(2);assert.equal(offline.remote().currentNodeId,'n17');
 await offline.page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();assert.deepEqual(offline.errors,[]);await offline.context.close();
 const disconnected=await devicePage(initialJourney());disconnected.control.failStatus=true;await disconnected.page.goto(base);
 await disconnected.page.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await disconnected.page.getByRole('button',{name:'按 24 公斤想象'}).click();
 await disconnected.page.getByRole('button',{name:'完成这次比例想象'}).click();
 await disconnected.page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 assert.equal(await disconnected.page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey.decisions.length),1);
 assert.deepEqual(disconnected.errors,[]);await disconnected.context.close();
 const broken=await devicePage(initialJourney());broken.control.journeyError=true;await broken.page.goto(base);
 await broken.page.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await broken.page.getByRole('button',{name:'按 24 公斤想象'}).click();
 await broken.page.getByRole('button',{name:'完成这次比例想象'}).click();
 await broken.page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();await broken.page.waitForTimeout(1200);
 assert.equal(broken.attempts.length,0);assert.deepEqual(broken.errors,[]);await broken.context.close();
 console.log('JOURNEY DEVICE BROWSER PASS：parent顺序上传；伪造远端快照不被信任；晚到旧事件只归档；重开/重复合并不重复；离线不阻断本地结果；坏快照与同步完成后不重复上传。');
}finally{await browser.close();}
