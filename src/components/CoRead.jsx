import React,{useState,useEffect,useRef,useCallback} from 'react';
import {ArrowRight,BookOpen,Check,ChevronDown,Feather,Play,Pause,Headphones,RefreshCw,TabletSmartphone,RotateCcw} from 'lucide-react';
import {COREAD_FRAGMENTS,coreadReply,coreadTaskPack,COREAD_SOURCE_NOTES} from '../coread.js';
import {addActivity} from '../memory.js';
import {pairedDevice,repackDevice,deviceCommand,deviceStatus} from '../deviceClient.js';
import VoiceInput from './VoiceInput.jsx';
import BirdPlate from './BirdPlate.jsx';
export default function CoRead({state,setState,onBadge,onSources,embedded=false}){
 const [view,setView]=useState(0);const [quote,setQuote]=useState('');const [echo,setEcho]=useState(null);
 const [revealed,setRevealed]=useState(false);const [detail,setDetail]=useState(false);const [error,setError]=useState('');
 const [playing,setPlaying]=useState(false);const audio=useRef(null);
 const f=COREAD_FRAGMENTS[view];const last=view===COREAD_FRAGMENTS.length-1;
 const done=(state.activities||[]).filter(a=>a.category==='coread').length;
 const [device,setDevice]=useState(pairedDevice);const [board,setBoard]=useState(null);
 const [syncedId,setSyncedId]=useState(null);const [autoSync,setAutoSync]=useState(!embedded);const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
 useEffect(()=>{const h=()=>setDevice(pairedDevice());window.addEventListener('nature-device',h);return()=>window.removeEventListener('nature-device',h);},[]);
 useEffect(()=>{setQuote('');setEcho(null);setRevealed(false);setDetail(false);setError('');setPlaying(false);audio.current?.pause();},[view]);
 useEffect(()=>{if(!device)return;let alive=true;async function poll(){try{const d=await deviceStatus(device.code);if(alive)setBoard({taskId:d.taskId,acknowledged:d.acknowledged,online:true,pending:(d.audio||[]).filter(a=>a.status!=='confirmed').length});}catch{if(alive)setBoard(b=>({...b,online:false}));}}poll();const t=setInterval(poll,3000);return()=>{alive=false;clearInterval(t);};},[device?.code]);
 // 固件 outbox 门：板子有未确认录音时不加载新任务；此时 repack 还会改掉 pack.id，
 // 使那条录音确认时 taskId 对不上而被拒。故有待确认录音时跳过同步，等家庭清空。
 const sync=useCallback(async(fragment)=>{if(!device)return;setBusy(true);setMsg('');try{const live=await deviceStatus(device.code);if((live.audio||[]).some(a=>a.status!=='confirmed')){setMsg('板子上还有未确认的录音，先不覆盖。请由大人补文字、孩子在板子按中键确认；录音清空后会自动同步共读页。');return;}const pack=coreadTaskPack(fragment);const r=await repackDevice(device.code,pack);setSyncedId(r.taskId);await deviceCommand(device.code,'read');setMsg('已同步。板子会在 30 秒内翻到这一段。');}catch(e){setMsg(e.message||'同步没有成功，请稍后再试。');}finally{setBusy(false);}},[device?.code]);
 useEffect(()=>{if(device&&autoSync)sync(f);},[view,device?.code,autoSync,sync,board?.pending]);
 async function resetReader(){if(!device)return;try{await deviceCommand(device.code,'read');setMsg('已让板子翻回第一页。');}catch(e){setMsg(e.message);}}
 function listen(){if(quote.trim().length<2){setError('写两个字以上，或选一个你喜欢的想法。');return;}setError('');setEcho({...coreadReply(f,quote.trim()),quote:quote.trim()});setRevealed(true);}
 function confirm(){const next=addActivity(state,{category:'coread',quote:echo.quote,echo:echo.echo,label:'共读 · '+f.theme,roundId:f.id,nextQuestion:f.observePrompt,source:f.sources.map(s=>COREAD_SOURCE_NOTES[s]).join(' ')});setState(next);if(last)onBadge();else setView(view+1);}
 async function play(){if(!audio.current)return;if(playing){audio.current.pause();setPlaying(false);return;}try{if(audio.current.ended)audio.current.currentTime=0;await audio.current.play();setPlaying(true);}catch{setError('这段参考录音暂时无法播放。');}}
 const boardState=!device?'none':!board?.online?'offline':board?.pending>0?'blocked':syncedId&&board.taskId===syncedId?(board.acknowledged?'showing':'fetching'):'stale';
 const boardLabel={none:'未连接板子',offline:'板子离线',blocked:'板子有待确认录音',showing:'板子正在显示这一段',fetching:'板子正在领取…',stale:'板子还在上一段'}[boardState];
 return <>{!embedded&&<section className="journey-heading coread-heading"><div><div className="eyebrow"><span/>每日观鸟 · 居家共读图鉴</div><h1>翻开一本书，<br/><em>让一只鸟显影。</em></h1><p>读一段鸟的科学故事，答一个线索，留下一个观察路牌。不必去户外，窗边也是出发。</p></div><div className="journey-count"><span>共读进度</span><strong>{String(view+1).padStart(2,'0')}<i>/ {String(COREAD_FRAGMENTS.length).padStart(2,'0')}</i></strong><span>已留下 {done} 条共读回音。</span></div></section>}
 {embedded&&<div className="coread-embedded-intro"><span className="eyebrow"><span/>居家共读 · 何以为鸟</span><p>燕鸥的旅程之外，窗边也能出发：读一段鸟的科学故事，答一个线索，让一只鸟显影。</p></div>}
 <section className="journey-grid coread-grid">
  <div className="coread-plate"><div className="plate-topline"><span className="micro">SPECIMEN No.{f.num}</span><span className="map-pill">{f.theme}</span></div>
   <BirdPlate bird={f.bird} revealed={revealed}/>
   <div className="plate-data"><strong>{f.data.value}</strong><span>{f.data.unit}<small>{f.data.label}</small></span></div>
   <div className="plate-name">{revealed?<><h2>{f.title}</h2><i>{f.latin}</i></>:<><h2>它藏在故事里。</h2><p>读完这一页，答一个线索，让它显影。</p></>}</div>
   {f.sound?<><audio ref={audio} src={f.sound} preload="metadata" onEnded={()=>setPlaying(false)} onError={()=>setPlaying(false)}/><button className="sound-play" onClick={play}>{playing?<Pause size={18}/>:<Play size={18}/>} {playing?'暂停':'听这段鸟声'}</button><p className="sound-caption">{f.soundCredit}<br/>参考录音，不识别现场声音；请勿在野外播放引鸟。</p></>:<p className="sound-caption"><Headphones size={13}/> 这一段暂无参考录音。鸟声由网页承载，板子扬声器静音、只采集。</p>}
  </div>
  <div className="journal-panel"><div className="chapter-nav">{COREAD_FRAGMENTS.map((s,i)=><button key={s.id} onClick={()=>setView(i)} className={view===i?'active':''} aria-label={`第${i+1}段 ${s.theme}`} aria-current={view===i?'step':undefined}>{(state.activities||[]).some(a=>a.category==='coread'&&a.roundId===s.id)?<Check size={14}/>:s.num}</button>)}<span>第 {view+1} 段 / 共 {COREAD_FRAGMENTS.length} 段</span></div>
   <article className="field-card"><div className="field-meta"><span>共读 · {f.theme}</span><span>{f.material==='demo'?'原创示范片段':'FreeNote 真实阅读'}</span></div><h2>{f.title}</h2><p className="fact-text">{f.fact}</p>
    <button className="text-button" onClick={()=>setDetail(!detail)} aria-expanded={detail}><BookOpen size={14}/>翻开这一页的故事<ChevronDown size={14}/></button>
    {detail&&<div className="story-detail"><p>{f.detail}</p><button className="text-button" onClick={()=>onSources(f.sources)}>查看资料来源</button></div>}
   </article>
   <div className="observe-invite"><span className="eyebrow"><Feather size={14}/>观察邀请</span><h3>{f.observeTitle}</h3><p>{f.observeBody}</p></div>
   <div className="question-card"><span className="eyebrow">答一个线索，让鸟显影</span><h3>{f.cluePrompt}</h3>
    {!echo?<><div className="choice-list">{f.choices.map(c=><button key={c} className={quote===c?'selected':''} onClick={()=>{setQuote(c);setError('');}}>{c}</button>)}</div>
     <VoiceInput key={f.id} id="coread-discovery" value={quote} onChange={setQuote} label="我的发现、想法或问题" placeholder={f.observePrompt} maxLength={200}/>
     <button className="primary full" onClick={listen} disabled={quote.trim().length<2}>让回音石听见<ArrowRight size={16}/></button></>
    :<div className="echo-note" aria-live="polite"><span className="mode-label">知识卡回音 · 依据本段科普</span><blockquote>“{echo.quote}”</blockquote><p>{echo.echo}</p><p className="followup">带着想一想：{echo.followup}</p><span className="confirm-caption">这句话和「{f.theme}」发现，是你想留下的吗？确认后鸟会显影，并翻到下一段。</span><button className="primary full" onClick={confirm}>确认，{last?'生成共读路牌':'显影并翻到下一段'}<ArrowRight size={16}/></button><button className="text-button" onClick={()=>{setEcho(null);setRevealed(false);}}>我想改一改</button></div>}
    {error&&<p className="error" role="alert">{error}</p>}
   </div>
   <div className="panel-footnote">事实来自家庭共读《何以为鸟》的 FreeNote 口述记录；故事文字为原创转述，观察游戏点子来自阅读者自己。</div>
  </div>
 </section>
 {!embedded&&<section className="coread-sync" aria-label="同步到墨水屏板子">
  <div className="sync-head"><span className="micro"><TabletSmartphone size={13}/> E-INK READER / 墨水屏同步</span><span className={'sync-state '+boardState}>{boardLabel}</span></div>
  {device?<><div className="sync-body"><div className="sync-preview"><span className="micro">PAGE 01 · {f.theme}</span><strong>{f.title}</strong><p>{f.fact.slice(0,60)}…</p></div>
   <div className="sync-controls"><button className="primary" onClick={()=>sync(f)} disabled={busy}><RefreshCw size={15}/>{busy?'同步中…':'同步这一段到板子'}</button><button className="secondary" onClick={resetReader} disabled={busy}><RotateCcw size={15}/>翻回第一页</button><label className="sync-auto"><input type="checkbox" checked={autoSync} onChange={e=>setAutoSync(e.target.checked)}/>翻页时自动同步</label></div></div>
   {(boardState==='stale'||boardState==='blocked')&&<p className="sync-hint">板子还没领取新内容。若板子上有「待确认的录音」，请先在「户外走起」由大人补文字、孩子在板子按中键确认；录音清空后，板子会自动翻到共读页。</p>}
   {msg&&<p className="sync-msg" role="status">{msg}</p>}</>
  :<p className="sync-hint">还没有连接板子。到「户外走起！· 装入阅读器」连接后，就能把共读页同步到墨水屏，孩子在板子上上下翻页读故事。</p>}
 </section>}</>;
}