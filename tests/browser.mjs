import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {THEME,nodeById,nodeStory} from '../src/storyEngine.js';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
const artifacts=path.resolve('../../tmp/verification');await fs.mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:1100},acceptDownloads:true});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/story',async route=>{const {nodeId,guess,quote}=route.request().postDataJSON();await route.fulfill({json:nodeStory(THEME,nodeById(nodeId),guess,quote)});});
const SIMCODE='a'.repeat(32);
let audioState=[{eventId:'sim-audio',status:'needs_transcript'}];
await page.route(`**/api/device/${SIMCODE}/status`,route=>route.fulfill({json:{acknowledged:true,records:[],audio:audioState,taskId:'sim',expiresAt:Date.now()+3600000,motion:null,serverNow:Date.now()}}));
await page.route(`**/api/device/${SIMCODE}/repack`,route=>route.fulfill({json:{ok:true,code:SIMCODE,taskId:'sim-next',expiresAt:Date.now()+3600000}}));
try{
 await page.goto(base);await page.getByRole('heading',{name:'一张航迹图'}).waitFor();
 await page.screenshot({path:path.join(artifacts,'story-desktop-home.png'),fullPage:true});
 assert.equal(await page.locator('.map-stop').count(),18);
 assert.equal(await page.locator('.map-legends button').count(),3);
 // station label is clickable (two-layer map: labels under, hit circles over)
 await page.locator('.stop-label',{hasText:'怎样抓到一条鱼'}).click();
 assert.match(await page.locator('.story-panel .field-card h2').textContent(),/怎样抓到一条鱼/);
 await page.locator('.map-legends button').first().click();
 assert.match(await page.locator('.story-panel .field-card h2').textContent(),/一只鸟的一年有多长/);
 // n0 number guess → reveal → confirm
 await page.locator('.guess-number input').fill('5000');
 assert.match(await page.locator('.reveal-note').textContent(),/70,900/);
 await page.locator('.story-panel').getByRole('button',{name:'让回音石听见',exact:true}).click();
 await page.locator('.story-panel').getByRole('button',{name:'我想改一改'}).click();
 assert.equal(await page.locator('.guess-number input').inputValue(),'5000');
 await page.locator('.story-panel').getByRole('button',{name:'让回音石听见',exact:true}).click();
 await page.getByRole('button',{name:'确认，刻进手账'}).click();
 await page.locator('.saved-note').waitFor();
 // nextOptions → n1
 await page.locator('.next-options button').first().click();
 assert.match(await page.locator('.story-panel .field-card h2').textContent(),/谁飞得更远/);
 await page.getByRole('button',{name:'一口气飞多远',exact:true}).click();
 assert.match(await page.locator('.reveal-note').textContent(),/13,560/);
 await page.locator('.story-panel').getByRole('button',{name:'让回音石听见',exact:true}).click();
 await page.getByRole('button',{name:'确认，刻进手账'}).click();
 // map click → n5, variants hard acceptance
 await page.locator('.map-stop[aria-label*="怎样抓到一条鱼"] circle').first().click();
 await page.locator('.story-panel').getByRole('button',{name:'写下来',exact:true}).click();
 await page.locator('#discovery').fill('风把鱼群带到哪');
 await page.getByRole('button',{name:'翻开这一站的故事'}).click();
 assert.match(await page.locator('.story-panel .story-detail').textContent(),/顺风与逆风/);
 await page.getByRole('button',{name:'先多看一眼',exact:true}).click();
 await page.locator('.story-panel').getByRole('button',{name:'让回音石听见',exact:true}).click();
 await page.getByRole('button',{name:'确认，刻进手账'}).click();
 // board outbox guard (simulated device)
 await page.evaluate(code=>localStorage.setItem('nature-atom-device-v1',JSON.stringify({code,expiresAt:Date.now()+3600000})),SIMCODE);
 await page.getByRole('button',{name:'把这面旗标装入板子'}).click();
 assert.match(await page.locator('.board-sync .status-message').textContent(),/未确认的录音/);
 audioState=[{eventId:'sim-audio',status:'confirmed'}];
 await page.getByRole('button',{name:'把这面旗标装入板子'}).click();
 assert.match(await page.locator('.board-sync .status-message').textContent(),/已装入板子队列/);
 // journal + PNG
 await page.locator('.site-header nav').getByRole('button',{name:'我的手账'}).click();
 await page.getByRole('button',{name:'保存路牌图片'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'保存路牌图片'}).isEnabled(),true);
 await page.locator('#sign-name').fill('两个夏天');
 const pngPromise=page.waitForEvent('download');await page.getByRole('button',{name:'保存路牌图片'}).click();
 const png=await pngPromise;await png.saveAs(path.join(artifacts,'story-journal.png'));
 const bytes=await fs.readFile(path.join(artifacts,'story-journal.png'));assert.equal(bytes.slice(1,4).toString(),'PNG');
 await page.getByRole('button',{name:'点击路牌，回看对话与金句'}).click();
 assert.equal(await page.locator('.conversation-list article').count(),3);
 assert.match(await page.locator('.conversation-list').textContent(),/手账：/);
 await page.getByRole('button',{name:'关闭回音手记'}).click();
 await page.screenshot({path:path.join(artifacts,'story-journal-screen.png'),fullPage:true});
 // persistence
 await page.reload();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')));
 assert.equal(saved.journal.length,3);assert.deepEqual(saved.chain.opened,['n0','n1','n5']);
 // race
 await page.locator('.site-header nav').getByRole('button',{name:'一起跑一场'}).click();
 assert.equal(await page.locator('.speed-lane').count(),5);
 // outdoor offline reader + import/dedup (unchanged contract)
 await page.getByRole('button',{name:'户外走起！· 装入阅读器'}).click();
 await page.locator('#city').fill('成都');await page.getByRole('button',{name:'准备这次的观察卡'}).click();
 await page.getByLabel('下一页观察卡').click();assert.match(await page.locator('.eink-screen').textContent(),/尚未加载鸟种资料/);
 const readerPromise=page.waitForEvent('download');await page.getByRole('button',{name:'下载离线阅读器'}).click();
 const reader=await readerPromise;const readerPath=path.join(artifacts,'offline-reader.html');await reader.saveAs(readerPath);
 const offline=await browser.newContext({offline:true,acceptDownloads:true});const op=await offline.newPage();
 await op.goto('file://'+readerPath);await op.locator('#note').fill('没有遇见鸟，但听到右边短短的声音。');await op.locator('#clue').selectOption('none');await op.locator('#save').click();
 assert.match(await op.locator('#status').textContent(),/已保存/);
 const obsPromise=op.waitForEvent('download');await op.locator('#export').click();const obs=await obsPromise;const obsPath=path.join(artifacts,'observations.json');await obs.saveAs(obsPath);await offline.close();
 await page.locator('input[type=file]').setInputFiles(obsPath);
 await page.waitForFunction(()=>document.querySelector('.status-message')?.textContent.includes('已导入 1 条'));
 await page.locator('input[type=file]').setInputFiles(obsPath);
 await page.waitForFunction(()=>document.querySelector('.status-message')?.textContent.includes('已导入 0 条'));
 // QR
 await page.getByRole('button',{name:'带走这段旅程'}).click();await page.locator('.qr').waitFor();
 assert.equal(await page.getByLabel('公开体验链接').inputValue(),base);
 await page.getByRole('button',{name:'关闭弹窗'}).click();
 // mobile four screens
 await page.setViewportSize({width:390,height:844});
 for(const name of ['燕鸥·两个夏天','一起跑一场','声音猜想','我的手账']){
  await page.getByRole('button',{name:'展开导航'}).click();
  await page.locator('.site-header nav').getByRole('button',{name,exact:true}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`mobile overflow ${name}`);
  await page.screenshot({path:path.join(artifacts,`story-mobile-${name}.png`),fullPage:true});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: 18 map flags + 3 legends, number/choice guesses, reveal, edit gate, confirm→journal, nextOptions, variants hard acceptance, board outbox guard (simulated), PNG, persistence, race, offline reader, import/dedup, QR, four mobile screens.');
}finally{await browser.close();}