import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,X} from 'lucide-react';
import {activityEvent,startedForRun} from './engine.js';
import {comparisonById,comparisonResult} from './comparisons.js';
const uuid=()=>crypto.randomUUID();
export default function NaturalCompare({journey,gameId,onEvent}){
 const game=comparisonById(gameId),[bucketId,setBucketId]=useState(''),[pending,setPending]=useState(false),[error,setError]=useState(''),lock=useRef(false);
 useEffect(()=>{lock.current=false;setPending(false);},[journey]);
 if(!game||!journey)return null;
 const playing=journey.phase==='PLAYING'&&journey.activeGameId===gameId,runId=journey.activeRunId;
 function submit(event){
  if(lock.current)return;lock.current=true;setPending(true);setError('');
  if(onEvent(event)===false){lock.current=false;setPending(false);setError('这一下没有写进旅程，请再试一次；已有手账不会改变。');}
 }
 function start(){
  if(playing||lock.current)return;
  submit(activityEvent(journey,{eventId:uuid(),runId:uuid(),gameId,semantic:'started'}));
 }
 function finish(){
  const parent=startedForRun(journey,runId,gameId);
  if(!playing||!runId||!parent||!comparisonResult(gameId,bucketId)||lock.current)return;
  submit(activityEvent(journey,{eventId:uuid(),runId,parentEventId:parent.eventId,gameId,semantic:'finished',truth:'fiction',payload:{comparisonId:gameId,bucketId}}));
 }
 function skip(){
  const parent=startedForRun(journey,runId,gameId);
  if(!playing||!runId||!parent||lock.current)return;
  submit(activityEvent(journey,{eventId:uuid(),runId,parentEventId:parent.eventId,gameId,semantic:'skipped'}));
 }
 if(!playing)return <div className="compare-invite"><p>{game.explanation}</p><button className="primary big-action" disabled={pending} onClick={start}>{game.invitation}<ArrowRight size={18}/></button><p className="fine-print">{game.safety}</p>{error&&<p role="alert">{error}</p>}</div>;
 return <div className="compare-play"><span className="eyebrow">一起跑一场 · 纸上比例想象</span><h2>{game.title}</h2><p>不用填真实体重。选一个想象档位，看看同一把比例尺会讲出什么。</p><div className="compare-buckets">{game.buckets.map(b=><button key={b.id} className={bucketId===b.id?'selected':''} aria-pressed={bucketId===b.id} onClick={()=>setBucketId(b.id)}>{b.label}</button>)}</div>{bucketId&&<p className="compare-preview" role="status">{game.subject}这次约为身体的 1/6；你的选择也只按同一比例计算。</p>}<button className="primary full" disabled={!bucketId||pending} onClick={finish}><Check size={17}/>完成这次比例想象</button><button className="text-button" disabled={pending} onClick={skip}><X size={15}/>这次先不玩</button><p className="fine-print">{game.safety} 来源状态：家庭阅读转述，未作为独立科学核验。</p>{error&&<p role="alert">{error}</p>}</div>;
}
