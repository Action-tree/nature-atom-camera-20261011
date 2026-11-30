// 真实握手验证：连 /live → 等 MOSS live.ready（鉴权+会话+配置全过）→ 立即挂断。几秒级连接，透明计费。
import {WebSocket} from 'ws';
const ws=new WebSocket('ws://localhost:5173/live');
const t0=Date.now();
let done=false;
const finish=(label,extra='')=>{
 if(done)return;done=true;
 const secs=((Date.now()-t0)/1000).toFixed(1);
 console.log(`${label} · 连接 ${secs}s${extra?' · '+extra:''}`);
 try{ws.close();}catch{}
 setTimeout(()=>process.exit(0),300);
};
ws.on('open',()=>console.log('bridge connected'));
ws.on('message',d=>{
 let ev;try{ev=JSON.parse(d.toString());}catch{return;}
 if(ev.action==='live.ready'){finish('AUTH PASS: 上游接受了握手，链路就绪（DashScope/阿里云或 MOSS）','maxMinutes='+ev.data.maxMinutes);}
 else if(ev.action==='error')finish('AUTH FAIL: '+(ev.data?.error?.code||'')+' '+(ev.data?.error?.message||''));
});
ws.on('close',()=>finish('closed before ready'));
ws.on('error',e=>finish('bridge error',e.message));
setTimeout(()=>finish('timeout: 15s 内未收到 live.ready'),15000);