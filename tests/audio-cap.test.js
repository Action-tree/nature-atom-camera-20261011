import test from 'node:test';import assert from 'node:assert/strict';
import {storyPack,nodeById} from '../src/storyEngine.js';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
// 16kHz 单声道 16-bit PCM WAV（1 秒），满足服务端音频闸门。
function makeWav(){const n=16000,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVE',8);b.write('fmt ',12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b;}
const post=(p,b)=>fetch(base+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
const wav=(code,id)=>fetch(`${base}/api/device/${code}/audio/${id}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:makeWav()});

// 板子 outbox 上限 8；服务端收件上限必须与之齐平，否则板子攒下的录音永远传不上来。
test('audio inbox accepts 8 pending recordings, rejects 9th, frees slot on confirm',async()=>{
 const pack=storyPack(nodeById('n5'),{city:'上海'});
 let r=await post('/api/device/queue',{pack});assert.equal(r.status,200);const {code}=await r.json();
 for(let i=0;i<8;i++){const up=await wav(code,`cap-sim-${i}`);assert.equal(up.status,202,`第${i+1}段应被接收（与板子 outbox 上限齐平）`);}
 assert.equal((await wav(code,'cap-sim-8')).status,429,'第9段应被拒绝');
 await post(`/api/device/${code}/audio/cap-sim-0/transcript`,{text:'测试原话。'});
 r=await post(`/api/device/${code}/observations`,{taskId:pack.id,eventId:'cap-sim-0',quote:'测试原话。',clue:'change',confirmed:true});assert.equal(r.status,200);
 assert.equal((await wav(code,'cap-sim-9')).status,202,'确认一段后应腾出名额');
});