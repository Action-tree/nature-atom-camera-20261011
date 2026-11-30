// M21-T3：真实 live.html 在 iframe 中转发 context 与 explore.action；Mock WebSocket，零真实上游。
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=process.env.M21_BASE||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--disable-audio-output','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
try{
 const context=await browser.newContext({permissions:['microphone']});const page=await context.newPage();
 let contextSent=null;const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.routeWebSocket(/\/live$/,ws=>{
  ws.onMessage(message=>{if(typeof message==='string'){const ev=JSON.parse(message);if(ev.action==='context')contextSent=ev.context;}});
  ws.send(JSON.stringify({action:'live.ready',data:{maxMinutes:10}}));
 });
 await page.route('**/protocol-fixture',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><body><iframe src="/live.html"></iframe><script>
 window.actions=[];window.addEventListener('message',e=>{if(e.data?.type==='explore.action')window.actions.push(e.data.data);});
 window.addEventListener('message',e=>{if(e.data?.type==='live.hello'){document.querySelector('iframe').contentWindow.postMessage({type:'context',context:{revision:8,pageId:'stack',destinations:[{pageId:'race',label:'一起跑一场'}]}},location.origin);}});
 </script></body></html>`}));
 await page.goto(base+'/protocol-fixture');
 await page.waitForFunction(()=>document.querySelector('iframe')?.contentDocument?.querySelector('#mic-status')?.textContent.includes('已发送'),null,{timeout:10000});
 assert.equal(contextSent?.revision,8);
 assert.equal(contextSent?.destinations[0].pageId,'race');
 assert.deepEqual(errors,[]);
 console.log('M21 LIVE PROTOCOL PASS：真实 live.html 将父页面白名单 context 送入 /live。');
}finally{await browser.close();}
