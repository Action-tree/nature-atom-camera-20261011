import React,{useState,useEffect} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Check,ChevronDown,Send,RotateCcw,Monitor,Download,Feather,Minus,Plus} from 'lucide-react';
import {THEME,nodeById,nodeView,nodeStory,confirmEntry,storyPack,entryText,interestRank} from '../storyEngine.js';
import {STORY_PAGES,storyIndex} from '../storyBook.js';
import {downloadFile} from '../logic.js';
import {pairedDevice,repackDevice,deviceStatus,pairDevice} from '../deviceClient.js';
import NodeArt from '../components/NodeArt.jsx';
export default function StoryPage({nodeId,state,setState,onSources,onBadge,onNext,nextLabel}){
 const node=nodeById(nodeId);
 const [guess,setGuess]=useState(null);const [reply,setReply]=useState(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [detail,setDetail]=useState(false);const [boardMsg,setBoardMsg]=useState('');
 const saved=state.journal.find(e=>e.nodeId===node.id);
 const numStep=v=>{const n=v??0;return n<100?1:n<1000?10:n<10000?100:1000;};
 const sIdx=storyIndex(node.id);const sNext=sIdx>=0&&sIdx<STORY_PAGES.length-1?STORY_PAGES[sIdx+1]:null;
 const view=nodeView(node,saved?.quote||'');
 useEffect(()=>{setGuess(null);setReply(null);setError('');setDetail(false);setBoardMsg('');},[node.id]);
 async function listen(){
  if(guess==null){setError('先选一个猜想。');return;}
  const text=entryText('',guess);
  setBusy(true);setError('');
  try{
   const r=await fetch('/api/story',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({themeId:THEME.id,nodeId:node.id,guess,quote:text}),signal:AbortSignal.timeout(22000)});
   const data=await r.json();
   if(data.error==='model_access_denied'){setError(data.message);setReply({...nodeStory(THEME,node,guess,text),quote:text});return;}
   if(!r.ok)throw Error();
   setReply({...data,quote:text});
  }catch{setReply({...nodeStory(THEME,node,guess,text),quote:text});}
  finally{setBusy(false);}
 }
 function confirm(){setState(s=>confirmEntry(s,node.id,guess,reply.quote,reply));}
 async function syncBoard(){
  setBoardMsg('');const pack=storyPack(node,{city:'故事链'},state.chain.opened);
  try{
   const existing=pairedDevice();
   if(existing){
    await repackDevice(existing.code,pack);
    setBoardMsg('这一趴已装入板子队列：上下选旗标，中键打开三屏。');
   }else{await pairDevice(pack);setBoardMsg('已生成领取凭证，点顶部「板子」连接后自动装入。');}
  }catch{setBoardMsg('设备队列暂不可用，可以先下载任务包。');}
 }
 const reveal=node.guess?(node.guess.kind==='number'?`${node.guess.reveal.value} ${node.guess.unit}。${node.guess.reveal.note||''}`:node.guess.reveal):null;
 const nextOptions=reply?.nextOptions||interestRank(node,{opened:state.chain.opened}).slice(0,3);
 const lat=node.coord?`${Math.abs(node.coord[1])}°${node.coord[1]>=0?'N':'S'}`:'';
 return <section className="story-page">
  <header className="story-head"><span className="eyebrow"><span/>{view.kicker}{lat&&<i className="story-lat">{lat}</i>}</span><h1>{view.title}</h1></header>
  <div className="story-body">
   <aside className="story-art"><NodeArt id={node.art}/><p className="fine-print">{node.flag?.note||'研究启发的教学示意'}</p></aside>
   <div className="story-text">
    <p className="guide-text">{view.guide}</p>
    <p className="fact-text">{view.fact}</p>
    <button className="text-button" onClick={()=>setDetail(!detail)} aria-expanded={detail}><BookOpen size={14}/>翻开这一趴的故事<ChevronDown size={14}/></button>
    {detail&&<div className="story-detail">{node.detail.split('\n').map((t,i)=><p key={i}>{t}</p>)}{node.human&&<><h4>沿途的人与船</h4><p>{node.human}</p></>}<p>{view.loop}</p><p className="fine-print">{node.anchor}</p><p className="fine-print">{node.safety}</p><button className="text-button" onClick={()=>onSources(node.sources)}>查看资料来源</button></div>}
   </div>
  </div>
  <div className="story-flow" aria-label="故事顺序翻页">
   <button className="secondary" disabled={sIdx<=0} onClick={()=>onNext('stop-'+STORY_PAGES[sIdx-1].id)}><ArrowLeft size={15}/>上一页</button>
   <span className="micro">第 {sIdx+1} / {STORY_PAGES.length} 页 · 不用答题，也能一直读下去</span>
   <button className="primary" onClick={()=>sNext?onNext('stop-'+sNext.id):onNext('stack')}>{sNext?'下一页 · '+sNext.title:'讲完了 · 回字堆'}<ArrowRight size={16}/></button>
  </div>
  {saved?<div className="saved-note"><span className="eyebrow">这一趴，你留下了</span><blockquote>“{saved.quote}”</blockquote><p>{saved.story}</p>{saved.journalLine&&<p className="journal-line">手账：{saved.journalLine}</p>}<div className="stamp-label"><Check size={16}/>{node.journal.stamp}已刻下 · {saved.mode==='ai'?'AI 回音':'知识卡回音'}</div>
   <div className="next-options">{nextOptions.map(o=><button key={o.to} className="secondary" onClick={()=>onNext('stop-'+o.to)}>{o.label}<span>{o.why}</span><ArrowRight size={14}/></button>)}</div>
   <div className="story-actions"><button className="primary" onClick={onBadge}>去看我的手账<ArrowRight size={17}/></button><button className="secondary" onClick={()=>onNext(nextLabel?.id)}>{nextLabel?.label||'下一趴'}<ArrowRight size={15}/></button></div>
  </div>
  :<div className="question-card">
   <span className="eyebrow"><Feather size={14}/>{node.guess?'先猜一猜':'这一趴没有猜想'}</span>
   {node.guess&&<div className="guess-controls">
    <h3>{node.guess.prompt}</h3>
    {node.guess.kind==='number'&&<div className="guess-stepper" role="group" aria-label={`猜一个数字，单位${node.guess.unit}`}>
     <button type="button" onClick={()=>setGuess(Math.max(0,(guess??0)-numStep(guess)))} disabled={busy||reply!=null||(guess??0)<=0} aria-label="猜小一点"><Minus size={16}/></button>
     <strong>{guess??0}</strong><span>{node.guess.unit}</span>
     <button type="button" onClick={()=>setGuess((guess??0)+numStep(guess))} disabled={busy||reply!=null} aria-label="猜大一点"><Plus size={16}/></button>
    </div>}
    {node.guess.kind==='choice'&&<div className="choice-list">{node.guess.options.map(o=><button key={o} className={guess===o?'selected':''} onClick={()=>{setGuess(o);setError('');}} disabled={busy||reply!=null}>{o}</button>)}</div>}
    {node.guess.kind==='path'&&<div className="choice-list">{['直线','S 形弯线'].map(o=><button key={o} className={guess===o?'selected':''} onClick={()=>{setGuess(o);setError('');}} disabled={busy||reply!=null}>{o}</button>)}</div>}
    {guess!=null&&<div className="reveal-note" aria-live="polite"><strong>揭示</strong><p>{reveal}</p><button className="text-button" onClick={()=>onSources([node.guess.revealSource].filter(Boolean))}>来源</button></div>}
   </div>}
   {!reply?<button className="primary full" onClick={listen} disabled={busy||guess==null}>{busy?'回音石正在读你的话…':'让回音石听见'}{!busy&&<Send size={16}/>}</button>
   :<div className="echo-note" aria-live="polite"><span className="mode-label">{reply.mode==='ai'?'AI 回音 · 依据本旗标知识卡':'知识卡回音'}</span><blockquote>“{reply.quote}”</blockquote><p>{reply.story}</p>{reply.journalLine&&<p className="journal-line">手账：{reply.journalLine}</p>}{reply.followup&&<p className="followup">带着想一想：{reply.followup}</p>}
    <span className="confirm-caption">这句话和「{node.journal.stamp}」刻印，是你想留下的吗？</span>
    <button className="primary full" onClick={confirm}>确认，刻进手账<ArrowRight size={16}/></button>
    <button className="text-button" onClick={()=>setReply(null)}><RotateCcw size={13}/>我想改一改</button></div>}
   {error&&<p className="error" role="alert">{error}</p>}
  </div>}
  <div className="board-sync"><button className="secondary" onClick={syncBoard} disabled={busy}><Monitor size={15}/>把这一趴装入板子</button><button className="secondary" onClick={()=>downloadFile('自然原子-故事链任务包.json',JSON.stringify(storyPack(node,{city:'故事链'},state.chain.opened),null,2))}><Download size={15}/>下载任务包</button>{boardMsg&&<p className="status-message" role="status">{boardMsg}</p>}<p className="fine-print">板子讲同一个故事：中键顺序翻页，按 BOOT 随时录猜想，自动回传留存，不挡任何一屏。</p></div>
 </section>;
}