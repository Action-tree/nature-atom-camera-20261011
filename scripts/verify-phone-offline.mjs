// M16+M17 真浏览器验收单文件离线镜像：file:// + 断网，风→封面→顺序读故事；火岛回答收手账；
// 声音猜想 data URL 鸟鸣断网可播；reload 手账持久；桌面溢出；JS 零错。
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const file='file://'+path.resolve('自然原子-手机离线版.html');
const shots='/tmp/field-shots';fs.mkdirSync(shots,{recursive:true});
const errors=[];
const ignore=/Fetch API|Failed to load resource|net::|URL scheme|ERR_INTERNET|ERR_NAME|Not allowed to load local resource/;
const browser=await chromium.launch();
const log=(...a)=>console.log(...a);
function watch(page){page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));page.on('console',m=>{if(m.type()==='error'&&!ignore.test(m.text()))errors.push('CONSOLE '+m.text());});}
async function overflow(page,label){const r=await page.evaluate(()=>{const de=document.documentElement;return {scrollW:de.scrollWidth,clientW:de.clientWidth};});log(`[overflow ${label}] scrollW=${r.scrollW} clientW=${r.clientW}`);if(r.scrollW>r.clientW+2)throw new Error('horizontal overflow '+label);}
const ok=p=>p.locator('.eink-keys .ok').click();
const down=p=>p.locator('.eink-keys button').nth(1).click();
async function einkSelect(page,target){
 for(let i=0;i<4;i++){
  const top=await page.locator('.eink-pile span i').last().innerText();
  if(top===target)return;
  await down(page);await page.waitForTimeout(120);
 }
 throw new Error('cannot select '+target);
}

const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
await ctx.setOffline(true);
const page=await ctx.newPage();watch(page);
await page.goto(file,{waitUntil:'load'});
await page.waitForSelector('.field-header');
log('offline mirror booted, notice:',await page.locator('div[role="status"]').first().innerText());
await page.waitForSelector('.stack-page');
await page.locator('.field-controls button').nth(0).click();
await page.waitForSelector('.eink-frame');
// 风→封面→顺序读故事（断网纯本地）
await einkSelect(page,'风');
await ok(page);await page.waitForTimeout(200);
await ok(page);await page.waitForTimeout(300);
await page.waitForSelector('.eink-map');
if(await page.locator('.eink-map .eink-stop').count()!==18)throw new Error('expected 18 story stops');
await overflow(page,'offline eink cover');
await page.screenshot({path:shots+'/phone-offline-cover.png',fullPage:true});
await ok(page);await page.waitForTimeout(250);
const pages=[];
for(let i=0;i<12;i++){
 const m=(await page.locator('.eink-body .micro').innerText().catch(()=>'')).match(/(\d+)\/18/);
 if(m){const n=Number(m[1]);if(n!==pages[pages.length-1])pages.push(n);}
 await ok(page);await page.waitForTimeout(110);
}
if(pages[0]!==1||pages.length<4)throw new Error('offline story should read sequentially, got '+pages);
log('offline story pages read:',pages.join(','));
await page.screenshot({path:shots+'/phone-offline-story.png',fullPage:true});
// 火岛回答收手账（断网本地留存）
await page.locator('.field-header .brand').click();await page.waitForTimeout(250); // 回字堆
await page.waitForSelector('.eink-pile');
await einkSelect(page,'火');
await ok(page);await page.waitForTimeout(200);
await ok(page);await page.waitForTimeout(250); // 进岛邀请
await ok(page);await page.waitForTimeout(250); // 抽第一张卡
await page.waitForSelector('.eink-body h2');
await page.getByRole('button',{name:'写下来'}).click();
await page.getByLabel('我的回答').fill('离线也在火岛留下了一句话。');
await page.getByRole('button',{name:'收进手账'}).click();
await page.waitForTimeout(250);
if(await page.locator('.eink-body .nature-patch').count()!==1)throw new Error('offline bloom patch missing');
log('offline island answer saved');
await page.screenshot({path:shots+'/phone-offline-island.png',fullPage:true});
// 回共读屏：声音猜想（data URL 鸟鸣断网可播）
await page.locator('.field-controls button').nth(0).click();
await page.locator('.field-nav .secondary.icon-only').click(); // 回地图页才有玩法站入口
await page.getByRole('button',{name:'声音猜想'}).click();
await page.waitForSelector('.sound-play');
await page.locator('.sound-play').click();
await page.waitForTimeout(1500);
const t=await page.evaluate(()=>{const a=document.querySelector('audio');return a?{src:a.src.slice(0,20),time:a.currentTime}:null;});
log('audio offline:',JSON.stringify(t));
if(!t||!t.src.startsWith('data:')||t.time<=0)throw new Error('bird clip did not play offline');
await overflow(page,'offline listen');
await page.screenshot({path:shots+'/phone-offline-listen.png',fullPage:true});
// 持久化：reload 后手账仍在
await page.reload({waitUntil:'load'});
await page.waitForSelector('.field-header');
await page.locator('.field-nav .secondary.icon-only').click();
await page.getByRole('button',{name:'我的手账'}).click();
await page.waitForSelector('.memory-page');
await page.locator('.memory-tabs button',{hasText:'字卡·版图'}).click(); // 岛回答存在 zi 类目，默认页签是迁徙手记
const bodyText=await page.locator('main').innerText();
if(!bodyText.includes('离线也在火岛留下了一句话'))throw new Error('journal not persisted across reload');
log('journal persisted across reload: ok');
await ctx.close();

const desk=await browser.newContext({viewport:{width:1280,height:900}});
await desk.setOffline(true);
const d=await desk.newPage();watch(d);
await d.goto(file,{waitUntil:'load'});
await d.waitForSelector('.field-header');
await overflow(d,'offline desktop stack');
await d.screenshot({path:shots+'/phone-offline-desktop.png',fullPage:false});
await desk.close();
log('JS errors:',errors.length?errors:'none');
if(errors.length)throw new Error('JS errors present');
await browser.close();
log('PHONE OFFLINE PASS');