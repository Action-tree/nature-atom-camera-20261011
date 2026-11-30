import {ARCTIC_TERN} from './themes/arctic-tern.js';
import {CLUES,nextFieldTask} from './outdoor.js';
import {BOARD_FLAG_IDS} from './boardMap.js';
import {initialJourney,validJourney} from './journey/engine.js';
export const THEME=ARCTIC_TERN;
export const STORAGE_KEY='nature-atom-tern-v2';
export const LEGACY_KEY='nature-atom-tern-v1';
const LEGACY_MAP={north:'n2',atlantic:'n3',benguela:'n4',south:'n17',return:'n9'};
const ART_MOTIF={'year-ruler':'trail','record-bars':'trail','two-summers':'sun','stopover-clock':'island','upwelling':'wind','plunge-dive':'fish','plumage-cap':'leaf','flock-vs-v':'wind','wing-tail':'wind','s-route':'trail','kujataa':'island','lighthouse-fog':'island','field-note':'leaf','sargasso-mat':'leaf','cape-verde-split':'trail','st-helena':'island','ascension-turtle':'island','krill-web':'fish','crusoe-island':'island','trade-wind-sail':'wind','ballast-ship':'fish'};
export const nodeById=id=>THEME.nodes.find(n=>n.id===id);
export const initialState=()=>({version:2,journal:[],chain:{current:THEME.entry,opened:[],path:[]},outdoor:[],activities:[],journey:initialJourney(),wind:{seen:[],bag:[],last:null},stack:{last:null,bag:[]},islands:{},explore:{pageId:'stack',charId:null,subject:null,reason:'',source:'user',updatedAt:''},golden:{},badgeNames:{},activeBadge:'journey',nextQuestion:'',name:'',createdAt:new Date().toISOString()});
export function validState(s){
 if(s?.version!==2||!Array.isArray(s.journal)||!Array.isArray(s.outdoor))return false;
 if(s.journey!=null&&!validJourney(s.journey))return false;
 if(!s.chain||!nodeById(s.chain.current)||!Array.isArray(s.chain.opened)||!Array.isArray(s.chain.path))return false;
 if(!s.chain.opened.every(id=>nodeById(id))||!s.chain.path.every(id=>nodeById(id)))return false;
 return s.journal.every(e=>e&&nodeById(e.nodeId)&&typeof e.quote==='string'&&e.quote.length>0&&e.quote.length<=300&&e.confirmed===true&&typeof e.story==='string');
}
export function migrateLegacy(old){
 if(old?.version!==1||!Array.isArray(old.records))return null;
 const seen=new Set();
 const journal=old.records.filter(r=>LEGACY_MAP[r.stopId]&&typeof r.quote==='string'&&r.quote.trim()&&!seen.has(LEGACY_MAP[r.stopId])&&(seen.add(LEGACY_MAP[r.stopId]),true)).map(r=>({nodeId:LEGACY_MAP[r.stopId],guess:null,revealSeen:true,quote:r.quote.trim().slice(0,300),story:String(r.echo||'').slice(0,220),journalLine:'',followup:'',mode:r.mode==='ai'?'ai':'knowledge_card',legacy:true,confirmed:true,at:r.at||new Date().toISOString()}));
 if(!journal.length)return null;
 const ids=journal.map(e=>e.nodeId);
 return {...initialState(),journal,chain:{current:ids.at(-1),opened:[...new Set(ids)],path:ids},outdoor:Array.isArray(old.outdoor)?old.outdoor:[],activities:Array.isArray(old.activities)?old.activities:[],golden:old.golden||{},badgeNames:old.badgeNames||{},activeBadge:old.activeBadge||'journey',nextQuestion:old.nextQuestion||'',name:old.name||'',createdAt:old.createdAt||new Date().toISOString()};
}
export function loadState(){
 if(typeof localStorage==='undefined')return initialState();
 try{
  const raw=JSON.parse(localStorage.getItem(STORAGE_KEY));
  if(raw&&typeof raw==='object'){
   const s={...raw,journey:validJourney(raw.journey)?raw.journey:initialJourney()};
   if(validState(s))return {...initialState(),...s,journey:s.journey};
  }
 }catch{}
 try{const old=JSON.parse(localStorage.getItem(LEGACY_KEY));const m=migrateLegacy(old);if(m)return {...m,journey:initialJourney()};}catch{}
 return initialState();
}
export function pickVariant(node,quote){const q=String(quote||'');return (node.variants||[]).find(v=>(v.when.quoteIncludes&&q.includes(v.when.quoteIncludes))||(v.when.optionIncludes&&q.includes(v.when.optionIncludes)));}
export function nodeView(node,quote){const v=pickVariant(node,quote);return {...node,loop:v?.loop||node.loop,fact:v?.factExtra?node.fact+' '+v.factExtra:node.fact,variantApplied:!!v};}
// loop-2 确定性兴趣规则：只排序 node.links，绝不发明目标。clue→motif 亲和＋原话关键词与目标文本重叠＋opened 新颖。
const CLUE_MOTIF={sound:['flock-vs-v'],flight:['wing-tail','flock-vs-v','s-route'],landing:['stopover-clock'],food:['plunge-dive','krill-web','upwelling'],none:['field-note','sargasso-mat'],change:['plumage-cap','two-summers','cape-verde-split']};
const INTEREST_KEYWORDS=['风','鱼','吃','食物','歇','停','岛','翅膀','飞','声','叫','听','变','季节','磷虾','垃圾','休息','船','雾','冰'];
export function interestRank(node,{opened=[],clue='',quote=''}={}){
 const q=String(quote||'');const motifs=CLUE_MOTIF[clue]||[];const visited=new Set(opened);
 return node.links.map((l,i)=>{const t=nodeById(l.to);let s=0;
  if(t){if(motifs.includes(t.art))s+=3;const text=`${t.title}${t.guide}${t.fact}${t.loop||''}`;for(const kw of INTEREST_KEYWORDS)if(q.includes(kw)&&text.includes(kw))s+=2;if(visited.has(l.to))s-=1;}
  return {l,t,i,s};}).sort((a,b)=>b.s-a.s||a.i-b.i).map(({l,t})=>({to:l.to,label:t.title,why:l.why}));
}
export function feedbackSignals(records=[],eventId=''){const r=(records||[]).find(x=>x&&x.eventId===eventId);return {clue:r?.clue||'',quote:r?.quote||''};}
export function nodeStory(theme,node,guess,quote,signals={}){
 const reveal=node.guess?(node.guess.kind==='number'?`${node.guess.reveal.value} ${node.guess.unit}。${node.guess.reveal.note||''}`:node.guess.reveal):'';
 const story=(reveal?reveal+' ':'')+node.fact;
 return {mode:'knowledge_card',story:story.slice(0,220),journalLine:node.journal.prompt.slice(0,40),followup:nodeView(node,quote).loop.slice(0,100),nextOptions:interestRank(node,signals).slice(0,3),sourceIds:[...new Set([...node.sources,node.guess?.revealSource].filter(Boolean))]};
}
export function entryText(quote,guess){const t=(String(quote||'').trim()||String(guess??'')).slice(0,300);return t.length?t:null;}
export function confirmEntry(state,nodeId,guess,quote,reply){
 const clean=String(quote||'').trim().slice(0,300);const node=nodeById(nodeId);
 if(!node||!clean||state.journal.some(e=>e.nodeId===nodeId))return state;
 const entry={nodeId,guess:guess??null,revealSeen:true,quote:clean,story:String(reply?.story||'').slice(0,220),journalLine:String(reply?.journalLine||'').slice(0,40),followup:String(reply?.followup||'').slice(0,100),mode:reply?.mode==='ai'?'ai':'knowledge_card',confirmed:true,at:new Date().toISOString()};
 return {...state,journal:[...state.journal,entry],chain:{current:nodeId,opened:[...new Set([...state.chain.opened,nodeId])],path:[...state.chain.path,nodeId]},nextQuestion:nodeId==='n12'?clean:state.nextQuestion};
}
export function openNode(state,nodeId){if(!nodeById(nodeId))return state;return {...state,chain:{...state.chain,current:nodeId}};}
export function journalBadge(state){
 const records=(state.journal||[]).map(e=>({...e,id:'story:'+e.nodeId,speaker:'我',label:'迁徙手记',kind:'story',echo:e.story,nextQuestion:e.followup}));
 const last=records.at(-1);const node=last?nodeById(last.nodeId):nodeById(THEME.entry);
 const chosen=records.find(r=>r.id===state.golden?.journey)||last;
 const motif=ART_MOTIF[node?.art]||'leaf';
 return {type:'journey',motif,records,wire:false,birdCount:1,quote:chosen?.quote||'下一句回音，等你来写。',name:state.badgeNames?.journey||state.name||(node?.journal.stamp?node.journal.stamp+' · 远行手账':'我的自然回音'),next:state.nextQuestion||last?.nextQuestion||'再回来看看，有什么不同。',complete:records.length>0,sourceLabel:'迁徙手记',date:(last?.at||state.createdAt||new Date().toISOString()).slice(0,10),goldenId:chosen?.id,motifReason:last?.quote||'从第一个猜想开始，手账会慢慢长出来。'};
}
function guessBody(g){
 if(g.kind==='number')return `单位：${g.unit}。按中键，录下你猜的数字。`;
 if(g.kind==='choice')return g.options.map((o,i)=>`${i+1}. ${o}`).join('\n')+'\n按中键，录下你的选择。';
 return '在网页地图上选一条回家的路。板子上按中键，录下你的理由。';
}
export function storyPack(node,region={city:'尚未选择'},opened=[]){
 const view=nodeView(node,'');const next=node.links[0]?nodeById(node.links[0].to):null;
 const flags=BOARD_FLAG_IDS.map(id=>{const n=nodeById(id);const g=n.guess;return {id,title:n.title,kicker:n.kicker,coord:n.coord,art:n.art,motif:ART_MOTIF[n.art]||'leaf',guide:n.guide,fact:n.fact,opened:opened.includes(id),offRoute:!!n.flag?.offRoute,note:n.flag?.note||'',guess:g?{kind:g.kind,prompt:g.prompt,unit:g.unit||'',options:g.options||[],reveal:g.kind==='number'?`${g.reveal.value} ${g.unit}。${g.reveal.note||''}`:g.reveal}:null,journal:n.journal.prompt,stamp:n.journal.stamp,next:n.links[0]?nodeById(n.links[0].to).title:''};});
 return {schema:'nature-atom.task.v1',id:crypto.randomUUID(),createdAt:new Date().toISOString(),
  region:{city:String(region?.city||'').slice(0,30)||'尚未选择',habitat:'故事链',method:'family_selected'},
  flags,route:THEME.route.polyline,
  pages:[
   {id:'flag',title:`${view.kicker} · ${view.title}`.slice(0,80),body:`${view.guide}\n${view.fact}`.slice(0,500)},
   {id:'guess',title:(node.guess?.prompt||'这一站没有猜想，直接听故事').slice(0,80),body:(node.guess?guessBody(node.guess):'按中键，录下你想带出门的问题。').slice(0,500)},
   {id:'journal',title:node.journal.stamp.slice(0,80),body:`${node.journal.prompt}\n下一旗标：${next?next.title:'把问题带出门'}`.slice(0,500)}
  ],
  localLoop:CLUES.map(([id,label])=>({id,label,...nextFieldTask('',id)})),
  safety:node.safety,sourceIds:node.sources,hardwareStatus:'firmware-provided-awaiting-device-validation'};
}