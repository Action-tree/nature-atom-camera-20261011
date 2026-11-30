import React,{useEffect,useRef,useState} from 'react';
import {geoEquirectangular,geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/land-110m.json';
import {Play,Pause,Download,Check} from 'lucide-react';
import {THEME} from '../storyEngine.js';
import {BOARD_MAP} from '../boardMap.js';
import {CLEAN_STOPS} from './pages.js';
import {STORY_PAGES,STORY_COVER,STORY_END,storyIndex} from '../storyBook.js';
import {COREAD_FRAGMENTS} from '../coread.js';
import {SOUND_BIRDS} from '../sounds.js';
import {estimateSpeed} from '../motionMath.js';
import {memoryRecords,memoryMarkdown,MEMORY_TYPES,addActivity} from '../memory.js';
import {STACK_CHARS,charById,islandCards,readIsland,drawIslandState,resetIslandState,readStack,cycleStackState} from '../chars.js';
import {NaturePatch,seedFromText} from '../naturePatch.jsx';
import {downloadFile} from '../logic.js';
import {soundAllowed} from './soundGate.js';
import {Silhouette} from '../visual/silhouettes.jsx';
import BirdPortrait from '../components/BirdPortrait.jsx';
// M17：投影必须与板子位图 boardXY 完全一致——d3 等距圆柱纵向跨度 531>440 会裁掉高纬旗标，
// 这里对 y 做线性重缩放（流包装供 geoPath 用），数值上 lat80→0、赤道→227.1，与固件同源。
const rawProj=geoEquirectangular().scale(BOARD_MAP.w/((BOARD_MAP.lon1-BOARD_MAP.lon0)*Math.PI/180)).center([(BOARD_MAP.lon0+BOARD_MAP.lon1)/2,(BOARD_MAP.lat0+BOARD_MAP.lat1)/2]).translate([BOARD_MAP.w/2,BOARD_MAP.h/2]);
const yScale=BOARD_MAP.h/(rawProj([0,BOARD_MAP.lat1])[1]-rawProj([0,BOARD_MAP.lat0])[1]);
const proj=p=>{const [x,y]=rawProj(p);return [x,BOARD_MAP.h/2+(y-BOARD_MAP.h/2)*yScale];};
proj.stream=s=>rawProj.stream({point:(x,y)=>{const [X,Y]=proj([x,y]);s.point(X,Y);},lineStart:()=>s.lineStart(),lineEnd:()=>s.lineEnd(),polygonStart:()=>s.polygonStart(),polygonEnd:()=>s.polygonEnd(),sphere:()=>s.sphere&&s.sphere()});
const gpath=geoPath(proj);const land=feature(world,world.objects.land);
const line=pts=>pts.map((p,i)=>(i?'L':'M')+proj(p).map(v=>v.toFixed(1)).join(' ')).join('');
function EinkMap({sel,onPick,opened}){
 const south=THEME.route.polyline;
 const flags=THEME.nodes.filter(n=>n.coord);
 return <svg className="eink-map" viewBox={`0 0 ${BOARD_MAP.w} ${BOARD_MAP.h}`} role="img" aria-label="墨水屏竖版全局航迹图，12 页故事落脚点">
  <path d={gpath(land)} fill="#eef0e8" stroke="#9aa392" strokeWidth="1"/>
  {[-60,-30,0,30,60].map(lat=><line key={lat} x1="0" x2={BOARD_MAP.w} y1={proj([0,lat])[1]} y2={proj([0,lat])[1]} stroke="#b9c0b0" strokeWidth=".6" strokeDasharray="3 6"/>)}
  <path d={line(south.slice(0,6))} fill="none" stroke="#1d241a" strokeWidth="2.4"/>
  <path d={line(south.slice(5))} fill="none" stroke="#5a6355" strokeWidth="1.6" strokeDasharray="5 5"/>
  {flags.map((n,i)=>{const [x,y]=proj(n.coord);const on=sel===i;const open=opened.includes(n.id);const clean=CLEAN_STOPS.find(c=>c.node===n.id);
   return <g key={n.id} onClick={()=>onPick(i)} className="eink-stop">
    <circle cx={x} cy={y} r="16" fill="transparent"/>
    {on&&<circle cx={x} cy={y} r="12" fill="#1d241a" opacity=".14"/>}
    <circle cx={x} cy={y} r={on?7:5} fill={open?'#1d241a':'#f7f8f4'} stroke="#1d241a" strokeWidth="1.8" strokeDasharray={n.flag?.note?'3 3':undefined}/>
    {(clean||on)&&<text x={x+12} y={n.id==='n9'?y+20:y-2} fontSize="13" fontWeight="600" fill="#1d241a" className="eink-stop-label">{on?n.title:clean.name}</text>}
    {(clean||on)&&<text x={x+12} y={n.id==='n9'?y+34:y+12} fontSize="9" fill="#5a6355" fontFamily="monospace" className="eink-stop-sub">{on?(open?'已逛':'待逛'):clean.place}</text>}
   </g>;})}
  <text x="14" y={BOARD_MAP.h-12} fontSize="9" fill="#5a6355" fontFamily="monospace">FIELD ATLAS / 001 · 实心＝已逛 · 示意非实时</text>
 </svg>;
}
export default function EinkView({page,state,setState,onGo,onNext}){
 const [screen,setScreen]=useState(0);
 const [strokes,setStrokes]=useState(0);const [cadence,setCadence]=useState(0);const lastTap=useRef(0);
 const [choice,setChoice]=useState('');const [heard,setHeard]=useState(false);const [playing,setPlaying]=useState(false);const audio=useRef(null);const [revealed,setRevealed]=useState(false);
 const [saved,setSaved]=useState(false);const [seed,setSeed]=useState(null);
 const flagNodes=THEME.nodes.filter(n=>n.coord);
 const storyIdx=page.kind==='story'?storyIndex(page.nodeId):-1;
 const f=COREAD_FRAGMENTS[0];const bird=SOUND_BIRDS[0];
 useEffect(()=>{setScreen(0);setChoice('');setHeard(false);setStrokes(0);setCadence(0);setSaved(false);setSeed(null);setRevealed(false);audio.current?.pause();setPlaying(false);},[page.id]);
 // 逛过即实心：与固件 opened 标记同款，故事页到访就记进度。
 useEffect(()=>{if(page.kind==='story'&&!state.chain.opened.includes(page.nodeId))setState(s=>({...s,chain:{...s.chain,current:page.nodeId,opened:[...new Set([...s.chain.opened,page.nodeId])]}}));},[page.id]);
 useEffect(()=>{const h=()=>setPlaying(false);window.addEventListener('nature-sound',h);return()=>window.removeEventListener('nature-sound',h);},[]);
 const screens=page.kind==='story'?2:page.kind==='atlas'||page.kind==='island'?1:2;
 function up(){
  if(page.kind==='stack'){if(screen===0)setState(s=>cycleStackState(s,-1));else setScreen(0);return;}
  if(page.kind==='story'){if(screen===1)setScreen(0);else if(storyIdx>0)onGo('stop-'+STORY_PAGES[storyIdx-1].id);else onGo('atlas');return;}
  if(page.kind==='island'){onGo('stack');return;}
  setScreen(s=>Math.max(0,s-1));
 }
 function down(){
  if(page.kind==='stack'){if(screen===0)setState(s=>cycleStackState(s,1));else enterStack();return;}
  if(page.kind==='atlas'){onGo('stop-'+STORY_PAGES[0].id);return;}
  if(page.kind==='story'){if(screen===0){if(storyIdx===STORY_PAGES.length-1)setScreen(1);else onNext();}else onGo('stop-'+STORY_PAGES[0].id);return;}
  if(page.kind==='island'){if(island?.done)redrawIsland();else drawIsland();return;}
  setScreen(s=>Math.min(screens-1,s+1));
 }
 useEffect(()=>{
  function key(e){
   if(e.target.closest('input,textarea,select,button,[role="dialog"]'))return;
   if(e.key==='ArrowUp'){e.preventDefault();up();}
   if(e.key==='ArrowDown'){e.preventDefault();down();}
   if(e.key==='Enter'){e.preventDefault();ok();}
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 });
 const stack=readStack(state);const selCh=charById(stack.sel);
 const pile=[...STACK_CHARS.filter(c=>c.id!==stack.sel),selCh];
 const ch=page.kind==='island'?charById(page.charId):null;
 const island=ch?readIsland(state,ch.id):null;const islandCard=island?.last?islandCards(ch.id).find(c=>c.id===island.last):null;
 function drawIsland(){setState(s=>drawIslandState(s,ch.id));setSaved(false);setSeed(null);}
 function redrawIsland(){setState(s=>drawIslandState(resetIslandState(s,ch.id),ch.id));setSaved(false);setSeed(null);}
 function enterStack(){if(selCh)onGo(selCh.world==='atlas'?'atlas':'island-'+selCh.id);}
 function saveIsland(){if(!islandCard)return;const t=`我抽到了「${islandCard.name}」，把它记进手账。`;setState(s=>addActivity(s,{category:'zi',quote:t.slice(0,300),echo:islandCard.fact,nextQuestion:islandCard.act,label:ch.char+'·'+islandCard.name}));setSeed(sd=>sd||seedFromText(t,ch.id));setSaved(true);}
 function ok(){
  if(page.kind==='stack'){if(screen===0)setScreen(1);else enterStack();return;}
  if(page.kind==='island'){if(island?.done)onGo('stack');else drawIsland();return;}
  if(page.kind==='atlas'){onGo('stop-'+STORY_PAGES[0].id);return;}
  if(page.kind==='story'){if(screen===0){if(storyIdx===STORY_PAGES.length-1)setScreen(1);else onNext();}else onGo('stack');return;}
  if(page.id==='coread'){if(screen===0)setScreen(1);else if(choice)setRevealed(true);return;}
  if(page.id==='race'){if(screen===0)tap();else onNext();return;}
  if(page.id==='listen'){if(screen===0){if(heard&&choice)setRevealed(true);}else onNext();return;}
  if(page.id==='badge'){if(screen===0)setScreen(1);else downloadFile('我的自然回音手记.md',memoryMarkdown(state),'text/markdown;charset=utf-8');return;}
  setScreen(s=>Math.min(s+1,screens-1));
 }
 function tap(){const t=Date.now();const interval=lastTap.current?t-lastTap.current:600;if(interval<250)return;lastTap.current=t;setStrokes(s=>s+1);setCadence(Math.min(240,60000/interval));}
 async function play(){if(!soundAllowed())return;if(playing){audio.current?.pause();setPlaying(false);return;}try{if(audio.current?.ended)audio.current.currentTime=0;await audio.current.play();setPlaying(true);}catch{}}
 const speed=estimateSpeed(cadence);
 let body=null;
 if(page.kind==='stack')body=<>
  {screen===0?<><div className="eink-pile">{pile.map(c=><span key={c.id}><i>{c.char}</i></span>)}</div><p className="eink-hint">上下选字 · 中键进去</p></>
   :<><span className="eink-pop-char">{selCh.char}</span><p className="eink-word-pinyin">{selCh.pinyin}</p><p className="eink-guide">{selCh.whisper}</p><p className="eink-hint">中键进去逛 · 上键回字堆</p></>}
 </>;
 else if(page.kind==='island')body=<>
  {island?.done?<><span className="eink-pop-char">{ch.char}</span><p className="eink-guide">逛到底了，{islandCards(ch.id).length} 张卡都见过。</p><p className="eink-hint">中键回字堆 · 下键再逛一遍</p></>
   :islandCard?<><span className="micro">{ch.char}岛 · {island.seen.length}/{islandCards(ch.id).length}</span><h2>{islandCard.name}</h2><p className="eink-guide">{islandCard.imagine}</p><p className="eink-body-text">{islandCard.fact}</p><p className="eink-next">{islandCard.question}</p>
   <button className="eink-play" onClick={saveIsland}><Check size={15}/>收进手账</button>
   {saved&&seed&&<NaturePatch seed={seed} charId={ch.id} size={96}/>}
   <p className="eink-hint">{island.seen.length===islandCards(ch.id).length?'都见过了：中键看结尾':'中键换一张 · 每次都不一样'}</p></>
   :<><span className="eink-pop-char">{ch.char}</span><p className="eink-guide">{ch.whisper}</p><p className="eink-hint">中键抽第一张卡</p></>}
 </>;
 else if(page.kind==='atlas')body=<><EinkMap sel={-1} opened={state.chain.opened} onPick={i=>onGo('stop-'+flagNodes[i].id)}/><div className="eink-stat"><strong>70,900 <small>km</small></strong><span>2010 年研究样本平均年度往返</span></div><h2>{STORY_COVER.title}</h2><p className="eink-body-text">{STORY_COVER.text}</p><p className="eink-hint">中键开始读 · 点旗标跳页 · 实心＝已逛</p></>;
 else if(page.kind==='story')body=<>
  {screen===0?<><EinkMap sel={storyIdx} opened={state.chain.opened} onPick={i=>onGo('stop-'+flagNodes[i].id)}/><span className="micro">{STORY_PAGES[storyIdx].kicker} · {storyIdx+1}/{STORY_PAGES.length}</span><h2>{STORY_PAGES[storyIdx].title}</h2><p className="eink-body-text">{STORY_PAGES[storyIdx].fact}</p><p className="eink-guide">{STORY_PAGES[storyIdx].guide}</p><p className="eink-hint">中键下一页 · 上键回看</p></>
   :<><span className="micro">THE END</span><h2>{STORY_END.title}</h2><p className="eink-body-text">{STORY_END.text}</p><p className="eink-hint">中键回字堆 · 下键再读一遍</p></>}
 </>;
 else if(page.id==='coread')body=<>
  {screen===0?<><span className="micro">SPECIMEN No.{f.num} · {f.theme}</span><Silhouette kind="heron" className="eink-bird"/><div className="eink-data"><strong>{f.data.value}</strong><span>{f.data.unit} · {f.data.label}</span></div><p className="eink-body-text">{f.fact}</p></>
   :<><span className="micro">答一个线索，让鸟显影</span><h2>{f.cluePrompt}</h2><div className="eink-choices">{f.choices.map(c=><button key={c} className={choice===c?'on':''} onClick={()=>setChoice(c)}>{c}</button>)}</div>{revealed?<p className="eink-reveal">{f.title} · {f.latin}</p>:<p className="eink-hint">选一个，再按中键显影。</p>}</>}
 </>;
 else if(page.id==='race')body=<>
  {screen===0?<><span className="micro">万物运动会 · 中键＝点按</span><div className="eink-data"><strong>{speed.toFixed(1)}</strong><span>km/h · 估算</span></div><p className="eink-cadence">{strokes} 次点按 · {Math.round(cadence)} 次/分钟</p><div className="eink-lanes">{[['鸵鸟',97],['郊狼',64],['走鹃',32],['我',speed]].map(([l,v])=><div key={l}><span>{l}</span><i><b style={{width:Math.min(100,v/97*100)+'%'}}/></i><strong>{v.toFixed(1)}</strong></div>)}</div><p className="eink-hint">按 0.8 米步长估算，不是实测跑速。</p></>
   :<><span className="micro">身体的感受</span><h2>刚才，你的身体有什么感觉？</h2><p className="eink-body-text">板子握稳摆臂，大人在共读屏看节奏。把感受说出来，收进路牌。</p><p className="eink-hint">中键进入下一趴。</p></>}
 </>;
 else if(page.id==='listen')body=<>
  {screen===0?<><span className="micro">声音底片 01 · 先听再猜</span><audio ref={audio} src={bird.clip} preload="metadata" onTimeUpdate={()=>{if(audio.current?.currentTime>=1)setHeard(true);}} onEnded={()=>{setPlaying(false);setHeard(true);}}/><button className="eink-play" onClick={play}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'暂停':'听这段声音'}</button><div className="eink-sils">{SOUND_BIRDS.map(b=><button key={b.id} className={choice===b.id?'on':''} onClick={()=>setChoice(b.id)}><BirdPortrait bird={b.id}/><span>{b.letter} · {b.shape}</span></button>)}</div>{revealed?<p className="eink-reveal">{bird.name} · {bird.latin}</p>:<p className="eink-hint">听至少一会儿，选轮廓，中键显影。</p>}</>
   :<><span className="micro">显影之后</span><h2>{bird.name}</h2><p className="eink-body-text">{bird.fact}</p><p className="eink-hint">{bird.credit}</p></>}
 </>;
 else if(page.id==='badge')body=<>
  {screen===0?<><span className="micro">FIELD MEMORY</span><h2>我的手账</h2><div className="eink-counts">{MEMORY_TYPES.map(([id,label])=><div key={id}><span>{label}</span><strong>{memoryRecords(state,id).length}</strong></div>)}</div><p className="eink-reveal">“{state.journal.at(-1)?.quote||state.activities?.at(-1)?.quote||'下一句回音，等你来写。'}”</p></>
   :<><span className="micro">带走手记</span><h2>导出全部手记</h2><p className="eink-body-text">Markdown 保存在本机，不上传、不公开。原话只留在家庭设备里。</p><button className="eink-play" onClick={()=>downloadFile('我的自然回音手记.md',memoryMarkdown(state),'text/markdown;charset=utf-8')}><Download size={16}/>导出 .md</button></>}
 </>;
 else body=<>
  {screen===0?<><span className="micro">IP 轮廓系列</span><div className="eink-sil-row"><Silhouette kind="tern-flight"/><Silhouette kind="heron"/><Silhouette kind="sparrow"/></div><p className="eink-body-text">纸白底、墨青线、一点航迹橙。轮廓只保留物种识别点：燕鸥叉尾尖翼、鹭 S 颈匕首喙、麻雀短粗喙。</p></>
   :<><span className="micro">墨水屏规则</span><p className="eink-body-text">一趴一屏；单色化；无连续动画；目标 ≥44px；三键对应方向键与回车。数据用等宽，故事用 sans。</p><p className="eink-hint">轮廓为形态简化示意，不用于物种鉴定。</p></>}
 </>;
 return <div className="eink-frame" role="group" aria-label="墨水屏预览，480 乘 800，一趴一屏">
  <div className="eink-bezel"><span>E-INK 480×800</span><span>屏 {screen+1}/{screens} · {page.kind==='story'?(screen===0?page.short:'讲完了'):page.short}</span></div>
  <div className="eink-body">{body}</div>
  <div className="eink-keys">
   <button aria-label="上一屏" onClick={up}>▲</button>
   <button aria-label="下一屏" onClick={down}>▼</button>
   <button aria-label="中键确认" className="ok" onClick={ok}>●</button>
   <span>{page.kind==='stack'?'上下选字 · 中键弹出/进去':page.kind==='island'?'中键换卡 · 逛完回字堆':page.kind==='atlas'?'中键开始读 · 点旗标跳页':page.kind==='story'?'中键下一页 · 上键回看':'中键＝确认/点按'}</span>
  </div>
 </div>;
}