import React,{useEffect,useState} from 'react';
import {ArrowUpRight,X,Link,Check} from 'lucide-react';
import QRCode from 'qrcode';
import useDeviceSync from './useDeviceSync.js';
import {loadState,STORAGE_KEY,LEGACY_KEY,initialState} from './storyEngine.js';
import {SOURCES} from './content.js';
import {setSoundMuted} from './field/soundGate.js';
import FieldReader from './field/FieldReader.jsx';
import BoardGuide from './field/BoardGuide.jsx';
import Outdoor from './components/Outdoor.jsx';
export default function App(){
 const [state,setState]=useState(loadState);const [sources,setSources]=useState(null);const [share,setShare]=useState(false);const [qr,setQr]=useState('');const [copied,setCopied]=useState(false);const [saveError,setSaveError]=useState(false);const [reset,setReset]=useState(false);const [deviceOpen,setDeviceOpen]=useState(false);const [soundOn,setSoundOn]=useState(true);
 const deviceLive=useDeviceSync(setState,state);
 useEffect(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));setSaveError(false);}catch{setSaveError(true);}},[state]);
 useEffect(()=>{if(share)QRCode.toDataURL(location.origin,{width:240,margin:2,color:{dark:'#203e48',light:'#ffffff'}}).then(setQr).catch(()=>{});},[share]);
 useEffect(()=>{function key(e){if(e.key==='Escape'){setShare(false);setSources(null);setReset(false);setDeviceOpen(false);}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
 function toggleSound(){setSoundOn(v=>{setSoundMuted(v);return !v;});}
 async function copy(){try{await navigator.clipboard.writeText(location.origin);setCopied(true);}catch{setCopied(false);}}
 return <>
  {saveError&&<div className="save-warning" role="alert">浏览器未能保存进度。离开前请在「户外手账」导出手记。</div>}
  <FieldReader state={state} setState={setState} onSources={setSources} onDevice={()=>setDeviceOpen(true)} onReset={()=>setReset(true)} soundOn={soundOn} onToggleSound={toggleSound} deviceLive={deviceLive}/>
  {(sources||share||reset||deviceOpen)&&<div className="modal-backdrop" onClick={()=>{setSources(null);setShare(false);setReset(false);setDeviceOpen(false);}}><section className={'modal'+(deviceOpen?' device-sheet':'')} role="dialog" aria-modal="true" aria-label={sources?'资料与创作说明':share?'带走这段旅程':reset?'重新开始旅程':'板子与户外'} onClick={e=>e.stopPropagation()}><button className="close-modal" aria-label="关闭弹窗" onClick={()=>{setSources(null);setShare(false);setReset(false);setDeviceOpen(false);}} autoFocus><X size={22}/></button>
   {deviceOpen&&<><BoardGuide state={state}/><Outdoor state={state} setState={setState} onSources={setSources} onBadge={()=>{setDeviceOpen(false);}}/></>}
   {sources&&<><span className="eyebrow">事实有来源，想象有边界</span><h2>旅程背后的知识卡</h2><p>角色口吻、关卡与问题是原创游戏。路线是研究启发的教学示意，不是所有燕鸥的固定航线。轮廓与插图为形态简化的原创示意，不用于物种鉴定。</p><div className="source-list">{SOURCES.filter(s=>sources.includes(s.id)).map(s=><article key={s.id}><h3>{s.url?<a href={s.url} target="_blank" rel="noreferrer">{s.label}<ArrowUpRight size={14}/></a>:s.label}</h3><p>{s.note}</p></article>)}</div><p className="fine-print">自由聆听环境音由用户提供；竞猜使用有来源标注的欧乌鸫与家麻雀参考录音。手机手记保存在当前设备；连接板子时，确认的记录与待处理录音会暂存本次设备会话。公开分享入口不包含原话或录音。家庭阅读、绘本共读与户外对话只通过成人审核的低敏导入批次用于后续建议；不自动读取全量FreeNote，不公开原话或录音，也不把读取授权当作外部模型授权。</p></>}
   {share&&<div className="share-content"><span className="eyebrow">给一个也想出发的人</span><h2>带走一段迁徙，<br/>带回一个问题。</h2>{qr?<img className="qr" src={qr} alt="扫码打开新的自然原子迁徙旅程"/>:<p>正在生成二维码…</p>}<p>扫码开始自己的旅程。<br/>不会分享你的私人手记。</p><input aria-label="公开体验链接" readOnly value={location.origin}/><button className="primary full" onClick={copy}>{copied?<Check size={16}/>:<Link size={16}/>} {copied?'入口链接已复制':'复制体验入口'}</button></div>}
   {reset&&<><h2>开启一段新的旅程？</h2><p>这会清除本设备里的故事链手账、户外记录和旧版遗留记录。建议先在「户外手账」保存手记。</p><div className="badge-actions"><button className="secondary" onClick={()=>setReset(false)}>保留这段旅程</button><button className="primary" onClick={()=>{try{localStorage.removeItem(LEGACY_KEY);}catch{}setState(initialState());setReset(false);}}>确认重新开始</button></div></>}
  </section></div>}
 </>;
}