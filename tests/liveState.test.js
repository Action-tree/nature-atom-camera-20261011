import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createState,tallyText,topInterests,buildInstructions,toolDefs,runTool,stateLine,SUBJECTS,SILHOUETTES} from '../server/liveState.js';

test('tallyText 关键词兴趣 tally，孩子文本是数据',()=>{
 const s=createState();
 tallyText(s,'我觉得风像看不见的手，云像棉花糖');
 assert.equal(s.turns,1);
 assert.ok(s.interests.wind>=1);
 assert.ok(s.interests.cloud>=1);
 assert.deepEqual(topInterests(s,1).length,1);
});
test('show_silhouette 合法 subject 显影＋非法拒绝',()=>{
 const s=createState();
 const r=runTool(s,'show_silhouette',{subject:'tern'});
 assert.equal(r.ok,true);
 assert.equal(r.screen.subject,'tern');
 assert.equal(r.screen.caption,SILHOUETTES.tern.caption);
 assert.deepEqual(s.seen,['tern']);
 const bad=runTool(s,'show_silhouette',{subject:'dragon'});
 assert.equal(bad.ok,false);
 assert.equal(bad.screen,undefined);
});
test('show_silhouette 自定义旁白截断40字',()=>{
 const s=createState();
 const r=runTool(s,'show_silhouette',{subject:'wind',caption:'啊'.repeat(60)});
 assert.equal(r.screen.caption.length,40);
});
test('remember_interest 需 subject＋note，权重高于顺带提及',()=>{
 const s=createState();
 assert.equal(runTool(s,'remember_interest',{subject:'wind'}).ok,false);
 assert.equal(runTool(s,'remember_interest',{subject:'wind',note:'喜欢风的形状'}).ok,true);
 assert.ok(s.interests.wind>=2);
});
test('未知工具拒绝',()=>{
 assert.equal(runTool(createState(),'rm_rf',{}).ok,false);
});
test('instructions 含游戏规则与状态且不超2000字',()=>{
 const s=createState();tallyText(s,'星星和火');
 const ins=buildInstructions(s);
 assert.ok(ins.length<=2000);
 assert.ok(ins.includes('不出题目'));
 assert.ok(ins.includes('show_silhouette'));
 assert.ok(ins.includes('第1轮'));
});
test('toolDefs 稳定：显影、兴趣与页面引导三工具',()=>{
 const defs=toolDefs();
 assert.deepEqual(defs.map(d=>d.name),['show_silhouette','remember_interest','guide_exploration']);
 for(const d of defs){
  assert.equal(d.type,'function');
  assert.deepEqual(d.parameters.properties.subject.enum,SUBJECTS);
  assert.equal(d.execution_mode,undefined);
 }
 assert.deepEqual(toolDefs(),defs);
});
test('stateLine 不超 instructions.append 上限',()=>{
 const s=createState();
 for(let i=0;i<50;i++)tallyText(s,'风火云星海山羽毛燕鸥');
 assert.ok(stateLine(s).length<=2000);
});