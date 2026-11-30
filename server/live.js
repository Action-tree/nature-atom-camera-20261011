// M19 实时桥：浏览器 ⇄ /live ⇄ 上游实时语音。Key 只在 server 握手 header，绝不进前端。
// 上游二选一（LIVE_PROVIDER 显式指定；否则按已配 Key 自动选择，DashScope 优先）：
//  dashscope — 阿里云百炼 Qwen-Omni-Realtime WebSocket（与 ASR 同一把 DASHSCOPE_API_KEY）：[redacted: configure in server/.env]
//              help.aliyun.com/zh/model-studio/omni-realtime-websocket-access + client-events + server-events（2026-11-18 核读）
//  moss      — MOSS-Live：platform.moss.cn/en/docs/reference/moss-live（2026-11-18 核读）
// 浏览器契约两种上游完全一致：live.ready / input.transcript.* / output.transcript.done / screen.show /
// response.audio.stop / live.closed / error ＋ 二进制 PCM16 24k 音频下行。
import {WebSocketServer,WebSocket} from 'ws';
import {Router} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createState,tallyText,buildInstructions,toolDefs,runTool,stateLine,setContext,fallbackExploration} from './liveState.js';
const dataDir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'data');
const MOSS_UPSTREAM='wss://api.mosi.cn/v1/realtime?model=moss-live-1.0';
const DASHSCOPE_MODEL='qwen3.5-omni-flash-realtime';
const dashscopeUrl=env=>env.DASHSCOPE_WS_URL||`wss://dashscope.aliyuncs.com/api-ws/v1/realtime?model=${encodeURIComponent(env.DASHSCOPE_REALTIME_MODEL||DASHSCOPE_MODEL)}`;
// DashScope 工具定义是 OpenAI 嵌套式 {type:'function',function:{…}}；liveState 的扁平版供 MOSS。
const dashscopeTools=()=>toolDefs().map(t=>({type:'function',function:{name:t.name,description:t.description,parameters:t.parameters}}));
export function attachLive(server,{env=process.env,upstreamUrl=MOSS_UPSTREAM,dashscopeUpstreamUrl,journalPath}={}){
 const journal=journalPath||path.join(dataDir,'live-journal.jsonl');
 const wss=new WebSocketServer({server,path:'/live'});
 wss.on('connection',client=>{
  const provider=env.LIVE_PROVIDER==='dashscope'||env.LIVE_PROVIDER==='moss'?env.LIVE_PROVIDER:(env.DASHSCOPE_API_KEY?'dashscope':env.MOSS_API_KEY?'moss':'none');
  const key=provider==='dashscope'?env.DASHSCOPE_API_KEY:env.MOSS_API_KEY;
  const keyName=provider==='dashscope'?'DASHSCOPE_API_KEY':'MOSS_API_KEY';
  const sendDown=o=>{if(client.readyState===WebSocket.OPEN)client.send(JSON.stringify(o));};
  if(!key){sendDown({action:'error',data:{error:{code:'no_key',message:`server/.env 未配置 ${keyName}`}}});client.close();return;}
  const state=createState();
  const startedAt=Date.now();
  const maxMinutes=Math.max(1,Number(env.LIVE_MAX_MINUTES)||10);
  const seenCalls=new Set();
  let ready=false,ended=false,audioBytes=0,lastAudioReceipt=0;
  const upstream=new WebSocket(provider==='dashscope'?(dashscopeUpstreamUrl||dashscopeUrl(env)):upstreamUrl,{headers:{Authorization:`Bearer ${key}`}});
  const sendUp=o=>{if(upstream.readyState===WebSocket.OPEN)upstream.send(JSON.stringify(o));};
  const note=o=>{try{fs.mkdirSync(path.dirname(journal),{recursive:true});fs.appendFileSync(journal,JSON.stringify({ts:Date.now(),...o})+'\n');}catch{}};
  const emitAction=action=>{if(!action)return;sendDown({action:'explore.action',data:action});note({role:'explore.action',...action});};
  const finishFallback=()=>{if(!state.turnHadGuide)emitAction(fallbackExploration(state));};
  function shutdown(reason){
   if(ended)return;ended=true;clearTimeout(timer);
   const minutes=Math.round((Date.now()-startedAt)/6000)/10;
   note({role:'session',reason,minutes,turns:state.turns,interests:state.interests});
   console.log(`[live] session end provider=${provider} reason=${reason} minutes=${minutes} turns=${state.turns}`);
   sendDown({action:'live.closed',data:{reason,minutes}});
   try{client.close();}catch{}
   try{upstream.close();}catch{}
  }
  const timer=setTimeout(()=>shutdown('max_minutes'),maxMinutes*60000);
  if(provider==='moss'){
   upstream.on('open',()=>sendUp({action:'attach_session'}));
   upstream.on('message',(buf,isBinary)=>{
    if(isBinary){if(client.readyState===WebSocket.OPEN)client.send(buf);return;}
    let ev;try{ev=JSON.parse(buf.toString());}catch{return;}
    switch(ev.action){
     case 'session_attached':
      sendUp({action:'session.update',session:{persona:{name:'阿风',prompt:'户外伙伴阿风，陪孩子聊自然，启发想象，不考试。'},instructions:buildInstructions(state),tools:toolDefs()}});
      break;
     case 'session.updated':
      if(ev.data?.error){sendDown(ev);shutdown('config_error');break;}
      sendUp({action:'media.configure',output_audio:{format:'pcm16',sample_rate:24000},playback:'server'});
      break;
     case 'media.configured':
      if(ev.data?.error){sendDown(ev);shutdown('config_error');break;}
      sendUp({action:'mic_state',enabled:true});
      ready=true;sendDown({action:'live.ready',data:{maxMinutes}});
      break;
     case 'input.transcript.done':{
      const text=ev.data?.text||'';
      tallyText(state,text);note({role:'child',text});
      sendDown(ev);
      sendUp({action:'session.instructions.append',content:stateLine(state)});
      break;}
     case 'output.transcript.done':
      note({role:'moss',text:ev.data?.text||''});sendDown(ev);break;
     case 'response.done':
      finishFallback();break;
     case 'response.function_call_arguments.done':{
      const d=ev.data||{},callId=d.call_id;
      if(!callId||seenCalls.has(callId))break;
      seenCalls.add(callId);
      let args={};try{args=JSON.parse(d.arguments||'{}');}catch{}
      const r=runTool(state,d.name,args);
      note({role:'tool',name:d.name,args,ok:r.ok});
      if(r.screen)sendDown({action:'screen.show',data:r.screen});
      if(r.action)emitAction(r.action);
      sendUp({action:'conversation.item.create',item:{type:'function_call_output',call_id:callId,output:JSON.stringify(r.output)}});
      break;}
     case 'conversation.item.created':{
      const callId=ev.data?.item?.call_id;
      if(callId&&seenCalls.has(callId))sendUp({action:'response.create',response:{call_ids:[callId]}});
      break;}
     case 'session.closing':
      sendDown(ev);shutdown('server_closing');break;
     case 'error':
      console.log('[live] upstream error',JSON.stringify(ev.data?.error||{}));sendDown(ev);break;
     default:
      sendDown(ev);
    }
   });
  }else{
   upstream.on('message',(buf,isBinary)=>{
    if(isBinary){if(client.readyState===WebSocket.OPEN)client.send(buf);return;}
    let ev;try{ev=JSON.parse(buf.toString());}catch{return;}
    switch(ev.type){
     case 'session.created':
      sendUp({type:'session.update',session:{
       modalities:['text','audio'],
       voice:env.DASHSCOPE_VOICE||'Tina',
       instructions:buildInstructions(state),
       audio:{input:{format:{type:'pcm',sample_rate:16000}},output:{format:{type:'pcm',sample_rate:24000}}},
       input_audio_transcription:{model:'qwen3-asr-flash-realtime'},
       turn_detection:{type:'server_vad'},
       tools:dashscopeTools(),
      }});
      break;
     case 'session.updated':
      ready=true;sendDown({action:'live.ready',data:{maxMinutes}});break;
     case 'conversation.item.input_audio_transcription.delta':
      sendDown({action:'input.transcript.updated',data:{text:(ev.text||'')+(ev.stash||'')}});break;
     case 'conversation.item.input_audio_transcription.completed':{
      const text=ev.transcript||'';
      tallyText(state,text);note({role:'child',text});
      sendDown({action:'input.transcript.done',data:{text}});
      // DashScope instructions 是整体替换：每轮重发完整人设＋最新状态。
      sendUp({type:'session.update',session:{instructions:buildInstructions(state)}});
      break;}
     case 'response.audio.delta':{
      const pcm=Buffer.from(ev.delta||'','base64');
      if(pcm.length&&client.readyState===WebSocket.OPEN)client.send(pcm);
      break;}
     case 'response.audio_transcript.done':
      note({role:'moss',text:ev.text||''});sendDown({action:'output.transcript.done',data:{text:ev.text||''}});break;
     case 'response.function_call_arguments.done':{
      const callId=ev.call_id;
      if(!callId||seenCalls.has(callId))break;
      seenCalls.add(callId);
      let args={};try{args=JSON.parse(ev.arguments||'{}');}catch{}
      const r=runTool(state,ev.name,args);
      note({role:'tool',name:ev.name,args,ok:r.ok});
      if(r.screen)sendDown({action:'screen.show',data:r.screen});
      if(r.action)emitAction(r.action);
      sendUp({type:'conversation.item.create',item:{type:'function_call_output',call_id:callId,output:JSON.stringify(r.output)}});
      sendUp({type:'response.create'});
      break;}
     case 'response.done':
      finishFallback();break;
     case 'input_audio_buffer.speech_started':
      sendDown({action:'response.audio.stop'});break;
     case 'error':
      console.log('[live] upstream error',JSON.stringify(ev.error||{}));
      sendDown({action:'error',data:{error:{code:ev.error?.code||ev.error?.type||'unknown',message:ev.error?.message||'上游错误'}}});break;
     default:break;// 其余上游进度事件（response.* 等）浏览器不需要，不透传。
    }
   });
  }
  upstream.on('close',()=>shutdown('upstream_closed'));
  upstream.on('error',e=>{console.log('[live] upstream socket error',e.message);shutdown('upstream_error');});
  client.on('message',(buf,isBinary)=>{
   if(isBinary){
    audioBytes+=buf.length;
    if(!lastAudioReceipt||Date.now()-lastAudioReceipt>=250){lastAudioReceipt=Date.now();sendDown({action:'audio.received',data:{bytes:audioBytes}});}
    if(ready&&upstream.readyState===WebSocket.OPEN)upstream.send(provider==='dashscope'?JSON.stringify({type:'input_audio_buffer.append',audio:buf.toString('base64')}):buf);
    return;}
   try{const ev=JSON.parse(buf.toString());
    if(ev.action==='context')setContext(state,ev.context);
    else if(ev.action==='bye')shutdown('client_bye');
   }catch{}
  });
  client.on('close',()=>shutdown('client_closed'));
 });
 return wss;
}

// M20：只读 live 手账端点——末 50 行 JSONL，儿童话语只落本机，不发布。
export function liveJournalRouter(journalFile){
 const file=journalFile||path.join(dataDir,'live-journal.jsonl');
 const router=Router();
 router.get('/journal',(_,res)=>{
  let entries=[];
  try{entries=fs.readFileSync(file,'utf8').split('\n').map(l=>l.trim()).filter(Boolean).slice(-50).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);}catch{}
  res.json({entries});
 });
 return router;
}
