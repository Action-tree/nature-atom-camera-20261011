# 每日观鸟：自然比较旅程竖切 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在网页端交付一个可离线完成、可重开恢复、能手账回看的确定性闭环：`n5 捕食处境 → 大蓝鹭食量比例想象 → n17 磷虾食物网`，为后续真板、IMU、FreeNote和其他玩法复用同一事件合同。

**Architecture:** 预审比较内容只提供事实、选项和合法节点桥接；纯函数旅程引擎独占状态推进、事件去重、晚到归档与决策；React只生成事件并渲染当前卡。既有 `nature-atom-tern-v2` 增加一个可向后兼容的 `journey` 分支，手账从同一事件/决策投影，不另写一份完成记录。

**Tech Stack:** React 19、原生JavaScript ESM、浏览器localStorage、现有CSS、Node `node:test`、Playwright Chromium；不新增依赖、不调用外部模型、不访问FreeNote、不写真板。

---

## 范围与验收边界

本计划只实施主Spec的 M23-G1 网页竖切，拆出可独立使用的软件，不同时实现其他子系统。

- 做：1张比例比较卡、统一活动事件、确定性 `JourneyDecision`、完成/跳过/重复/晚到/重开/离线/无FreeNote、同源手账、20次合法决策测试、真实浏览器走查。
- 不做：真板协议或固件、repack/烧录、真实IMU接入、真实FreeNote导入、外部模型、公开内容发布、新传感器。
- 覆盖边界：本计划没有模型适配器，因此只验收上述七类本地用例，不能把Spec中的“模型失败”第八类写成已通过；它随独立AI接话计划用合成失败适配器验收。
- 首卡事实沿用现有家庭共读素材的“书目＋FreeNote口述”来源，明确 `verification=family_reading`；不把它升级为独立科学核验，不复制口述原话。
- “离线”指页面已打开后断网仍可完成本地闭环；不承诺无Service Worker时的断网冷启动。
- 用户未授权git commit，因此本计划不含add/commit步骤。执行者不得自行提交。
- 完成本计划不等于P1真板、P2家庭采用或完整AI P0验收；这些仍由主Spec的后续门决定。

## 文件结构与职责

**新增**

- `src/journey/comparisons.js`：自然比较内容注册表、体重档位、比例计算与结果文案。
- `src/journey/engine.js`：旅程状态、活动事件工厂、状态推进、去重、晚到处理、当前卡与决策文案。
- `src/journey/journeyMemory.js`：从决策和事件生成手账投影，不保存第二份完成事实。
- `src/journey/DailyJourney.jsx`：当前旅程卡、结果卡和收束入口。
- `src/journey/NaturalCompare.jsx`：首卡的邀请、家庭档位选择、完成与跳过。
- `src/journey/journey.css`：当前卡与比较组件的窄屏安全样式。
- `tests/comparisons.test.js`：内容与计算器合同。
- `tests/journey.test.js`：状态机、幂等、晚到、20次合法决策。
- `tests/journeyMemory.test.js`：恢复、手账同源和真相边界。
- `tests/journey-browser.mjs`：真实浏览器完整闭环、三次重开、同源手账和已加载页面断网。

**修改**

- `src/storyEngine.js`：在既有状态中可选地加入 `journey`，旧存档无此字段时补初始值。
- `src/memory.js`：把旅程比较投影并入“迁徙手记”，保留原故事记录。
- `src/field/pages.js`：把 `journey` 设为默认页，不删除旧页面。
- `src/field/FieldReader.jsx`：接入当前卡和事件更新，手账“继续旅程”返回当前卡。
- `src/field/exploration.js`：为当前卡提供非游戏触发的情境导航和语音目的地标签。
- `src/main.jsx`：引入旅程样式。
- `src/App.jsx`：把“只从单一FreeNote标签抽取”的旧说明改为“仅使用成人审核的低敏导入批次”。
- `tests/m21-context-browser.mjs`、`tests/m21-path-browser.mjs`：旧测试先显式回字堆，适配新的默认旅程首页，不改其原有断言目标。

## 统一接口先行约定

`NaturalCompare` 不直接改节点、不写手账、不调用模型；它只调用 `onEvent(activityEvent(...))`。`FieldReader` 是唯一把事件写进React状态的网页入口。

首卡完成事件的最低形状：

```js
{
  schema:'nature-atom.activity-event.v1',
  eventId:'由crypto.randomUUID生成',
  journeyId:'arctic-tern-home',
  nodeId:'n5',gameId:'heron-meal-ratio',runId:'每局新UUID',
  parentEventId:'同局started事件ID',
  source:'browser_game',semantic:'finished',truth:'fiction',
  payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'},
  occurredAt:'ISO时间',receivedAt:'同一ISO时间'
}
```

`payload` 只存家庭选择；计算结果由内容注册表重算，防止客户端提交一个任意“4公斤”冒充事实。完成决策的 `replyParams` 才保存计算结果、来源和 `verification`。所有首卡游戏事件均为 `source=browser_game`，不得出现 `strokes`、`peakKmh` 或 `source=board_imu`。

---

### Task 1: 自然比较内容与比例计算器

**Files:**
- Create: `src/journey/comparisons.js`
- Test: `tests/comparisons.test.js`

- [ ] **Step 1: 写失败测试，锁定内容、计算和安全边界**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPARISONS,comparisonById,comparisonResult,comparisonReply} from '../src/journey/comparisons.js';

test('首卡来自家庭阅读，桥接n5既有链接n17，不需要IMU',()=>{
 const g=comparisonById('heron-meal-ratio');
 assert.equal(g.nodeId,'n5');assert.equal(g.toNodeId,'n17');
 assert.equal(g.kind,'ratio');assert.equal(g.inputAdapter,'browser_choice');
 assert.deepEqual(g.sourceIds,['book','freenote']);
 assert.equal(g.verification,'family_reading');
 assert.match(g.safety,/不进行真实进食挑战/);
});

