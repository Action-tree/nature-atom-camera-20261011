// M16+M17 字堆入口验收：三牌（风火云）上下拨动主动选字→弹出→进世界；火岛六卡集齐→结尾→回字堆→再逛；
// 风→燕鸥封面→中键顺序翻完 18 页→结尾→回字堆；逛过实心；reload 持久；墨水屏同款；移动溢出；JS 零错。
import {chromium} from 'playwright';
import fs from 'node:fs';
import {STORY_PAGES} from '../src/storyBook.js';
const BASE='http://localhost:5173';
const shots='/tmp/field-shots';fs.mkdirSync(shots,{recursive:true});
const errors=[];
const browser=await chromium.launch();
const log=(...a)=>console.log(...a);
const THREE=['风','火','云'];
function watch(page){page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});}
async function overflow(page,label){const r=await page.evaluate(()=>{const de=document.documentElement;return {scrollW:de.scrollWidth,clientW:de.clientWidth};});log(`[overflow ${label}] scrollW=${r.scrollW} clientW=${r.clientW}`);if(r.scrollW>r.clientW+2)throw new Error('horizontal overflow '+label);}
const topChar=p=>p.locator('.stack-card i').last().innerText();
const popChar=p=>p.locator('.pop-char').innerText();
// 墨水屏确定性选字：牌顶＝最后一个 span；▼ 拨到目标（≤3 次）。
async function einkSelect(page,target){
 for(let i=0;i<4;i++){
  const top=await page.locator('.eink-pile span i').last().innerText();
  if(top===target)return;
  await page.locator('.eink-keys button').nth(1).click();await page.waitForTimeout(120);
 }
 throw new Error('eink cannot select '+target);
}
const einkOk=p=>p.locator('.eink-keys .ok').click();
// 顺序翻完故事：记录页码（fact 分段会重复同页码），必须严格 1..18 后到 THE END。
async function walkStory(page){
 const seen=[];
 for(let i=0;i<80;i++){
  const micro=await page.locator('.eink-body .micro').innerText().catch(()=>'');
  if(micro.includes('THE END'))return seen;
  const m=micro.match(/(\d+)\/18/);
  if(m){const n=Number(m[1]);if(n!==seen[seen.length-1])seen.push(n);}
  await einkOk(page);await page.waitForTimeout(110);
 }
 throw new Error('story never reached END');
}

