import {chromium} from 'playwright';
const BASE='http://localhost:5173';
const errors=[];const shots='/tmp/field-shots';
import fs from 'node:fs';fs.mkdirSync(shots,{recursive:true});
const browser=await chromium.launch();
async function newPage(w,h){const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const page=await ctx.newPage();page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});return {ctx,page};}
const log=(...a)=>console.log(...a);
async function overflow(page,label){const r=await page.evaluate(()=>{const de=document.documentElement;const bad=[];document.querySelectorAll('body *').forEach(el=>{if(el.closest('svg'))return;const b=el.getBoundingClientRect();if(b.width>0&&(b.right>de.clientWidth+2||b.left<-2)&&getComputedStyle(el).position!=='fixed'){const s=String(el.className);bad.push(el.tagName+'.'+s.slice(0,50)+' right='+Math.round(b.right));}});return {scrollW:de.scrollWidth,clientW:de.clientWidth,bad:bad.slice(0,8)};});log(`[overflow ${label}] scrollW=${r.scrollW} clientW=${r.clientW}`,r.bad.length?r.bad:'clean');return r;}
async function writeText(page,scope,text){const s=scope?scope:page;const toggle=s.getByRole('button',{name:'写下来'});if(await toggle.count())await toggle.first().click();await s.locator('textarea').first().fill(text);}

