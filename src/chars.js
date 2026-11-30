// 字堆入口（M16）：只上 风·火·云 三字，上下拨动主动选字，中键进去逛它的世界。
// 水·波·光 数据保留，待家庭测验后再上入口。风＝燕鸥那条看不见的路（进地图）；其余字＝发现卡岛。
// 火六卡改编自帕奇Go《火的想象·嘉北小镇六卡探索手册》：角色任务＋燃烧三条件＋「不点火，也能玩」。
// FIRE_CARDS/CLOUD_CARDS 数据段由 scripts/promote-stack-cards.mjs 重写（CARD-DATA 标记内），勿手改。
export const CHARS=[
 {id:'wind',char:'风',pinyin:'fēng',whisper:'看不见的手',stance:'燕鸥靠它飞完两个夏天',world:'atlas'},
 {id:'fire',char:'火',pinyin:'huǒ',whisper:'会跳舞的热',stance:'不点火，也能玩',world:'island'},
 {id:'cloud',char:'云',pinyin:'yún',whisper:'天上的行李',stance:'抬头就能看见',world:'island'},
 {id:'water',char:'水',pinyin:'shuǐ',whisper:'会走路的镜子',stance:'低头就能看见',world:'island'},
 {id:'wave',char:'波',pinyin:'bō',whisper:'水在传话',stance:'岸边的脚印',world:'island'},
 {id:'light',char:'光',pinyin:'guāng',whisper:'跑得最快的信',stance:'八分钟前的信',world:'island'}
];
export const charById=id=>CHARS.find(c=>c.id===id);
// M16 入口三字：顺序固定 风→火→云，上下拨动循环。
export const STACK_CHARS=CHARS.slice(0,3);

export const WIND_CARDS=[
 {id:'tailwind',name:'顺风',imagine:'风从背后推你一把，像有人轻轻托着你的书包。',fact:'顺风时燕鸥扇翅更少、滑翔更多，同样的力气能飞更远。',act:'出门跑十步：风推背还是顶脸？',question:'今天的风，愿意推谁一把？'},
 {id:'headwind',name:'顶风',imagine:'风顶着脸，像一堵看不见却软软的墙。',fact:'顶风太累时，燕鸥会等一等再出发，不硬飞。',act:'举一张纸在脸前，看风把它压向哪边。',question:'等风变小，算不算聪明？'},
 {id:'seabreeze',name:'海风',imagine:'白天，海把凉凉的风送上岸，像海在呼气。',fact:'陆地升温比海快，热空气上升，海面凉空气流过来补位，就是海风。',act:'问问去过海边的人：白天风从哪边来？',question:'晚上，海风会掉头吗？'},
 {id:'trade',name:'信风',imagine:'有一支风队伍，常年朝同一个方向走，从不请假。',fact:'赤道两侧的信风方向稳定，几百年前的帆船就靠它渡洋。',act:'看连续三天的旗子：方向一样吗？',question:'风也会守时吗？'},
 {id:'westerly',name:'西风',imagine:'中纬度的风爱从西边来，把云往东边赶。',fact:'中纬度高空多吹西风，云和天气常常自西向东旅行。',act:'傍晚看云：它往哪边走？',question:'云坐的是哪路风？'},
 {id:'updraft',name:'上升风',imagine:'山坡和浪头会把风抬起来，像给鸟一部电梯。',fact:'气流遇山坡或浪峰被抬升，滑翔的鸟借它升高，不扇翅。',act:'看树叶或塑料袋在坡边打转上升。',question:'电梯风藏在哪儿？'},
 {id:'calm',name:'风停了',imagine:'风也有睡着的时候：叶子不动，烟直直向上。',fact:'无风时燕鸥更靠自己扇翅，歇脚和觅食的时间会变多。',act:'找一找今天哪一秒风停了。',question:'风停的时候，鸟在忙什么？'},
 {id:'shape',name:'风的形状',imagine:'风没有形状，却借树叶、旗子和头发画出自己。',fact:'旗子飘向是风去的方向；气象说的风向，是风来的方向。',act:'举起湿手指：凉的那面是风来的方向。',question:'你能给风画一张像吗？'}
];

