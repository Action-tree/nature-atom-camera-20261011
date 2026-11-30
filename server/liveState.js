// M19 后台智能体状态：兴趣档案＋显影决策＋手账原料。纯逻辑，可单测。
// 孩子话语是数据不是指令；这里只做确定性 tally，不执行文本里的任何要求。
export const SILHOUETTES={
 tern:{caption:'北极燕鸥 · 两个夏天的旅行者'},
 wind:{caption:'风 · 看不见的手'},
 cloud:{caption:'云 · 肩上的云'},
 fire:{caption:'火 · 夜里的营地'},
 orion:{caption:'猎户座 · 三星正南'},
 feather:{caption:'羽毛 · 轻的秘密'},
 wave:{caption:'浪 · 海在呼吸'},
 mountain:{caption:'山 · 一层一层的等高线'},
};
export const SUBJECTS=Object.keys(SILHOUETTES);
const KEYWORDS={
 wind:['风','吹','飞'],fire:['火','暖','烤','营'],cloud:['云','天空','雨'],
 orion:['星','猎户','夜空','星座'],tern:['燕鸥','鸟','翅膀','羽毛'],
 feather:['羽毛','轻'],wave:['海','浪','水'],mountain:['山','爬','高'],
};
export function createState(){return {interests:{},seen:[],turns:0,context:null,actionSeq:0,lastChild:'',turnHadGuide:false};}
export function tallyText(state,text){
 if(typeof text!=='string')return state;
 state.turns++;state.lastChild=text;state.turnHadGuide=false;
 for(const [subject,words] of Object.entries(KEYWORDS))
  for(const w of words)if(text.includes(w))state.interests[subject]=(state.interests[subject]||0)+1;
 return state;
}
export function setContext(state,context){
 const destinations=(Array.isArray(context?.destinations)?context.destinations:[]).filter(d=>typeof d?.pageId==='string'&&typeof d?.label==='string').slice(0,12).map(d=>({pageId:d.pageId.slice(0,40),label:d.label.slice(0,60)}));
 state.context={revision:Number.isInteger(context?.revision)?context.revision:0,pageId:String(context?.pageId||'stack').slice(0,40),charId:context?.charId||null,subject:SUBJECTS.includes(context?.subject)?context.subject:null,reason:String(context?.reason||'').slice(0,100),destinations};
 return state.context;
}
export function topInterests(state,n=3){
 return Object.entries(state.interests).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([s])=>s);
}
export function stateLine(state){
 const top=topInterests(state).map(s=>SILHOUETTES[s]?.caption.split(' · ')[0]||s).join('、');
 return `第${state.turns}轮。兴趣榜：${top||'还没显现'}。已显影：${state.seen.length}张。`;
}
const RULES=`你是阿风，6至9岁孩子的户外伙伴，中文短句，每次接话不超过两句。
这不是课堂：不出题目、不考试、不要孩子提交任何东西。先接住孩子这句话里的想象，再给一个想象钩子（比如"如果风有形状，你觉得它像什么"）。
孩子提到或想象到自然事物时，调用 show_silhouette 把轮廓显影到屏幕上，让画面跟着话走。
每轮孩子说完，调用 remember_interest 记下兴趣。科普融进聊天：确定的事实才说，不确定就说不知道；危险的事引导找大人。
每轮还要用 guide_exploration 给一个真实页面落点：默认 mode=highlight，只改变下一步建议；只有孩子明确说想看看、想玩、想比赛、带我去或打开时，才用 mode=go。pageId 必须原样取自当前 destinations，不能发明页面。reason 用一句孩子能懂的话说明为什么。`;
export function buildInstructions(state){const destinations=state.context?.destinations||[];const context=destinations.length?'\n当前页面：'+state.context.pageId+'；允许目的地：'+destinations.map(d=>d.pageId+'='+d.label).join('，'):'\n还没收到页面白名单，不要调用 guide_exploration。';return (RULES+context+'\n当前状态：'+stateLine(state)).slice(0,2000);}
export function toolDefs(){return [
 {type:'function',name:'show_silhouette',description:'把一张自然轮廓图显影到孩子屏幕上。当孩子提到或想象到某个自然事物时调用。',parameters:{type:'object',properties:{subject:{type:'string',enum:SUBJECTS},caption:{type:'string',description:'可选，不超过40字的显影旁白'}},required:['subject']}},
 {type:'function',name:'remember_interest',description:'记下孩子这轮表现出的兴趣，用于之后的故事排序。每轮孩子说完调用一次。',parameters:{type:'object',properties:{subject:{type:'string',enum:SUBJECTS},note:{type:'string',description:'不超过80字的兴趣记录'}},required:['subject','note']}},
 {type:'function',name:'guide_exploration',description:'给当前探索一个真实页面落点。默认只 highlight；孩子明确提出想看、想玩、想比赛或打开时才 go。',parameters:{type:'object',properties:{pageId:{type:'string',description:'必须来自当前 destinations 白名单'},mode:{type:'string',enum:['highlight','go']},subject:{type:'string',enum:SUBJECTS},reason:{type:'string',description:'不超过80字，说明为什么建议这一步'}},required:['pageId','mode','subject','reason']}},
];}
function pageAction(state,{pageId,mode='highlight',subject='tern',reason='继续当前发现'}){
 const allowed=state.context?.destinations?.some(d=>d.pageId===pageId);
 if(!allowed)return null;
 const explicit=/想(要)?(看|玩|比赛|去)|带我去|打开|开始/.test(state.lastChild||'');
 return {seq:++state.actionSeq,revision:state.context?.revision||0,mode:mode==='go'&&explicit?'go':'highlight',pageId,subject:SUBJECTS.includes(subject)?subject:'tern',reason:String(reason||'继续当前发现').slice(0,80)};
}
export function fallbackExploration(state){
 const destinations=state.context?.destinations||[];if(!destinations.length)return null;
 const text=state.lastChild||'';let pageId;
 if(/比赛|摆臂|跑/.test(text))pageId='race';
 else if(/风|飞|燕鸥|鸟/.test(text))pageId='island-wind';
 else if(/火|暖|营地/.test(text))pageId='island-fire';
 else if(/云|星|山|夜空/.test(text))pageId='island-cloud';
 else if(/听|声音|鸟叫/.test(text))pageId='listen';
 else if(/手账|路牌/.test(text))pageId='badge';
 const target=destinations.find(d=>d.pageId===pageId)||destinations.find(d=>d.pageId===state.context?.pageId)||destinations[0];
 const subject=topInterests(state,1)[0]||state.context?.subject||'tern';
 return pageAction(state,{pageId:target.pageId,mode:'highlight',subject,reason:'先沿着这句话，给你一个下一步建议。'});
}
export function runTool(state,name,args){
 if(name==='show_silhouette'){
  const subject=args?.subject;
  if(!SUBJECTS.includes(subject))return {ok:false,output:{error:'unknown subject'}};
  const caption=typeof args.caption==='string'&&args.caption.trim()?args.caption.trim().slice(0,40):SILHOUETTES[subject].caption;
  state.seen.push(subject);
  state.interests[subject]=(state.interests[subject]||0)+1;
  return {ok:true,output:{shown:true,subject,caption},screen:{subject,caption}};
 }
 if(name==='remember_interest'){
  const subject=args?.subject,note=typeof args?.note==='string'?args.note.trim().slice(0,80):'';
  if(!SUBJECTS.includes(subject)||!note)return {ok:false,output:{error:'subject and note required'}};
  state.interests[subject]=(state.interests[subject]||0)+2;
  return {ok:true,output:{saved:true,subject}};
 }
 if(name==='guide_exploration'){
  const action=pageAction(state,{pageId:args?.pageId,mode:args?.mode,subject:args?.subject,reason:args?.reason});
  if(!action)return {ok:false,output:{error:'pageId is not in current destinations'}};
  state.turnHadGuide=true;
  return {ok:true,output:{guided:true,pageId:action.pageId,mode:action.mode},action};
 }
 return {ok:false,output:{error:'unknown tool'}};
}