test('1/6比例由注册表计算，24公斤对应4公斤纸上想象',()=>{
 const r=comparisonResult('heron-meal-ratio','bucket-24');
 assert.equal(r.bodyMassKg,24);assert.equal(r.foodEquivalentKg,4);
 assert.equal(r.ratio,1/6);assert.equal(r.truth,'fiction');
 assert.equal(r.verification,'family_reading');
 assert.match(comparisonReply(r),/4 公斤/);
 assert.match(comparisonReply(r),/纸上比例想象/);
});

test('未知游戏、未知档位和非比例调用安全拒绝',()=>{
 assert.equal(comparisonById('made-up'),null);
 assert.equal(comparisonResult('heron-meal-ratio','bucket-999'),null);
 assert.equal(comparisonResult('made-up','bucket-24'),null);
});

test('首版只上线一张卡，避免未核验候选混入',()=>{
 assert.deepEqual(Object.keys(COMPARISONS),['heron-meal-ratio']);
});
```

- [ ] **Step 2: 运行测试确认红灯**

Run: `node --test tests/comparisons.test.js`

Expected: FAIL，错误为找不到 `../src/journey/comparisons.js`。

- [ ] **Step 3: 新增完整内容与计算实现**

```js
export const COMPARISONS={
 'heron-meal-ratio':{
  id:'heron-meal-ratio',kind:'ratio',nodeId:'n5',toNodeId:'n17',
  title:'一口能吃多大？',subject:'大蓝鹭',
  invitation:'另一种鸟，一口能吞下多大的鱼？',
  explanation:'家庭共读里，约 3 公斤的大蓝鹭能整条吞下约 0.5 公斤的鱼。我们只把这个 1/6 的身体比例拿来想象，不把它套成所有鸟或人的本领。',
  sourceIds:['book','freenote'],verification:'family_reading',inputAdapter:'browser_choice',
  safety:'只做纸上比例想象，不进行真实进食挑战，不吞食、不称重食物，也不评价孩子的身体。',
  base:{animalMassKg:3,foodMassKg:.5},
  buckets:[
   {id:'bucket-12',bodyMassKg:12,label:'按 12 公斤想象'},
   {id:'bucket-24',bodyMassKg:24,label:'按 24 公斤想象'},
   {id:'bucket-48',bodyMassKg:48,label:'按 48 公斤想象'}
  ]
 }
};
export function comparisonById(id){return COMPARISONS[id]||null;}
export function comparisonResult(gameId,bucketId){
 const g=comparisonById(gameId);if(!g||g.kind!=='ratio')return null;
 const bucket=g.buckets.find(b=>b.id===bucketId);if(!bucket)return null;
 const ratio=g.base.foodMassKg/g.base.animalMassKg;
 return {comparisonId:g.id,kind:g.kind,bucketId:bucket.id,bodyMassKg:bucket.bodyMassKg,
  foodEquivalentKg:Number((bucket.bodyMassKg*ratio).toFixed(2)),ratio,unit:'kg',
  truth:'fiction',sourceIds:[...g.sourceIds],verification:g.verification};
}
export function comparisonReply(result){
 if(!result||result.kind!=='ratio')return '';
 return `刚才选的是约 ${result.bodyMassKg} 公斤；按大蓝鹭这次的 1/6 比例，相当于约 ${result.foodEquivalentKg} 公斤食物。这是纸上比例想象，不是真实进食。`;
}
```

- [ ] **Step 4: 运行测试确认转绿并跑相邻回归**

Run: `node --test tests/comparisons.test.js tests/memories.test.js`

Expected: 新文件4项及既有记忆测试全部PASS，0 failures。

---

### Task 2: 统一事件与确定性旅程引擎

**Files:**
- Create: `src/journey/engine.js`
- Test: `tests/journey.test.js`

- [ ] **Step 1: 写状态机、去重、晚到和20次合法决策失败测试**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {initialJourney,activityEvent,applyJourneyEvent,restJourney,validJourney,currentJourneyCard} from '../src/journey/engine.js';
import {nodeById} from '../src/storyEngine.js';

let seq=0;const id=prefix=>`${prefix}-${++seq}`;
function start(j,runId=id('run')){
 const eventId=id('started');
 return {runId,eventId,next:applyJourneyEvent(j,activityEvent(j,{eventId,runId,gameId:'heron-meal-ratio',semantic:'started',at:'2026-11-19T08:00:00.000Z'}))};
}
function finish(j,runId,parentEventId,bucketId='bucket-24'){
 return applyJourneyEvent(j,activityEvent(j,{eventId:id('finished'),runId,parentEventId,gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId},at:'2026-11-19T08:01:00.000Z'}));
}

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
 const late=activityEvent(done,{eventId:id('late'),runId:'old-run',gameId:'heron-meal-ratio',nodeId:'n5',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-48'},at:'2026-11-19T08:03:00.000Z'});
 const after=applyJourneyEvent(done,late);
 assert.equal(after.currentNodeId,'n17');assert.equal(after.revision,done.revision);
 assert.equal(after.decisions.length,1);assert.equal(after.events.length,done.events.length+1);
});

test('RESOLVED可收束到当前页，不回封面',()=>{
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);const rest=restJourney(done);
 assert.equal(rest.phase,'INVITATION');assert.equal(rest.currentNodeId,'n17');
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
```

- [ ] **Step 2: 运行测试确认红灯**

Run: `node --test tests/journey.test.js`

Expected: FAIL，错误为找不到 `../src/journey/engine.js`。

- [ ] **Step 3: 实现完整纯函数引擎**

创建 `src/journey/engine.js`，完整内容为：

