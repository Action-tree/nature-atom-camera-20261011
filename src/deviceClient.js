const KEY='nature-atom-device-v1';
export function pairedDevice(){try{const d=JSON.parse(localStorage.getItem(KEY));return /^[a-f0-9]{32}$/.test(d?.code)?d:null;}catch{return null;}}
export function rememberDevice(d){try{localStorage.setItem(KEY,JSON.stringify(d));}catch{}window.dispatchEvent(new Event('nature-device'));return d;}
export async function pairDevice(pack){const r=await fetch('/api/device/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});if(!r.ok)throw Error('设备队列暂不可用');return rememberDevice(await r.json());}
export async function deviceCommand(code,action){const r=await fetch(`/api/device/${code}/command`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});if(!r.ok)throw Error('设备队列已过期，请重新连接');return r.json();}
export async function repackDevice(code,pack){const r=await fetch(`/api/device/${code}/repack`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});if(!r.ok)throw Error('同步失败，设备队列可能已过期');return r.json();}
export async function syncDevice(code,pack){
 const r=await fetch(`/api/device/${code}/repack`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});
 if(r.ok)return r.json();
 if(r.status!==404)throw Error('同步失败，请稍后重试');
 const resumed=await fetch(`/api/device/${code}/resume`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});
 if(!resumed.ok)throw Error('同步失败，设备队列可能刚恢复，请重试');
 return resumed.json();
}
export async function deviceStatus(code){const r=await fetch(`/api/device/${code}/status`,{signal:AbortSignal.timeout(2500)});if(!r.ok)throw Error('设备离线');return r.json();}
export function usableMotion(data,now=Date.now()){const m=data?.motion;return m&&data.serverNow-m.receivedAt<=1500&&now-(data.clientReceivedAt||0)<=1500?m:null;}
