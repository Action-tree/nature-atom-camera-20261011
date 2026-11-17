// 共读·何以为鸟：内容取自家庭阅读《何以为鸟：西布利的鸟类世界》的 FreeNote 口述记录。
// 科学事实不受版权保护；故事文字为原创儿童化转述，不逐字复制书页。观察游戏点子来自阅读者自己的口述。
import {CLUES,nextFieldTask} from './outdoor.js';
export const COREAD_FRAGMENTS=[
 {id:'heron',num:'01',theme:'捕猎',material:'freenote',bird:'heron',
  title:'一口吞下「八公斤的鱼」？',latin:'Ardea herodias · 大蓝鹭',
  data:{value:'1/30',unit:'秒',label:'张嘴钳住猎物'},
  fact:'一只约 3 公斤重的大蓝鹭，能整条吞下 0.5 公斤的鱼——好比一个 48 公斤的人，一口吞下 8 公斤的大鱼。它的喙不是用来刺的，而是在碰到猎物前不到 1/30 秒的一瞬间，张嘴用上下喙钳住。',
  detail:'1/30 秒有多快？你眨一次眼大约要 1/3 秒，比它慢十倍。鹭常常静立水边突然出击；有的还会用喙尖点水，模仿虫子挣扎的动静，把鱼骗过来。阅读时你感叹：「那一瞬间，比人类快多了吧。」',
  sound:null,
  cluePrompt:'你觉得大蓝鹭靠什么抓住鱼？',
  choices:['快得惊人的张嘴一钳','用喙把鱼刺穿','慢慢靠近再咬'],
  echo:'大蓝鹭靠不到 1/30 秒的张嘴一钳抓住鱼，不是刺穿。看快，要和动作一起看。',
  observeTitle:'和家人比一比反应速度',
  observeBody:'请大人竖着拿一把尺子突然松开，你用手接，看接住时的刻度。再想一想：鹭出击比这还快得多。坐着安全地玩，不去追真鸟。',
  observePrompt:'你接住尺子有多快？鹭的 1/30 秒，比你快多少？',
  sources:['book','freenote']},
 {id:'flock',num:'02',theme:'群体',material:'freenote',bird:'flock',
  title:'没有领队，鸟群怎么一起转弯？',latin:'Calidris · 鹬群',
  data:{value:'<3',unit:'秒',label:'整群完全转向'},
  fact:'一大群鹬飞行时翻转腾挪，像一团会变的云。研究说，群里没有专门的领头鸟——任何一只都能带动转向。一个橄榄球大小的鸟群，不到 3 秒就能完全换个方向。',
  detail:'转向像体育场的人浪：一只鸟转弯，邻居看见也跟着转，信号以固定速度传遍全群。常常是边缘的鸟先转——边缘看得清危险，也更容易被攻击；有时它只是不想待在边上了。你说：「这个有意思，可以一起玩。」',
  sound:null,
  cluePrompt:'鸟群一起转弯，靠的是什么？',
  choices:['每只鸟看邻居跟着转','一只领头鸟下命令','大家约好同时转'],
  echo:'鹬群没有领队，靠每只鸟看邻居、跟着转，像人浪一样传遍全群。',
  observeTitle:'和家人玩一次「人浪」转向',
  observeBody:'几个人站成一排或一圈，约定看见旁边的人转身就跟着转。试试不喊口令，能不能让整排一起转向。这就是鹬群的玩法。',
  observePrompt:'不喊口令，你们能让整排一起转向吗？是谁先动的？',
  sources:['book','freenote']},
 {id:'quill',num:'03',theme:'羽毛',material:'freenote',bird:'swan',
  title:'一支笔，曾经是一根羽毛',latin:'Cygnus · 小天鹅／鹅',
  data:{value:'2700万',unit:'根/年',label:'圣彼得堡出口鹅毛笔'},
  fact:'小天鹅全身有超过 2.5 万根羽毛，八成集中在头和颈。很久以前人们用羽毛做笔：羽轴中空、硬又有弹性，斜切一刀就是笔尖。19 世纪早期，圣彼得堡一年出口 2700 万根鹅毛笔。',
  detail:'英语 pen（笔）来自拉丁语 penna（羽毛）；penknife（小折刀）曾是削羽毛笔的小刀。保暖的软羽叫绒羽，撑起翅膀的叫正羽。一根羽毛，既是鸟的衣服，也曾是人的笔。你记下：「两个英语单词，有意思。」',
  sound:null,
  cluePrompt:'pen 这个词，原来和什么有关？',
  choices:['羽毛','石头','木头'],
  echo:'pen 来自拉丁语 penna，意思是羽毛。古人把羽轴削成笔尖写字。',
  observeTitle:'找一根羽毛，看看它的「笔杆」',
  observeBody:'和大人找一根掉落的羽毛（不碰鸟、不掏窝）。摸摸中间那根硬硬的羽轴，对着光看它中空的结构。想一想：它为什么适合做笔？',
  observePrompt:'羽轴摸起来怎样？为什么中空又硬的管子能当笔？',
  sources:['book','freenote']},
 {id:'mallard',num:'04',theme:'起飞',material:'freenote',bird:'mallard',
  title:'不用助跑，原地「直升机」起飞',latin:'Anas platyrhynchos · 绿头鸭',
  data:{value:'垂直',unit:'升空',label:'原地拍水起飞'},
  fact:'多数水鸟起飞要在水面助跑一段才够速度。绿头鸭不一样：它第一下猛拍水面就离开水，然后在空中用力扇翅，一下子爬升到飞行速度——像直升机一样垂直升空。你脱口而出：「直升机呀。」',
  detail:'绿头鸭妈妈独自在地面筑巢，用草和胸前拔下的绒羽垫窝，靠伪装躲天敌。孵卵约 28 天，每天约 23 小时趴在蛋上。能长到飞羽齐全的小鸭，只有约 15%。',
  sound:null,
  cluePrompt:'绿头鸭起飞，和别的水鸟有什么不同？',
  choices:['原地拍水垂直升空','要在水面助跑','从树上跳下来'],
  echo:'绿头鸭能原地拍水、垂直升空，像直升机；多数水鸟要水面助跑。',
  observeTitle:'看一次鸟起飞，或折一架纸直升机',
  observeBody:'在窗边看一只鸟怎样离开地面：是跳起就飞，还是先跑几步？也可以和大人折个纸螺旋桨，松手看它旋转落下，想想翅膀怎样把身体托起来。',
  observePrompt:'你看到的鸟起飞要助跑吗？它的翅膀第一下怎么动？',
  sources:['book','freenote']}
];
// 确定性知识卡回音：grounded 于本片段事实，不冒充实时 AI。
export function coreadReply(f,quote){
 let echo=f.echo;
 if(/[?？]|为什么|怎么|什么|多少|吗/.test(quote)){
  if(f.id==='heron'&&/多快|1\/30|刺|钳/.test(quote))echo='大蓝鹭在碰到猎物前不到 1/30 秒张嘴钳住，不是刺穿。这比人眨眼快约十倍。';
  else if(f.id==='flock'&&/领头|领队|谁/.test(quote))echo='鹬群没有专门的领头鸟，任何一只都能带动转向，靠邻居互相跟着转。';
  else if(f.id==='quill'&&/pen|penna|词/.test(quote))echo='pen 来自拉丁语 penna（羽毛）。羽轴中空又硬，斜切一刀就是笔尖。';
  else if(f.id==='mallard'&&/助跑|直升机|垂直/.test(quote))echo='绿头鸭原地拍水就能垂直升空；多数水鸟要在水面助跑一段才够速度。';
 }
 return {mode:'knowledge_card',echo,followup:f.observePrompt,sourceIds:f.sources};
}
// 共读片段 → 板子任务包（schema 与户外任务一致，固件阅读器可直接翻页）。
export function coreadTaskPack(f){
 return {schema:'nature-atom.task.v1',id:crypto.randomUUID(),createdAt:new Date().toISOString(),
  region:{city:'居家',habitat:'家庭共读',method:'family_coread'},
  question:String(f.cluePrompt).slice(0,300),
  pages:[
   {id:'story',title:String(f.title).slice(0,80),body:String(f.fact).slice(0,500)},
   {id:'detail',title:'翻开这一页的故事',body:String(f.detail).slice(0,500)},
   {id:'observe',title:String(f.observeTitle).slice(0,80),body:String(f.observeBody+' '+f.observePrompt).slice(0,500)}
  ],
  localLoop:CLUES.map(([id,label])=>({id,label,...nextFieldTask('',id)})),
  safety:'与同行人在一起；窗边或阳台观察，不追、不喊、不投喂、不播放鸟叫引鸟；远离电力设施。',
  sourceIds:f.sources,theme:f.theme,material:f.material,
  hardwareStatus:'firmware-provided-awaiting-device-validation'};
}
export const COREAD_SOURCE_NOTES={
 book:'《何以为鸟：西布利的鸟类世界》（David Allen Sibley）· 中国国家地理出版。科学事实来自家庭共读口述，故事文字为原创转述。',
 freenote:'FreeNote · 2026-11-16 家庭阅读口述逐字稿与总结稿。事实与观察游戏点子取自这份真实记录；原话仅家庭保管。'
};