// M21-T3：回音石伴生栏与父页面双向协议；不请求麦克风、不连真实上游。
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=process.env.M21_BASE||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--disable-audio-output']});
try{
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/live.html',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><body>mock live<script>
 window.received=[];parent.postMessage({type:'live.hello'},'*');
 window.addEventListener('message',e=>{if(e.data?.type==='context'){window.received.push(e.data.context);parent.postMessage({type:'context.received',context:e.data.context},'*');}});
 </script></body></html>`}));
 await page.goto(base);await page.locator('.field-header').waitFor();
 await page.getByRole('button',{name:'回到字堆'}).click();await page.locator('.stack-page').waitFor();
 await page.getByRole('button',{name:'回音石',exact:true}).click();
 await page.locator('.live-companion').waitFor({timeout:3000});
 assert.equal(await page.locator('.live-overlay').count(),0);
 assert.equal(await page.locator('.stack-page').count(),1);
 await page.waitForFunction(()=>{const f=document.querySelector('.live-companion iframe');return f?.contentWindow?.received?.length>0;});
 let context=await page.locator('.live-companion iframe').evaluate(f=>f.contentWindow.received.at(-1));
 assert.equal(context.pageId,'stack');
 assert.ok(context.destinations.some(d=>d.pageId==='island-wind'));
 // 伴生栏打开时切字：语音角色与底部目的地必须以当前牌顶为准。
 await page.getByRole('button',{name:'下一个字'}).click();
 await page.waitForFunction(()=>document.querySelector('.live-companion iframe')?.contentWindow?.received?.at(-1)?.destinations?.some(d=>d.pageId==='island-fire'));
 context=await page.locator('.live-companion iframe').evaluate(f=>f.contentWindow.received.at(-1));
 assert.equal(context.charId,'火');
 assert.equal(context.subject,'fire');
 await page.getByRole('button',{name:'上一个字'}).click();
 await page.waitForFunction(()=>document.querySelector('.live-companion iframe')?.contentWindow?.received?.at(-1)?.destinations?.some(d=>d.pageId==='island-wind'));
 context=await page.locator('.live-companion iframe').evaluate(f=>f.contentWindow.received.at(-1));
 assert.equal(context.charId,'风');
 assert.equal(context.subject,'wind');
 const liveFrame=page.frames().find(f=>f.url().endsWith('/live.html'));
 // highlight 给出可见落点，但不离开当前页。
 await liveFrame.evaluate(revision=>parent.postMessage({type:'explore.action',data:{seq:1,revision,mode:'highlight',pageId:'island-wind',subject:'wind',reason:'先沿风继续'}},location.origin),context.revision);
 await page.getByTestId('live-action').waitFor();
 assert.match(await page.getByTestId('live-action').textContent(),/建议/);
 assert.equal(await page.locator('.stack-page').count(),1);
 // 明确 go 才导航，伴生栏继续保留。
 await liveFrame.evaluate(revision=>parent.postMessage({type:'explore.action',data:{seq:2,revision,mode:'go',pageId:'island-wind',subject:'wind',reason:'一起去风岛'}},location.origin),context.revision);
 await page.locator('.island-page').waitFor({timeout:3000});
 assert.equal(await page.locator('.live-companion').count(),1);
 assert.match(await page.getByTestId('live-action').textContent(),/已前往/);
 await page.waitForFunction(()=>document.querySelector('.live-companion iframe')?.contentWindow?.received?.at(-1)?.pageId==='island-wind');
 const raceContext=await page.locator('.live-companion iframe').evaluate(f=>f.contentWindow.received.at(-1));
 // 重复 seq 与旧 revision 都不能再抢导航。
 await liveFrame.evaluate(revisions=>{parent.postMessage({type:'explore.action',data:{seq:2,revision:revisions.current,mode:'go',pageId:'race',subject:'wind',reason:'重复动作'}},location.origin);parent.postMessage({type:'explore.action',data:{seq:3,revision:revisions.old,mode:'go',pageId:'race',subject:'wind',reason:'过期动作'}},location.origin);},{current:raceContext.revision,old:context.revision});
 await page.waitForTimeout(150);
 assert.equal(await page.locator('.island-page').count(),1);
 assert.doesNotMatch(await page.getByTestId('live-action').textContent(),/重复动作|过期动作/);
 // 手机三段视口：当前字与主按钮不能被导航/语音栏遮住，也不能撑出额外空白页。
 await page.getByRole('button',{name:'回到字堆'}).click();
 await page.locator('.stack-page').waitFor();
 assert.equal(await page.getByTestId('live-action').count(),0,'手动换页后不得保留上一次语音去向');
 await page.setViewportSize({width:390,height:844});
 const layout=await page.evaluate(()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const pile=rect('.stack-pile'),controls=rect('.stack-switch'),nav=rect('.field-nav'),live=rect('.live-companion');
  return {pileBottom:pile.bottom,controlsBottom:controls.bottom,navTop:nav.top,navBottom:nav.bottom,liveTop:live.top,pageHeight:document.documentElement.scrollHeight,viewportHeight:innerHeight};
 });
 assert.ok(layout.pileBottom<=layout.navTop+1,`字牌被导航遮住：${JSON.stringify(layout)}`);
 assert.ok(layout.controlsBottom<=layout.navTop+1,`字牌主按钮被遮住：${JSON.stringify(layout)}`);
 assert.ok(Math.abs(layout.navBottom-layout.liveTop)<=1,`导航未贴住语音栏：${JSON.stringify(layout)}`);
 assert.ok(layout.pageHeight<=layout.viewportHeight+1,`伴生模式产生额外空白页：${JSON.stringify(layout)}`);
 await page.screenshot({path:'server/data/m21-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('M21 CONTEXT PASS：伴生栏收发 context；highlight 可见不抢页；go 可导航；重复/过期动作被拒绝；手机字牌、主按钮、导航与语音栏无遮挡。');
}finally{await browser.close();}
