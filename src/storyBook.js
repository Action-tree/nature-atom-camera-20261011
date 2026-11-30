// M17 故事 spine：把「北极燕鸥的2个夏天」完整讲完——12 页顺序叙事（＝地图 12 个落脚点），
// 中键翻页、无猜想门、无闯关；页序与 boardMap 投影点一一对应，三表面同款。
import {ARCTIC_TERN} from './themes/arctic-tern.js';
export const STORY_PAGES=ARCTIC_TERN.nodes.filter(n=>n.coord).map(n=>({id:n.id,kicker:n.kicker,title:n.title,art:n.art,fact:n.fact,guide:n.guide}));
export const STORY_COVER={title:'燕鸥的2个夏天',text:'一只鸟，两个夏天，一年 70,900 公里。中键开始，从北方繁殖地讲起。'};
export const STORY_END={title:'两个夏天，讲完了',text:'从北方繁殖地到南方海洋，再飞回来：一年 70,900 公里，两个夏天接成一条线。故事讲完了，燕鸥还在飞。'};
export const storyIndex=id=>STORY_PAGES.findIndex(p=>p.id===id);