import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,loadState,STORAGE_KEY} from '../src/storyEngine.js';
import {initialJourney,activityEvent,applyJourneyEvent} from '../src/journey/engine.js';
import {memoryRecords,memoryBadge,memoryMarkdown} from '../src/memory.js';

function completed(){
 let j=initialJourney();
 const started=activityEvent(j,{eventId:'started-1',runId:'run-1',gameId:'heron-meal-ratio',semantic:'started',at:'2026-11-19T08:00:00.000Z'});
 j=applyJourneyEvent(j,started);
 const finished=activityEvent(j,{eventId:'finished-1',runId:'run-1',parentEventId:'started-1',gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'},at:'2026-11-19T08:01:00.000Z'});
 return applyJourneyEvent(j,finished);
}
function withStorage(fn){
 const old=globalThis.localStorage,values=new Map();
 globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 try{return fn(values);}finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
}

test('journeyMemory从同一event/decision投影，不另存完成副本',()=>{
 const state={...initialState(),journey:completed()},records=memoryRecords(state,'journey');
 assert.equal(records.length,1);assert.equal(records[0].eventId,'finished-1');assert.equal(records[0].runId,'run-1');
 assert.equal(records[0].decisionId,'decision:finished-1');assert.equal(records[0].truth,'fiction');
 assert.match(records[0].quote,/纸上比例想象/);assert.match(records[0].echo,/不是真实进食/);
 assert.equal(memoryBadge(state,'journey').records.length,1);assert.match(memoryMarkdown(state),/4 公斤/);
 assert.equal(Object.hasOwn(state,'journeyMemory'),false);
});

test('同一v2存档三次load保持n17和单一决策',()=>withStorage(values=>{
 values.set(STORAGE_KEY,JSON.stringify({...initialState(),journey:completed()}));
 for(let i=0;i<3;i++){
  const loaded=loadState();assert.equal(loaded.journey.currentNodeId,'n17');assert.equal(loaded.journey.decisions.length,1);
 }
}));

test('旧金句记录时间异常时徽标回退而不崩溃',()=>{
 const state={...initialState(),journal:[
  {nodeId:'n4',quote:'旧金句',confirmed:true,story:'旧故事',at:123},
  {nodeId:'n5',quote:'新记录',confirmed:true,story:'新故事',at:'2026-11-19T08:00:00.000Z'}
 ],golden:{journey:'story:n4'}};
 assert.doesNotThrow(()=>memoryBadge(state,'journey'));assert.equal(memoryBadge(state,'journey').date,'2026-11-19');
});

test('旧v2没有journey也能恢复，坏journey不污染旧手账',()=>withStorage(values=>{
 const legacy={...initialState(),journal:[{nodeId:'n4',quote:'家庭旧记录',confirmed:true,story:'旧故事'}]};delete legacy.journey;
 values.set(STORAGE_KEY,JSON.stringify(legacy));assert.equal(loadState().journey.currentNodeId,'n5');
 values.set(STORAGE_KEY,JSON.stringify({...legacy,journey:{schema:'bad'}}));
 const loaded=loadState();assert.equal(loaded.journey.currentNodeId,'n5');assert.deepEqual(loaded.journal,legacy.journal);
}));
