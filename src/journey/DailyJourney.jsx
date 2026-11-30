import React,{useEffect,useRef} from 'react';
import {BookOpen,Map,ArrowRight} from 'lucide-react';
import {currentJourneyCard} from './engine.js';
import NaturalCompare from './NaturalCompare.jsx';
import {Bird} from '../components/Illustrations.jsx';
export default function DailyJourney({journey,onEvent,onRest,onBadge,onSources}){
 const card=currentJourneyCard(journey),heading=useRef(null),previous=useRef(null);
 useEffect(()=>{
  const current=`${journey?.currentNodeId}:${journey?.phase}`;
  if(previous.current&&previous.current!==current)heading.current?.focus();
  previous.current=current;
 },[journey?.currentNodeId,journey?.phase]);
 if(!card)return <section className="journey-page"><p role="alert">当前旅程卡无法读取，请保留手账并重新开始。</p></section>;
 return <section className="journey-page"><header className="journey-theme"><Bird className="journey-theme-bird" aria-hidden="true"/><span className="journey-theme-title">今日观鸟</span></header><div className="journey-scene" aria-hidden="true"><i/><i/><i/></div><div className="eyebrow">{card.eyebrow}</div><h1 ref={heading} tabIndex={-1}>{card.title}</h1><p className="journey-story">{card.body}</p>
  {card.resolved?<div className="journey-resolved" role="status" aria-live="polite"><button className="primary" onClick={onRest}>把这一页留在这里<ArrowRight size={17}/></button><button className="secondary" onClick={onBadge}>看看这次留下的路牌</button></div>:card.gameId?<NaturalCompare journey={journey} gameId={card.gameId} onEvent={onEvent}/>:<p className="journey-rest">这一段先收在这里。下次回来，还从这只鸟的旅途继续。</p>}
  <div className="journey-tools"><button className="text-button" onClick={()=>onSources(card.sourceIds)}><BookOpen size={15}/>事实与想象边界</button><span><Map size={14}/>故事位置，不是实时GPS</span></div>
 </section>;
}
