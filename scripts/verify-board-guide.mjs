// M16+M17 板子引导验收：留声机（自动回传留存，无补文字/无确认门）＋装地图无门＋新故事键帽＋真板只读。
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {storyPack,nodeById} from '../src/storyEngine.js';
const base='http://127.0.0.1:5173';
const post=(p,b)=>fetch(base+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
function makeWav(){const n=16000,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVE',8);b.write('fmt ',12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b;}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const errors=[];
async function openSheet(code){
 const ctx=await browser.newContext({viewport:{width:1280,height:900}});
 await ctx.addInitScript(c=>localStorage.setItem('nature-atom-device-v1',JSON.stringify({code:c,expiresAt:Date.now()+3600000})),code);
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(base);await p.getByRole('button',{name:'板子',exact:true}).click();
 await p.locator('.board-guide').waitFor();return {ctx,p};
}
try{
 // A) 模拟队列：录音自动出现＝留声机；装地图无门；键帽＝故事流
 const pack=storyPack(nodeById('n5'),{city:'上海'});
 const {code}=await post('/api/device/queue',{pack});
 const eid='guide-sim-1';
 await fetch(`${base}/api/device/${code}/audio/${eid}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:makeWav()});
 let {ctx,p}=await openSheet(code);
 await p.locator('.audio-inbox article').first().waitFor();
 assert.equal(await p.locator('.audio-inbox article').count(),1);
 const audioSrc=await p.locator('.audio-inbox article audio').getAttribute('src');
 assert.ok(audioSrc.endsWith(`/audio/${eid}/wav`),'audio src should point at wav endpoint');
 assert.equal(await p.locator('.audio-inbox article a[download]').count(),1);
 // 无补文字、无确认门（限定板子引导区；模态里旧版户外发现按钮不属于录音链路）
 assert.equal(await p.locator('.board-guide textarea').count(),0,'no transcript textarea');
 assert.equal(await p.locator('.board-guide').getByRole('button',{name:/确认/}).count(),0,'no confirm button');
 assert.ok((await p.locator('.audio-inbox').innerText()).includes('不需要补文字'));
 await p.screenshot({path:'/tmp/field-shots/guide-1-inbox.png'});
 // 装地图无门：录音在也直接可装
 const loadBtn=p.getByRole('button',{name:'把燕鸥地图装入板子'});
 await loadBtn.waitFor();
 await loadBtn.click();
 await p.locator('.bg-keys').waitFor({timeout:15000});
 assert.ok((await p.locator('.bg-keys').innerText()).includes('顺序翻页'),'keycaps should describe story flow');
 assert.ok((await p.locator('.bg-keys').innerText()).includes('长按中键'));
 assert.equal(await p.locator('.audio-inbox article').count(),1,'repack must not touch audio');
 assert.ok((await p.locator('.bg-foot').innerText()).includes('留存 1 段录音'));
 assert.ok((await p.locator('.bg-foot').innerText()).includes('地图已装入'));
 await p.screenshot({path:'/tmp/field-shots/guide-2-keys.png'});
 await ctx.close();
 // B) 真板只读：留声机段数＝服务器实时录音数（不做任何写操作）
 const live=await (await fetch(`${base}/api/device/19c364f08b5f531133de96d55b2a052b/status`)).json();
 const liveCount=(live.audio||[]).length;
 ({ctx,p}=await openSheet('19c364f08b5f531133de96d55b2a052b'));
 if(liveCount>0){
  await p.locator('.audio-inbox article').first().waitFor();
  assert.equal(await p.locator('.audio-inbox article').count(),liveCount);
  assert.equal(await p.locator('.board-guide textarea').count(),0);
 }
 await p.screenshot({path:'/tmp/field-shots/guide-real.png'});
 await ctx.close();
 assert.equal(errors.length,0,'JS errors: '+errors.join(';'));
 console.log(`PASS: 留声机模拟（1 段自动留存＋无门装地图＋故事键帽）＋真板只读 ${liveCount} 段。JS errors none。真板按键未验证。`);
}finally{await browser.close();}