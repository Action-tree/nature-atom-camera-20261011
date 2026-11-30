import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOARD_FLAG_IDS} from '../src/boardMap.js';
import {ARCTIC_TERN} from '../src/themes/arctic-tern.js';

// 惰性读取：文件尚未创建时（detail-art-scene.js / DetailArt.h）仅对应组红灯，不影响其余断言定位。
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('S1 故事页 fact 一屏：固件去 24 字翻段',()=>{
 const main=read('../firmware/src/main.cpp');
 const display=read('../firmware/src/Display.cpp');
 assert.doesNotMatch(main,/pieceN\(fact,storyPart\+1,24\)/,'不再按24字切段翻页');
 assert.doesNotMatch(main,/storyPart/,'storyPart 变量整体移除');
 assert.doesNotMatch(display,/pieceOf\(fl\["fact"\]/,'地图故事页渲染整条 fact');
});
test('S2 预览页同源去截断',()=>{
 const preview=read('../public/board-preview.html');
 assert.doesNotMatch(preview,/fact\.slice\(0,24\)/,'预览不再截断 fact');
});
test('S3 陈旧 18 标签清理为 12',()=>{
 const atlas=read('../src/field/AtlasEntry.jsx');
 const eink=read('../src/field/EinkView.jsx');
 const storyBook=read('../src/storyBook.js');
 const museum=read('../tests/board-museum.mjs');
 assert.match(atlas,/展开 12 面旗标/);
 assert.doesNotMatch(atlas,/展开 18 面旗标/);
 assert.match(eink,/12 页故事落脚点/);
 assert.doesNotMatch(eink,/18 页故事落脚点/);
 assert.doesNotMatch(storyBook,/18 页顺序叙事/);
 assert.doesNotMatch(museum,/flags\.length,18\)/);
 assert.match(museum,/flags\.length,12\)/);
});
test('S5 回音石图标：麦克风换成 AudioLines，名字不动',()=>{
 const reader=read('../src/field/FieldReader.jsx');
 assert.match(reader,/AudioLines/);
 assert.doesNotMatch(reader,/Mic[,\s}]/,'Mic import 移除');
 assert.match(reader,/回音石/);
});
test('S6 内容钩子化：改写条目落盘且全部 fact ≤52 字',()=>{
 assert.match(ARCTIC_TERN.nodes.find(n=>n.id==='n6').fact,/帽子/);
 assert.match(ARCTIC_TERN.nodes.find(n=>n.id==='n14').fact,/两队/);
 const long=ARCTIC_TERN.nodes.filter(n=>n.fact&&[...n.fact].length>52);
 assert.deepEqual(long,[],`超长 fact: ${long.map(n=>n.id).join(',')}`);
});
test('A1/A4 12 幅主图场景：art 顺序与 BOARD_FLAG_IDS 对应航段一致',async()=>{
 const scenes=read('../public/detail-art-scene.js');
 const {DETAIL_ART_SCENES}=await import('../public/detail-art-scene.js');
 const expectedArts=ARCTIC_TERN.nodes.filter(n=>n.coord).map(n=>n.art);
 assert.equal(DETAIL_ART_SCENES.length,expectedArts.length);
 assert.deepEqual(DETAIL_ART_SCENES.map(s=>s.art),expectedArts);
 assert.deepEqual(BOARD_FLAG_IDS,ARCTIC_TERN.nodes.filter(n=>n.coord).map(n=>n.id),'守卫前提：flag 顺序即 coord 节点顺序');
 assert.match(scenes,/const bird=/,'bird() 助手与 NodeArt 同源');
});
test('A3 固件：DetailArt.h 存在且 renderDetail 按航段取图、回退燕鸥',()=>{
 const detailArt=read('../firmware/include/DetailArt.h');
 const display=read('../firmware/src/Display.cpp');
 const engine=read('../src/storyEngine.js');
 assert.equal([...detailArt.matchAll(/DETAIL_ART_\d+\[/g)].length,12,'12 个数据数组');
 assert.match(detailArt,/DETAIL_ARTS\[12\]/,'1 个指针表');
 assert.match(detailArt,/DETAIL_ART_COUNT=12/);
 assert.match(display,/DETAIL_ARTS\[ai\]/,'详情页按 art 取位图');
 assert.match(display,/drawTernLine\(paper,240,248,3\)/,'未知 art 回退燕鸥线稿');
 assert.match(engine,/art:n\.art/,'task.json flags 携带 art 字段');
});
