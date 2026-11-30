import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as live from '../server/liveState.js';

test('guide_exploration 只接受当前白名单目的地并生成递增动作',()=>{
 const s=live.createState();s.context={revision:7,destinations:[{pageId:'race',label:'一起跑一场'}]};s.lastChild='我喜欢风';
 const r=live.runTool(s,'guide_exploration',{pageId:'race',mode:'highlight',subject:'wind',reason:'孩子提到风'});
 assert.equal(r.ok,true);
 assert.deepEqual(r.action,{seq:1,revision:7,mode:'highlight',pageId:'race',subject:'wind',reason:'孩子提到风'});
 const invalid=live.runTool(s,'guide_exploration',{pageId:'stop-unknown',mode:'go',subject:'wind',reason:'越界'});
 assert.equal(invalid.ok,false);
 assert.equal(s.actionSeq,1);
});
test('没有明确意图时，模型请求 go 也降级为 highlight',()=>{
 const s=live.createState();s.context={revision:2,destinations:[{pageId:'race',label:'一起跑一场'}]};s.lastChild='风很舒服';
 const r=live.runTool(s,'guide_exploration',{pageId:'race',mode:'go',subject:'wind',reason:'联想到风'});
 assert.equal(r.action.mode,'highlight');
 s.lastChild='我想比赛，带我去运动会';
 const go=live.runTool(s,'guide_exploration',{pageId:'race',mode:'go',subject:'wind',reason:'孩子明确想比赛'});
 assert.equal(go.action.mode,'go');
});
test('AI 没有页面工具时，确定性兜底只给保守 highlight',()=>{
 assert.equal(typeof live.fallbackExploration,'function');
 const s=live.createState();s.context={revision:3,pageId:'stack',destinations:[{pageId:'island-wind',label:'风岛'},{pageId:'race',label:'运动会'}]};s.lastChild='我想听风';
 const r=live.fallbackExploration(s);
 assert.equal(r.mode,'highlight');
 assert.equal(r.pageId,'island-wind');
 assert.equal(r.revision,3);
});
test('工具清单包含页面引导工具',()=>{
 assert.ok(live.toolDefs().some(t=>t.name==='guide_exploration'));
});
