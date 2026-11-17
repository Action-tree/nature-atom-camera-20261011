// loop-2 软件腿真 HTTP 实证（模拟队列，绝不写真板 code）。
// 用法：先起隔离服务 NATURE_ATOM_QUEUE_FILE=/tmp/na-sim-queues.json PORT=5199 node server/index.js --production
//      再 TEST_BASE=http://127.0.0.1:5199 node tests/loop2-feedback.mjs
import assert from 'node:assert/strict';
import {storyPack,nodeById} from '../src/storyEngine.js';
const base=process.env.TEST_BASE||'http://127.0.0.1:5199';
const j=(r)=>r.json().catch(()=>null);
const post=(p,b)=>fetch(base+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
// 合法 16kHz 单声道 16-bit PCM WAV（1600 样本）
function wav(){const n=1600,len=44+n*2,b=Buffer.alloc(len);b.write('RIFF',0);b.writeUInt32LE(len-8,4);b.write('WAVE',8);b.write('fmt ',12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b;}
const pack=storyPack(nodeById('n9'),{city:'模拟'});
const q=await post('/api/device/queue',{pack}).then(j);assert.ok(q.code&&q.code.length===32,'sim queue code');
const code=q.code,eventId='sim-loop2-a';
// 1) 录音上传 → needs_transcript（无 ASR）
const up=await fetch(base+`/api/device/${code}/audio/${eventId}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:wav()});
assert.equal(up.status,202);assert.equal((await j(up)).status,'needs_transcript');
// 2) 未确认 feedback → 400
let r=await post('/api/story',{themeId:'arctic-tern',nodeId:'n9',guess:'S 形弯线',quote:'风从哪边来',feedback:{code,eventId}});
assert.equal(r.status,400,'unconfirmed must reject');
// 3) 大人补文字 → review；仍未孩子确认 → 400
assert.equal((await post(`/api/device/${code}/audio/${eventId}/transcript`,{text:'风从哪边来'})).status,200);
r=await post('/api/story',{themeId:'arctic-tern',nodeId:'n9',guess:'S 形弯线',quote:'风从哪边来',feedback:{code,eventId}});
assert.equal(r.status,400,'review (not child-confirmed) must reject');
// 4) 孩子中键确认（observations confirmed:true）→ audio confirmed + record(clue=flight)
const obs=await post(`/api/device/${code}/observations`,{taskId:pack.id,eventId,quote:'风从哪边来',clue:'flight',confirmed:true});
assert.equal(obs.status,200);
const st=await fetch(base+`/api/device/${code}/status`).then(j);
assert.equal(st.audio.find(a=>a.eventId===eventId).status,'confirmed');
// 5) 无 feedback 基线：n9 首选项 n10；confirmed feedback(clue flight+风) → 确定性兴趣把 n19 排到首位
const plain=await post('/api/story',{themeId:'arctic-tern',nodeId:'n9',guess:'S 形弯线',quote:'风从哪边来'}).then(j);
assert.equal(plain.nextOptions[0].to,'n10','baseline keeps links order');
const fed=await post('/api/story',{themeId:'arctic-tern',nodeId:'n9',guess:'S 形弯线',quote:'风从哪边来',feedback:{code,eventId}}).then(j);
assert.equal(fed.nextOptions[0].to,'n19','confirmed feedback reorders next flag deterministically');
assert.ok(fed.nextOptions.every(o=>nodeById('n9').links.some(l=>l.to===o.to)),'never invents targets');
// 6) opened-novelty 真接线：n15 三链接同为 island 系（landing+3 平手）；pack.flags 标 n11 已打开
//    → n11 减 1 落到末位、n16 居首（若 opened 未接线则平手按原序 n11 仍居首）。
const pack2=storyPack(nodeById('n15'),{city:'模拟'},['n11']);
const q2=await post('/api/device/queue',{pack:pack2}).then(j);const code2=q2.code,ev2='sim-loop2-b';
await fetch(base+`/api/device/${code2}/audio/${ev2}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:wav()});
await post(`/api/device/${code2}/audio/${ev2}/transcript`,{text:'先看看'});
await post(`/api/device/${code2}/observations`,{taskId:pack2.id,eventId:ev2,quote:'先看看',clue:'landing',confirmed:true});
const plain2=await post('/api/story',{themeId:'arctic-tern',nodeId:'n15',guess:'太远，逃不掉',quote:'先看看'}).then(j);
assert.equal(plain2.nextOptions[0].to,'n11','baseline tie keeps n11 first');
const fed2=await post('/api/story',{themeId:'arctic-tern',nodeId:'n15',guess:'太远，逃不掉',quote:'先看看',feedback:{code:code2,eventId:ev2}}).then(j);
assert.equal(fed2.nextOptions[0].to,'n16','opened-novelty wired from pack.flags reorders n11→n16');
console.log('PASS: loop-2 software leg over real HTTP (simulated queue) — upload→needs_transcript→400, adult transcript→review→400, child confirm→confirmed, feedback deterministically reorders n10→n19 (clue affinity) and n11→n16 (opened novelty from pack.flags), links-only.');