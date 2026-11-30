import React,{useState} from 'react';
import {useEffect} from 'react';
import {Check,Shuffle,ArrowLeft} from 'lucide-react';
import {charById,islandCards,readIsland,drawIslandState,resetIslandState} from '../chars.js';
import {addActivity} from '../memory.js';
import {NaturePatch,seedFromText} from '../naturePatch.jsx';
// 字的世界＝发现卡岛：一次一张卡，一个角色任务。说出来的话长成一小块版图。
export default function IslandPage({state,setState,onGo,charId}){
 const ch=charById(charId);const cards=islandCards(charId);
 const island=readIsland(state,charId);const card=island.last?cards.find(c=>c.id===island.last):null;
 const [saved,setSaved]=useState(false);const [seed,setSeed]=useState(null);
 // 风岛绘本式（spec 2026-11-22）：wind 卡先给整幅配图，再 imagine→fact→act；其他字岛不受影响
 const [windArt,setWindArt]=useState(null);
 useEffect(()=>{if(charId==='wind')import('../../public/wind-card-art.js').then(m=>setWindArt(m.WIND_CARD_ART)).catch(()=>setWindArt(null));},[charId]);
 if(!ch)return null;
 function draw(){setState(s=>drawIslandState(s,charId));setSaved(false);setSeed(null);}
 function again(){setState(s=>drawIslandState(resetIslandState(s,charId),charId));setSaved(false);setSeed(null);}
 function save(){
  if(!card)return;
  const text=`我抽到了「${card.name}」，把它记进手账。`;
  setState(s=>addActivity(s,{category:'zi',quote:text.slice(0,300),echo:card.fact,nextQuestion:card.act,label:ch.char+'·'+card.name}));
  setSeed(sd=>sd||seedFromText(text,charId));setSaved(true);
 }
 return <div className={'island-page island-'+charId}>
  <aside className="island-side">
   <span className="island-char">{ch.char}</span>
   <span className="island-pinyin">{ch.pinyin}</span>
   <p className="island-stance">{ch.stance}</p>
   <div className="island-seen" aria-label={'已集 '+island.seen.length+'/'+cards.length}>
    {cards.map(c=><i key={c.id} className={island.seen.includes(c.id)?'on':''}/>)}
   </div>
   <button type="button" className="secondary" onClick={draw}><Shuffle size={15}/>换一张</button>
   <button type="button" className="text-button" onClick={()=>onGo('stack')}><ArrowLeft size={14}/>回字堆</button>
  </aside>
  <section className="island-play">
   {island.done?<div className="island-end" role="status">
    <h2>{ch.char}岛，逛到底了</h2>
    <p>{cards.length} 张卡都见过了。换个字逛，或再逛一遍——卡会重新洗。</p>
    <div className="island-actions">
     <button type="button" className="primary" onClick={again}><Shuffle size={15}/>再逛一遍</button>
     <button type="button" className="secondary" onClick={()=>onGo('stack')}><ArrowLeft size={14}/>回字堆</button>
    </div>
   </div>
   :!card?<div className="island-invite">
    <h2>{ch.whisper}</h2>
    <button type="button" className="primary" onClick={draw}>抽一张{ch.char}的卡</button>
   </div>
   :<article className="island-card" key={card.id}>
    <h2>{card.name}</h2>
    {charId==='wind'&&windArt&&(()=>{const a=windArt.find(w=>w.id===card.id);
      return a?<div className="island-wind-art" role="img" aria-label={card.name+'配图'} dangerouslySetInnerHTML={{__html:a.svg}}/>:null;})()}
    <p className="island-imagine">{card.imagine}</p>
    <p className="island-fact">{card.fact}</p>
    <p className="island-act">{charId==='wind'?card.act:card.question}</p>
    <div className="island-actions">
     <button type="button" className="primary" onClick={save}><Check size={15}/>收进手账</button>
    </div>
    {island.seen.length===cards.length&&<p className="island-complete">这个字的卡都见过了：换一张，看结尾。</p>}
    {saved&&seed&&<div className="island-bloom" role="status">
     <NaturePatch seed={seed} charId={charId}/>
     <span>你的声音，长成了一小块版图。已收进手账。</span>
    </div>}
   </article>}
  </section>
 </div>;
}