```js
import {ARCTIC_TERN} from '../themes/arctic-tern.js';
import {COMPARISONS,comparisonById,comparisonResult,comparisonReply} from './comparisons.js';
export const JOURNEY_SCHEMA='nature-atom.journey.v1';
export const EVENT_SCHEMA='nature-atom.activity-event.v1';
const SOURCES=['board_imu','browser_game','board_audio','live_transcript','freenote_note'];
const SEMANTICS=['started','finished','skipped','failed','note_received'];
const TRUTHS=['sensor','self_report','fiction','curated_fact'];
const node=id=>ARCTIC_TERN.nodes.find(n=>n.id===id)||null;
export function gameForNode(nodeId){return Object.values(COMPARISONS).find(g=>g.nodeId===nodeId)||null;}
export function initialJourney(){
 return {schema:JOURNEY_SCHEMA,journeyId:'arctic-tern-home',characterId:'arctic-tern',contentVersion:'m23.p0.1',revision:0,
  currentNodeId:'n5',currentBeatId:'n5.heron-meal-ratio',phase:'INVITATION',activeGameId:null,activeRunId:null,
  presentedBeatIds:['n5.heron-meal-ratio'],completedGameIds:[],lastDecisionId:null,lastOutcome:null,
  pendingEventIds:[],lastImportedNoteBatchId:null,ended:false,processedEventIds:[],events:[],decisions:[],lastDecision:null};
}
export function activityEvent(journey,{eventId,runId,gameId,semantic,truth='self_report',payload={},source='browser_game',nodeId=journey.currentNodeId,parentEventId=null,at=new Date().toISOString()}){
 return {schema:EVENT_SCHEMA,eventId,journeyId:journey.journeyId,nodeId,gameId,runId,parentEventId,source,semantic,truth,payload,occurredAt:at,receivedAt:at};
}
function validEvent(j,e){
 if(!e||e.schema!==EVENT_SCHEMA||e.journeyId!==j.journeyId)return false;
 if(![e.eventId,e.runId,e.gameId,e.nodeId].every(x=>typeof x==='string'&&x.length>0&&x.length<=100))return false;
 if(!SOURCES.includes(e.source)||!SEMANTICS.includes(e.semantic)||!TRUTHS.includes(e.truth))return false;
 if(!comparisonById(e.gameId)||!node(e.nodeId)||!e.payload||typeof e.payload!=='object'||Array.isArray(e.payload))return false;
 if(e.semantic==='finished'&&(!comparisonResult(e.gameId,e.payload.bucketId)||e.payload.comparisonId!==e.gameId))return false;
 return typeof e.occurredAt==='string'&&typeof e.receivedAt==='string';
}
function archive(j,e){return {...j,events:[...j.events,e],processedEventIds:[...j.processedEventIds,e.eventId]};}
export function applyJourneyEvent(journey,event){
 if(!validJourney(journey)||!validEvent(journey,event)||journey.processedEventIds.includes(event.eventId))return journey;
 let next=archive(journey,event);const game=comparisonById(event.gameId);
 const late=event.nodeId!==journey.currentNodeId||(journey.activeRunId&&event.runId!==journey.activeRunId);
 if(late)return next;
 if(event.semantic==='started'){
  if(!['INVITATION','RESTING'].includes(journey.phase)||game.nodeId!==journey.currentNodeId)return next;
  return {...next,phase:'PLAYING',activeGameId:game.id,activeRunId:event.runId,lastOutcome:null,revision:journey.revision+1};
 }
 if(['skipped','failed'].includes(event.semantic)){
  if(journey.phase!=='PLAYING'||journey.activeRunId!==event.runId)return next;
  return {...next,phase:'INVITATION',activeGameId:null,activeRunId:null,lastOutcome:{semantic:event.semantic,runId:event.runId},revision:journey.revision+1};
 }
 if(event.semantic!=='finished'||journey.phase!=='PLAYING'||journey.activeRunId!==event.runId)return next;
 const result=comparisonResult(game.id,event.payload.bucketId);if(!result)return journey;
 if(!node(game.nodeId)?.links.some(l=>l.to===game.toNodeId))return journey;
 const decision={decisionId:`decision:${event.eventId}`,basedOnEventIds:[event.eventId],fromNodeId:game.nodeId,toNodeId:game.toNodeId,
  nextGameId:null,replyKey:'comparison.ratio.result',replyParams:result,mapDelta:{kind:'story_cursor',fromNodeId:game.nodeId,toNodeId:game.toNodeId},mode:'rules',createdAt:event.receivedAt};
 return {...next,phase:'RESOLVED',currentNodeId:game.toNodeId,currentBeatId:`${game.toNodeId}.after-${game.id}`,
  activeGameId:null,activeRunId:null,presentedBeatIds:[...new Set([...journey.presentedBeatIds,`${game.toNodeId}.after-${game.id}`])],
  completedGameIds:[...new Set([...journey.completedGameIds,game.id])],lastDecisionId:decision.decisionId,
  lastDecision:decision,decisions:[...journey.decisions,decision],lastOutcome:result,revision:journey.revision+1};
}
export function restJourney(journey){return journey.phase==='RESOLVED'?{...journey,phase:'INVITATION',revision:journey.revision+1}:journey;}
export function currentJourneyCard(journey){
 const n=node(journey.currentNodeId);if(!n)return null;
 if(journey.phase==='RESOLVED'&&journey.lastDecision){
  return {nodeId:n.id,title:n.title,eyebrow:'上一局让旅程走到了这里',body:`${comparisonReply(journey.lastDecision.replyParams)} ${n.fact}`,sourceIds:[...new Set([...n.sources,...journey.lastDecision.replyParams.sourceIds])],resolved:true};
 }
 const game=gameForNode(n.id);
 return {nodeId:n.id,title:n.title,eyebrow:n.kicker,body:`${n.guide} ${n.fact}`,invitation:game?.invitation||'',gameId:game?.id||null,sourceIds:n.sources,resolved:false};
}
export function validJourney(j){
 return !!(j&&j.schema===JOURNEY_SCHEMA&&typeof j.journeyId==='string'&&Number.isSafeInteger(j.revision)&&j.revision>=0&&node(j.currentNodeId)&&
 ['INVITATION','PLAYING','RESOLVED','RESTING'].includes(j.phase)&&Array.isArray(j.events)&&Array.isArray(j.decisions)&&Array.isArray(j.processedEventIds)&&
 j.events.every(e=>typeof e?.eventId==='string')&&j.decisions.every(d=>node(d.fromNodeId)?.links.some(l=>l.to===d.toNodeId)));
}
```

