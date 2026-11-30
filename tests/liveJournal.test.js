import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as memory from '../src/memory.js';

test('live 手账按一轮对话汇聚原话、回应、页面动作和下一步',()=>{
 assert.equal(typeof memory.groupLiveEntries,'function');
 const groups=memory.groupLiveEntries([
  {ts:1,role:'child',text:'我想跟风比赛'},
  {ts:2,role:'moss',text:'我们去运动会看看。'},
  {ts:3,role:'explore.action',mode:'go',pageId:'race',subject:'wind',reason:'孩子明确说想比赛'},
  {ts:4,role:'session',reason:'client_bye'},
 ]);
 assert.equal(groups.length,1);
 assert.equal(groups[0].child,'我想跟风比赛');
 assert.equal(groups[0].reply,'我们去运动会看看。');
 assert.equal(groups[0].action.pageId,'race');
 assert.equal(groups[0].next,'孩子明确说想比赛');
});
test('没有 AI 回应时保留孩子原话，不编造理解',()=>{
 const groups=memory.groupLiveEntries([{ts:1,role:'child',text:'我听见了风声'}]);
 assert.equal(groups[0].reply,'');
 assert.equal(groups[0].action,null);
});
