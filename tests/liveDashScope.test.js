// M19 DashScope（阿里云百炼 Qwen-Omni-Realtime）桥接协议测试：mock 上游，不连真实服务、不计费。
// 协议依据：help.aliyun.com/zh/model-studio/client-events + server-events（2026-11-18 核读）。
// 帧接收一律走常驻收集器 hub（一个监听＋队列）：桥接按协议会连发 JSON/二进制帧（如
// item.create+response.create、audio.delta+audio_transcript.done），一次性监听器在
// await 换手空窗会丢帧造成假挂起——教训见 2026-11-19 排障。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import {attachLive} from '../server/live.js';

function once(target,event){return new Promise(r=>target.once(event,r));}
// 常驻帧收集器：所有到达帧入队（或直接交给等待者），await 之间不丢帧。
function hub(ws){
 const frames=[],waiters=[];
 ws.on('message',(d,isBinary)=>{const f={d,isBinary};waiters.length?waiters.shift()(f):frames.push(f);});
 return {
  wsRef:ws,
  next(){return frames.length?Promise.resolve(frames.shift()):new Promise(r=>waiters.push(r));},
  async nextJson(timeoutMs=4000){
   const f=await Promise.race([this.next(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout waiting json')),timeoutMs))]);
   return JSON.parse(f.d.toString());
  },
  async waitJson(action,timeoutMs=4000){
   const deadline=Date.now()+timeoutMs;
   for(;;){
    const left=deadline-Date.now();
    if(left<=0)throw new Error('timeout waiting '+action);
    const f=await Promise.race([this.next(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout waiting '+action)),left))]);
    if(f.isBinary)continue;
    let j;try{j=JSON.parse(f.d.toString());}catch{continue;}
    if(j.action===action)return j;
   }
  },
  async waitBinary(timeoutMs=4000){
   const deadline=Date.now()+timeoutMs;
   for(;;){
    const left=deadline-Date.now();
    if(left<=0)throw new Error('timeout waiting binary');
    const f=await Promise.race([this.next(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout waiting binary')),left))]);
    if(f.isBinary)return f.d;
   }
  },
 };
}
async function harness({env}={}){
 const journalPath=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'live-ds-test-')),'journal.jsonl');
 const upServer=http.createServer();
 const mock=new WebSocketServer({server:upServer,path:'/api-ws/v1/realtime'});
 await new Promise(r=>upServer.listen(0,'127.0.0.1',r));
 const upUrl=`ws://127.0.0.1:${upServer.address().port}/api-ws/v1/realtime?model=qwen3.5-omni-flash-realtime`;
 const app=http.createServer();
 const wss=attachLive(app,{env:env||{DASHSCOPE_API_KEY:'sk-test',LIVE_MAX_MINUTES:'10'},dashscopeUpstreamUrl:upUrl,journalPath});
 await new Promise(r=>app.listen(0,'127.0.0.1',r));
 const clientUrl=`ws://127.0.0.1:${app.address().port}/live`;
 const close=async()=>{for(const c of wss.clients)c.terminate();await new Promise(r=>wss.close(r));await new Promise(r=>app.close(r));for(const c of mock.clients)c.terminate();await new Promise(r=>mock.close(r));await new Promise(r=>upServer.close(r));};
 return {mock,clientUrl,journalPath,close};
}
// mock 上游完成标准握手（session.created → session.update → session.updated），返回 {上游socket, 上游hub}
async function handshake(mock){
 const up=await once(mock,'connection');
 const upHub=hub(up);
 up.send(JSON.stringify({type:'session.created',event_id:'e0',session:{id:'s1',model:'qwen3.5-omni-flash-realtime'}}));
 const upd=await upHub.nextJson();
 assert.equal(upd.type,'session.update');
 assert.ok(upd.session.instructions.includes('不出题目'));
 assert.equal(upd.session.modalities.join(','),'text,audio');
 assert.equal(upd.session.audio.input.format.sample_rate,16000);
 assert.equal(upd.session.audio.input.format.type,'pcm');
 assert.equal(upd.session.audio.output.format.sample_rate,24000);
 assert.equal(upd.session.input_audio_transcription.model,'qwen3-asr-flash-realtime');
 assert.equal(upd.session.turn_detection.type,'server_vad');
 assert.equal(upd.session.tools.length,3);
 assert.ok(upd.session.tools.every(t=>t.type==='function'&&t.function&&t.function.name&&t.function.parameters));
 up.send(JSON.stringify({type:'session.updated',event_id:'e1',session:{}}));
 return {up,upHub};
}
test('无 Key：明确报错并关闭，不连上游',async()=>{
 const h=await harness({env:{}});
 let connected=false;h.mock.once('connection',()=>{connected=true;});
 const ws=new WebSocket(h.clientUrl);
 const c=hub(ws);
 const ev=await c.waitJson('error');
 assert.equal(ev.data.error.code,'no_key');
 await once(ws,'close');
 assert.equal(connected,false);
 await h.close();
});
test('握手→就绪→转写→状态重注入→工具→音频→手账全链路',async()=>{
 const h=await harness();
 const hp=handshake(h.mock);
 const c=hub(new WebSocket(h.clientUrl));
 const {up,upHub}=await hp;
 const ready=await c.waitJson('live.ready');
 assert.equal(ready.data.maxMinutes,10);
 // 孩子说话（转写中间结果预览 + 完成结果）
 up.send(JSON.stringify({type:'conversation.item.input_audio_transcription.delta',event_id:'e2',item_id:'i1',text:'',stash:'我想看风'}));
 const fwd=await c.waitJson('input.transcript.updated');
 assert.equal(fwd.data.text,'我想看风');
 up.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',event_id:'e3',item_id:'i1',transcript:'我想看风和云'}));
 const done=await c.waitJson('input.transcript.done');
 assert.equal(done.data.text,'我想看风和云');
 // 状态重注入：instructions 整体替换语义，含最新轮次
 const reinject=await upHub.nextJson();
 assert.equal(reinject.type,'session.update');
 assert.ok(reinject.session.instructions.includes('第1轮'));
 // 工具调用 show_silhouette → 屏幕显影＋function_call_output＋response.create
 up.send(JSON.stringify({type:'response.function_call_arguments.done',event_id:'e4',response_id:'r1',item_id:'i2',output_index:0,call_id:'c1',name:'show_silhouette',arguments:'{"subject":"wind"}'}));
 const screen=await c.waitJson('screen.show');
 assert.equal(screen.data.subject,'wind');
 const result=await upHub.nextJson();
 assert.equal(result.type,'conversation.item.create');
 assert.equal(result.item.type,'function_call_output');
 assert.equal(result.item.call_id,'c1');
 assert.equal(JSON.parse(result.item.output).shown,true);
 const cont=await upHub.nextJson();
 assert.equal(cont.type,'response.create');
 // 重复 call_id 去重
 let extra=0;up.on('message',d=>{try{if(JSON.parse(d.toString()).type==='conversation.item.create')extra++;}catch{}});
 up.send(JSON.stringify({type:'response.function_call_arguments.done',event_id:'e4b',call_id:'c1',name:'show_silhouette',arguments:'{"subject":"wind"}'}));
 // 打断：speech_started → 停浏览器播放
 up.send(JSON.stringify({type:'input_audio_buffer.speech_started',event_id:'e5',audio_start_ms:100,item_id:'i3'}));
 await c.waitJson('response.audio.stop');
 // 模型回话：音频（Base64→二进制下行）＋文本转写——连发帧，走收集器不丢
 up.send(JSON.stringify({type:'response.audio.delta',event_id:'e6',response_id:'r1',item_id:'i4',delta:Buffer.from([1,2,3]).toString('base64')}));
 up.send(JSON.stringify({type:'response.audio_transcript.done',event_id:'e7',response_id:'r1',text:'风像看不见的手'}));
 assert.deepEqual(await c.waitBinary(),Buffer.from([1,2,3]));
 const moss=await c.waitJson('output.transcript.done');
 assert.equal(moss.data.text,'风像看不见的手');
 // 浏览器麦克风二进制 → 上游 input_audio_buffer.append Base64 JSON
 c.wsRef.send(Buffer.from([4,5,6]));
 const audioEv=await upHub.nextJson();
 assert.equal(audioEv.type,'input_audio_buffer.append');
 assert.equal(Buffer.from(audioEv.audio,'base64').toString('hex'),'040506');
 // 手账落盘：孩子话＋工具＋会话用量
 c.wsRef.close();
 await new Promise(r=>setTimeout(r,100));
 const lines=fs.readFileSync(h.journalPath,'utf8').trim().split('\n').map(JSON.parse);
 assert.ok(lines.some(l=>l.role==='child'&&l.text==='我想看风和云'));
 assert.ok(lines.some(l=>l.role==='tool'&&l.name==='show_silhouette'));
 assert.ok(lines.some(l=>l.role==='moss'&&l.text==='风像看不见的手'));
 const sess=lines.find(l=>l.role==='session');
 assert.equal(sess.reason,'client_closed');
 assert.equal(extra,0);
 await h.close();
});
test('浏览器断开 → 上游立即断开（控量红线）',async()=>{
 const h=await harness();
 const hp=handshake(h.mock);
 const c=hub(new WebSocket(h.clientUrl));
 const {up}=await hp;
 await c.waitJson('live.ready');
 const closedP=once(up,'close');
 c.wsRef.close();
 await closedP;
 await h.close();
});
test('页面上下文白名单 → guide_exploration → explore.action',async()=>{
 const h=await harness();const hp=handshake(h.mock);const c=hub(new WebSocket(h.clientUrl));const {up,upHub}=await hp;
 await c.waitJson('live.ready');
 c.wsRef.send(JSON.stringify({action:'context',context:{revision:9,pageId:'stack',destinations:[{pageId:'race',label:'一起跑一场'}]}}));
 up.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',event_id:'g1',item_id:'g1',transcript:'我想比赛，带我去运动会'}));
 await c.waitJson('input.transcript.done');await upHub.nextJson();
 up.send(JSON.stringify({type:'response.function_call_arguments.done',event_id:'g2',response_id:'r1',call_id:'guide1',name:'guide_exploration',arguments:'{"pageId":"race","mode":"go","subject":"wind","reason":"孩子明确说想比赛"}'}));
 const action=await c.waitJson('explore.action');
 assert.deepEqual(action.data,{seq:1,revision:9,mode:'go',pageId:'race',subject:'wind',reason:'孩子明确说想比赛'});
 c.wsRef.terminate();await new Promise(r=>setTimeout(r,50));await h.close();
});
test('模型本轮无页面工具时 response.done 触发保守 highlight',async()=>{
 const h=await harness();const hp=handshake(h.mock);const c=hub(new WebSocket(h.clientUrl));const {up,upHub}=await hp;
 await c.waitJson('live.ready');
 c.wsRef.send(JSON.stringify({action:'context',context:{revision:4,pageId:'stack',destinations:[{pageId:'island-wind',label:'风岛'}]}}));
 up.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',event_id:'f1',item_id:'f1',transcript:'我想听风'}));
 await c.waitJson('input.transcript.done');await upHub.nextJson();
 up.send(JSON.stringify({type:'response.done',event_id:'f2',response:{id:'r1',status:'completed'}}));
 const action=await c.waitJson('explore.action');
 assert.equal(action.data.mode,'highlight');assert.equal(action.data.pageId,'island-wind');assert.equal(action.data.revision,4);
 c.wsRef.terminate();await new Promise(r=>setTimeout(r,50));await h.close();
});
test('上游 error 事件 → 归一化转发浏览器',async()=>{
 const h=await harness();
 const hp=handshake(h.mock);
 const c=hub(new WebSocket(h.clientUrl));
 const {up}=await hp;
 await c.waitJson('live.ready');
 up.send(JSON.stringify({type:'error',event_id:'e8',error:{type:'invalid_request_error',code:'invalid_api_key',message:'Invalid API key'}}));
 const ev=await c.waitJson('error');
 assert.equal(ev.data.error.code,'invalid_api_key');
 assert.equal(ev.data.error.message,'Invalid API key');
 c.wsRef.terminate();
 await new Promise(r=>setTimeout(r,50));
 await h.close();
});