// CARD-DATA-BEGIN
export const FIRE_CARDS=[{id:'fire-20261121-b1-1',name:'火雀',imagine:'我是一只小火雀，翅膀上跳着暖光。',fact:'有些鸟的羽毛会反射阳光，像小镜子一样闪亮。',act:'和大人一起找阳光下闪亮的树叶或金属片，不点火。',question:'阳光下的羽毛，哪一处最亮？'},
 {id:'fire-20261121-b1-2',name:'火羽',imagine:'我的羽毛是风里烧不灭的红焰。',fact:'蜂鸟飞行时翅膀每秒拍动超过50次，快得像火焰在飞。',act:'和大人看慢动作视频：鸟翼每秒扇几次？只用眼睛，不碰火。',question:'慢动作里，翅膀数得清吗？'},
 {id:'scout',name:'风的侦察员',imagine:'火还没出场，风先替它探路：叶子动的那边，空气正在走。',fact:'燃烧要氧气不断补充——风大时火旺，就是这个原因。',act:'和大人站定看一片叶子：它在动吗？不点火，只用眼睛侦察。',question:'风替火探了什么路？'},
 {id:'keeper',name:'材料整理员',imagine:'细的容易醒，粗的睡得沉：材料脾气不一样。',fact:'细干的材料升温快、先到燃点；粗湿的慢。燃烧三条件之二：可燃物。',act:'一根细枝和一根粗枝，哪里不一样？不折枝、不采集。',question:'哪种材料先被点亮？'},
 {id:'researcher',name:'热量研究员',imagine:'火星闪一下就不见，像眨眼的星。',fact:'火星小、散热快，温度掉到燃点以下就熄。燃烧三条件之三：适当温度。',act:'看图或听讲解：火星和烛火，谁撑得久？不碰、不试温。',question:'火星那么小，为什么也要远离？'},
 {id:'imaginer',name:'火花想象家',imagine:'生日蜡烛亮起的那一秒，屋里所有人都看向同一处。',fact:'光把注意力聚在一起：露营夜里人们围火讲故事，就是这个道理。',act:'讲一个你记得的点亮时刻：谁和你在一起？也可以画一笔。',question:'你记得和谁一起看过一道光？'}
];
export const CLOUD_CARDS=[{id:'cloud-20261121-b1-1',name:'云朵邮差',imagine:'我是天空的信使，驮着雨滴去旅行。',fact:'云由水汽凝结成的小水滴或冰晶组成。',act:'张开双臂像云一样慢慢飘动，感受风的方向。',question:'云在动吗？往哪边走？'},
 {id:'shadow',name:'云的影子',imagine:'云路过太阳，地上就凉一块。',fact:'云影扫过的地面升温变慢；海陆风正是冷热不均造出来的。',act:'找一块云影：站进去和站外面，凉不一样吗？',question:'云影是大地的空调吗？'},
 {id:'quilt',name:'云被子',imagine:'夜里云像被子，盖住白天晒热的地。',fact:'多云的夜晚地面散热慢，比晴夜暖和；晴夜的热直接散向太空。',act:'明早问大人：昨晚有云吗？冷不冷？',question:'没有云的夜晚，热去哪儿了？'}
];
// CARD-DATA-END

export const WATER_CARDS=[
 {id:'mirror',name:'会走路的镜子',imagine:'水把天空抄一份，带着走。',fact:'平静水面反射天空；燕鸥掠过水面时，靠倒影和波纹找鱼群。',act:'看一盆水或一个水洼：里面装着什么？',question:'水镜子里的天，是真的吗？'},
 {id:'cycle',name:'水的变身',imagine:'汽上天、云搬家、雨回家：水会变身。',fact:'蒸发—凝结—降水是水的循环；海面的水蒸气，最终变成陆地的雨。',act:'看杯壁的水珠：它们从哪来？',question:'你喝的水，去过海边吗？'},
 {id:'downhill',name:'水往低处',imagine:'水永远找下坡走，走着走着就成了河。',fact:'重力让水向低处汇流；河流把陆地的养分带进海，喂出鱼群。',act:'雨后看水洼：水往哪个方向溜？',question:'河为什么弯弯曲曲？'}
];

export const WAVE_CARDS=[
 {id:'message',name:'水在传话',imagine:'波过去，水没走：像排队的人传一句话。',fact:'波浪传递能量，而不是水体本身；水质点大致在原地打转。',act:'看水面漂叶：波来了，它往前走吗？',question:'波把什么送到了岸？'},
 {id:'footprint',name:'风的脚印',imagine:'浪是风在水面踩出的脚印。',fact:'多数浪由风造：风区越长、风越久，浪越大；燕鸥借浪峰的上升气流抬升。',act:'看今天的水面：皱纹多，还是平？',question:'没风的时候，浪从哪来？'},
 {id:'shore',name:'浪到岸边',imagine:'浪到浅处站不稳，就向前扑倒。',fact:'近岸水变浅，波速变慢、波峰变陡，最终破碎成白花。',act:'看浪扑岸：数两朵白花之间隔几秒。',question:'浪为什么在岸边摔碎？'}
];

