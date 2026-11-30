// M21-T1：假麦克风 + Mock WebSocket，验证采集、发送、服务端回执是三个不同状态；零真实上游、零计费。
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=process.env.M21_BASE||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:[
 '--disable-audio-output',
 '--use-fake-ui-for-media-stream',
 '--use-fake-device-for-media-stream',
 '--autoplay-policy=no-user-gesture-required',
]});
try{
 const context=await browser.newContext({permissions:['microphone']});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let upstreamBytes=0;
 await page.routeWebSocket(/\/live$/,ws=>{
  ws.onMessage(message=>{
   if(typeof message!=='string'){
    upstreamBytes+=message.byteLength;
    ws.send(JSON.stringify({action:'audio.received',data:{bytes:upstreamBytes}}));
   }
  });
  ws.send(JSON.stringify({action:'live.ready',data:{maxMinutes:10}}));
 });
 await page.goto(base+'/live.html');
 await page.waitForFunction(()=>Number(document.querySelector('#mic-level')?.style.width.replace('%',''))>0,null,{timeout:10000});
 await page.waitForFunction(()=>/已发送 [1-9]\d* 帧/.test(document.querySelector('#mic-status')?.textContent||''),null,{timeout:10000});
 await page.waitForFunction(()=>/已收到 [1-9]\d* 字节/.test(document.querySelector('#server-status')?.textContent||''),null,{timeout:10000});
 assert.ok(upstreamBytes>0,'浏览器必须实际发出 PCM 二进制帧');
 assert.match(await page.locator('#hint').textContent(),/在听/);
 assert.deepEqual(errors,[]);
 await context.close();

 const stalled=await browser.newContext({permissions:['microphone']});
 const stalledPage=await stalled.newPage();
 await stalledPage.routeWebSocket(/\/live$/,()=>{});
 await stalledPage.goto(base+'/live.html');
 await stalledPage.waitForFunction(()=>/连接等待超时/.test(document.querySelector('#hint')?.textContent||''),null,{timeout:15000});
 await stalled.close();
 console.log('M21 AUDIO PASS：真实采集帧、浏览器发送、服务端回执分层可见；连接看门狗可触发。');
}finally{await browser.close();}
