// M21-T1：服务端必须回执实际收到的 PCM 字节数；Mock 上游，零计费。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import {attachLive} from '../server/live.js';
const once=(target,event)=>new Promise(r=>target.once(event,r));
function hub(ws){
 const frames=[],waiters=[];
 ws.on('message',(d,isBinary)=>{const f={d,isBinary};waiters.length?waiters.shift()(f):frames.push(f);});
 return {async next(){return frames.length?frames.shift():new Promise(r=>waiters.push(r));},async wait(action,timeout=1500){const end=Date.now()+timeout;for(;;){const left=end-Date.now();if(left<=0)throw Error('timeout '+action);const f=await Promise.race([this.next(),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout '+action)),left))]);if(f.isBinary)continue;const j=JSON.parse(f.d.toString());if(j.action===action)return j;}}};
}
test('浏览器 PCM 到桥后收到累计 audio.received 回执',async()=>{
 const journalPath=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'live-audio-')),'journal.jsonl');
 const upServer=http.createServer();const mock=new WebSocketServer({server:upServer,path:'/api-ws/v1/realtime'});
 await new Promise(r=>upServer.listen(0,'127.0.0.1',r));
 const app=http.createServer();const wss=attachLive(app,{env:{DASHSCOPE_API_KEY:'test-key'},dashscopeUpstreamUrl:`ws://127.0.0.1:${upServer.address().port}/api-ws/v1/realtime?model=test`,journalPath});
 await new Promise(r=>app.listen(0,'127.0.0.1',r));
 const client=new WebSocket(`ws://127.0.0.1:${app.address().port}/live`);const down=hub(client);
 const upP=once(mock,'connection');
 try{
  const up=await upP;const upHub=hub(up);
  up.send(JSON.stringify({type:'session.created'}));
  const update=await upHub.next();assert.equal(JSON.parse(update.d.toString()).type,'session.update');
  up.send(JSON.stringify({type:'session.updated'}));
  await down.wait('live.ready');
  client.send(Buffer.from([1,2,3,4,5,6]));
  const receipt=await down.wait('audio.received');
  assert.equal(receipt.data.bytes,6);
 }finally{
  client.terminate();for(const c of mock.clients)c.terminate();
  await new Promise(r=>wss.close(r));await new Promise(r=>app.close(r));await new Promise(r=>mock.close(r));await new Promise(r=>upServer.close(r));
 }
});
