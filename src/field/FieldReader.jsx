import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,AudioLines,BookOpen,Map as MapIcon,Monitor,TabletSmartphone,Volume2,VolumeX,Cable,RotateCcw,X} from 'lucide-react';
import {Bird} from '../components/Illustrations.jsx';
import {nodeById} from '../storyEngine.js';
import {SOURCES} from '../content.js';
import {PAGES,pageIndex} from './pages.js';
import {contextPath,subjectForPage,acceptExploreAction,destinationLabel} from './exploration.js';
import {charById,readStack} from '../chars.js';
import AtlasEntry from './AtlasEntry.jsx';
import PlayHub from './PlayHub.jsx';
import StackPage from './StackPage.jsx';
import IslandPage from './IslandPage.jsx';
import StoryPage from './StoryPage.jsx';
import EinkView from './EinkView.jsx';
import IpGallery from './IpGallery.jsx';
import CoRead from '../components/CoRead.jsx';
import MotionRace from '../components/MotionRace.jsx';
import Listen from '../components/Listen.jsx';
import Badge from '../components/Badge.jsx';
import DailyJourney from '../journey/DailyJourney.jsx';
import {initialJourney,restJourney} from '../journey/engine.js';
import {applyStateJourneyEvent} from '../journey/state.js';
export default function FieldReader({state,setState,onSources,onDevice,onReset,soundOn,onToggleSound,deviceLive={}}){
 const [page,setPage]=useState(PAGES[0]);const [mode,setMode]=useState('web');const [live,setLive]=useState(false);const [liveAction,setLiveAction]=useState(null);
 const liveFrame=useRef(null);const actionCursor=useRef({revision:0,lastSeq:0});const exploreContext=useRef(null);const latestState=useRef(state);latestState.current=state;
 function go(id,reason='',source='user'){
  if(!id)return;
  const found=PAGES.find(p=>p.id===id);
  let next=found;
  if(!next&&id.startsWith('stop-')){const n=nodeById(id.slice(5));if(n)next={id,kind:'story',nodeId:n.id,label:n.title,short:n.title.slice(0,4)};}
  if(!next)return;
  const char=next.charId?charById(next.charId)?.char:(id==='stack'?charById(readStack(state).sel)?.char:state.explore?.charId||null);
  if(source!=='voice')setLiveAction(null);
  setPage(next);
  setState(s=>({...s,explore:{pageId:id,charId:char,subject:subjectForPage(id,char)||s.explore?.subject||null,reason:reason||`沿着${next.label}继续。`,source,updatedAt:new Date().toISOString()}}));
  window.scrollTo({top:0,behavior:'instant'});
 }
 const idx=pageIndex(page.id);const curated=PAGES.some(p=>p.id===page.id);
 const node=page.kind==='story'?nodeById(page.nodeId):null;
 const path=contextPath({page:{...page,node},explore:state.explore||{},state,deviceLive});
 const liveDestinations=[path.primary,...path.secondary];
 const secondaryKey=path.secondary.map(x=>x.pageId).join(',');
 const contextChar=page.id==='stack'?charById(readStack(state).sel)?.char||null:state.explore?.charId||null;
 const contextSubject=page.id==='stack'?subjectForPage(page.id,contextChar):state.explore?.subject||null;
 useEffect(()=>{
  if(!live)return;
  const revision=actionCursor.current.revision+1;actionCursor.current={revision,lastSeq:actionCursor.current.lastSeq};
  const context={revision,pageId:page.id,charId:contextChar,subject:contextSubject,reason:state.explore?.reason||'',destinations:liveDestinations.map(d=>({pageId:d.pageId,label:d.label}))};exploreContext.current=context;
  function sendContext(){liveFrame.current?.contentWindow?.postMessage({type:'context',context},window.location.origin);}
  function message(e){
   if(e.origin!==window.location.origin||e.source!==liveFrame.current?.contentWindow)return;
   if(e.data?.type==='live.hello'){sendContext();return;}
   if(e.data?.type!=='explore.action')return;
   const result=acceptExploreAction(actionCursor.current,e.data.data,liveDestinations.map(d=>d.pageId));
   if(!result.accepted)return;
   actionCursor.current=result.cursor;const action=e.data.data;
   setLiveAction({mode:action.mode,label:destinationLabel(action.pageId)||action.pageId,reason:action.reason});
   if(result.navigate)go(action.pageId,action.reason,'voice');
  }
  window.addEventListener('message',message);sendContext();
  return()=>window.removeEventListener('message',message);
 },[live,page.id,path.primary.pageId,secondaryKey,state.explore?.updatedAt,state.stack?.sel]);
 const nextId=curated?(idx<PAGES.length-1?PAGES[idx+1].id:null):(node?.links[0]?'stop-'+node.links[0].to:'coread');
 const nextLabel=curated?(idx<PAGES.length-1?PAGES[idx+1]:null):(node?.links[0]?{id:'stop-'+node.links[0].to,label:nodeById(node.links[0].to).title}:null);
 useEffect(()=>{
  function key(e){
   if(live)return;
   if(e.target.closest('input,textarea,select,[role="dialog"]'))return;
   if(document.querySelector('.modal-backdrop'))return;
   if(mode==='web'&&page.kind==='atlas')return;
   if(e.key==='ArrowLeft'){e.preventDefault();go('atlas');}
   if(e.key==='ArrowRight'&&path.primary){e.preventDefault();go(path.primary.pageId,path.primary.reason);}
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[path.primary?.pageId,mode,page.id,live]);
 useEffect(()=>{function esc(e){if(e.key==='Escape')setLive(false);}window.addEventListener('keydown',esc);return()=>window.removeEventListener('keydown',esc);},[]);
 const gotoBadge=()=>go('badge');
 function onJourneyEvent(event){
  const result=applyStateJourneyEvent(latestState.current,event);if(!result.accepted)return false;
  latestState.current=result.state;setState(result.state);return true;
 }
 function onJourneyRest(){setState(s=>({...s,journey:restJourney(s.journey||initialJourney())}));}
 let content=null;
 if(page.id==='journey')content=<DailyJourney journey={state.journey||initialJourney()} onEvent={onJourneyEvent} onRest={onJourneyRest} onBadge={gotoBadge} onSources={onSources}/>;
 else if(mode==='eink')content=<EinkView page={page} state={state} setState={setState} onGo={go} onNext={()=>go(nextId)}/>;
 else if(page.kind==='stack')content=<StackPage state={state} setState={setState} onGo={go}/>;
 else if(page.kind==='island')content=<IslandPage state={state} setState={setState} onGo={go} charId={page.charId}/>;
 else if(page.kind==='atlas')content=<AtlasEntry state={state} onGo={go}/>;
 else if(page.kind==='story')content=<StoryPage nodeId={page.nodeId} state={state} setState={setState} onSources={onSources} onBadge={gotoBadge} onNext={go} nextLabel={nextLabel}/>;
 else if(page.id==='coread')content=<CoRead state={state} setState={setState} onBadge={gotoBadge} onSources={onSources}/>;
 else if(page.id==='play')content=<PlayHub onGo={go}/>;
 else if(page.id==='race')content=<MotionRace state={state} setState={setState} onBadge={gotoBadge} onSources={onSources}/>;
 else if(page.id==='listen')content=<Listen state={state} setState={setState} onBadge={gotoBadge}/>;
 else if(page.id==='badge')content=<Badge state={state} setState={setState} onJourney={()=>go('journey')} onOutdoor={onDevice}/>;
 else content=<IpGallery/>;
 return <div className={'field'+(mode==='eink'?' eink':'')+(live&&mode!=='eink'?' live-open':'')}>
  <header className="field-header">
   <button className="brand" onClick={()=>go('stack')} aria-label="回到字堆" title="回到字堆"><Bird/><span className="brand-name">自然原子相机 · 每日观鸟</span></button>
   <div className="field-controls">
    {mode!=='eink'&&<button className="live-pill" onClick={()=>setLive(true)} title="回音石 · 实时语音对话"><AudioLines size={15}/><span>回音石</span></button>}
    <button className={mode==='eink'?'active':''} onClick={()=>setMode(mode==='eink'?'web':'eink')} aria-pressed={mode==='eink'} title="切换共读屏 / 墨水屏">{mode==='eink'?<Monitor size={15}/>:<TabletSmartphone size={15}/>}<span>{mode==='eink'?'共读屏':'墨水屏'}</span></button>
    <button onClick={onToggleSound} aria-pressed={!soundOn} title={soundOn?'静音全部声音':'打开声音'}>{soundOn?<Volume2 size={15}/>:<VolumeX size={15}/>}<span>{soundOn?'声音':'静音'}</span></button>
    <button onClick={onDevice} title="连接板子与户外记录"><Cable size={15}/><span>板子</span></button>
    <button onClick={()=>onSources(SOURCES.map(s=>s.id))} title="资料与创作说明"><BookOpen size={15}/><span>资料</span></button>
    <button onClick={onReset} title="重新开始"><RotateCcw size={15}/></button>
   </div>
  </header>
  <div className="field-progress" aria-hidden="true"><i style={{width:((curated?idx:PAGES.length-2)+1)/PAGES.length*100+'%'}}/></div>
  <main className="field-main">{content}</main>
  {live&&mode!=='eink'&&<aside className="live-companion" aria-label="回音石实时语音对话">
   <div className="live-companion-head"><span><AudioLines size={14}/>回音石 · 和当前探索一起听</span><button onClick={()=>setLive(false)} aria-label="关闭回音石" title="关闭（Esc）"><X size={18}/></button></div>
   {liveAction&&<div className="live-action" data-testid="live-action" role="status"><strong>{liveAction.mode==='go'?'已前往':'建议'} · {liveAction.label}</strong><span>{liveAction.reason}</span></div>}
   <iframe ref={liveFrame} src="/live.html" title="回音石实时语音对话" onLoad={()=>exploreContext.current&&liveFrame.current?.contentWindow?.postMessage({type:'context',context:exploreContext.current},window.location.origin)}></iframe>
  </aside>}
  <nav className="field-nav context-nav" aria-label="当前探索的下一步">
   <div className="field-nav-label"><strong>{page.label}</strong></div>
   <button className="secondary" onClick={()=>go('atlas')} title="回到全局地图" aria-label="回到全局地图"><MapIcon size={16}/><span>地图</span></button>
   <button className="primary context-primary" data-testid="context-primary" onClick={()=>go(path.primary.pageId,path.primary.reason)}><span>{path.primary.label}</span><small>{path.primary.reason}</small><ArrowRight size={16}/></button>
  </nav>
 </div>;
}