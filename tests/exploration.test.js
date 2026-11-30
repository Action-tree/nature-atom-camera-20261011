import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,nodeById} from '../src/storyEngine.js';
import {contextPath,explorationPack,acceptExploreAction} from '../src/field/exploration.js';

test('共享探索有确定性的初始落点',()=>{
 const state=initialState();
 assert.equal(state.explore.pageId,'stack');
 assert.equal(state.explore.charId,null);
 assert.equal(state.explore.subject,null);
 assert.equal(state.explore.source,'user');
});
test('每日旅程是默认情境，底部导航不代替游戏完成事件',()=>{
 const path=contextPath({page:{id:'journey'},explore:{pageId:'journey'},state:initialState(),deviceLive:{}});
 assert.equal(path.primary.pageId,'badge');assert.ok(path.secondary.some(x=>x.pageId==='atlas'));
 assert.ok(![path.primary,...path.secondary].some(x=>x.pageId==='stop-n17'));
});
test('字堆的当前字决定下一步，不再显示并列 28 趴',()=>{
 const page={id:'stack'};
 const explore={pageId:'stack',charId:'火',subject:'fire',reason:'孩子选了火'};
 const state=initialState();state.stack={...state.stack,sel:'fire'};
 const path=contextPath({page,explore,state,deviceLive:{}});
 assert.equal(path.primary.pageId,'island-fire');
 assert.match(path.primary.reason,/火/);
 assert.ok(path.secondary.length<=2);
 assert.ok([path.primary,...path.secondary].every(x=>x.reason&&x.label));
 assert.equal('index' in path.primary,false);
});
test('字堆切字后当前牌顶覆盖进入页面时的旧explore角色',()=>{
 const state=initialState();state.stack={...state.stack,sel:'fire'};
 const path=contextPath({page:{id:'stack'},explore:{pageId:'stack',charId:'风',subject:'wind'},state,deviceLive:{}});
 assert.equal(path.primary.pageId,'island-fire');assert.match(path.primary.reason,/火/);
});
test('故事页沿真实 links 排序，兴趣只改变顺序不发明路线',()=>{
 const page={id:'stop-n3',node:nodeById('n3')};
 const explore={pageId:'stop-n3',subject:'wind',reason:'我想知道风怎么帮忙'};
 const path=contextPath({page,explore,state:initialState(),deviceLive:{}});
 assert.equal(path.primary.pageId,'stop-n4');
 assert.ok(nodeById('n3').links.some(l=>'stop-'+l.to===path.primary.pageId));
});
test('真实运动状态优先于普通推荐，但不伪造速度',()=>{
 const path=contextPath({page:{id:'stack'},explore:{pageId:'stack'},state:initialState(),deviceLive:{liveMotion:{phase:'running',strokes:12,cadence:90}}});
 assert.equal(path.primary.pageId,'race');
 assert.match(path.primary.reason,/12/);
 assert.doesNotMatch(path.primary.reason,/km\/h/);
});
test('探索任务包始终是当前发现→身体任务→回来留下三页',()=>{
 const state=initialState();
 const pack=explorationPack({pageId:'island-fire',charId:'火',subject:'fire',reason:'孩子问火为什么会发光'},state);
 assert.equal(pack.schema,'nature-atom.task.v1');
 assert.equal(pack.pages.length,3);
 assert.match(pack.pages[0].title,/当前发现/);
 assert.match(pack.pages[1].title,/身体任务/);
 assert.match(pack.pages[2].title,/回来留下/);
 assert.match(pack.pages[0].body,/火为什么会发光/);
 assert.ok(pack.pages.every(p=>p.title.length<=80&&p.body.length<=500));
});
test('父页面只接受当前 revision、白名单内且未重复的探索动作',()=>{
 const destinations=['race','island-wind'];
 const action={seq:2,revision:4,pageId:'race',mode:'go',subject:'wind',reason:'去比赛'};
 const first=acceptExploreAction({revision:4,lastSeq:1},action,destinations);
 assert.equal(first.accepted,true);
 assert.equal(first.navigate,true);
 assert.equal(first.cursor.lastSeq,2);
 assert.equal(acceptExploreAction(first.cursor,action,destinations).accepted,false);
 assert.equal(acceptExploreAction({revision:5,lastSeq:0},{...action,seq:3,revision:4},destinations).accepted,false);
 assert.equal(acceptExploreAction({revision:4,lastSeq:0},{...action,seq:3,pageId:'admin'},destinations).accepted,false);
});
test('highlight 被接受但不抢导航',()=>{
 const r=acceptExploreAction({revision:1,lastSeq:0},{seq:1,revision:1,pageId:'island-wind',mode:'highlight'},['island-wind']);
 assert.equal(r.accepted,true);
 assert.equal(r.navigate,false);
});
