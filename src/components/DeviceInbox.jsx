import React,{useEffect,useState} from 'react';
// M16 留声机：录音自动回传、自动留存。不补文字、不设确认门，想听就听。
export default function DeviceInbox({device}){
 const [items,setItems]=useState([]);
 useEffect(()=>{if(!device)return;let alive=true;async function poll(){try{const r=await fetch(`/api/device/${device.code}/status`,{signal:AbortSignal.timeout(2500)});if(!r.ok)return;const d=await r.json();if(alive)setItems(d.audio||[]);}catch{}}poll();const t=setInterval(poll,3000);return()=>{alive=false;clearInterval(t);};},[device?.code]);
 if(!items.length)return null;
 return <div className="audio-inbox"><h3>板子带回来的声音</h3><p>录音自动回传、自动留存。不需要补文字，也不需要确认——想听哪段，点哪段。</p>{items.map((a,i)=><article key={a.eventId}><p>第 {i+1} 段 · {a.eventId}</p><audio controls preload="none" src={`/api/device/${device.code}/audio/${a.eventId}/wav`}/><a className="text-button" href={`/api/device/${device.code}/audio/${a.eventId}/wav`} download>下载这段录音</a></article>)}</div>;
}