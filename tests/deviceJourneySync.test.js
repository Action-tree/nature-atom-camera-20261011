import test from 'node:test';
import assert from 'node:assert/strict';
import {initialJourney,activityEvent} from '../src/journey/engine.js';
import {missingJourneyEvents,postJourneyEvent} from '../src/journey/deviceJourneySync.js';
const j=initialJourney();
const started=activityEvent(j,{eventId:'start-1',runId:'run-1',gameId:'heron-meal-ratio',semantic:'started',source:'board_choice'});
const finished=activityEvent(j,{...started,eventId:'finish-1',semantic:'finished',parentEventId:started.eventId,truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'}});

test('只上传远端缺失的事件，保持parent先于terminal且每轮最多两条',()=>{
 assert.deepEqual(missingJourneyEvents([started,finished],{events:[]}).map(e=>e.eventId),['start-1','finish-1']);
 assert.deepEqual(missingJourneyEvents([started,finished],{events:[started]}).map(e=>e.eventId),['finish-1']);
 assert.deepEqual(missingJourneyEvents([started,finished],{events:[started,finished]}),[]);
 assert.equal(missingJourneyEvents([started,{...finished,eventId:'third'},{...finished,eventId:'fourth'}],{events:[]}).length,2);
});

test('远端坏快照或缺少事件数组时不上传，避免把全部本地事件反复灌入',()=>{
 assert.deepEqual(missingJourneyEvents([started,finished],null),[]);
 assert.deepEqual(missingJourneyEvents([started,finished],{}),[]);
 assert.deepEqual(missingJourneyEvents([started,finished],{events:null}),[]);
});

test('上传保留原eventId，非2xx明确失败',async t=>{
 const original=globalThis.fetch;t.after(()=>{globalThis.fetch=original;});
 let body;
 globalThis.fetch=async(url,options)=>{body=JSON.parse(options.body);return new Response(JSON.stringify({accepted:true}),{status:200});};
 const response=await postJourneyEvent('a'.repeat(32),started);
 assert.equal(response.accepted,true);assert.equal(body.eventId,'start-1');assert.equal(body.parentEventId,null);
 globalThis.fetch=async()=>new Response(JSON.stringify({error:'persistence_failed'}),{status:500});
 await assert.rejects(()=>postJourneyEvent('a'.repeat(32),finished),/旅程暂未同步/);
});
