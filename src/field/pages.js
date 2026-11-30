import {nodeById} from '../storyEngine.js';
import {STORY_PAGES} from '../storyBook.js';
// M17：故事 spine 全 18 页顺序进导航——完整讲述，不是挑关卡。
export const STORY_STOPS=STORY_PAGES.map(p=>p.id);
export const CLEAN_STOPS=[
 {node:'n2',num:'01',name:'北方出发',place:'格陵兰'},
 {node:'n3',num:'02',name:'海上补给',place:'北大西洋'},
 {node:'n4',num:'03',name:'风与食物',place:'非洲西南岸'},
 {node:'n17',num:'04',name:'南方夏日',place:'南极'},
 {node:'n9',num:'',name:'借风北返',place:'S 形回家'}
];
export const PAGES=[
 {id:'journey',kind:'journey',label:'每日观鸟 · 当前相遇',short:'相遇'},
 {id:'stack',kind:'stack',label:'字堆 · 选一个字',short:'字堆'},
 {id:'atlas',kind:'atlas',label:'燕鸥的2个夏天 · 封面',short:'封面'},
 {id:'island-wind',kind:'island',charId:'wind',label:'风岛 · 每日观鸟',short:'风岛'},
 {id:'island-fire',kind:'island',charId:'fire',label:'火岛 · 火的想象',short:'火岛'},
 {id:'island-cloud',kind:'island',charId:'cloud',label:'云岛 · 每日一山',short:'云岛'},
 ...STORY_STOPS.map(id=>({id:'stop-'+id,kind:'story',nodeId:id,label:nodeById(id).title,short:nodeById(id).title.slice(0,4)})),
 {id:'coread',kind:'play',label:'自然观察',short:'观察'},
 {id:'play',kind:'play',label:'集体玩耍',short:'玩耍'},
 {id:'race',kind:'play',label:'集体玩耍 · 一起跑一场',short:'运动会'},
 {id:'listen',kind:'play',label:'集体玩耍 · 声音猜想',short:'声音'},
 {id:'badge',kind:'play',label:'户外手账',short:'手账'},
 {id:'gallery',kind:'gallery',label:'绘风图鉴 · IP 规范',short:'图鉴'}
];
export const pageIndex=id=>Math.max(0,PAGES.findIndex(p=>p.id===id));