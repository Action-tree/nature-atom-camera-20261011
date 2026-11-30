import React,{useEffect,useState} from 'react';
import {Cable,ArrowRight,Map as MapIcon,RotateCcw} from 'lucide-react';
import {pairedDevice,rememberDevice,syncDevice} from '../deviceClient.js';
import {explorationPack} from './exploration.js';
import DeviceInbox from '../components/DeviceInbox.jsx';

function Key({children}){return <kbd className="bg-key">{children}</kbd>;}
// M20：板子页只留两块——录音收件箱＋装地图；录音不阻碍管线，键盘说明已删。
export default function BoardGuide({state}){
 const [device,setDevice]=useState(pairedDevice);
 const [data,setData]=useState(null);
 const [code,setCode]=useState('');
 const [busy,setBusy]=useState(false);
 const [msg,setMsg]=useState('');
 useEffect(()=>{const f=()=>setDevice(pairedDevice());window.addEventListener('nature-device',f);return()=>window.removeEventListener('nature-device',f);},[]);
 useEffect(()=>{
  if(!device)return;let alive=true;
  async function poll(){try{
   const r=await fetch(`/api/device/${device.code}/status`,{signal:AbortSignal.timeout(2500)});
   if(!r.ok){if(alive)setData(null);return;}
   const d=await r.json();if(alive)setData(d);
  }catch{}}
  poll();const t=setInterval(poll,2500);return()=>{alive=false;clearInterval(t);};
 },[device?.code]);
 async function connect(){try{const c=code.trim();const r=await fetch(`/api/device/${c}/status`);if(!r.ok)throw Error();const d=await r.json();setDevice(rememberDevice({code:c,expiresAt:d.expiresAt}));setMsg('');}catch{setMsg('没有找到这块板子，请检查连接码。');}}
 async function loadMap(){setBusy(true);setMsg('');try{
  const pack=explorationPack(state?.explore,state);
  const r=await syncDevice(device.code,pack);
  setMsg(`任务 ${r.taskId} 已进入队列；等板子确认存储后才算装入。`);
 }catch{setMsg('装入失败，板子队列可能已过期，请重新连接。');}finally{setBusy(false);}}

 if(!device)return <section className="board-guide">
  <span className="eyebrow"><Cable size={14}/>板子 · 留声机</span>
  <h2>先连上这块板子</h2>
  <p className="bg-lead">粘贴板子的连接码，它带回来的声音会自动出现在这里。</p>
  <label className="input-label">连接码<input aria-label="板子连接码" value={code} onChange={e=>setCode(e.target.value)} placeholder="32 位连接码" autoComplete="off"/></label>
  <button className="primary" disabled={!/^[a-f0-9]{32}$/.test(code.trim())} onClick={connect}>连接板子<ArrowRight size={16}/></button>
  {msg&&<p className="error" role="alert">{msg}</p>}
 </section>;

 const audio=data?.audio||[];
 const offline=!data;const mapSent=Boolean(data?.acknowledged);

 return <section className="board-guide">
  <span className="eyebrow"><Cable size={14}/>板子 · 留声机</span>
  <h2>板子的声音，回到这里</h2>
  <p className="bg-lead">录音自动回传、自动留存；地图随时可以装入，不会覆盖板子上的录音。</p>

  {!offline&&<div className="bg-panel"><DeviceInbox device={device}/>{!audio.length&&<p className="fine-print">还没有录音。板子上按 <Key>BOOT</Key> 随时开口，录完自动传回来。</p>}</div>}

  {!offline&&!mapSent&&<div className="bg-panel">
   <button className="primary" disabled={busy} onClick={loadMap}><MapIcon size={16}/>{busy?'装入中…':'把当前探索装入板子'}</button>
  </div>}

  {offline&&<p className="fine-print">板子暂时不在线：确认开机、连着同一个 WiFi，恢复后这里会自动继续。</p>}

  {msg&&<p className="status-message" role="status">{msg}</p>}
  <div className="bg-foot"><span className={'connection-dot'+(offline?'':' connected')}/>{offline?'等待板子':`已连接 · 留存 ${audio.length} 段录音 · ${mapSent?'地图已装入':'地图待装入'}`}<button className="text-button" onClick={()=>{setDevice(null);setData(null);}}><RotateCcw size={13}/>换一块板子</button></div>
 </section>;
}
