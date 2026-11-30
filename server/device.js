import {Router} from 'express';
import {liveRoutes} from './device-live.js';
import {inferClue,nextFieldTask} from '../src/outdoor.js';
import {randomBytes,randomUUID} from 'node:crypto';
import {queues,saveQueues} from './queueStore.js';
import {queueJourney,acceptQueueJourneyEvent} from './deviceJourney.js';
import {currentJourneyCard} from '../src/journey/engine.js';
export const deviceRouter=Router();
function validPack(p){return p?.schema==='nature-atom.task.v1'&&typeof p.id==='string'&&Array.isArray(p.pages)&&p.pages.length===3&&p.pages.every(x=>typeof x.title==='string'&&x.title.length<=80&&typeof x.body==='string'&&x.body.length<=500)&&typeof p.region?.city==='string';}
function cleanup(){let changed=false;for(const [key,q] of queues)if(q.expiresAt<Date.now()){queues.delete(key);changed=true;}if(changed)saveQueues();}
deviceRouter.post('/queue',(req,res)=>{
 cleanup();const p=req.body?.pack;
 if(queues.size>=100)return res.status(429).json({error:'队列繁忙'});
 if(!validPack(p))return res.status(400).json({error:'无效任务包'});
 const code=randomBytes(16).toString('hex');const expiresAt=Date.now()+6*3600000;
 queues.set(code,{pack:p,expiresAt,acknowledged:false,records:[],commandSeq:0,commands:[]});saveQueues();res.json({code,expiresAt,acknowledged:false});
});
deviceRouter.post('/:code/resume',(req,res)=>{
 cleanup();const code=req.params.code;if(!/^[a-f0-9]{32}$/.test(code))return res.status(400).json({error:'无效连接码'});
 if(queues.has(code))return res.status(409).json({error:'队列仍有效，无需恢复'});
 const p=req.body?.pack;if(!validPack(p))return res.status(400).json({error:'无效任务包'});
 const expiresAt=Date.now()+6*3600000;queues.set(code,{pack:p,expiresAt,acknowledged:false,records:[],commandSeq:0,commands:[]});saveQueues();
 res.json({ok:true,code,taskId:p.id,expiresAt});
});
deviceRouter.use('/:code',(req,res,next)=>{cleanup();const q=queues.get(req.params.code);if(!q)return res.status(404).json({error:'领取凭证不存在或已过期'});req.queue=q;next();});
deviceRouter.get('/:code/task',(req,res)=>res.json(req.queue.pack));
deviceRouter.post('/:code/repack',(req,res)=>{
 const p=req.body?.pack;if(!validPack(p))return res.status(400).json({error:'无效任务包'});
 const q=req.queue;q.pack=p;q.acknowledged=false;q.expiresAt=Date.now()+6*3600000;saveQueues();
 res.json({ok:true,code:req.params.code,taskId:p.id,expiresAt:q.expiresAt});
});
deviceRouter.post('/:code/ack',(req,res)=>{
 if(req.body?.taskId!==req.queue.pack.id||req.body?.stored!==true)return res.status(400).json({error:'必须确认对应任务已本地存储'});
 const previous=req.queue.acknowledged;req.queue.acknowledged=true;
 if(!saveQueues()){req.queue.acknowledged=previous;return res.status(500).json({error:'确认尚未持久化，请重试'});}
 res.json({ok:true,persisted:true});
});
deviceRouter.get('/:code/journey',(req,res)=>{const journey=queueJourney(req.queue);if(!journey)return res.status(409).json({error:'设备旅程快照损坏，已保留现场',journey:null,card:null});res.json({journey,card:currentJourneyCard(journey)});});
deviceRouter.post('/:code/journey/events',(req,res)=>{
 const result=acceptQueueJourneyEvent(req.queue,req.body);
 const status=result.error==='invalid_journey'?409:result.error==='persistence_failed'?500:result.accepted||result.duplicate?200:400;
 res.status(status).json({...result,eventId:req.body?.eventId});
});
deviceRouter.post('/:code/observations',(req,res)=>{
 const q=req.queue;const {taskId,quote,eventId}=req.body;
 // 先装地图、后确认录音（用户授权顺序）：repack 换 pack.id 后板子回写仍带录音时的旧 taskId。
 // 认「本队列自己的录音」即可，外来 eventId 仍拒——保护录音不丢，也不收别人的记录。
 const ownAudio=q.audio?.has(eventId);
 if((taskId!==q.pack.id&&!ownAudio)||typeof eventId!=='string'||eventId.length>100||!eventId||typeof quote!=='string'||!quote.trim()||quote.length>300||req.body.confirmed!==true)return res.status(400).json({error:'需提供任务ID、唯一事件ID、已确认文字，最多300字'});
 const old=q.records.find(r=>r.eventId===eventId);if(old)return res.json({ok:true,id:old.id,duplicate:true});
 if(q.records.length>=100)return res.status(429).json({error:'本次记录已满'});
 const clue=['sound','flight','landing','food','none','change'].includes(req.body.clue)?req.body.clue:inferClue(quote);
 const next=nextFieldTask(quote,clue);
 const record={clue,echo:next.echo,nextQuestion:next.question,speaker:'我',id:randomUUID(),eventId,taskId,quote:quote.trim(),confirmed:true,kind:'outdoor_self_report',region:q.pack.region,at:new Date().toISOString()};q.records.push(record);const audio=q.audio?.get(eventId);if(audio){audio.status='confirmed';audio.wav=null;}saveQueues();res.json({ok:true,id:record.id});
});
liveRoutes(deviceRouter);
deviceRouter.get('/:code/status',(req,res)=>{const {acknowledged,records,expiresAt,motion,audio,pack}=req.queue;const journey=queueJourney(req.queue);res.json({acknowledged,records,expiresAt,taskId:pack.id,motion:motion||null,serverNow:Date.now(),audio:audio?[...audio.values()].map(({wav,...a})=>a):[],journey,card:currentJourneyCard(journey),journeyError:journey?null:'invalid_journey'});});