import {interestRank,nodeById,storyPack,THEME} from '../storyEngine.js';
import {charById,readStack} from '../chars.js';

export const DESTINATION_LABELS={
 journey:'每日观鸟 · 当前相遇',stack:'字堆 · 选一个字',atlas:'燕鸥的2个夏天 · 封面',
 'island-wind':'风岛 · 每日观鸟','island-fire':'火岛 · 火的想象','island-cloud':'云岛 · 每日一山',
 coread:'自然观察',play:'集体玩耍',race:'集体玩耍 · 一起跑一场',listen:'集体玩耍 · 声音猜想',badge:'户外手账',gallery:'自然图鉴',
};
export function destinationLabel(pageId){
 if(DESTINATION_LABELS[pageId])return DESTINATION_LABELS[pageId];
 if(pageId?.startsWith('stop-')){const node=nodeById(pageId.slice(5));if(node)return node.title;}
 return null;
}
const CHAR_DESTINATION={风:'island-wind',火:'island-fire',云:'island-cloud'};
const CHAR_SUBJECT={风:'wind',火:'fire',云:'cloud'};
export function subjectForPage(pageId,charId){
 if(charId&&CHAR_SUBJECT[charId])return CHAR_SUBJECT[charId];
 if(pageId==='island-fire')return 'fire';
 if(pageId==='island-cloud')return 'cloud';
 if(pageId==='island-wind'||pageId==='play'||pageId==='race'||pageId==='listen')return 'wind';
 return null;
}
const action=(pageId,reason)=>({pageId,label:destinationLabel(pageId)||pageId,reason});
function unique(primary,secondary){
 const seen=new Set(primary?[primary.pageId]:[]);
 return {primary,secondary:secondary.filter(x=>x&&x.label&&!seen.has(x.pageId)&&seen.add(x.pageId)).slice(0,2)};
}
export function contextPath({page,explore={},state={},deviceLive={}}){
 const motion=deviceLive?.liveMotion;
 if(motion&&['running','calibrating'].includes(motion.phase))return unique(action('race',`板子正在记录 ${motion.strokes||0} 次摆臂，回来看看这一程。`),[action('badge','完成后把身体感受收进手账。')]);
 if(motion?.phase==='finished')return unique(action('race','这一程已经完成，回来看看并收下感受。'),[action('badge','手账会保留这次身体实验。')]);
 if(page.id==='journey')return unique(action('badge','看看同一局游戏留下的旅程记录。'),[action('atlas','回到地图看故事位置，不把它当实时轨迹。'),action('stack','也可以回字堆，换一种想象。')]);
 const char=page.id==='stack'?charById(readStack(state).sel)?.char:explore.charId||charById(readStack(state).sel)?.char;
 if(page.id==='stack'){
  const target=CHAR_DESTINATION[char]||'island-wind';
  return unique(action(target,char?`你选了「${char}」，沿着这个字的想象继续。`:'先从风岛开始一次自然观察。'),[action('atlas','也可以回到燕鸥迁徙地图。'),action('badge','看看已经留下的自然回音。')]);
 }
 if(page.id?.startsWith('stop-')&&page.node){
  const ranked=interestRank(page.node,{opened:state.chain?.opened||[],quote:explore.reason||''});
  const next=ranked.find(x=>'stop-'+x.to!==page.id);
  const art=page.node.art;
  const bodyPage=['wing-tail','flock-vs-v','s-route','trade-wind-sail'].includes(art)?'race':['plunge-dive','krill-web','upwelling'].includes(art)?'coread':'listen';
  const primary=next?action('stop-'+next.to,`${explore.reason||'沿着当前问题'}，下一站：${next.label}。`):action('badge','这一段走完了，把发现收进手账。');
  return unique(primary,[action(bodyPage,bodyPage==='race'?'把故事里的飞行动作变成身体实验。':bodyPage==='coread'?'用一张共读卡继续理解这个发现。':'换一个感官，用声音继续观察。'),action('atlas','回到完整地图，看看已经走过的路。')]);
 }
 if(page.id?.startsWith('island-')){
  if(page.id==='island-wind')return unique(action('race','把风的节奏变成一次轻轻摆臂。'),[action('listen','不急着跑，先听听身边的声音。'),action('atlas','跟着候鸟看看风怎样影响远方。')]);
  if(page.id==='island-fire')return unique(action('coread','把火的想象带到一个具体的自然发现里。'),[action('badge','给这次想象起一个名字。'),action('stack','回字堆换一个字。')]);
  return unique(action('atlas','从云山出发，看看候鸟怎样读季节。'),[action('badge','把今天的问题留下来。'),action('stack','回字堆换一个字。')]);
 }
 if(page.id==='race')return unique(action('badge','把这一程的身体感受收进手账。'),[action('island-wind','回到风岛，比较鸟和身体的节奏。'),action('listen','安静一下，听听运动后的环境。')]);
 if(page.id==='listen')return unique(action('island-wind','带着刚听到的线索回风岛。'),[action('badge','把声音发现收进手账。'),action('atlas','去地图看看声音和迁徙的联系。')]);
 if(page.id==='coread')return unique(action('badge','把共读里的新理解收进手账。'),[action('atlas','回地图继续这条故事链。'),action('stack','回字堆重新选一个字。')]);
 if(page.id==='badge')return unique(action('stack','带着手账里的问题，重新选一个字。'),[action('atlas','回到燕鸥的完整旅程。')]);
 if(page.id==='gallery')return unique(action('atlas','从图鉴回到迁徙地图。'),[action('badge','看看自己的观察手账。')]);
 return unique(action('stack','选一个字，开始下一次探索。'),[action('atlas','打开燕鸥迁徙地图。'),action('badge','看看已经留下的发现。')]);
}
export function acceptExploreAction(cursor={revision:0,lastSeq:0},action,destinations=[]){
 const allowed=Array.isArray(destinations)?destinations:[];
 const valid=Number.isInteger(action?.seq)&&action.seq>(cursor.lastSeq||0)&&action.revision===cursor.revision&&allowed.includes(action.pageId)&&['highlight','go'].includes(action.mode);
 if(!valid)return {accepted:false,navigate:false,cursor};
 return {accepted:true,navigate:action.mode==='go',cursor:{...cursor,lastSeq:action.seq}};
}
export function explorationPack(explore={},state={}){
 const base=storyPack(nodeById(THEME.entry),{city:'当前探索'},state.chain?.opened||[]);
 const subject=explore.subject||subjectForPage(explore.pageId,explore.charId)||'wind';
 const subjectName={wind:'风与飞行',fire:'火的想象',cloud:'云与远山'}[subject]||'自然发现';
 const reason=String(explore.reason||'从今天的一个自然问题出发。').slice(0,180);
 const bodyTask=explore.pageId==='listen'
  ?'和大人站在安全的位置，安静听 20 秒。说出一种声音的方向，不播放鸟叫引鸟。'
  :'握稳板子，和大人一起轻轻摆臂 20 秒。感受快与慢，不用力摇晃；这只是身体节奏实验。';
 return {...base,
  region:{...base.region,city:'当前探索',method:'shared_exploration'},
  pages:[
   {id:'discovery',title:`当前发现 · ${subjectName}`.slice(0,80),body:reason},
   {id:'body',title:'身体任务 · 用动作回应'.slice(0,80),body:bodyTask},
   {id:'return',title:'回来留下 · 我的原话'.slice(0,80),body:'按 BOOT 录下一句：我发现……我还想知道……录音会自动回到家庭手账。'},
  ]};
}