// ---------- desktop web ----------
{
const ctx=await browser.newContext({viewport:{width:1440,height:900}});
const page=await ctx.newPage();watch(page);
await page.goto(BASE,{waitUntil:'networkidle'});
await page.waitForSelector('.stack-page');
if(await page.locator('.stack-card').count()!==3)throw new Error('pile must show 3 char cards');
const cards=await page.locator('.stack-card i').allInnerTexts();
if(cards.join('')!=='风火云'&&new Set(cards).size!==3)throw new Error('pile chars wrong: '+cards);
log('landing pile:',cards.join(''),'hint:',await page.locator('.stack-hint').innerText());
await page.screenshot({path:shots+'/stack-1-pile.png'});
await overflow(page,'stack pile');
// 上下拨动主动选字（循环）
await page.getByRole('button',{name:'下一个字'}).click();await page.waitForTimeout(120);
if(await topChar(page)!=='火')throw new Error('cycle down should select 火');
await page.getByRole('button',{name:'下一个字'}).click();await page.waitForTimeout(120);
if(await topChar(page)!=='云')throw new Error('cycle down should select 云');
await page.getByRole('button',{name:'下一个字'}).click();await page.waitForTimeout(120);
if(await topChar(page)!=='风')throw new Error('cycle should wrap to 风');
await page.getByRole('button',{name:'上一个字'}).click();await page.waitForTimeout(120);
if(await topChar(page)!=='云')throw new Error('cycle up should select 云');
log('manual cycle ok: 风→火→云→风→云');
// 弹出大字，弹出态仍可换字
await page.getByRole('button',{name:'弹出这个字'}).click();
await page.waitForSelector('.stack-pop');
if(await popChar(page)!=='云')throw new Error('pop should show 云');
await page.getByRole('button',{name:'下一个字'}).click();await page.waitForTimeout(120);
if(await popChar(page)!=='风')throw new Error('pop should follow cycle to 风');
await page.screenshot({path:shots+'/stack-2-pop.png'});
await overflow(page,'stack pop');
// 进火岛：拨到火→弹出→进去
await page.getByRole('button',{name:'下一个字'}).click();await page.waitForTimeout(120); // 火
await page.getByRole('button',{name:'进去看看'}).click();
await page.waitForSelector('.island-fire');
if(!(await page.locator('.island-stance').innerText()).includes('不点火'))throw new Error('fire safety stance missing');
await page.getByRole('button',{name:'抽一张火的卡'}).click();
await page.waitForSelector('.island-card');
const names=[await page.locator('.island-card h2').innerText()];
for(let i=0;i<5;i++){await page.getByRole('button',{name:'换一张'}).click();await page.waitForTimeout(140);names.push(await page.locator('.island-card h2').innerText());}
for(let i=1;i<names.length;i++)if(names[i]===names[i-1])throw new Error('fire adjacent repeat at '+i);
if(new Set(names).size!==6)throw new Error('six draws must collect all six roles');
if(await page.locator('.island-seen i.on').count()!==6)throw new Error('fire seen dots wrong');
log('fire six roles:',names.join('/'));
await page.screenshot({path:shots+'/stack-3-fire-card.png'});
await overflow(page,'fire island');
// 回答 → 收手账 → 声音版图
await page.getByRole('button',{name:'写下来'}).click();
await page.getByLabel('我的回答').fill('柴堆留缝，空气才进得去，像给火留的门。');
await page.getByRole('button',{name:'收进手账'}).click();
await page.waitForSelector('.island-bloom .nature-patch');
log('bloom:',await page.locator('.island-bloom span').innerText());
// 集齐后再抽＝结尾态，有明确出口
await page.getByRole('button',{name:'换一张'}).click();
await page.waitForSelector('.island-end');
if(!(await page.locator('.island-end').innerText()).includes('逛到底了'))throw new Error('island end missing');
await page.screenshot({path:shots+'/stack-4-fire-end.png'});
await page.locator('.island-end').getByRole('button',{name:'回字堆'}).click();
await page.waitForSelector('.stack-pop');
if(await popChar(page)!=='火')throw new Error('return to pile should keep 火 popped');
// 再进火岛＝结尾仍在；再逛一遍＝重新洗牌
await page.getByRole('button',{name:'进去看看'}).click();
await page.waitForSelector('.island-end');
await page.getByRole('button',{name:'再逛一遍'}).click();
await page.waitForSelector('.island-card');
if(await page.locator('.island-seen i.on').count()!==1)throw new Error('revisit should reset seen to 1');
log('fire end → return → revisit ok');
await page.locator('.island-side').getByRole('button',{name:'回字堆'}).click();
await page.waitForSelector('.stack-pop');
// 风→地图封面（弹出态直接换字）
await page.getByRole('button',{name:'上一个字'}).click();await page.waitForTimeout(120); // 风
if(await popChar(page)!=='风')throw new Error('cycle in pop should reach 风');
await page.getByRole('button',{name:'进去看看'}).click();
await page.waitForSelector('.route-map');
log('wind enters atlas ok');
await page.screenshot({path:shots+'/stack-5-wind-atlas.png'});
// 手账 zi tab
await page.getByRole('button',{name:'我的手账'}).click();
await page.getByRole('button',{name:/字卡·版图/}).click();
if(!(await page.locator('main').innerText()).includes('柴堆留缝'))throw new Error('zi answer not in journal');
log('journal zi tab ok');
// 持久化：reload 后字堆弹出状态仍在（风）
await page.reload({waitUntil:'networkidle'});
await page.waitForSelector('.stack-pop');
if(await popChar(page)!=='风')throw new Error('reload should keep popped 风');
log('after reload pop:',await popChar(page));
await ctx.close();
}