- [ ] **Step 4: 运行测试确认转绿**

Run: `node --test tests/journey.test.js tests/comparisons.test.js`

Expected: 两个文件全部PASS，0 failures；20次循环在1项测试内完成。

---

### Task 3: 向后兼容恢复与同源手账投影

**Files:**
- Create: `src/journey/journeyMemory.js`
- Modify: `src/storyEngine.js:1-30`
- Modify: `src/memory.js:1-18`
- Test: `tests/journeyMemory.test.js`

- [ ] **Step 1: 写恢复和手账同源失败测试**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,loadState,STORAGE_KEY} from '../src/storyEngine.js';
import {initialJourney,activityEvent,applyJourneyEvent} from '../src/journey/engine.js';
import {memoryRecords,memoryBadge,memoryMarkdown} from '../src/memory.js';

function completed(){
 let j=initialJourney();
 const started=activityEvent(j,{eventId:'started-1',runId:'run-1',gameId:'heron-meal-ratio',semantic:'started',at:'2026-11-19T08:00:00.000Z'});j=applyJourneyEvent(j,started);
 const finished=activityEvent(j,{eventId:'finished-1',runId:'run-1',parentEventId:'started-1',gameId:'heron-meal-ratio',semantic:'finished',truth:'fiction',payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'},at:'2026-11-19T08:01:00.000Z'});
 return applyJourneyEvent(j,finished);
}
test('journeyMemory从同一event/decision投影，不另存完成副本',()=>{
 const state={...initialState(),journey:completed()};const records=memoryRecords(state,'journey');
 assert.equal(records.length,1);assert.equal(records[0].eventId,'finished-1');assert.equal(records[0].runId,'run-1');
 assert.equal(records[0].decisionId,'decision:finished-1');assert.equal(records[0].truth,'fiction');
 assert.match(records[0].quote,/纸上比例想象/);assert.match(records[0].echo,/不是真实进食/);
 assert.equal(memoryBadge(state,'journey').records.length,1);assert.match(memoryMarkdown(state),/4 公斤/);
 assert.equal(Object.hasOwn(state,'journeyMemory'),false);
});
test('同一v2存档三次load保持n17和单一决策',()=>{
 const old=globalThis.localStorage;const values=new Map();
 globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 try{
  values.set(STORAGE_KEY,JSON.stringify({...initialState(),journey:completed()}));
  for(let i=0;i<3;i++){const loaded=loadState();assert.equal(loaded.journey.currentNodeId,'n17');assert.equal(loaded.journey.decisions.length,1);}
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});
test('旧v2没有journey也能恢复，坏journey不污染旧手账',()=>{
 const old=globalThis.localStorage;const values=new Map();globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 try{
  const legacy={...initialState()};delete legacy.journey;values.set(STORAGE_KEY,JSON.stringify(legacy));assert.equal(loadState().journey.currentNodeId,'n5');
  values.set(STORAGE_KEY,JSON.stringify({...legacy,journey:{schema:'bad'}}));const loaded=loadState();assert.equal(loaded.journey.currentNodeId,'n5');assert.deepEqual(loaded.journal,legacy.journal);
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});
```

- [ ] **Step 2: 运行测试确认红灯**

Run: `node --test tests/journeyMemory.test.js`

Expected: FAIL，首先表现为 `memoryRecords` 没有比较记录；在实现前不要求测试通过。

- [ ] **Step 3: 新增手账投影**

创建 `src/journey/journeyMemory.js`：

```js
export function journeyMemoryRecords(journey){
 if(!journey)return [];
 return (journey.decisions||[]).map(decision=>{
  const eventId=decision.basedOnEventIds[0];const event=journey.events.find(e=>e.eventId===eventId);const p=decision.replyParams;
  return {id:`journey:${decision.decisionId}`,decisionId:decision.decisionId,eventId,runId:event?.runId||'',nodeId:decision.fromNodeId,
   speaker:'游戏记录',label:'自然比较 · 纸上想象',kind:'comparison',truth:p.truth,confirmed:true,at:decision.createdAt,
   quote:`纸上比例想象：约 ${p.bodyMassKg} 公斤，按大蓝鹭这次的 1/6 比例，相当于约 ${p.foodEquivalentKg} 公斤食物。`,
   echo:'这是比例想象，不是真实进食，也不是人的能力评价。这一局让旅程从捕食处境来到了磷虾食物网。',
   nextQuestion:'一只很小的磷虾，为什么会养活许多大动物？',sourceIds:p.sourceIds};
 });
}
```

- [ ] **Step 4: 修改既有状态加载，保留旧存档**

在 `src/storyEngine.js` 顶部现有import之后加入：

```js
import {initialJourney,validJourney} from './journey/engine.js';
```

把 `initialState` 整个函数替换为：

```js
export const initialState=()=>({version:2,journal:[],chain:{current:THEME.entry,opened:[],path:[]},outdoor:[],activities:[],journey:initialJourney(),wind:{seen:[],bag:[],last:null},stack:{last:null,bag:[]},islands:{},explore:{pageId:'stack',charId:null,subject:null,reason:'',source:'user',updatedAt:''},golden:{},badgeNames:{},activeBadge:'journey',nextQuestion:'',name:'',createdAt:new Date().toISOString()});
```

在 `validState` 的既有版本检查之后加入：

```js
 if(s.journey!=null&&!validJourney(s.journey))return false;
```

把 `loadState` 整个函数替换为：

```js
export function loadState(){
 if(typeof localStorage==='undefined')return initialState();
 try{const s=JSON.parse(localStorage.getItem(STORAGE_KEY));if(validState(s))return {...initialState(),...s,journey:validJourney(s.journey)?s.journey:initialJourney()};}catch{}
 try{const old=JSON.parse(localStorage.getItem(LEGACY_KEY));const m=migrateLegacy(old);if(m)return {...m,journey:initialJourney()};}catch{}
 return initialState();
}
```

- [ ] **Step 5: 修改memory.js，让手账读取同一投影**

在 `src/memory.js` 顶部加入：

```js
import {journeyMemoryRecords} from './journey/journeyMemory.js';
```

把 `memoryRecords` 的 `journey` 分支替换为：

```js
 if(type==='journey')return [...(state.journal||[]).map(e=>({...e,id:'story:'+e.nodeId,speaker:'我',label:'迁徙手记',kind:'story',echo:e.story,nextQuestion:e.followup})),...journeyMemoryRecords(state.journey)].sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));
```

把 `memoryBadge` 的 `journey` 分支替换为：

```js
 if(type==='journey'){
  const base=journalBadge(state),records=memoryRecords(state,type);const chosen=records.find(r=>r.id===state.golden?.journey)||records.at(-1);
  return {...base,records,complete:records.length>0,quote:chosen?.quote||base.quote,goldenId:chosen?.id||null,motifReason:chosen?.echo||base.motifReason,date:(chosen?.at||base.date).slice(0,10)};
 }
```

- [ ] **Step 6: 运行恢复、手账和既有故事回归**

Run: `node --test tests/journeyMemory.test.js tests/memories.test.js tests/story.test.js tests/exploration.test.js`

Expected: 全部PASS，0 failures；既有18节点、故事链接和记忆测试不减少。

---

### Task 4: 当前旅程卡与自然比较交互

**Files:**
- Create: `src/journey/DailyJourney.jsx`
- Create: `src/journey/NaturalCompare.jsx`
- Create: `src/journey/journey.css`
- Modify: `src/main.jsx:1`

- [ ] **Step 1: 写组件所需的静态合同测试**

在 `tests/journey.test.js` 末尾追加：

```js
test('当前卡只给一个主邀请，结果卡标出来源与纸上边界',()=>{
 const first=currentJourneyCard(initialJourney());
 assert.equal(first.gameId,'heron-meal-ratio');assert.equal(first.invitation,'另一种鸟，一口能吞下多大的鱼？');
 const s=start(initialJourney());const done=finish(s.next,s.runId,s.eventId);const card=currentJourneyCard(done);
 assert.equal(card.resolved,true);assert.ok(card.sourceIds.includes('book')&&card.sourceIds.includes('freenote'));
 assert.match(card.body,/纸上比例想象/);assert.match(card.body,/南极磷虾/);
});
```

- [ ] **Step 2: 运行新增合同测试**

Run: `node --test tests/journey.test.js`

Expected: 立即PASS；此测试锁定Task 2已有接口，避免UI另造卡片事实。若FAIL，先修引擎接口，不在组件中硬编码绕过。

- [ ] **Step 3: 新增NaturalCompare组件**

```jsx
import React,{useState} from 'react';
import {ArrowRight,Check,X} from 'lucide-react';
import {activityEvent} from './engine.js';
import {comparisonById,comparisonResult} from './comparisons.js';
const uuid=()=>crypto.randomUUID();
export default function NaturalCompare({journey,gameId,onEvent}){
 const game=comparisonById(gameId);const [bucketId,setBucketId]=useState('');const [localRun,setLocalRun]=useState(null);
 if(!game)return null;
 const playing=journey.phase==='PLAYING'&&journey.activeGameId===gameId;const runId=journey.activeRunId||localRun?.runId;
 function start(){
  const next={runId:uuid(),eventId:uuid()};setLocalRun(next);
  onEvent(activityEvent(journey,{eventId:next.eventId,runId:next.runId,gameId,semantic:'started'}));
 }
 function finish(){
  if(!playing||!runId||!comparisonResult(gameId,bucketId))return;
  onEvent(activityEvent(journey,{eventId:uuid(),runId,parentEventId:localRun?.eventId||journey.events.find(e=>e.runId===runId&&e.semantic==='started')?.eventId||null,gameId,semantic:'finished',truth:'fiction',payload:{comparisonId:gameId,bucketId}}));
 }
 function skip(){
  if(!playing||!runId)return;
  onEvent(activityEvent(journey,{eventId:uuid(),runId,parentEventId:localRun?.eventId||null,gameId,semantic:'skipped'}));
 }
 if(!playing)return <div className="compare-invite"><p>{game.explanation}</p><button className="primary big-action" onClick={start}>{game.invitation}<ArrowRight size={18}/></button><p className="fine-print">{game.safety}</p></div>;
 return <div className="compare-play"><span className="eyebrow">一起跑一场 · 纸上比例想象</span><h2>{game.title}</h2><p>不用填真实体重。选一个想象档位，看看同一把比例尺会讲出什么。</p><div className="compare-buckets">{game.buckets.map(b=><button key={b.id} className={bucketId===b.id?'selected':''} aria-pressed={bucketId===b.id} onClick={()=>setBucketId(b.id)}>{b.label}</button>)}</div>{bucketId&&<p className="compare-preview" role="status">{game.subject}这次约为身体的 1/6；你的选择也只按同一比例计算。</p>}<button className="primary full" disabled={!bucketId} onClick={finish}><Check size={17}/>完成这次比例想象</button><button className="text-button" onClick={skip}><X size={15}/>这次先不玩</button><p className="fine-print">{game.safety} 来源状态：家庭阅读转述，未作为独立科学核验。</p></div>;
}
```

- [ ] **Step 4: 新增DailyJourney组件**

```jsx
import React from 'react';
import {BookOpen,Map,ArrowRight} from 'lucide-react';
import {currentJourneyCard} from './engine.js';
import NaturalCompare from './NaturalCompare.jsx';
export default function DailyJourney({journey,onEvent,onRest,onBadge,onSources}){
 const card=currentJourneyCard(journey);if(!card)return <section className="journey-page"><p role="alert">当前旅程卡无法读取，请保留手账并重新开始。</p></section>;
 return <section className="journey-page"><div className="journey-scene" aria-hidden="true"><span className="journey-bird">⌁</span><i/><i/><i/></div><div className="eyebrow">每日观鸟 · {card.eyebrow}</div><h1>{card.title}</h1><p className="journey-story">{card.body}</p>
  {card.resolved?<div className="journey-resolved"><button className="primary" onClick={onRest}>把这一页留在这里<ArrowRight size={17}/></button><button className="secondary" onClick={onBadge}>看看这次留下的路牌</button></div>:card.gameId?<NaturalCompare journey={journey} gameId={card.gameId} onEvent={onEvent}/>:<p className="journey-rest">这一段先收在这里。下次回来，还从这只鸟的旅途继续。</p>}
  <div className="journey-tools"><button className="text-button" onClick={()=>onSources(card.sourceIds)}><BookOpen size={15}/>事实与想象边界</button><span><Map size={14}/>故事位置，不是实时GPS</span></div>
 </section>;
}
```

- [ ] **Step 5: 新增完整样式并引入**

创建 `src/journey/journey.css`：

```css
.journey-page{max-width:880px;margin:0 auto;padding:clamp(20px,4vw,48px) 20px 150px}.journey-scene{position:relative;height:180px;border-radius:28px;background:linear-gradient(160deg,#e5efe7,#d6e4e6);overflow:hidden;margin-bottom:28px}.journey-scene i{position:absolute;left:-10%;width:120%;height:1px;background:#91aaa4;transform:rotate(-7deg)}.journey-scene i:nth-child(2){top:62%}.journey-scene i:nth-child(3){top:72%}.journey-scene i:nth-child(4){top:82%}.journey-bird{position:absolute;left:50%;top:36%;font:96px/1 serif;color:#315f59;transform:translate(-50%,-50%) rotate(-12deg)}.journey-page h1{font-size:clamp(34px,6vw,62px);line-height:1.08;margin:12px 0 20px}.journey-story{font-size:clamp(18px,2.4vw,24px);line-height:1.75;max-width:720px}.compare-invite,.compare-play,.journey-resolved{margin-top:28px;padding:24px;border:1px solid #cad8ce;border-radius:22px;background:#f8faf5}.compare-buckets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:22px 0}.compare-buckets button{min-height:72px;padding:12px;border:1px solid #aebfb2;border-radius:16px;background:white;color:#294b45;font-weight:650}.compare-buckets button.selected{background:#315f59;color:white;border-color:#315f59}.compare-preview{padding:14px;border-left:3px solid #d39b58;background:#fff9ec}.journey-resolved{display:flex;gap:12px;flex-wrap:wrap}.journey-tools{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:24px;color:#637a70;font-size:13px}.journey-tools span{display:flex;align-items:center;gap:6px}.journey-rest{padding:20px 0;color:#637a70}.journey-page .big-action{margin-top:18px}.journey-page .text-button{margin-top:12px}@media(max-width:560px){.journey-page{padding:16px 16px 140px}.journey-scene{height:132px}.compare-invite,.compare-play,.journey-resolved{padding:18px}.compare-buckets{grid-template-columns:1fr}.journey-tools{align-items:flex-start;flex-direction:column}.journey-page h1{font-size:36px}}
```

把 `src/main.jsx` 第一行末尾的样式import部分改为：

```js
import React from 'react';import {createRoot} from 'react-dom/client';import App from './App.jsx';import './styles.css';import './interactions.css';import './motion.css';import './field.css';import './journey/journey.css';
```

- [ ] **Step 6: 构建检查组件语法**

Run: `npm run build`

Expected: Vite build exit 0。此时尚未接入路由，只验证新组件和样式可编译。

---

### Task 5: 接入默认旅程入口与情境导航

**Files:**
- Modify: `src/field/pages.js:12-24`
- Modify: `src/field/FieldReader.jsx:1-109`
- Modify: `src/field/exploration.js:4-55`
- Modify: `src/App.jsx:24`
- Modify: `tests/m21-context-browser.mjs:13`
- Modify: `tests/m21-path-browser.mjs:9`

- [ ] **Step 1: 增加情境路径失败测试**

在 `tests/exploration.test.js` 末尾追加：

```js
test('每日旅程是默认情境，底部导航不代替游戏完成事件',()=>{
 const path=contextPath({page:{id:'journey'},explore:{pageId:'journey'},state:initialState(),deviceLive:{}});
 assert.equal(path.primary.pageId,'badge');assert.ok(path.secondary.some(x=>x.pageId==='atlas'));
 assert.ok(![path.primary,...path.secondary].some(x=>x.pageId==='n17'));
});
```

- [ ] **Step 2: 运行测试确认红灯**

Run: `node --test tests/exploration.test.js`

Expected: FAIL，当前默认回退primary为 `stack`，不是 `badge`。

- [ ] **Step 3: 把journey加入PAGES首位**

把 `src/field/pages.js` 的 `PAGES` 开头替换为：

```js
export const PAGES=[
 {id:'journey',kind:'journey',label:'每日观鸟 · 当前相遇',short:'相遇'},
 {id:'stack',kind:'stack',label:'字堆 · 选一个字',short:'字堆'},
```

数组其余既有项目原样保留，不删除18个故事节点或旧玩法。

- [ ] **Step 4: 修改FieldReader事件入口与渲染**

在 `src/field/FieldReader.jsx` 的现有组件import之后加入：

```js
import DailyJourney from '../journey/DailyJourney.jsx';
import {applyJourneyEvent,initialJourney,restJourney} from '../journey/engine.js';
```

在 `FieldReader` 函数内 `gotoBadge` 前加入：

```js
 function onJourneyEvent(event){setState(s=>{
  const before=s.journey||initialJourney();const journey=applyJourneyEvent(before,event);const moved=journey.currentNodeId!==before.currentNodeId;
  const eventId=journey.lastDecision?.basedOnEventIds?.[0];
  const chain=moved?{...s.chain,current:journey.currentNodeId,opened:[...new Set([...(s.chain?.opened||[]),journey.currentNodeId])],path:[...(s.chain?.path||[]),journey.currentNodeId],lastJourneyEventId:eventId}:s.chain;
  return {...s,journey,chain};
 });}
 function onJourneyRest(){setState(s=>({...s,journey:restJourney(s.journey||initialJourney())}));}
```

在 `let content=null;` 后插入首个分支：

```js
 if(mode==='eink')content=<EinkView page={page} state={state} setState={setState} onGo={go} onNext={()=>go(nextId)}/>;
 else if(page.id==='journey')content=<DailyJourney journey={state.journey||initialJourney()} onEvent={onJourneyEvent} onRest={onJourneyRest} onBadge={gotoBadge} onSources={onSources}/>;
```

删除原来紧接着的 `if(mode==='eink')...` 重复分支，后续 `else if(page.kind==='stack')` 等保持不变。

把Badge渲染改为：

```js
 else if(page.id==='badge')content=<Badge state={state} setState={setState} onJourney={()=>go('journey')} onOutdoor={onDevice}/>;
```

`useState(PAGES[0])` 不改；PAGES首位已成为当前旅程。品牌“回到字堆”仍保留旧入口。

- [ ] **Step 5: 修改exploration目的地与journey分支**

在 `DESTINATION_LABELS` 开头加入：

```js
 journey:'每日观鸟 · 当前相遇',
```

在 `contextPath` 的真实运动优先分支之后、字堆分支之前加入：

```js
 if(page.id==='journey')return unique(action('badge','看看同一局游戏留下的旅程记录。'),[action('atlas','回到地图看故事位置，不把它当实时轨迹。'),action('stack','也可以回字堆，换一种想象。')]);
```

- [ ] **Step 6: 更新FreeNote隐私说明**

把 `src/App.jsx` 中最后一句“家庭语料仅从 FreeNote「老爸户外爱遛娃」标签抽取，隐私内容不采集、不发布、不关联。”替换为：

```jsx
家庭阅读、绘本共读与户外对话只通过成人审核的低敏导入批次用于后续建议；不自动读取全量FreeNote，不公开原话或录音，也不把读取授权当作外部模型授权。
```

- [ ] **Step 7: 让旧浏览器测试显式进入字堆**

在 `tests/m21-context-browser.mjs` 的 `await page.goto(base);await page.locator('.field-header').waitFor();` 后新增：

```js
 await page.getByRole('button',{name:'回到字堆'}).click();await page.locator('.stack-page').waitFor();
```

在 `tests/m21-path-browser.mjs` 的相同等待语句后新增：

```js
 await page.getByRole('button',{name:'回到字堆'}).click();await page.locator('.stack-page').waitFor();
```

这两处只适配默认首页变化，原语音revision、路径与布局断言全部保留。

- [ ] **Step 8: 跑单元回归与构建**

Run: `node --test tests/exploration.test.js tests/story.test.js tests/journey.test.js tests/journeyMemory.test.js`

Run: `npm run build`

Expected: 两条命令均exit 0，0 test failures。

---

### Task 6: 真实浏览器闭环、三次重开与已加载页面断网

**Files:**
- Create: `tests/journey-browser.mjs`

- [ ] **Step 1: 写完整浏览器验证脚本**

```js
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
async function play(page){
 await page.goto(base);await page.locator('.journey-page').waitFor();
 await page.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await page.getByRole('button',{name:'按 24 公斤想象'}).click();
 await page.getByRole('button',{name:'完成这次比例想象'}).click();
 await page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 assert.match(await page.locator('.journey-story').textContent(),/4 公斤/);
 assert.match(await page.locator('.journey-story').textContent(),/纸上比例想象/);
}
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await play(page);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')));
 assert.equal(saved.journey.currentNodeId,'n17');assert.equal(saved.journey.phase,'RESOLVED');assert.equal(saved.journey.revision,2);
 assert.equal(saved.journey.events.length,2);assert.equal(saved.journey.decisions.length,1);
 assert.equal(saved.journey.events[0].source,'browser_game');assert.equal(saved.journey.events[1].truth,'fiction');
 assert.equal(saved.journey.decisions[0].basedOnEventIds[0],saved.journey.events[1].eventId);
 assert.equal(saved.chain.current,'n17');assert.equal(saved.chain.lastJourneyEventId,saved.journey.events[1].eventId);
 assert.equal(saved.journey.decisions[0].replyParams.bodyMassKg,24);assert.equal(saved.journey.decisions[0].replyParams.foodEquivalentKg,4);
 for(let i=0;i<3;i++){
  await page.reload();await page.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
  const again=await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
  assert.equal(again.events.length,2);assert.equal(again.decisions.length,1);assert.equal(again.revision,2);
 }
 await page.getByRole('button',{name:'看看这次留下的路牌'}).click();
 await page.getByRole('button',{name:'点击路牌，回看对话与金句'}).click();
 assert.match(await page.locator('.conversation-list').textContent(),/纸上比例想象/);
 assert.match(await page.locator('.conversation-list').textContent(),/4 公斤/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await context.close();
 const offline=await browser.newContext({viewport:{width:390,height:844}});const offPage=await offline.newPage();
 await offPage.goto(base);await offPage.locator('.journey-page').waitFor();await offline.setOffline(true);
 await offPage.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await offPage.getByRole('button',{name:'按 12 公斤想象'}).click();
 await offPage.getByRole('button',{name:'完成这次比例想象'}).click();
 await offPage.getByRole('heading',{name:'冰下的磷虾'}).waitFor();
 assert.match(await offPage.locator('.journey-story').textContent(),/2 公斤/);
 const offState=await offPage.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
 assert.equal(offState.decisions[0].mode,'rules');assert.equal(offState.decisions[0].replyParams.foodEquivalentKg,2);
 await offline.close();assert.deepEqual(errors,[]);
 console.log('JOURNEY BROWSER PASS：选择→4公斤纸上结果→n17→三次重开不重复→同源手账→390px无横溢；已加载页面断网可完成2公斤规则闭环。未验证断网冷启动、真板、IMU、FreeNote或外部模型。');
}finally{await browser.close();}
```

- [ ] **Step 2: 启动本机服务并运行浏览器测试**

Terminal 1 Run: `npm run dev`

Expected: 输出 `Nature Atom ready on port 5173`；不开放公网tunnel。

Terminal 2 Run: `node tests/journey-browser.mjs`

Expected: 输出 `JOURNEY BROWSER PASS`，exit 0；若本机无Playwright Chromium，只运行既有开发依赖安装命令 `npm install --include=dev` 和 `npx playwright install chromium --only-shell`，随后重跑同一测试。

- [ ] **Step 3: 跑受默认入口影响的既有浏览器回归**

Run: `node tests/m21-context-browser.mjs`

Expected: 输出 `M21 CONTEXT PASS`，原语音与布局断言通过。

Run: `node tests/m21-path-browser.mjs`

Expected: 输出 `M21 PATH PASS`，原字堆到火岛断言通过。

- [ ] **Step 4: 跳过路径补一条浏览器断言**

在 `tests/journey-browser.mjs` 的 `await play(page);` 前新增一个独立context流程，代码为：

```js
 const skipContext=await browser.newContext();const skipPage=await skipContext.newPage();
 await skipPage.goto(base);await skipPage.getByRole('button',{name:'另一种鸟，一口能吞下多大的鱼？'}).click();
 await skipPage.getByRole('button',{name:'这次先不玩'}).click();
 const skipped=await skipPage.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')).journey);
 assert.equal(skipped.currentNodeId,'n5');assert.equal(skipped.decisions.length,0);assert.equal(skipped.phase,'INVITATION');
 await skipContext.close();
```

Run: `node tests/journey-browser.mjs`

Expected: PASS；跳过不产生n17或手账完成记录。

---

### Task 7: 全量验证与交付证据

**Files:**
- Verify only；不新增生产文件，不修改硬件或云数据。

- [ ] **Step 1: 运行完整Node测试**

Run: `npm test`

Expected: 所有 `tests/*.test.js` PASS，0 failures；记录总测试数，不用单个新测试代替全量回归。

- [ ] **Step 2: 运行生产构建**

Run: `npm run build`

Expected: exit 0，无编译错误。

- [ ] **Step 3: 重跑本次浏览器及受影响回归**

Run: `node tests/journey-browser.mjs && node tests/m21-context-browser.mjs && node tests/m21-path-browser.mjs`

Expected: 三条均输出各自PASS，exit 0。

- [ ] **Step 4: 检查变更与隐私/硬件边界**

Run: `git diff --check`

Expected: 无输出，exit 0。

Run: `git status --short`

Expected: 只出现本计划列出的源码、测试和文档变更；若出现 `.env`、录音、队列数据、设备凭证或无关文件，不纳入交付，不删除用户文件。

人工核对以下事实后再报告：

1. 首卡所有结果都由 `comparisonResult` 计算，浏览器只提交 `bucketId`。
2. `n5→n17` 来自既有 `links`，`skipped` 没有 `JourneyDecision`。
3. 三次重开仍是2个事件、1个决策；手账引用同一 `eventId/runId/decisionId`。
4. 页面与导出的文字均写“纸上比例想象”，没有真实进食挑战或能力评价。
5. 首版没有IMU值、真实FreeNote调用、模型调用、repack、烧录、发布或commit。
6. 报告明确区分：软件闭环已验证；断网冷启动、真板、家庭好玩/好用/够智能、真实语料导入和外部模型仍未验收。

## 后续独立计划入口

- **M23-G2真板：** 先核定 `nature-atom.journey-card.v1` 与板端选择/确认事件，再单独授权写入；复用本计划的 `eventId/runId/revision`，不重造状态机。IMU只接确实需要身体轨迹的比较卡。
- **M23-G4 FreeNote：** 另行实现手动、只读、低敏批次导入和成人用途开关；先用虚构摘要测重复、撤销和失败，再按用户指定标签做真实导入。持续收录授权不等于运行时全量拉取或外部模型授权。
- **AI接话：** 在规则闭环和家庭内容偏好成立后另接可关闭适配器；模型只能返回白名单候选与短接话，规则失败降级不计模型通过。
