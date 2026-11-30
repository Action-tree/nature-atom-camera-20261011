import assert from 'node:assert/strict';
import {storyPack,nodeById} from '../src/storyEngine.js';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
const post=(p,b)=>fetch(base+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(async r=>({status:r.status,body:await r.json().catch(()=>null)}));
const get=p=>fetch(base+p).then(async r=>({status:r.status,body:await r.json().catch(()=>null)}));

// 博物馆式一屏一事的内容预算：480x800 单色屏每屏约 4 行 x 13 字。超出即阅读负载。
const pack=storyPack(nodeById('n5'),{city:'上海'});
assert.equal(pack.flags.length,12);
for(const f of pack.flags){
 assert.ok(f.guide.length>0&&f.guide.length<=26,`${f.id} guide 超一屏`);
 assert.ok(f.fact.length>0&&f.fact.length<=52,`${f.id} fact 超一屏`);
 assert.ok(f.journal.length>0&&f.journal.length<=26,`${f.id} journal 超一屏`);
 assert.equal(typeof f.opened,'boolean');
 if(f.guess){assert.ok(f.guess.prompt.length<=20&&f.guess.reveal.length>0&&f.guess.reveal.length<=52,`${f.id} guess/reveal 超一屏`);}
}

// 16kHz 单声道 16-bit PCM WAV（1 秒），满足服务端音频闸门。
function makeWav(){const n=16000,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVE',8);b.write('fmt ',12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b;}

let r=await post('/api/device/queue',{pack});assert.equal(r.status,200);const code=r.body.code;
r=await get(`/api/device/${code}/task`);assert.equal(r.body.flags.length,12);assert.equal(r.body.localLoop.length,6);
r=await post(`/api/device/${code}/ack`,{taskId:pack.id,stored:true});assert.equal(r.status,200);
// 录音→上传→大人补文字→review→孩子确认→网页路牌。
const eventId='museum-sim-1';
const up=await fetch(`${base}/api/device/${code}/audio/${eventId}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:makeWav()});
assert.equal(up.status,202);assert.equal((await up.json()).status,'needs_transcript');
r=await post(`/api/device/${code}/audio/${eventId}/transcript`,{text:'先多看一眼，水面有闪动。'});assert.equal(r.status,200);
r=await get(`/api/device/${code}/audio/${eventId}`);assert.equal(r.body.status,'review');
r=await post(`/api/device/${code}/observations`,{taskId:pack.id,eventId,quote:'先多看一眼，水面有闪动。',clue:'food',confirmed:true});assert.equal(r.status,200);
r=await get(`/api/device/${code}/status`);assert.equal(r.body.records.length,1);assert.equal(r.body.records[0].clue,'food');
// 确认后重排下一旗标（不破坏已确认记录）。
const next=storyPack(nodeById('n17'),{city:'上海'},['n5']);
r=await post(`/api/device/${code}/repack`,{pack:next});assert.equal(r.status,200);
r=await post(`/api/device/${code}/ack`,{taskId:next.id,stored:true});assert.equal(r.status,200);
r=await get(`/api/device/${code}/task`);assert.equal(r.body.flags.find(f=>f.id==='n5').opened,true);
r=await get(`/api/device/${code}/status`);assert.equal(r.body.records.length,1);assert.equal(r.body.taskId,next.id);
console.log('PASS (simulated device): 12 旗标一屏一事内容预算＋录音→补文字→review→确认→路牌→repack 全闭环。真机按键未验证。');