import test from 'node:test';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdirSync,rmSync} from 'node:fs';
const blockedPath=join(tmpdir(),`m23-device-journey-blocked-${process.pid}`);
mkdirSync(blockedPath,{recursive:true});
process.env.NATURE_ATOM_QUEUE_FILE=blockedPath;
const {initialJourney,activityEvent}=await import('../src/journey/engine.js');
const {acceptQueueJourneyEvent}=await import('../server/deviceJourney.js');

test('落盘失败返回未持久化并回滚内存推进，不伪报成功',()=>{
 const queue={journey:initialJourney(),records:[],acknowledged:false};
 const before=queue.journey;
 const started=activityEvent(before,{eventId:'board-start-no-disk',runId:'board-run-no-disk',gameId:'heron-meal-ratio',semantic:'started',source:'board_choice',nodeId:'n5',at:'board-ms:100'});
 const result=acceptQueueJourneyEvent(queue,started);
 assert.equal(result.accepted,false);assert.equal(result.persisted,false);assert.equal(result.error,'persistence_failed');
 assert.equal(result.journey,before);assert.equal(queue.journey,before);assert.equal(queue.journey.phase,'INVITATION');
});

test.after(()=>rmSync(blockedPath,{recursive:true,force:true}));
