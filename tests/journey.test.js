import test from 'node:test';
import assert from 'node:assert/strict';
import {initialJourney,activityEvent,applyJourneyEvent,restJourney,validJourney,currentJourneyCard,startedForRun} from '../src/journey/engine.js';
import {nodeById} from '../src/storyEngine.js';
import {comparisonResult} from '../src/journey/comparisons.js';

let seq=0;const id=prefix=>`${prefix}-${++seq}`;
function start(j,runId=id('run')){
 const eventId=id('started');
 return {runId,eventId,next:applyJourneyEvent(j,activityEvent(j,{eventId,runId,gameId:'heron-meal-ratio',semantic:'started',at:'2026-11-19T08:00:00.000Z'}))};
}
function finish(j,runId,parentEventId,bucketId='bucket-24'){
 return applyJourneyEvent(j,activityEvent(j,{eventId:id('finished'),runId,parentEventId,gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId},at:'2026-11-19T08:01:00.000Z'}));
}

test('当前run的父事件只按已归档started匹配，不混入快速重复开始的旧本地事件',()=>{
 const first=start(initialJourney(),'run-a');
 const second=activityEvent(first.next,{eventId:'started-b',runId:'run-b',gameId:'heron-meal-ratio',semantic:'started',at:'2026-11-19T08:00:01.000Z'});
 const withLateStart=applyJourneyEvent(first.next,second);
 assert.equal(startedForRun(withLateStart,'run-a','heron-meal-ratio')?.eventId,first.eventId);
 assert.equal(startedForRun(withLateStart,'run-b','heron-meal-ratio')?.eventId,'started-b');
 assert.equal(startedForRun(withLateStart,'run-a','other-game'),null);
 const done=finish(withLateStart,'run-a',startedForRun(withLateStart,'run-a','heron-meal-ratio').eventId);
 assert.equal(done.phase,'RESOLVED');
});
test('当前卡对空或畸形快照返回null，不在错误兜底前崩溃',()=>{
 assert.equal(currentJourneyCard(null),null);
 assert.equal(currentJourneyCard({...initialJourney(),phase:'RESOLVED',lastDecision:{}}),null);
 assert.equal(currentJourneyCard({...initialJourney(),phase:'PLAYING',activeGameId:'heron-meal-ratio',activeRunId:'run-a',events:[null]}),null);
});

test('开始只进入PLAYING，不提前移动地图',()=>{
 const j=initialJourney();assert.equal(j.currentNodeId,'n5');assert.equal(j.phase,'INVITATION');
 const s=start(j);assert.equal(s.next.phase,'PLAYING');assert.equal(s.next.currentNodeId,'n5');
 assert.equal(s.next.activeRunId,s.runId);assert.equal(s.next.revision,1);
});

test('完成一次产生n5→n17决策，结果引用真实家庭选择',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);
 assert.equal(done.phase,'RESOLVED');assert.equal(done.currentNodeId,'n17');
 assert.equal(done.decisions.length,1);assert.equal(done.decisions[0].toNodeId,'n17');
 assert.equal(done.decisions[0].replyParams.foodEquivalentKg,4);
 assert.equal(done.decisions[0].mode,'rules');assert.equal(done.decisions[0].basedOnEventIds.length,1);
 assert.ok(nodeById('n5').links.some(l=>l.to===done.currentNodeId));
 assert.match(currentJourneyCard(done).body,/4 公斤/);
 assert.equal(done.events.at(-1).source,'browser_game');
 assert.equal('strokes' in done.events.at(-1).payload,false);
 assert.equal(validJourney(done),true);
});