// ---------- eink mirror (mobile) ----------
{
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();watch(page);
await page.goto(BASE,{waitUntil:'networkidle'});
await page.waitForSelector('.stack-page');
await overflow(page,'mobile stack');
await page.locator('.field-controls button').nth(0).click();
await page.waitForSelector('.eink-frame');
if(await page.locator('.eink-pile span').count()!==3)throw new Error('eink pile must show 3');
await page.screenshot({path:shots+'/stack-6-eink-pile.png'});
// 火岛：选火→弹出→进岛→六卡→结尾→回字堆→再逛
await einkSelect(page,'火');
await einkOk(page);await page.waitForTimeout(200);
if(await page.locator('.eink-pop-char').innerText()!=='火')throw new Error('eink pop should be 火');
await einkOk(page);await page.waitForTimeout(250); // 进岛（邀请屏）
await einkOk(page);await page.waitForTimeout(250); // 抽第一张卡
await page.waitForSelector('.eink-body h2');
const enames=[await page.locator('.eink-body h2').innerText()];
for(let i=0;i<5;i++){await einkOk(page);await page.waitForTimeout(200);enames.push(await page.locator('.eink-body h2').innerText());}
if(new Set(enames).size!==6)throw new Error('eink fire six draws must collect all six');
for(let i=1;i<enames.length;i++)if(enames[i]===enames[i-1])throw new Error('eink fire adjacent repeat');
if(!(await page.locator('.eink-body .micro').innerText()).includes('6/6'))throw new Error('eink seen counter wrong');
log('eink fire cards:',enames.join('/'));
await einkOk(page);await page.waitForTimeout(250); // 结尾
if(!(await page.locator('.eink-body').innerText()).includes('逛到底了'))throw new Error('eink island end missing');
await page.screenshot({path:shots+'/stack-7-eink-fire-end.png'});
await einkOk(page);await page.waitForTimeout(250); // 回字堆
await page.waitForSelector('.eink-pile');
// 再进火岛＝结尾；▼ 再逛一遍＝新卡
await einkSelect(page,'火');await einkOk(page);await einkOk(page);await page.waitForTimeout(250);
if(!(await page.locator('.eink-body').innerText()).includes('逛到底了'))throw new Error('eink revisit should show end');
await page.locator('.eink-keys button').nth(1).click();await page.waitForTimeout(250); // ▼ 再逛
await page.waitForSelector('.eink-body h2');
if(!(await page.locator('.eink-body .micro').innerText()).includes('1/6'))throw new Error('eink revisit reset wrong');
log('eink fire end → revisit ok');
await page.locator('.eink-keys button').nth(0).click();await page.waitForTimeout(200); // ▲ 回字堆
await page.waitForSelector('.eink-pile');
// 风→封面→顺序翻完 18 页→结尾→回字堆
await einkSelect(page,'风');await einkOk(page);await page.waitForTimeout(200);
await einkOk(page);await page.waitForTimeout(300);
await page.waitForSelector('.eink-map');
if(!(await page.locator('.eink-body h2').innerText()).includes('燕鸥的2个夏天'))throw new Error('eink cover title wrong');
if(await page.locator('.eink-map .eink-stop').count()!==18)throw new Error('expected 18 story stops');
await page.screenshot({path:shots+'/stack-8-eink-cover.png'});
await overflow(page,'mobile eink cover');
await einkOk(page);await page.waitForTimeout(250); // 第一页
const seen=await walkStory(page);
if(seen.join(',')!==Array.from({length:18},(_,i)=>i+1).join(','))throw new Error('story order broken: '+seen);
log('eink story walked 1..18 → END');
await page.screenshot({path:shots+'/stack-9-eink-end.png'});
await einkOk(page);await page.waitForTimeout(250); // 回字堆
await page.waitForSelector('.eink-pile');
// 逛过即实心：回封面数实心点
await einkSelect(page,'风');await einkOk(page);await einkOk(page);await page.waitForTimeout(300);
const solid=await page.locator('.eink-map .eink-stop circle[fill="#1d241a"][r="5"]').count();
log('cover solid visited:',solid);
if(solid!==18)throw new Error('all 18 visited stops should be solid, got '+solid);
await page.screenshot({path:shots+'/stack-10-eink-cover-solid.png'});
await overflow(page,'mobile eink cover solid');
// reload 持久（回到 web 模式，字堆状态仍在）
await page.reload({waitUntil:'networkidle'});
await page.waitForSelector('.stack-page');
if(await topChar(page)!=='风')throw new Error('reload should keep 风 selected');
log('eink reload persistence ok');
await ctx.close();
}
log('JS errors:',errors.length?errors:'none');
if(errors.length)throw new Error('JS errors present');
await browser.close();
log('STACK PASS');