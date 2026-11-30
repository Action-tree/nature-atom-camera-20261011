import test from 'node:test';import assert from 'node:assert/strict';
import {storyPack,nodeById} from '../src/storyEngine.js';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
function makeWav(){const n=16000,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVE',8);b.write('fmt ',12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b;}
const post=(p,b)=>fetch(base+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});

// 用户授权先装地图、录音后确认：repack 换 pack.id 后，板子回写仍带录音时的旧 taskId。
// 服务端必须认「本队列自己的录音」（audio 里有 eventId），否则待确认录音永远 400 丢失。
test('repack 后旧 taskId 的本队列录音仍可确认；外来 eventId 仍拒',async()=>{
 const pack=storyPack(nodeById('n5'),{city:'上海'});
 let r=await post('/api/device/queue',{pack});assert.equal(r.status,200);const {code}=await r.json();
 const up=await fetch(`${base}/api/device/${code}/audio/iter-sim-0`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:makeWav()});
 assert.equal(up.status,202);
 await post(`/api/device/${code}/audio/iter-sim-0/transcript`,{text:'测试原话。'});
 const pack2=storyPack(nodeById('n2'),{city:'故事链'});
 r=await post(`/api/device/${code}/repack`,{pack:pack2});assert.equal(r.status,200);
 r=await post(`/api/device/${code}/observations`,{taskId:pack.id,eventId:'iter-sim-0',quote:'测试原话。',clue:'change',confirmed:true});
 assert.equal(r.status,200,'旧 taskId＋本队列录音应被接受（先装地图后确认不丢录音）');
 r=await post(`/api/device/${code}/observations`,{taskId:pack.id,eventId:'iter-sim-stranger',quote:'外来。',clue:'change',confirmed:true});
 assert.equal(r.status,400,'非本队列录音仍拒');
 r=await post(`/api/device/${code}/observations`,{taskId:pack2.id,eventId:'iter-sim-1',quote:'无录音。',clue:'change',confirmed:true});
 assert.equal(r.status,200,'当前 taskId 的直接记录仍接受');
});