test('真实板端choice与网页共用规则决策，但不能伪装成IMU实测',()=>{
 const j=initialJourney();
 const started=activityEvent(j,{eventId:'board-start-1',runId:'board-run-1',gameId:'heron-meal-ratio',semantic:'started',source:'board_choice',nodeId:'n5',at:'board-ms:100'});
 const playing=applyJourneyEvent(j,started);assert.equal(playing.phase,'PLAYING');
 const finished=activityEvent(playing,{eventId:'board-finish-1',runId:'board-run-1',parentEventId:started.eventId,gameId:'heron-meal-ratio',semantic:'finished',source:'board_choice',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'},nodeId:'n5',at:'board-ms:200'});
 const done=applyJourneyEvent(playing,finished);
 assert.equal(done.currentNodeId,'n17');assert.equal(done.lastOutcome.foodEquivalentKg,4);assert.equal(done.lastDecision.mode,'rules');
 assert.equal(done.events.at(-1).source,'board_choice');assert.equal(done.events.at(-1).truth,'fiction');assert.equal(validJourney(done),true);
 const forged=activityEvent(j,{...started,eventId:'board-imu-forged',source:'board_imu',truth:'sensor'});
 assert.equal(applyJourneyEvent(j,forged),j);
});

test('重复事件完全幂等，不重复决策或revision',()=>{
 const s=start(initialJourney());const once=finish(s.next,s.runId,s.eventId);
 const event=once.events.at(-1);const twice=applyJourneyEvent(once,event);
 assert.equal(twice,once);assert.equal(twice.decisions.length,1);assert.equal(twice.revision,2);
});

test('跳过留下事件但不推进，之后可以重新开始',()=>{
 const s=start(initialJourney());
 const skipped=applyJourneyEvent(s.next,activityEvent(s.next,{eventId:id('skip'),runId:s.runId,parentEventId:s.eventId,gameId:'heron-meal-ratio',semantic:'skipped',at:'2026-11-19T08:02:00.000Z'}));
 assert.equal(skipped.currentNodeId,'n5');assert.equal(skipped.phase,'INVITATION');assert.equal(skipped.decisions.length,0);
 const again=start(skipped);assert.equal(again.next.phase,'PLAYING');
});

test('晚到旧节点事件只归档，不覆盖新revision',()=>{
 const first=start(initialJourney());const done=finish(first.next,first.runId,first.eventId);
 const late=activityEvent(done,{eventId:id('late'),runId:first.runId,parentEventId:first.eventId,gameId:'heron-meal-ratio',nodeId:'n5',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-48'},at:'2026-11-19T08:03:00.000Z'});
 const after=applyJourneyEvent(done,late);
 assert.equal(after.currentNodeId,'n17');assert.equal(after.revision,done.revision);
 assert.equal(after.decisions.length,1);assert.equal(after.events.length,done.events.length+1);
});

test('RESOLVED可收束到当前页，不回封面',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);const rest=restJourney(done);
 assert.equal(rest.phase,'INVITATION');assert.equal(rest.currentNodeId,'n17');
});

test('已结束旧run的晚到started只归档，不重新开局',()=>{
 const s=start(initialJourney());
 const skipped=applyJourneyEvent(s.next,activityEvent(s.next,{eventId:id('skip'),runId:s.runId,parentEventId:s.eventId,gameId:'heron-meal-ratio',semantic:'skipped',at:'2026-11-19T08:02:00.000Z'}));
 const late=activityEvent(skipped,{eventId:id('late-started'),runId:s.runId,gameId:'heron-meal-ratio',semantic:'started',at:'2026-11-19T08:03:00.000Z'});
 const after=applyJourneyEvent(skipped,late);
 assert.equal(after.revision,skipped.revision);assert.equal(after.phase,'INVITATION');assert.equal(after.activeRunId,null);
 assert.equal(after.events.length,skipped.events.length+1);
});

test('首卡拒绝伪造IMU来源、sensor真相和额外运动数值',()=>{
 const s=start(initialJourney());
 const forged=activityEvent(s.next,{eventId:id('forged'),runId:s.runId,parentEventId:s.eventId,gameId:'heron-meal-ratio',semantic:'finished',source:'board_imu',truth:'sensor',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24',strokes:999,peakKmh:88},at:'2026-11-19T08:04:00.000Z'});
 assert.equal(applyJourneyEvent(s.next,forged),s.next);
 const extra=activityEvent(s.next,{eventId:id('extra'),runId:s.runId,parentEventId:s.eventId,gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24',strokes:999},at:'2026-11-19T08:05:00.000Z'});
 assert.equal(applyJourneyEvent(s.next,extra),s.next);
});

test('缺必需数组的快照被拒绝，完成事件不会导致崩溃',()=>{
 const broken={...initialJourney(),presentedBeatIds:undefined};assert.equal(validJourney(broken),false);
 const event=activityEvent(initialJourney(),{eventId:id('broken'),runId:id('run'),gameId:'heron-meal-ratio',semantic:'started'});
 assert.equal(applyJourneyEvent(broken,event),broken);
});

test('坏决策与伪造结果被拒绝，不会进入当前卡渲染',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);
 const variants=[
  {...done,lastDecision:{...done.lastDecision,replyParams:{}}},
  {...done,decisions:[{...done.decisions[0],toNodeId:'n6'}]},
  {...done,decisions:[{...done.decisions[0],basedOnEventIds:[]}]},
  {...done,lastDecision:{...done.lastDecision,replyParams:{...done.lastDecision.replyParams,foodEquivalentKg:999,truth:'sensor',strokes:999}}}
 ];
 for(const bad of variants)assert.equal(validJourney(bad),false);
});

test('完成必须引用同局开始，缺失或跨run引用不推进',()=>{
 const s=start(initialJourney());
 const missing=activityEvent(s.next,{eventId:id('missing-parent'),runId:s.runId,gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'}});
 assert.equal(applyJourneyEvent(s.next,missing),s.next);
 const cross=activityEvent(s.next,{eventId:id('cross-parent'),runId:s.runId,parentEventId:id('other-run'),gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'}});
 assert.equal(applyJourneyEvent(s.next,cross),s.next);
});

test('必需结果字段与RESOLVED不变量缺失时快照无效',()=>{
 const missing={...initialJourney()};delete missing.lastOutcome;assert.equal(validJourney(missing),false);
 assert.equal(validJourney({...initialJourney(),phase:'RESOLVED'}),false);
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);
 assert.equal(validJourney({...done,lastOutcome:null}),false);
});

test('已结束run不能由快照恢复成PLAYING再次完成',()=>{
 const s=start(initialJourney());
 const skipped=applyJourneyEvent(s.next,activityEvent(s.next,{eventId:id('skip-terminal'),runId:s.runId,parentEventId:s.eventId,gameId:'heron-meal-ratio',semantic:'skipped'}));
 const zombie={...skipped,phase:'PLAYING',activeGameId:'heron-meal-ratio',activeRunId:s.runId};
 assert.equal(validJourney(zombie),false);
 const done=finish(s.next,s.runId,s.eventId);
 assert.equal(validJourney({...done,phase:'PLAYING',currentNodeId:'n5',currentBeatId:'n5.heron-meal-ratio',activeGameId:'heron-meal-ratio',activeRunId:s.runId}),false);
});

test('晚到finished只能归档，不能伪造成最新决策',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);
 const late=activityEvent(done,{eventId:id('late-decision'),runId:s.runId,parentEventId:s.eventId,gameId:'heron-meal-ratio',nodeId:'n5',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-48'}});
 const archived=applyJourneyEvent(done,late);const result=comparisonResult('heron-meal-ratio','bucket-48');
 const decision={decisionId:`decision:${late.eventId}`,basedOnEventIds:[late.eventId],fromNodeId:'n5',toNodeId:'n17',nextGameId:null,replyKey:'comparison.ratio.result',replyParams:result,mapDelta:{kind:'story_cursor',fromNodeId:'n5',toNodeId:'n17'},mode:'rules',createdAt:late.receivedAt};
 const forged={...archived,decisions:[...archived.decisions,decision],lastDecisionId:decision.decisionId,lastDecision:decision,lastOutcome:result};
 assert.equal(validJourney(forged),false);
});

test('processedEventIds必须与归档事件一致，重放保持幂等',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);const finished=done.events.at(-1);
 const missing={...done,processedEventIds:done.processedEventIds.slice(0,-1)};
 assert.equal(validJourney(missing),false);
 const extra={...done,processedEventIds:[...done.processedEventIds,'extra']};assert.equal(validJourney(extra),false);
 const replayed=applyJourneyEvent(done,finished);assert.equal(replayed,done);assert.equal(validJourney(replayed),true);
});

test('交错晚到terminal同样关闭旧run，重放与实际状态一致',()=>{
 let state=initialJourney();
 const send=(eventId,runId,semantic,parentEventId=null,bucketId)=>applyJourneyEvent(state,activityEvent(state,{eventId,runId,parentEventId,gameId:'heron-meal-ratio',semantic,truth:semantic==='finished'?'fiction':'self_report',payload:semantic==='finished'?{comparisonId:'heron-meal-ratio',bucketId}:{}}));
 state=send('b-start','B','started');state=send('c-start','C','started');state=send('c-late-finish','C','finished','c-start','bucket-24');
 state=send('b-skip','B','skipped','b-start');state=send('c-start-2','C','started');state=send('c-late-finish-2','C','finished','c-start-2','bucket-24');
 assert.equal(state.phase,'INVITATION');assert.equal(state.currentNodeId,'n5');assert.equal(state.decisions.length,0);assert.equal(validJourney(state),true);
 const event=state.events.at(-1),result=comparisonResult('heron-meal-ratio','bucket-24');
 const decision={decisionId:`decision:${event.eventId}`,basedOnEventIds:[event.eventId],fromNodeId:'n5',toNodeId:'n17',nextGameId:null,replyKey:'comparison.ratio.result',replyParams:result,mapDelta:{kind:'story_cursor',fromNodeId:'n5',toNodeId:'n17'},mode:'rules',createdAt:event.receivedAt};
 assert.equal(validJourney({...state,phase:'RESOLVED',currentNodeId:'n17',currentBeatId:'n17.after-heron-meal-ratio',decisions:[decision],lastDecisionId:decision.decisionId,lastDecision:decision,lastOutcome:result}),false);
});

test('含未收束started的事件流不能伪装成静息快照',()=>{
 const playing=start(initialJourney()).next;
 const snapshot={...playing,phase:'INVITATION',activeGameId:null,activeRunId:null};
 assert.equal(validJourney(snapshot),false);
});

test('损坏事件项只返回无效，不让快照校验抛错',()=>{
 for(const event of [null,undefined]){
  const broken={...initialJourney(),events:[event],processedEventIds:[]};
  assert.doesNotThrow(()=>validJourney(broken));assert.equal(validJourney(broken),false);
 }
});

test('完成快照JSON往返后仍保持有效与幂等',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);
 const restored=JSON.parse(JSON.stringify(done));assert.doesNotThrow(()=>validJourney(restored));assert.equal(validJourney(restored),true);
 assert.equal(applyJourneyEvent(restored,restored.events.at(-1)),restored);
});

test('推进事件必须保留对应决策、最新引用与完成拍点',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);
 const missing={...done,phase:'INVITATION',decisions:[],lastDecisionId:null,lastDecision:null,lastOutcome:null,completedGameIds:[],presentedBeatIds:[]};
 assert.equal(validJourney(missing),false);
 assert.equal(validJourney({...done,completedGameIds:['heron-meal-ratio','heron-meal-ratio']}),false);
 const rested=restJourney(done);assert.equal(validJourney({...rested,lastDecisionId:null,lastDecision:null}),false);
});

test('当前卡只给一个主邀请，结果卡标出来源与纸上边界',()=>{
 const first=currentJourneyCard(initialJourney());
 assert.equal(first.gameId,'heron-meal-ratio');assert.equal(first.invitation,'另一种鸟，一口能吞下多大的鱼？');
 const s=start(initialJourney()),done=finish(s.next,s.runId,s.eventId),card=currentJourneyCard(done);
 assert.equal(card.resolved,true);assert.ok(card.sourceIds.includes('book')&&card.sourceIds.includes('freenote'));
 assert.match(card.body,/纸上比例想象/);assert.match(card.body,/南极磷虾/);
});

test('20次确定性决策全部来自links且零重复、零伪造传感器',()=>{
 for(let i=0;i<20;i++){
  const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId,i%2?'bucket-12':'bucket-48');
  assert.ok(nodeById('n5').links.some(l=>l.to===done.decisions[0].toNodeId));
  assert.equal(done.decisions.length,1);assert.equal(done.events.length,2);
  assert.equal(done.events.every(e=>e.source==='browser_game'),true);
  assert.equal(done.events.every(e=>!('peakKmh' in e.payload)&&!('strokes' in e.payload)),true);
 }
});
