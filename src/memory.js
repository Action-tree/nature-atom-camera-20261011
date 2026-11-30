import {journalBadge} from './storyEngine.js';
import {journeyMemoryRecords} from './journey/journeyMemory.js';
export const MEMORY_TYPES=[['journey','迁徙手记'],['zi','字卡·版图'],['coread','共读手记'],['outdoor','户外相遇'],['challenge','万物运动会'],['listening','声音显影']];
export function memoryRecords(state,type){
 if(type==='journey')return [...(state.journal||[]).map(e=>({...e,id:'story:'+e.nodeId,speaker:'我',label:'迁徙手记',kind:'story',echo:e.story,nextQuestion:e.followup})),...journeyMemoryRecords(state.journey)].sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));
 if(type==='outdoor')return state.outdoor.map(r=>({...r,label:r.region?.city||'户外相遇',speaker:r.speaker||'我'}));
 if(type==='zi')return (state.activities||[]).filter(r=>r.category==='zi'||r.category==='wind');
 return (state.activities||[]).filter(r=>r.category===type);
}
export function memoryBadge(state,type){
 if(type==='journey'){
  const base=journalBadge(state),records=memoryRecords(state,type),chosen=records.find(r=>r.id===state.golden?.journey)||records.at(-1);
  return {...base,records,complete:records.length>0,quote:chosen?.quote||base.quote,goldenId:chosen?.id||null,motifReason:chosen?.echo||base.motifReason,date:(typeof chosen?.at==='string'?chosen.at:base.date).slice(0,10)};
 }
 const records=memoryRecords(state,type);const text=records.map(r=>r.quote).join(' ');
 let motif=type==='listening'?'sound':/蚂蚁|搬运|体重/.test(text)?'ant':/蚯蚓|土/.test(text)?'earth':/滑[行翔]|降落|落[脚地]|电线/.test(text)?'landing':/吃|食|啄/.test(text)?'fish':/风/.test(text)?'wind':type==='challenge'?'trail':'leaf';
 if(type==='outdoor'&&records.at(-1)?.clue){const c=records.at(-1).clue;motif=({landing:'landing',flight:'wind',sound:'sound',food:'forage',none:'leaf',change:'leaf'})[c]||motif;}
 const goldenId=state.golden?.[type];const chosen=records.find(r=>r.id===goldenId)||records.find(r=>r.dimension==='feeling')||records.at(-1);
 const defaultNames={forage:'食物旁的小小联系',landing:/一秒|1\s*秒/.test(text)?'一秒钟的落脚处':'飞行停下的地方',sound:'听见的小小世界',ant:'小身体的大本领',earth:'脚下的另一条路',trail:'万物各有一程',leaf:'今天的自然回音',wind:'风经过的地方',fish:'与食物相遇'};
 return {type,motif,records,wire:/电线|高压线|电杆/.test(text),birdCount:/两只|2\s*只/.test(text)?2:1,quote:chosen?.quote||'下一句回音，等你来写。',name:state.badgeNames?.[type]||defaultNames[motif]||'我的自然回音',next:records.at(-1)?.nextQuestion||'再回来看看，有什么不同。',complete:records.length>0,sourceLabel:MEMORY_TYPES.find(t=>t[0]===type)?.[1]||'自然手记',date:(records.at(-1)?.at||state.createdAt||new Date().toISOString()).slice(0,10),goldenId:chosen?.id,motifReason:text.slice(0,80)};
}
export function addActivity(state,activity){return {...state,activities:[...(state.activities||[]),{id:crypto.randomUUID(),at:new Date().toISOString(),confirmed:true,speaker:'我',...activity}]};}
export function groupLiveEntries(entries=[]){
 const groups=[];
 for(const e of entries){
  if(e.role==='child'&&e.text)groups.push({id:String(e.ts||groups.length),child:e.text,reply:'',action:null,next:''});
  else if(e.role==='moss'&&e.text&&groups.length)groups.at(-1).reply=e.text;
  else if(e.role==='explore.action'&&groups.length){groups.at(-1).action=e;groups.at(-1).next=e.reason||'';}
 }
 return groups;
}
export function memoryMarkdown(state,liveEntries=[]){return '# 自然原子 · 我的回音手记\n\n'+MEMORY_TYPES.map(([type,label])=>{const records=memoryRecords(state,type);return `## ${label}\n\n`+(records.length?records.map(r=>`### ${r.speaker||'我'} · ${r.at?.slice(0,10)||''}\n\n${r.quote}\n\n${r.echo?'回音：'+r.echo+'\n\n':''}${r.journalLine?'手账：'+r.journalLine+'\n\n':''}${r.nextQuestion?'下一问：'+r.nextQuestion+'\n\n':''}`).join(''):'还没有记录。\n\n');}).join('')+(groupLiveEntries(liveEntries).length?'\n## 回音石 · 探索闭环\n\n'+groupLiveEntries(liveEntries).map(g=>`### 孩子：${g.child}\n\n${g.reply?'回音石：'+g.reply+'\n\n':''}${g.action?`页面动作：${g.action.mode==='go'?'前往':'建议'} ${g.action.pageId}\n\n`:''}${g.next?'下一步：'+g.next+'\n\n':''}`).join(''):'');}