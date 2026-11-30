import {chromium} from 'playwright';
import fs from 'node:fs';
const BASE='http://localhost:5173';
const shots='/tmp/field-shots';fs.mkdirSync(shots,{recursive:true});
const errors=[];
const browser=await chromium.launch();
const log=(...a)=>console.log(...a);
function watch(page){page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});}
async function overflow(page,label){const r=await page.evaluate(()=>{const de=document.documentElement;return {scrollW:de.scrollWidth,clientW:de.clientWidth};});log(`[overflow ${label}] scrollW=${r.scrollW} clientW=${r.clientW}`);if(r.scrollW>r.clientW+2)throw new Error('horizontal overflow '+label);}

// ── web leg (desktop): rail → sun arc → latitude → observation loop ──
const desk=await browser.newContext({viewport:{width:1280,height:900}});
const page=await desk.newPage();watch(page);
await page.goto(BASE,{waitUntil:'networkidle'});
await page.getByRole('button',{name:'窗边站 · 今天'}).click();
await page.waitForSelector('.station-page');
if(await page.locator('.sun-arc').count()!==1)throw new Error('sun arc missing');
const day30=await page.locator('.station-data strong').first().innerText();
log('daylight 30N:',day30,'season cell:',await page.locator('.station-data strong').nth(1).innerText());
await page.getByRole('button',{name:'华北 40°N'}).click();
const day40=await page.locator('.station-data strong').first().innerText();
log('daylight 40N:',day40);
if(day40===day30)throw new Error('latitude change did not alter daylight');
await page.getByRole('button',{name:'长江流域 30°N'}).click();
const taskTitle=await page.locator('.station-task h2').innerText();
const question=await page.locator('.station-question').innerText();
log('task:',taskTitle,'question:',question);
if(!taskTitle.includes('窗'))throw new Error('season task missing');
await page.getByRole('button',{name:'写下来'}).click();
await page.getByLabel('窗边的发现').fill('窗外有一只鸟在叫，声音很亮。');
await page.waitForSelector('.station-task .clue-confirm');
const auto=await page.locator('.station-task .clue-confirm button.selected').innerText();
log('auto clue:',auto);
if(auto!=='听见了声音')throw new Error('expected sound clue, got '+auto);
await page.getByRole('button',{name:'收进今天的窗边记录'}).click();
await page.waitForSelector('.station-records article');
const savedQuote=await page.locator('.station-records article p').first().innerText();
const nextQ=await page.locator('.station-records article strong').innerText();
log('saved:',savedQuote,'|',nextQ);
if(!savedQuote.includes('声音很亮'))throw new Error('record quote missing');
const carried=await page.locator('.station-question').innerText();
if(!nextQ.includes(carried))throw new Error('carried question not synced: '+carried+' vs '+nextQ);
await page.getByRole('button',{name:'带着这一问再看一次'}).click();
await page.waitForTimeout(300);
await overflow(page,'station web desktop');
await page.screenshot({path:shots+'/station-web.png',fullPage:true});
await desk.close();

// ── e-ink leg (mobile): same station, two static screens ──
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
const m=await ctx.newPage();watch(m);
await m.goto(BASE,{waitUntil:'networkidle'});
await m.getByRole('button',{name:'窗边站 · 今天'}).click();
await m.waitForSelector('.station-page');
await overflow(m,'station web mobile');
await m.screenshot({path:shots+'/station-mobile.png',fullPage:true});
await m.locator('.field-controls button').nth(0).click(); // 墨水屏
await m.waitForSelector('.eink-frame');
const bezel=await m.locator('.eink-bezel').innerText();
log('eink bezel:',bezel.replace(/\n/g,' '));
if(!bezel.includes('1/2')||!bezel.includes('窗边站'))throw new Error('station eink bezel wrong');
if(await m.locator('.eink-sunarc').count()!==1)throw new Error('eink sun arc missing');
log('eink daylight:',await m.locator('.eink-data strong').innerText());
await overflow(m,'station eink screen0');
await m.screenshot({path:shots+'/station-eink-0.png',fullPage:true});
await m.locator('.eink-keys .ok').click();
await m.waitForSelector('.eink-reveal');
log('eink screen2 task:',await m.locator('.eink-body h2').innerText(),'question:',await m.locator('.eink-reveal').innerText());
const hint=await m.locator('.eink-hint').last().innerText();
if(!hint.includes('BOOT'))throw new Error('record hint missing');
await overflow(m,'station eink screen1');
await m.screenshot({path:shots+'/station-eink-1.png',fullPage:true});
await m.locator('.eink-keys .ok').click();
await m.waitForSelector('.eink-map');
log('back to atlas after station: ok');
// keyboard path: up/down flip, enter advances
await m.locator('.field-controls button').nth(0).click(); // back to web
await m.getByRole('button',{name:'窗边站 · 今天'}).click();
await m.waitForSelector('.station-page');
await m.locator('.field-controls button').nth(0).click();
await m.waitForSelector('.eink-sunarc');
await m.locator('.eink-body').click({position:{x:5,y:5}});
await m.keyboard.press('ArrowDown');
await m.waitForSelector('.eink-reveal');
await m.keyboard.press('Enter');
await m.waitForSelector('.eink-map');
log('keyboard flip + enter: ok');
log('JS errors:',errors.length?errors:'none');
if(errors.length)throw new Error('JS errors present');
await browser.close();
log('STATION PASS');