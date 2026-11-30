import {useEffect,useRef,useState} from 'react';
import {pairedDevice,usableMotion} from './deviceClient.js';
import {applyStateJourneyEvent} from './journey/state.js';
import {missingJourneyEvents,postJourneyEvent} from './journey/deviceJourneySync.js';
export default function useDeviceSync(setState,state){
 const [device,setDevice]=useState(pairedDevice);const [data,setData]=useState(null);const [lastError,setLastError]=useState('');
 const latest=useRef(state);latest.current=state;
 useEffect(()=>{const f=()=>setDevice(pairedDevice());window.addEventListener('nature-device',f);return()=>window.removeEventListener('nature-device',f);},[]);
 useEffect(()=>{if(!device){setData(null);return;}let alive=true,busy=false;
  async function sync(){if(busy)return;busy=true;
   try{
    const r=await fetch(`/api/device/${device.code}/status`,{signal:AbortSignal.timeout(2500)});if(!r.ok)throw Error('设备队列已过期');
    const d=await r.json();if(!alive)return;
    setData({...d,clientReceivedAt:Date.now()});setLastError('');
    setState(s=>{
     let next=s;
     for(const event of d.journey?.events||[]){const result=applyStateJourneyEvent(next,event);if(result.accepted)next=result.state;}
     if(d.records?.length){const ids=new Set(next.outdoor.map(x=>x.id));const fresh=d.records.filter(x=>x.confirmed&&!ids.has(x.id));if(fresh.length)next={...next,outdoor:[...next.outdoor,...fresh]};}
     return next;
    });
    const missing=d.journeyError?[]:missingJourneyEvents(latest.current.journey?.events,d.journey);
    for(const event of missing){if(!alive)return;await postJourneyEvent(device.code,event);}
   }catch(e){if(alive){setData(null);setLastError(e.message||'设备离线');}}finally{busy=false;}
  }
  sync();const timer=setInterval(sync,1000);return()=>{alive=false;clearInterval(timer);};
 },[device?.code,setState]);
 return {device,data,liveMotion:usableMotion(data),lastError};
}
