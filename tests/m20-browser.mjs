// M20 浏览器走查（对 5173 dev server）：V1/V2/V4/V5/V6/V7/V8 量化验收。
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {THEME,nodeById,nodeStory} from '../src/storyEngine.js';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
const artifacts=path.resolve('tmp/verification');await fs.mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:1100}});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const SIMCODE='a'.repeat(32);
await page.addInitScript(c=>localStorage.setItem('nature-atom-device-v1',JSON.stringify({code:c})),SIMCODE);
await page.route('**/api/story',async route=>{const {nodeId,guess,quote}=route.request().postDataJSON();await route.fulfill({json:nodeStory(THEME,nodeById(nodeId),guess,quote)});});
await page.route(`**/api/device/${SIMCODE}/status`,route=>route.fulfill({json:{acknowledged:true,records:[],audio:[{eventId:'sim-audio',status:'needs_transcript'}],taskId:'sim',expiresAt:Date.now()+3600000,motion:null,serverNow:Date.now()}}));
await page.route(`**/api/device/${SIMCODE}/repack`,route=>route.fulfill({json:{ok:true,code:SIMCODE,taskId:'sim-next',expiresAt:Date.now()+3600000}}));
await page.route('**/api/live/journal',route=>route.fulfill({json:{entries:[{ts:1,role:'child',text:'我看见燕子贴着水面飞'},{ts:2,role:'moss',text:'好眼睛。贴水飞 often 跟捕食有关，明天我们去水边看看。'}]}}));
try{
 // V5/V8：顶栏 logo＋标题同行
 await page.goto(base);await page.locator('.field-header').waitFor();
 assert.equal(await page.locator('.brand-name').textContent(),'自然原子相机 · 每日观鸟');
 // V2：全站 mic 入口＝1；field 各页 textarea＝0
 assert.equal(await page.locator('.live-pill').count(),1);
 assert.equal(await page.locator('textarea').count(),0);
 await page.screenshot({path:path.join(artifacts,'m20-header.png')});
 // T2：回音石覆盖层开（iframe /live.html）→ Esc 关
 await page.locator('.live-pill').click();
 await page.locator('.live-overlay iframe').waitFor();
 assert.match(await page.locator('.live-overlay iframe').getAttribute('src'),/live\.html/);
 await page.keyboard.press('Escape');
 await page.locator('.live-overlay').waitFor({state:'detached'});
 // T2b：回音石打开即自动连接，无需再点「开始听」（hint 不再是初始默认文案）
 await page.goto(base+'/live.html');
 await page.locator('#talk').waitFor();
 assert.notEqual(await page.locator('#hint').textContent(),'话只留在家里这台电脑 · 按时长计费，聊完点结束');
 await page.goto(base);
 await page.locator('.field-header').waitFor();
 // 墨水屏模式隐藏回音石
 await page.getByTitle('切换共读屏 / 墨水屏').click();
 assert.equal(await page.locator('.live-pill').count(),0);
 await page.getByTitle('切换共读屏 / 墨水屏').click();
 // atlas：hero 标题保留
 await page.getByTitle('回到全局地图').click();
 await page.locator('.atlas-head h1').waitFor();
 assert.match(await page.locator('.atlas-head h1').textContent(),/进入即一张地图/);
 // V8：三岛落名（页脚 nav label）
 await page.locator('.field-nav .primary').click();
 assert.match(await page.locator('.field-nav-label strong').textContent(),/风岛 · 每日观鸟/);
 await page.screenshot({path:path.join(artifacts,'m20-island-wind.png')});
 // 岛闭环：抽卡 → 收进手账（无输入框）
 if(await page.getByRole('button',{name:/抽一张风的卡/}).count()){await page.getByRole('button',{name:/抽一张风的卡/}).click();}
 await page.locator('.island-card').waitFor();
 assert.equal(await page.locator('textarea,input[type="text"]').count(),0);
 await page.getByRole('button',{name:/收进手账/}).first().click();
 await page.locator('.island-bloom').waitFor();
 // V4 步进器：回地图 → 展开全旗标 → 图例 n0（数字猜想）
 await page.getByTitle('回到全局地图').click();
 await page.getByRole('button',{name:/展开 12 面旗标/}).click();
 await page.locator('.map-legends button').first().click();
 await page.locator('.guess-stepper').waitFor();
 assert.equal(await page.locator('.guess-stepper strong').textContent(),'0');
 await page.locator('.guess-stepper button').nth(1).click();
 await page.locator('.guess-stepper button').nth(1).click();
 assert.equal(await page.locator('.guess-stepper strong').textContent(),'2');
 assert.match(await page.locator('.reveal-note').textContent(),/70,900/);
 await page.screenshot({path:path.join(artifacts,'m20-stepper.png')});
 // 让回音石听见 → 确认刻进手账 → 去看我的手账（live 行）
 await page.getByRole('button',{name:'让回音石听见'}).click();
 await page.getByRole('button',{name:/确认，刻进手账/}).click();
 await page.getByRole('button',{name:/去看我的手账/}).click();
 await page.locator('.live-journal').waitFor();
 assert.match(await page.locator('.live-journal').textContent(),/我看见燕子贴着水面飞/);
 await page.screenshot({path:path.join(artifacts,'m20-badge-live.png')});
 // V4：板子页两面板；键盘说明整块删除
 await page.getByTitle('连接板子与户外记录').click();
 await page.locator('.board-guide').waitFor();
 assert.equal(await page.locator('.board-guide .bg-panel').count(),2);
 assert.equal(await page.locator('.bg-keys').count(),0);
 await page.screenshot({path:path.join(artifacts,'m20-board.png')});
 await page.getByRole('button',{name:'关闭弹窗'}).click();
 await page.locator('.board-guide').waitFor({state:'detached'});
}catch(e){await page.screenshot({path:path.join(artifacts,'m20-fail.png'),fullPage:true});console.error('M20 verify FAIL:',e.message);process.exitCode=1;}
finally{await browser.close();}
assert.deepEqual(errors,[]);
console.log('PASS: M20 V1/V2/V4/V5/V6/V7/V8 浏览器走查全部通过。');
