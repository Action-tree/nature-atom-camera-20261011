import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/storyEngine.js';
import {activityEvent} from '../src/journey/engine.js';
import {applyStateJourneyEvent} from '../src/journey/state.js';

const ids={run:'run-a',start:'start-a',finish:'finish-a'};
function started(state=initialState()){
 const event=activityEvent(state.journey,{eventId:ids.start,runId:ids.run,gameId:'heron-meal-ratio',semantic:'started'});
 return applyStateJourneyEvent(state,event).state;
}
function finished(state){
 return activityEvent(state.journey,{eventId:ids.finish,runId:ids.run,parentEventId:ids.start,gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'}});
}
test('旧chain已经访问n17时，真实旅程完成不重复追加path',()=>{
 const legacy=initialState();legacy.chain={...legacy.chain,opened:['n5','n17'],path:['n5','n17']};
 const result=applyStateJourneyEvent(started(legacy),finished(started(legacy)));
 assert.equal(result.accepted,true);assert.deepEqual(result.state.chain.path,['n5','n17']);
 assert.equal(result.state.chain.lastJourneyEventId,ids.finish);
});
test('被拒绝事件返回明确失败且不产生新状态',()=>{
 const state=initialState();const event=activityEvent(state.journey,{eventId:'bad',runId:'bad',parentEventId:'missing',gameId:'heron-meal-ratio',semantic:'skipped'});
 const result=applyStateJourneyEvent(state,event);assert.equal(result.accepted,false);assert.equal(result.state,state);
});
test('晚到归档即使revision不变也返回已接收，供界面解除等待',()=>{
 const playing=started();const done=applyStateJourneyEvent(playing,finished(playing)).state;
 const late=activityEvent(done.journey,{eventId:'late-skip',runId:ids.run,parentEventId:ids.start,gameId:'heron-meal-ratio',semantic:'skipped',nodeId:'n5'});
 const result=applyStateJourneyEvent(done,late);assert.equal(result.accepted,true);assert.equal(result.state.journey.revision,done.journey.revision);
 assert.equal(result.state.journey.events.at(-1).eventId,'late-skip');
});