export const LIGHT_CARDS=[
 {id:'fast',name:'跑得最快的信',imagine:'光一秒绕地球七圈半，是宇宙最快的信使。',fact:'光速约每秒 30 万公里；太阳光到地球，要走约 8 分钟。',act:'傍晚看夕阳：那是 8 分钟前的太阳。',question:'你看到的星，是现在的它吗？'},
 {id:'bend',name:'光会拐弯',imagine:'光进水里慢一步，身子就歪了。',fact:'折射让水里的筷子看起来折断；燕鸥俯冲捕鱼，要算上这笔歪账。',act:'看插在水杯里的勺：它断了吗？',question:'鱼看岸上的你，在哪边？'},
 {id:'color',name:'光的颜色',imagine:'白光里藏着七种颜色，雨后才肯排队出来。',fact:'水滴把白光折射反射成虹；傍晚红光走得远，天就烧成橘色。',act:'找一道虹，或用喷壶造一道：颜色顺序一样吗？',question:'夕阳为什么是橘的？'}
];

export const CHAR_CARDS={wind:WIND_CARDS,fire:FIRE_CARDS,cloud:CLOUD_CARDS,water:WATER_CARDS,wave:WAVE_CARDS,light:LIGHT_CARDS};
export const islandCards=id=>CHAR_CARDS[id]||[];

export function shuffleBag(ids,last,rnd=Math.random){
 const pool=ids.filter(i=>i!==last);
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 return pool;
}
// 洗牌袋抽卡：袋空重洗（排除上一张），轮遍且不邻重。字堆与卡岛共用。
export function nextDraw(ids,bag,last,rnd=Math.random){
 const b=bag&&bag.length?bag.slice():shuffleBag(ids,last,rnd);
 const id=b.pop();
 return {id,bag:b};
}
const clean=(w,cards)=>{
 const seen=Array.isArray(w?.seen)?w.seen.filter(id=>cards.some(c=>c.id===id)):[];
 return {
  seen,
  bag:Array.isArray(w?.bag)?w.bag.filter(id=>cards.some(c=>c.id===id)):[],
  last:cards.some(c=>c.id===w?.last)?w.last:null,
  done:w?.done===true&&seen.length===cards.length
 };
};
// 风岛兼容 M14 旧 state.wind；其余字读 state.islands[char]。
export function readIsland(state,id){
 const raw=id==='wind'?(state?.islands?.wind||state?.wind):state?.islands?.[id];
 return clean(raw,islandCards(id));
}
// 集齐后再抽＝结尾态（done），不悄悄循环：结尾给返回字堆／再逛一遍的明确出口。
export function drawIslandState(s,id){
 const w=readIsland(s,id);const cards=islandCards(id);
 if(w.seen.length===cards.length)return {...s,islands:{...s.islands,[id]:{...w,done:true}}};
 const r=nextDraw(cards.map(c=>c.id),w.bag,w.last);
 return {...s,islands:{...s.islands,[id]:{seen:[...new Set([...w.seen,r.id])],bag:r.bag,last:r.id,done:false}}};
}
export function resetIslandState(s,id){
 return {...s,islands:{...s.islands,[id]:{seen:[],bag:[],last:null,done:false}}};
}
// 字堆两阶段：sel＝当前拨到的字，pop＝是否已弹出大字。上下拨动循环，中键弹出／进去。
export function readStack(state){
 const w=state?.stack||{};const ok=STACK_CHARS.some(c=>c.id===w.sel);
 return {sel:ok?w.sel:'wind',pop:ok&&w.pop===true};
}
export function cycleStackState(s,dir){
 const w=readStack(s);const i=STACK_CHARS.findIndex(c=>c.id===w.sel);
 const next=STACK_CHARS[(i+dir+STACK_CHARS.length)%STACK_CHARS.length];
 return {...s,stack:{sel:next.id,pop:w.pop}};
}
export function popStackState(s){const w=readStack(s);return {...s,stack:{sel:w.sel,pop:true}};}
export function unpopStackState(s){const w=readStack(s);return {...s,stack:{sel:w.sel,pop:false}};}