import test from 'node:test';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rmSync} from 'node:fs';
process.env.NATURE_ATOM_QUEUE_FILE=join(tmpdir(),`m23-device-journey-${process.pid}.json`);
const {initialJourney,activityEvent,validJourney}=await import('../src/journey/engine.js');
const {queueJourney,acceptQueueJourneyEvent}=await import('../server/deviceJourney.js');
const queue=()=>({pack:{id:'task-1'},expiresAt:Date.now()+10000,acknowledged:false,records:[],commandSeq:0,commands:[]});
function boardEvent(j,values){return activityEvent(j,{gameId:'heron-meal-ratio',nodeId:'n5',source:'board_choice',at:'board-ms:100',...values});}

test('设备queue从合法初始旅程开始，不污染录音队列字段',()=>{
 const q=queue();const j=queueJourney(q);
 assert.equal(j.currentNodeId,'n5');assert.equal(validJourney(j),true);
 assert.equal(q.acknowledged,false);assert.deepEqual(q.records,[]);assert.equal(q.pack.id,'task-1');
});

test('board started/finished产生n17与4公斤，重试不重复revision',()=>{
 const q=queue();const j=queueJourney(q);
 const started=boardEvent(j,{eventId:'board-start-1',runId:'board-run-1',semantic:'started'});
 const first=acceptQueueJourneyEvent(q,started);
 assert.equal(first.accepted,true);assert.equal(first.journey.phase,'PLAYING');
 const finished=boardEvent(first.journey,{eventId:'board-finish-1',runId:'board-run-1',parentEventId:started.eventId,semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'}});
 const second=acceptQueueJourneyEvent(q,finished);
 assert.equal(second.accepted,true);assert.equal(second.journey.currentNodeId,'n17');assert.equal(second.journey.lastOutcome.foodEquivalentKg,4);
 assert.equal(second.journey.lastDecision.mode,'rules');assert.equal(second.card.nodeId,'n17');assert.match(second.card.body,/4 公斤/);
 const duplicate=acceptQueueJourneyEvent(q,finished);
 assert.equal(duplicate.accepted,false);assert.equal(duplicate.duplicate,true);assert.equal(duplicate.journey,second.journey);
 assert.equal(duplicate.journey.revision,2);assert.equal(duplicate.journey.decisions.length,1);
});

test('缺parent和伪造sensor不会推进设备旅程',()=>{
 const q=queue();const j=queueJourney(q);
 const orphan=boardEvent(j,{eventId:'board-orphan',runId:'board-orphan-run',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'}});
 const rejected=acceptQueueJourneyEvent(q,orphan);
 assert.equal(rejected.accepted,false);assert.equal(rejected.duplicate,false);assert.equal(rejected.journey.currentNodeId,'n5');
 const forged=boardEvent(j,{eventId:'board-sensor',runId:'board-sensor-run',semantic:'started',source:'board_imu',truth:'sensor'});
 assert.equal(acceptQueueJourneyEvent(q,forged).accepted,false);assert.equal(q.journey.events.length,0);
});

test('坏快照保留现场并显式报错，只读初始化不清空历史',()=>{
 const q={...queue(),journey:{schema:'nature-atom.journey.v1',journeyId:'damaged-family-history',events:[{eventId:'keep-me'}]}};
 const damaged=q.journey;
 assert.equal(queueJourney(q),null);assert.equal(q.journey,damaged);assert.equal(q.journey.journeyId,'damaged-family-history');
 const result=acceptQueueJourneyEvent(q,boardEvent(initialJourney(),{eventId:'must-not-reset',runId:'run-x',semantic:'started'}));
 assert.equal(result.accepted,false);assert.equal(result.error,'invalid_journey');assert.equal(result.journey,null);assert.equal(q.journey,damaged);
});

test.after(()=>rmSync(process.env.NATURE_ATOM_QUEUE_FILE,{force:true}));