// ---------- desktop web mode ----------
{
const {ctx,page}=await newPage(1440,900);
await page.goto(BASE,{waitUntil:'networkidle'});
await page.waitForSelector('.stack-page');
log('landing stack:',await page.locator('.stack-hint').innerText());
await page.screenshot({path:shots+'/00-stack-desktop.png',fullPage:true});
await overflow(page,'desktop stack');
await page.locator('.field-nav .secondary.icon-only').click();
await page.waitForSelector('.atlas-head h1');
log('atlas h1:',await page.locator('.atlas-head h1').innerText());
await page.screenshot({path:shots+'/01-atlas-desktop.png',fullPage:true});
await overflow(page,'desktop atlas');
// clean map: 5 stops, no legends
log('clean stops:',await page.locator('.route-map .map-stop').count(),'legends:',await page.locator('.map-legends').count());
// toggle 18 flags
await page.getByRole('button',{name:'展开 18 面旗标'}).click();
log('full flags:',await page.locator('.route-map .map-stop').count(),'legend chips:',await page.locator('.map-legends button').count());
await page.screenshot({path:shots+'/02-atlas-full.png',fullPage:true});
await page.getByRole('button',{name:'只看 4 个停留点'}).click();
// click stop 01 via map label
await page.locator('.route-map .map-stop').first().click();
await page.waitForSelector('.story-page');
log('story head:',await page.locator('.story-head h1').innerText());
await page.screenshot({path:shots+'/03-story-n2.png',fullPage:true});
await overflow(page,'desktop story');
// guess flow: n2 guess kind?
const numberInput=page.locator('.guess-number input');
if(await numberInput.count()){await numberInput.fill('70000');}
else{const c=page.locator('.choice-list button').first();if(await c.count())await c.click();}
await writeText(page,page.locator('.question-card'),'我觉得它要飞很远很远，像绕地球一圈。');
await page.getByRole('button',{name:'让回音石听见'}).click();
await page.waitForSelector('.echo-note',{timeout:30000});
log('echo mode:',await page.locator('.echo-note .mode-label').innerText());
await page.getByRole('button',{name:'确认，刻进手账'}).click();
await page.waitForSelector('.saved-note');
log('saved stamp:',await page.locator('.stamp-label').innerText());
await page.screenshot({path:shots+'/04-story-saved.png',fullPage:true});
// next options -> jump to another stop
const opt=page.locator('.next-options button').first();
log('next option:',await opt.innerText());
await opt.click();await page.waitForSelector('.story-page');
log('jumped to:',await page.locator('.story-head h1').innerText());
// nav next through all curated pages
for(let i=0;i<12;i++){const label=await page.locator('.field-nav-label strong').innerText();const next=page.locator('.field-nav .primary');if(await next.isDisabled())break;await next.click();await page.waitForTimeout(250);log('nav →',label,'=>',await page.locator('.field-nav-label strong').innerText());}
await page.screenshot({path:shots+'/05-last-page.png',fullPage:true});
// gallery page
await page.locator('.field-nav .secondary').first().click(); // prev page; gallery reached via atlas below
await page.goto(BASE,{waitUntil:'networkidle'});
await page.locator('.field-nav .secondary.icon-only').click();
await page.getByRole('button',{name:'绘风图鉴'}).click();
await page.waitForSelector('.gallery-page');
log('sil cards:',await page.locator('.sil-card').count(),'swatches:',await page.locator('.swatch').count(),'motifs:',await page.locator('.motif-grid figure').count());
await page.screenshot({path:shots+'/06-gallery.png',fullPage:true});
await overflow(page,'desktop gallery');
// coread play loop
await page.locator('.field-nav .secondary.icon-only').click();
await page.getByRole('button',{name:'窗边共读 · 捕猎'}).click();
await page.waitForSelector('.coread-plate');
await page.locator('.choice-list button').first().click();
await page.getByRole('button',{name:'让回音石听见'}).click();
await page.waitForSelector('.echo-note');
await page.getByRole('button',{name:/确认，显影并翻到下一段/}).click();
await page.waitForTimeout(400);
log('coread advanced to fragment:',await page.locator('.plate-topline .micro').innerText());
await page.screenshot({path:shots+'/07-coread.png',fullPage:true});
// race loop: start, tap to finish, reflect, save
await page.locator('.field-nav .secondary.icon-only').click();
await page.getByRole('button',{name:'一起跑一场'}).click();
await page.waitForSelector('.motion-page');
await page.getByRole('button',{name:'用手机体验'}).click();
await page.locator('.big-action').first().click(); // 开始手机体验
for(let i=0;i<26;i++){if(await page.locator('.motion-reflection').count())break;await page.locator('.big-action').first().click();await page.waitForTimeout(300);}
await page.waitForSelector('.motion-reflection',{timeout:8000});
log('race finished, peak:',await page.locator('.speed-hero strong').innerText());
await writeText(page,page.locator('.motion-reflection'),'手臂有点酸，但节奏越来越快，像小鼓点。');
await page.getByRole('button',{name:'把我的感受收进路牌'}).click();
log('race saved:',await page.getByRole('button',{name:'已经收进路牌'}).count());
await page.screenshot({path:shots+'/08-race.png',fullPage:true});
await overflow(page,'desktop race');
// listen loop (match mode)
await page.locator('.field-nav .secondary.icon-only').click();
await page.getByRole('button',{name:'声音猜想'}).click();
await page.waitForSelector('.sound-game-page');
await page.locator('.darkroom .sound-play').click();
await page.waitForTimeout(1600);
await page.locator('.bird-options button').first().click();
await page.getByRole('button',{name:'确认我的猜想'}).click();
await page.waitForSelector('.guess-result');
log('listen result:',await page.locator('.guess-result').innerText());
const again=page.getByRole('button',{name:/带着新线索，再听一次/});
if(await again.count()){await again.click();await page.locator('.darkroom .sound-play').click();await page.waitForTimeout(1600);await page.locator('.bird-options button').first().click();await page.getByRole('button',{name:'确认我的猜想'}).click();}
await page.waitForSelector('.revealed-bird',{timeout:8000}).catch(()=>log('WARN: no reveal after 2 tries'));
if(await page.locator('.revealed-bird').count()){log('revealed:',await page.locator('.revealed-bird h2').innerText());await page.getByRole('button',{name:'收下这张声音底片'}).click();log('listen saved:',await page.getByRole('button',{name:'声音已收进路牌'}).count());}
await page.screenshot({path:shots+'/09-listen.png',fullPage:true});
// badge page + export
await page.locator('.field-nav .secondary.icon-only').click();
await page.getByRole('button',{name:'我的手账'}).click();
await page.waitForSelector('.memory-page');
await page.screenshot({path:shots+'/10-badge.png',fullPage:true});
const dl=page.waitForEvent('download',{timeout:8000}).catch(()=>null);
await page.getByRole('button',{name:'导出全部手记'}).click();
const d=await dl;log('badge export:',d?await d.suggestedFilename():'no download triggered');
// sound mute toggle
await page.locator('.field-controls button').nth(1).click();
log('mute label now:',await page.locator('.field-controls button').nth(1).innerText());
await page.locator('.field-controls button').nth(1).click();
// sources modal
await page.locator('.field-controls button').nth(3).click();
await page.waitForSelector('.modal .source-list');
log('sources articles:',await page.locator('.source-list article').count());
await page.keyboard.press('Escape');
// device sheet
await page.locator('.field-controls button').nth(2).click();
await page.waitForSelector('.modal .outdoor-page');
log('device sheet ok');
await page.screenshot({path:shots+'/11-device-sheet.png'});
await page.keyboard.press('Escape');
// reset modal cancel
await page.locator('.field-controls button').nth(4).click();
await page.waitForSelector('.modal');
await page.getByRole('button',{name:'保留这段旅程'}).click();
log('reset cancelled ok');
await ctx.close();
}

