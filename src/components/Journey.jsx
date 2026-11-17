import React,{useState,useEffect} from 'react';
import {ArrowRight,Feather,BookOpen,Check,ChevronDown,Send,RotateCcw,Monitor,Download} from 'lucide-react';
import {THEME,nodeById,nodeView,nodeStory,confirmEntry,openNode,storyPack,entryText} from '../storyEngine.js';
import {downloadFile} from '../logic.js';
import {offlineReader} from '../reader.js';
import {pairedDevice,pairDevice,repackDevice,deviceStatus} from '../deviceClient.js';
import VoiceInput from './VoiceInput.jsx';
import RouteMap from './RouteMap.jsx';
import NodeArt from './NodeArt.jsx';
import CoRead from './CoRead.jsx';
export default function Journey({state,setState,onBadge,onSources}){
 const node=nodeById(state.chain.current)||nodeById(THEME.entry);
 const [guess,setGuess]=useState(null);const [quote,setQuote]=useState('');const [reply,setReply]=useState(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [detail,setDetail]=useState(false);const [boardMsg,setBoardMsg]=useState('');
 const saved=state.journal.find(e=>e.nodeId===node.id);
 const view=nodeView(node,quote||saved?.quote||'');
 useEffect(()=>{setGuess(null);setQuote('');setReply(null);setError('');setDetail(false);setBoardMsg('');},[node.id]);
 function select(id){if(!busy)setState(s=>openNode(s,id));}
 async function listen(){
  const text=entryText(quote,guess);
  if(!text){setError('选一个猜想，或写两个字以上。');return;}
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
    const st=await deviceStatus(existing.code);
    if((st.audio||[]).some(a=>a.status!=='confirmed')){setBoardMsg('板子上还有未确认的录音。先请大人补文字、孩子按中键确认，再同步新旗标。');return;}
    await repackDevice(existing.code,pack);
    setBoardMsg('新旗标已装入板子队列。板子会自动翻到燕鸥地图：上下选旗标，中键打开。');
   }else{await pairDevice(pack);setBoardMsg('已生成领取凭证，去「户外走起」连接板子。');}
  }catch{setBoardMsg('设备队列暂不可用，可以先下载任务包。');}
 }
 const reveal=node.guess?(node.guess.kind==='number'?`${node.guess.reveal.value} ${node.guess.unit}。${node.guess.reveal.note||''}`:node.guess.reveal):null;
 const nextOptions=reply?.nextOptions||node.links.slice(0,3).map(l=>({to:l.to,label:nodeById(l.to).title,why:l.why}));
 return <>
 <section className="journey-heading"><div><div className="eyebrow"><span/>故事链 · {THEME.title}</div><h1>一张航迹图，<br/><em>21 面等你打开的旗标。</em></h1><p>点一面旗标，猜一猜，再让回音石把下一段故事写进手账。</p></div><div className="journey-count"><span>已打开旗标</span><strong>{String(state.chain.opened.length).padStart(2,'0')}<i>/ {THEME.nodes.length}</i></strong><span>不赶路，每一面都可以停一停。</span></div></section>
 <section className="journey-grid">
 <RouteMap theme={THEME} current={node.id} opened={state.chain.opened} onSelect={select}/>
 <div className="journal-panel story-panel">
 <article className="field-card">
  <NodeArt id={node.art}/>
  <div className="field-meta"><span>{view.kicker}</span>{node.flag?.note&&<span>{node.flag.note}</span>}</div>
  <h2>{view.title}</h2>
  <p className="guide-text">{view.guide}</p>
  <p className="fact-text">{view.fact}</p>
  <button className="text-button" onClick={()=>setDetail(!detail)} aria-expanded={detail}><BookOpen size={14}/>翻开这一站的故事<ChevronDown size={14}/></button>
  {detail&&<div className="story-detail"><p>{node.detail}</p>{node.human&&<><h4>沿途的人与船</h4><p>{node.human}</p></>}<p>{view.loop}</p><p className="fine-print">{node.anchor}</p><p className="fine-print">{node.safety}</p><button className="text-button" onClick={()=>onSources(node.sources)}>查看资料来源</button></div>}
 </article>
 {saved?<div className="saved-note"><span className="eyebrow">这面旗标，你留下了</span><blockquote>“{saved.quote}”</blockquote><p>{saved.story}</p>{saved.journalLine&&<p className="journal-line">手账：{saved.journalLine}</p>}<div className="stamp-label"><Check size={16}/>{node.journal.stamp}已刻下 · {saved.mode==='ai'?'AI 回音':'知识卡回音'}</div>
  <div className="next-options">{nextOptions.map(o=><button key={o.to} className="secondary" onClick={()=>select(o.to)}>{o.label}<span>{o.why}</span><ArrowRight size={14}/></button>)}</div>
  <button className="primary" onClick={onBadge}>去看我的手账<ArrowRight size={17}/></button></div>
 :<div className="question-card">
  <span className="eyebrow"><Feather size={14}/>{node.guess?'先猜一猜':'这一站没有猜想'}</span>
  {node.guess&&<div className="guess-controls">
   <h3>{node.guess.prompt}</h3>
   {node.guess.kind==='number'&&<label className="guess-number"><input type="number" inputMode="numeric" value={guess??''} onChange={e=>setGuess(e.target.value===''?null:Number(e.target.value))} disabled={busy||reply!=null}/><span>{node.guess.unit}</span></label>}
   {node.guess.kind==='choice'&&<div className="choice-list">{node.guess.options.map(o=><button key={o} className={guess===o?'selected':''} onClick={()=>{setGuess(o);setError('');}} disabled={busy||reply!=null}>{o}</button>)}</div>}
   {node.guess.kind==='path'&&<div className="choice-list">{['直线','S 形弯线'].map(o=><button key={o} className={guess===o?'selected':''} onClick={()=>{setGuess(o);setError('');}} disabled={busy||reply!=null}>{o}</button>)}</div>}
   {guess!=null&&<div className="reveal-note" aria-live="polite"><strong>揭示</strong><p>{reveal}</p><button className="text-button" onClick={()=>onSources([node.guess.revealSource].filter(Boolean))}>来源</button></div>}
  </div>}
  {!reply?<><VoiceInput key={node.id} id="discovery" value={quote} onChange={setQuote} disabled={busy} placeholder="也可以写下你的想法、问题，或就留猜想本身。" label="我的猜想、想法或问题"/>
   <button className="primary full" onClick={listen} disabled={busy||(quote.trim().length<2&&guess==null)}>{busy?'回音石正在读你的话…':'让回音石听见'}{!busy&&<Send size={16}/>}</button></>
  :<div className="echo-note" aria-live="polite"><span className="mode-label">{reply.mode==='ai'?'AI 回音 · 依据本旗标知识卡':'知识卡回音'}</span><blockquote>“{reply.quote}”</blockquote><p>{reply.story}</p>{reply.journalLine&&<p className="journal-line">手账：{reply.journalLine}</p>}{reply.followup&&<p className="followup">带着想一想：{reply.followup}</p>}
   <span className="confirm-caption">这句话和「{node.journal.stamp}」刻印，是你想留下的吗？</span>
   <button className="primary full" onClick={confirm}>确认，刻进手账<ArrowRight size={16}/></button>
   <button className="text-button" onClick={()=>setReply(null)}><RotateCcw size={13}/>我想改一改</button></div>}
  {error&&<p className="error" role="alert">{error}</p>}
 </div>}
 <div className="board-sync"><button className="secondary" onClick={syncBoard} disabled={busy}><Monitor size={15}/>把这面旗标装入板子</button><button className="secondary" onClick={()=>downloadFile('自然原子-故事链任务包.json',JSON.stringify(storyPack(node,{city:'故事链'},state.chain.opened),null,2))}><Download size={15}/>下载任务包</button><button className="secondary" onClick={()=>downloadFile('自然原子-故事链阅读器.html',offlineReader(storyPack(node,{city:'故事链'},state.chain.opened)),'text/html;charset=utf-8')}><Download size={15}/>离线阅读器</button>{boardMsg&&<p className="status-message" role="status">{boardMsg}</p>}<p className="fine-print">板子进入燕鸥地图：上下键选旗标，中键打开简图、故事、猜想、揭示四页。录音经大人补文字、孩子中键确认后，会驱动下一旗标推荐（真机待试机）。</p></div>
 <div className="panel-footnote">阅读与想象，也是一种出发。</div>
 </div></section>
 <CoRead embedded state={state} setState={setState} onBadge={onBadge} onSources={onSources}/></>;
}