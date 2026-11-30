import {ARCTIC_TERN} from '../themes/arctic-tern.js';
import {COMPARISONS,comparisonById,comparisonResult,comparisonReply} from './comparisons.js';
export const JOURNEY_SCHEMA='nature-atom.journey.v1';
export const EVENT_SCHEMA='nature-atom.activity-event.v1';
const SOURCES=['board_imu','browser_game','board_choice','board_audio','live_transcript','freenote_note'];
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
export function startedForRun(journey,runId,gameId){
 return journey?.events?.find(e=>e?.semantic==='started'&&e.runId===runId&&e.gameId===gameId&&e.nodeId===journey.currentNodeId)||null;
}
function validEvent(j,e){
 if(!e||e.schema!==EVENT_SCHEMA||e.journeyId!==j.journeyId)return false;
 if(![e.eventId,e.runId,e.gameId,e.nodeId].every(x=>typeof x==='string'&&x.length>0&&x.length<=100))return false;
 if(!SOURCES.includes(e.source)||!SEMANTICS.includes(e.semantic)||!TRUTHS.includes(e.truth))return false;
 const game=comparisonById(e.gameId);
 if(!game||!node(e.nodeId)||!e.payload||typeof e.payload!=='object'||Array.isArray(e.payload))return false;
 if(game.inputAdapter==='browser_choice'){
  const keys=Object.keys(e.payload).sort();
  if(!['browser_game','board_choice'].includes(e.source)||!['started','finished','skipped','failed'].includes(e.semantic))return false;
  if(e.semantic==='finished'){
   if(e.truth!=='fiction'||keys.join(',')!=='bucketId,comparisonId')return false;
   if(!comparisonResult(e.gameId,e.payload.bucketId)||e.payload.comparisonId!==e.gameId)return false;
  }else if(keys.length)return false;
 }
 if(e.semantic==='started'){
  if(e.parentEventId!==null)return false;
 }else{
  if(typeof e.parentEventId!=='string'||!e.parentEventId)return false;
  if(!j.events.some(parent=>parent?.eventId===e.parentEventId&&parent.semantic==='started'&&parent.runId===e.runId&&parent.gameId===e.gameId&&parent.nodeId===e.nodeId))return false;
 }
 return typeof e.occurredAt==='string'&&typeof e.receivedAt==='string';
}
function archive(j,e){return {...j,events:[...j.events,e],processedEventIds:[...j.processedEventIds,e.eventId]};}
export function applyJourneyEvent(journey,event){
 if(!validJourney(journey)||!validEvent(journey,event)||journey.processedEventIds.includes(event.eventId)||journey.events.some(e=>e.eventId===event.eventId))return journey;
 let next=archive(journey,event);const game=comparisonById(event.gameId);
 const closedRun=!journey.activeRunId&&journey.events.some(e=>e.runId===event.runId&&['finished','skipped','failed'].includes(e.semantic));
 const late=event.nodeId!==journey.currentNodeId||(journey.activeRunId?event.runId!==journey.activeRunId:closedRun);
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
 if(!validJourney(journey))return null;
 const n=node(journey.currentNodeId);if(!n)return null;
 if(journey.phase==='RESOLVED'&&journey.lastDecision){
  return {nodeId:n.id,title:n.title,eyebrow:'上一局让旅程走到了这里',body:`${comparisonReply(journey.lastDecision.replyParams)} ${n.fact}`,sourceIds:[...new Set([...n.sources,...journey.lastDecision.replyParams.sourceIds])],resolved:true};
 }
 const game=gameForNode(n.id);
 return {nodeId:n.id,title:n.title,eyebrow:n.kicker,body:`${n.guide} ${n.fact}`,invitation:game?.invitation||'',gameId:game?.id||null,sourceIds:n.sources,resolved:false};
}
function replayEvents(events){
 let currentNodeId='n5',activeRunId=null,phase='INVITATION';
 const closedRuns=new Set(),advancingEventIds=new Set(),completedGameIds=new Set(),presentedBeatIds=new Set(['n5.heron-meal-ratio']);
 for(const event of events){
  const game=comparisonById(event.gameId);if(!game)continue;
  const late=event.nodeId!==currentNodeId||(activeRunId?event.runId!==activeRunId:closedRuns.has(event.runId));
  if(['finished','skipped','failed'].includes(event.semantic))closedRuns.add(event.runId);
  if(late)continue;
  if(event.semantic==='started'){
   if(['INVITATION','RESTING'].includes(phase)&&game.nodeId===currentNodeId){phase='PLAYING';activeRunId=event.runId;}
  }else if(['skipped','failed'].includes(event.semantic)){
   if(phase==='PLAYING'&&activeRunId===event.runId){phase='INVITATION';activeRunId=null;closedRuns.add(event.runId);}
  }else if(event.semantic==='finished'&&phase==='PLAYING'&&activeRunId===event.runId){
   advancingEventIds.add(event.eventId);completedGameIds.add(game.id);presentedBeatIds.add(`${game.toNodeId}.after-${game.id}`);
   phase='RESOLVED';currentNodeId=game.toNodeId;activeRunId=null;closedRuns.add(event.runId);
  }
 }
 return {currentNodeId,activeRunId,advancingEventIds,completedGameIds:[...completedGameIds],presentedBeatIds:[...presentedBeatIds]};
}
function validDecision(j,d,replayed){
 if(!d||!Array.isArray(d.basedOnEventIds)||d.basedOnEventIds.length!==1)return false;
 const event=j.events.find(e=>e.eventId===d.basedOnEventIds[0]);
 if(!event||event.semantic!=='finished'||!replayed.advancingEventIds.has(event.eventId))return false;
 const game=comparisonById(event.gameId);if(!game)return false;
 const result=comparisonResult(game.id,event.payload.bucketId);if(!result)return false;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 return d.decisionId===`decision:${event.eventId}`&&d.fromNodeId===game.nodeId&&event.nodeId===game.nodeId&&
  d.toNodeId===game.toNodeId&&node(game.nodeId)?.links.some(l=>l.to===game.toNodeId)&&d.nextGameId===null&&
  d.replyKey==='comparison.ratio.result'&&same(d.replyParams,result)&&
  same(d.mapDelta,{kind:'story_cursor',fromNodeId:game.nodeId,toNodeId:game.toNodeId})&&
  d.mode==='rules'&&d.createdAt===event.receivedAt;
}
export function validJourney(j){
 const text=x=>typeof x==='string'&&x.length>0;
 const strings=x=>Array.isArray(x)&&x.every(text);
 const nullable=x=>x===null||text(x);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 if(!j||j.schema!==JOURNEY_SCHEMA||!['journeyId','characterId','contentVersion','currentBeatId'].every(k=>text(j[k])))return false;
 if(!Number.isSafeInteger(j.revision)||j.revision<0||!node(j.currentNodeId)||!['INVITATION','PLAYING','RESOLVED','RESTING'].includes(j.phase))return false;
 if(!['presentedBeatIds','completedGameIds','pendingEventIds','processedEventIds'].every(k=>strings(j[k]))||!Array.isArray(j.events)||!Array.isArray(j.decisions))return false;
 if(!Object.hasOwn(j,'lastOutcome')||!nullable(j.lastDecisionId)||!nullable(j.activeGameId)||!nullable(j.activeRunId)||j.lastImportedNoteBatchId!==null&&!text(j.lastImportedNoteBatchId)||typeof j.ended!=='boolean')return false;
 if(j.lastOutcome!==null&&(!j.lastOutcome||typeof j.lastOutcome!=='object'||Array.isArray(j.lastOutcome)))return false;
 if(!j.events.every(e=>validEvent(j,e)))return false;
 if(j.phase==='PLAYING'){
  const game=gameForNode(j.currentNodeId);
  if(!j.activeGameId||!j.activeRunId||!game||j.activeGameId!==game.id)return false;
  if(!j.events.some(e=>e.semantic==='started'&&e.runId===j.activeRunId&&e.gameId===j.activeGameId&&e.nodeId===j.currentNodeId))return false;
  if(j.events.some(e=>e.runId===j.activeRunId&&['finished','skipped','failed'].includes(e.semantic)))return false;
 }else if(j.activeGameId!==null||j.activeRunId!==null)return false;
 const replayed=replayEvents(j.events);
 if(j.currentNodeId!==replayed.currentNodeId||j.activeRunId!==replayed.activeRunId)return false;
 const expectedDecisionIds=[...replayed.advancingEventIds].map(eventId=>`decision:${eventId}`);
 if(!same(j.decisions.map(d=>d?.decisionId),expectedDecisionIds)||!same(j.completedGameIds,replayed.completedGameIds)||!same(j.presentedBeatIds,replayed.presentedBeatIds))return false;
 const expectedLastDecisionId=expectedDecisionIds.at(-1)||null;if(j.lastDecisionId!==expectedLastDecisionId)return false;
 if(!j.decisions.every(d=>validDecision(j,d,replayed)))return false;
 if(new Set(j.events.map(e=>e.eventId)).size!==j.events.length||new Set(j.decisions.map(d=>d.decisionId)).size!==j.decisions.length)return false;
 if(new Set(j.processedEventIds).size!==j.processedEventIds.length||!same([...j.processedEventIds].sort(),j.events.map(e=>e.eventId).sort()))return false;
 const last=j.lastDecisionId?j.decisions.find(d=>d.decisionId===j.lastDecisionId):null;
 if(j.lastDecisionId&&!last||!j.lastDecisionId&&j.lastDecision!==null||last&&!same(j.lastDecision,last))return false;
 if(j.phase==='RESOLVED'){
  if(!last||j.currentNodeId!==last.toNodeId||j.currentBeatId!==`${last.toNodeId}.after-${last.replyParams.comparisonId}`||!same(j.lastOutcome,last.replyParams))return false;
 }
 return true;
}