// ---------- eink mode desktop ----------
{
const {ctx,page}=await newPage(1440,900);
await page.goto(BASE,{waitUntil:'networkidle'});
await page.locator('.field-controls button').nth(0).click();
await page.waitForSelector('.eink-frame');
log('eink bezel:',await page.locator('.eink-bezel').innerText());
// 字堆→风→封面（确定性选字：牌顶＝最后 span，▼ 拨动）
for(let i=0;i<4;i++){const top=await page.locator('.eink-pile span i').last().innerText();if(top==='风')break;await page.locator('.eink-keys button').nth(1).click();await page.waitForTimeout(120);}
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(200);
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(300);
await page.waitForSelector('.eink-map');
log('eink wind → cover');
await page.screenshot({path:shots+'/12-eink-cover.png',fullPage:true});
// 中键顺序翻完 18 页 → 结尾 → 回字堆（无猜想门）
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(250);
const seen=[];
for(let i=0;i<80;i++){
 const micro=await page.locator('.eink-body .micro').innerText().catch(()=>'');
 if(micro.includes('THE END'))break;
 const m=micro.match(/(\d+)\/18/);if(m){const n=Number(m[1]);if(n!==seen[seen.length-1])seen.push(n);}
 await page.locator('.eink-keys .ok').click();await page.waitForTimeout(100);
}
if(seen.join(',')!==Array.from({length:18},(_,i)=>i+1).join(','))throw new Error('eink story order broken: '+seen);
log('eink story 1..18 → END');
await page.screenshot({path:shots+'/13-eink-end.png',fullPage:true});
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(250);
await page.waitForSelector('.eink-pile');
await page.keyboard.press('ArrowDown');await page.waitForTimeout(150);
await page.keyboard.press('ArrowUp');await page.waitForTimeout(150);
// 导航走到各玩法站（墨水屏同款）
async function navTo(sub,max=30){for(let i=0;i<max;i++){const t=await page.locator('.eink-bezel span').last().innerText();if(t.includes(sub))return t;const b=page.locator('.field-nav .primary');if(await b.isDisabled())break;await b.click();await page.waitForTimeout(180);}throw new Error('nav never reached '+sub);}
await page.locator('.field-nav .secondary.icon-only').click();await page.waitForTimeout(200); // 封面
log('eink nav →',await navTo('共读'));
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(200);
await page.locator('.eink-choices button').first().click();
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(200);
log('eink coread reveal:',await page.locator('.eink-reveal').innerText());
await page.screenshot({path:shots+'/14-eink-coread.png',fullPage:true});
log('eink nav →',await navTo('运动会'));
for(let i=0;i<5;i++){await page.locator('.eink-keys .ok').click();await page.waitForTimeout(250);}
log('eink race speed:',await page.locator('.eink-data strong').innerText(),'lanes:',await page.locator('.eink-lanes>div').count());
await page.screenshot({path:shots+'/19-eink-race.png',fullPage:true});
log('eink nav →',await navTo('声音'));
await page.locator('.eink-play').click();await page.waitForTimeout(1600);
await page.locator('.eink-sils button').first().click();
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(200);
log('eink listen reveal:',await page.locator('.eink-reveal').innerText());
await page.screenshot({path:shots+'/20-eink-listen.png',fullPage:true});
log('eink nav →',await navTo('手账'));
await page.locator('.eink-keys .ok').click();await page.waitForTimeout(200);
const dl2=page.waitForEvent('download',{timeout:6000}).catch(()=>null);
await page.locator('.eink-keys .ok').click();
const d2=await dl2;log('eink badge export:',d2?await d2.suggestedFilename():'none');
log('eink nav →',await navTo('图鉴'));
await page.screenshot({path:shots+'/14-eink-gallery.png',fullPage:true});
await ctx.close();
}

