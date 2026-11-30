import assert from 'node:assert/strict';
import {taskPack} from '../src/logic.js';
import {initialJourney,activityEvent} from '../src/journey/engine.js';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync,rmSync} from 'node:fs';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function isolatedServer(){
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
 const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
 const queueFile=join(tmpdir(),`m23-device-protocol-${process.pid}.json`);
 const child=spawn(process.execPath,['server/index.js'],{cwd:fileURLToPath(new URL('..',import.meta.url)),env:{...process.env,PORT:String(port),NATURE_ATOM_QUEUE_FILE:queueFile},stdio:'ignore'});
 const base=`http://127.0.0.1:${port}`;
 for(let attempt=0;attempt<60;attempt++){
  if(child.exitCode!==null)throw new Error(`隔离服务提前退出：${child.exitCode}`);
  try{if((await fetch(`${base}/api/health`)).ok)return {base,queueFile,child};}catch{}
  await delay(100);
 }
 child.kill();throw new Error('隔离服务启动超时');
}
const isolated=process.env.TEST_BASE?null:await isolatedServer();
const base=process.env.TEST_BASE||isolated.base;
async function post(url,body){return fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}
try{
 const pack=taskPack('上海','park','鸟在哪里歇脚？');
 const create=await post('/api/device/queue',{pack});assert.equal(create.status,200);const {code}=await create.json();assert.match(code,/^[a-f0-9]{32}$/);
 const task=await(await fetch(base+`/api/device/${code}/task`)).json();assert.equal(task.id,pack.id);
 assert.equal((await post(`/api/device/${code}/ack`,{})).status,400);
 assert.equal((await post(`/api/device/${code}/ack`,{taskId:'wrong',stored:true})).status,400);
 assert.equal((await post(`/api/device/${code}/ack`,{taskId:pack.id,stored:true})).status,200);
 const event={taskId:pack.id,eventId:'device-event-1',quote:'没遇见鸟，但有树叶的声音。',confirmed:true};
 const first=await(await post(`/api/device/${code}/observations`,event)).json();const repeat=await(await post(`/api/device/${code}/observations`,event)).json();assert.equal(first.id,repeat.id);assert.equal(repeat.duplicate,true);
 const started=activityEvent(initialJourney(),{eventId:`board-start-${code}`,runId:`board-run-${code}`,gameId:'heron-meal-ratio',semantic:'started',source:'board_choice',nodeId:'n5',at:'board-ms:100'});
 const startResponse=await post(`/api/device/${code}/journey/events`,started);assert.equal(startResponse.status,200);const playing=await startResponse.json();assert.equal(playing.eventId,started.eventId);assert.equal(playing.journey.phase,'PLAYING');
 const finished=activityEvent(playing.journey,{eventId:`board-finish-${code}`,runId:started.runId,parentEventId:started.eventId,gameId:'heron-meal-ratio',semantic:'finished',source:'board_choice',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'},nodeId:'n5',at:'board-ms:200'});
 const finishResponse=await post(`/api/device/${code}/journey/events`,finished);assert.equal(finishResponse.status,200);const resolved=await finishResponse.json();assert.equal(resolved.eventId,finished.eventId);assert.equal(resolved.journey.currentNodeId,'n17');assert.equal(resolved.journey.lastOutcome.foodEquivalentKg,4);
 const retry=await post(`/api/device/${code}/journey/events`,finished);assert.equal(retry.status,200);assert.equal((await retry.json()).journey.decisions.length,1);
 const status=await(await fetch(base+`/api/device/${code}/status`)).json();assert.equal(status.records.length,1);assert.equal(status.acknowledged,true);assert.equal(status.journey.currentNodeId,'n17');assert.equal(status.journey.decisions.length,1);assert.equal(status.card.nodeId,'n17');
 assert.equal((await fetch(base+'/api/device/not-a-code/task')).status,404);
 assert.equal((await post('/api/echo',{index:99,quote:'test'})).status,404);
 if(isolated){const disk=JSON.parse(readFileSync(isolated.queueFile,'utf8'));assert.equal(disk[code].journey.currentNodeId,'n17');assert.equal(disk[code].journey.decisions.length,1);assert.equal(disk[code].records.length,1);}
 console.log(`PASS: isolated queue, task/ACK validation, observation retry, board_choice n5→n17 rules decision, journey retry, disk persistence. ${isolated?'隔离队列已清理':'外部 TEST_BASE'}；不是物理 ESP32 测试。`);
}finally{
 if(isolated){isolated.child.kill();await once(isolated.child,'exit');rmSync(isolated.queueFile,{force:true});}
}
