// M19 桥接协议测试：mock MOSS 上游，不连真实服务、不计费。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import {attachLive} from '../server/live.js';

function once(target,event){return new Promise(r=>target.once(event,r));}
function nextJson(ws){return new Promise(r=>{const h=d=>{try{const j=JSON.parse(d.toString());ws.off('message',h);r(j);}catch{}};ws.on('message',h);});}
async function waitJson(ws,action,timeoutMs=4000){
 const deadline=Date.now()+timeoutMs;
 for(;;){
  const left=deadline-Date.now();
  if(left<=0)throw new Error('timeout waiting '+action);
  const ev=await Promise.race([nextJson(ws),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout waiting '+action)),left))]);
  if(ev.action===action)return ev;
 }
}
async function harness({env}={}){
 const journalPath=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'live-test-')),'journal.jsonl');
 const upServer=http.createServer();
 const mock=new WebSocketServer({server:upServer,path:'/v1/realtime'});
 await new Promise(r=>upServer.listen(0,'127.0.0.1',r));
 const upUrl=`ws://127.0.0.1:${upServer.address().port}/v1/realtime?model=moss-live-1.0`;
 const app=http.createServer();
 const wss=attachLive(app,{env:env||{MOSS_API_KEY:'test-key',LIVE_MAX_MINUTES:'10'},upstreamUrl:upUrl,journalPath});
 await new Promise(r=>app.listen(0,'127.0.0.1',r));
 const clientUrl=`ws://127.0.0.1:${app.address().port}/live`;
 const close=async()=>{for(const c of wss.clients)c.terminate();await new Promise(r=>wss.close(r));await new Promise(r=>app.close(r));for(const c of mock.clients)c.terminate();await new Promise(r=>mock.close(r));await new Promise(r=>upServer.close(r));};
 return {mock,clientUrl,journalPath,close};
}
// mock 上游完成标准握手，返回上游 socket
async function handshake(mock){
 const up=await once(mock,'connection');
 const attach=await nextJson(up);
 assert.equal(attach.action,'attach_session');
 up.send(JSON.stringify({action:'session_attached',data:{session_id:'s1',memory_scope:'session',delegation:'none'}}));
 const upd=await nextJson(up);
 assert.equal(upd.action,'session.update');
 assert.ok(upd.session.instructions.includes('不出题目'));
 assert.equal(upd.session.tools.length,3);
 up.send(JSON.stringify({action:'session.updated',data:{error:'',tools:['show_silhouette','remember_interest']}}));
 const cfg=await nextJson(up);
 assert.equal(cfg.action,'media.configure');
 assert.equal(cfg.output_audio.sample_rate,24000);
 assert.equal(cfg.playback,'server');
 up.send(JSON.stringify({action:'media.configured',data:{error:'',output_audio:{format:'pcm16',sample_rate:24000}}}));
 const mic=await nextJson(up);
 assert.equal(mic.action,'mic_state');
 assert.equal(mic.enabled,true);
 return up;
}
test('无 Key：明确报错并关闭，不连上游',async()=>{
 const h=await harness({env:{}});
 let connected=false;h.mock.once('connection',()=>{connected=true;});
 const c=new WebSocket(h.clientUrl);
 const ev=await waitJson(c,'error');
 assert.equal(ev.data.error.code,'no_key');
 await once(c,'close');
 assert.equal(connected,false);
 await h.close();
});
test('握手→就绪→工具调用→结果回传→response.create 全链路',async()=>{
 const h=await harness();
 const upP=handshake(h.mock);
 const c=new WebSocket(h.clientUrl);
 const up=await upP;
 const ready=await waitJson(c,'live.ready');
 assert.equal(ready.data.maxMinutes,10);
 // 孩子说话 → 转写落盘＋状态注入
 up.send(JSON.stringify({action:'input.transcript.done',data:{text:'我喜欢风和云',turn:'t1'}}));
 const fwd=await waitJson(c,'input.transcript.done');
 assert.equal(fwd.data.text,'我喜欢风和云');
 const app=await nextJson(up);
 assert.equal(app.action,'session.instructions.append');
 assert.ok(app.content.includes('第1轮'));
 // MOSS 调用 show_silhouette → 屏幕显影＋结果回传
 up.send(JSON.stringify({action:'response.function_call_arguments.done',data:{call_id:'c1',name:'show_silhouette',arguments:'{"subject":"wind"}'}}));
 const screen=await waitJson(c,'screen.show');
 assert.equal(screen.data.subject,'wind');
 const result=await nextJson(up);
 assert.equal(result.action,'conversation.item.create');
 assert.equal(result.item.call_id,'c1');
 assert.equal(JSON.parse(result.item.output).shown,true);
 up.send(JSON.stringify({action:'conversation.item.created',data:{item:{call_id:'c1',type:'function_call_output'}}}));
 const cont=await nextJson(up);
 assert.equal(cont.action,'response.create');
 assert.deepEqual(cont.response.call_ids,['c1']);
 // 重复 call_id 去重：不会再回传结果
 up.send(JSON.stringify({action:'response.function_call_arguments.done',data:{call_id:'c1',name:'show_silhouette',arguments:'{"subject":"wind"}'}}));
 up.send(JSON.stringify({action:'output.transcript.done',data:{text:'风像看不见的手',run_id:'r1',turn_id:'t1'}}));
 await waitJson(c,'output.transcript.done');
 // 二进制双向透传
 const downP=new Promise(r=>c.once('message',(d,b)=>{if(b)r(d);}));
 up.send(Buffer.from([1,2,3]));
 assert.deepEqual(await downP,Buffer.from([1,2,3]));
 const upP2=new Promise(r=>up.once('message',(d,b)=>{if(b)r(d);}));
 c.send(Buffer.from([4,5,6]));
 assert.deepEqual(await upP2,Buffer.from([4,5,6]));
 // 手账落盘：孩子话＋工具＋会话用量
 c.close();
 await new Promise(r=>setTimeout(r,100));
 const lines=fs.readFileSync(h.journalPath,'utf8').trim().split('\n').map(JSON.parse);
 assert.ok(lines.some(l=>l.role==='child'&&l.text==='我喜欢风和云'));
 assert.ok(lines.some(l=>l.role==='tool'&&l.name==='show_silhouette'));
 const sess=lines.find(l=>l.role==='session');
 assert.equal(sess.reason,'client_closed');
 assert.ok(sess.minutes>=0);
 await h.close();
});
test('浏览器断开 → 上游立即断开（控量红线）',async()=>{
 const h=await harness();
 const upP=handshake(h.mock);
 const c=new WebSocket(h.clientUrl);
 const up=await upP;
 await waitJson(c,'live.ready');
 const closedP=once(up,'close');
 c.close();
 await closedP;
 await h.close();
});