// ---------- mobile 390x844 ----------
{
const {ctx,page}=await newPage(390,844);
await page.goto(BASE,{waitUntil:'networkidle'});
await page.waitForSelector('.stack-page');
await page.screenshot({path:shots+'/15a-mobile-stack.png',fullPage:true});
await overflow(page,'mobile stack');
await page.locator('.field-nav .secondary.icon-only').click();
await page.waitForSelector('.route-map');
await page.screenshot({path:shots+'/15-mobile-atlas.png',fullPage:true});
await overflow(page,'mobile atlas');
await page.locator('.route-map .map-stop').first().click();
await page.waitForSelector('.story-page');
// M17：顺序翻页条无门——不答题也能一直读下去
await page.waitForSelector('.story-flow');
log('story flow:',await page.locator('.story-flow .micro').innerText());
const beforeTitle=await page.locator('.story-head h1').innerText();
await page.locator('.story-flow .primary').click();
await page.waitForSelector('.story-page');
const afterTitle=await page.locator('.story-head h1').innerText();
if(beforeTitle===afterTitle)throw new Error('story-flow next should advance without answering');
log('story-flow no-gate next:',beforeTitle,'→',afterTitle);
await page.screenshot({path:shots+'/16-mobile-story.png',fullPage:true});
await overflow(page,'mobile story');
// header controls reachable
const hc=await page.locator('.field-controls').boundingBox();log('mobile controls box:',JSON.stringify(hc));
// eink on mobile
await page.locator('.field-controls button').nth(0).click();
await page.waitForSelector('.eink-frame');
await page.screenshot({path:shots+'/17-mobile-eink.png',fullPage:true});
await overflow(page,'mobile eink');
const body=await page.locator('.eink-body').boundingBox();log('eink body box:',JSON.stringify(body),'ratio',(body.height/body.width).toFixed(2));
// gallery mobile
await page.locator('.field-controls button').nth(0).click();
await page.locator('.field-nav .secondary.icon-only').click();
await page.getByRole('button',{name:'绘风图鉴'}).click();
await page.waitForSelector('.gallery-page');
await page.screenshot({path:shots+'/18-mobile-gallery.png',fullPage:true});
await overflow(page,'mobile gallery');
await ctx.close();
}
log('JS errors:',errors.length?errors:'none');
await browser.close();
if(errors.length)throw new Error('JS errors: '+errors.join(' | '));
log('FIELD PASS');