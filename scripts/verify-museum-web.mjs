// M17 墨水屏博物馆验收：风→封面→中键顺序翻完 18 页（无猜想门）→结尾→回字堆；
// 逛过即实心；封面点旗标跳页；上键回看；一屏一事；移动溢出；JS 零错。
import {chromium} from 'playwright';
import fs from 'node:fs';
const BASE='http://localhost:5173';
const shots='/tmp/field-shots';fs.mkdirSync(shots,{recursive:true});
const errors=[];
const browser=await chromium.launch();
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});
const log=(...a)=>console.log(...a);
const ok=()=>page.locator('.eink-keys .ok').click();
const up=()=>page.locator('.eink-keys button').nth(0).click();
const down=()=>page.locator('.eink-keys button').nth(1).click();
async function overflow(label){const r=await page.evaluate(()=>{const de=document.documentElement;return {scrollW:de.scrollWidth,clientW:de.clientWidth};});log(`[overflow ${label}] scrollW=${r.scrollW} clientW=${r.clientW}`);if(r.scrollW>r.clientW+2)throw new Error('horizontal overflow '+label);}
async function einkSelect(target){
 for(let i=0;i<4;i++){
  const top=await page.locator('.eink-pile span i').last().innerText();
  if(top===target)return;
  await down();await page.waitForTimeout(120);
 }
 throw new Error('cannot select '+target);
}
const micro=()=>page.locator('.eink-body .micro').innerText().catch(()=>'');

await page.goto(BASE,{waitUntil:'networkidle'});
await page.waitForSelector('.stack-page');
await page.locator('.field-controls button').nth(0).click();
await page.waitForSelector('.eink-frame');
// 字堆→风→封面
await einkSelect('风');
await ok();await page.waitForTimeout(200);
if(await page.locator('.eink-pop-char').innerText()!=='风')throw new Error('pop should be 风');
await ok();await page.waitForTimeout(300);
await page.waitForSelector('.eink-map');
if(await page.locator('.eink-map .eink-stop').count()!==18)throw new Error('expected 18 story stops');
if(!(await page.locator('.eink-body h2').innerText()).includes('燕鸥的2个夏天'))throw new Error('cover title wrong');
log('cover:',await page.locator('.eink-body h2').innerText());
await overflow('museum cover');
await page.screenshot({path:shots+'/museum-cover.png',fullPage:true});
// 中键开始读 → 第一页
await ok();await page.waitForTimeout(250);
if(!(await micro()).includes('1/18'))throw new Error('first page should be 1/18, got '+await micro());
log('page1:',await page.locator('.eink-body h2').innerText());
await page.screenshot({path:shots+'/museum-page1.png',fullPage:true});
// 上键回看 → 封面；下键再进 → 第一页
await up();await page.waitForTimeout(250);
await page.waitForSelector('.eink-map');
if(!(await page.locator('.eink-body h2').innerText()).includes('燕鸥的2个夏天'))throw new Error('up from page1 should return to cover');
await down();await page.waitForTimeout(250);
if(!(await micro()).includes('1/18'))throw new Error('down from cover should enter page1');
log('up/down cover↔page1 ok');
// 顺序翻完 18 页（fact 分段会重复页码），无猜想门
const seen=[];
for(let i=0;i<80;i++){
 const m=(await micro()).match(/(\d+)\/18/);
 if(m){const n=Number(m[1]);if(n!==seen[seen.length-1])seen.push(n);}
 if((await micro()).includes('THE END'))break;
 if(await page.locator('.eink-clues,.eink-stepper,.eink-steps').count())throw new Error('guess gate should not exist in story flow');
 await ok();await page.waitForTimeout(110);
}
if(!(await micro()).includes('THE END'))throw new Error('story never reached END');
if(seen.join(',')!==Array.from({length:18},(_,i)=>i+1).join(','))throw new Error('story order broken: '+seen);
log('walked 1..18 → END:',await page.locator('.eink-body h2').innerText());
await page.screenshot({path:shots+'/museum-end.png',fullPage:true});
await overflow('museum end');
// 结尾中键回字堆
await ok();await page.waitForTimeout(250);
await page.waitForSelector('.eink-pile');
// 逛过即实心：回封面，18 点全实心
await einkSelect('风');await ok();await ok();await page.waitForTimeout(300);
const solid=await page.locator('.eink-map .eink-stop circle[fill="#1d241a"][r="5"]').count();
log('cover solid visited:',solid);
if(solid!==18)throw new Error('all visited stops should be solid, got '+solid);
await page.screenshot({path:shots+'/museum-cover-solid.png',fullPage:true});
// 封面点旗标跳页（第 6 点 → 6/18）
await page.locator('.eink-map .eink-stop').nth(5).click();await page.waitForTimeout(250);
if(!(await micro()).includes('6/18'))throw new Error('flag click should jump to page 6, got '+await micro());
log('flag click → page6:',await page.locator('.eink-body h2').innerText());
// 上键回看一页
await up();await page.waitForTimeout(250);
if(!(await micro()).includes('5/18'))throw new Error('up should go to page 5, got '+await micro());
log('up → page5 ok');
await overflow('museum story page');
log('JS errors:',errors.length?errors:'none');
if(errors.length)throw new Error('JS errors present');
await browser.close();
log('MUSEUM WEB PASS');