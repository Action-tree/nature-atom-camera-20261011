import test from 'node:test';import assert from 'node:assert/strict';
import {COREAD_FRAGMENTS,coreadReply,coreadTaskPack} from '../src/coread.js';
import {CLUES} from '../src/outdoor.js';
const validPack=p=>p?.schema==='nature-atom.task.v1'&&typeof p.id==='string'&&Array.isArray(p.pages)&&p.pages.length===3&&p.pages.every(x=>typeof x.title==='string'&&x.title.length<=80&&typeof x.body==='string'&&x.body.length<=500)&&typeof p.region?.city==='string';
test('every co-read fragment becomes a firmware-valid task pack',()=>{
 for(const f of COREAD_FRAGMENTS){const p=coreadTaskPack(f);assert.ok(validPack(p),f.id+' pack invalid');
  assert.equal(p.localLoop.length,CLUES.length);assert.deepEqual(p.localLoop.map(x=>x.id),CLUES.map(c=>c[0]));
  assert.equal(p.pages[0].title,f.title);assert.ok(p.pages[2].body.includes(f.observePrompt));assert.ok(p.sourceIds.includes('freenote'));}
});
test('co-read packs use fresh ids so the board replaces the task',()=>{
 const a=coreadTaskPack(COREAD_FRAGMENTS[0]),b=coreadTaskPack(COREAD_FRAGMENTS[0]);assert.notEqual(a.id,b.id);
});
test('real reading material is grounded, not demo, with traceable sources',()=>{
 for(const f of COREAD_FRAGMENTS){assert.equal(f.material,'freenote');assert.ok(f.sources.includes('book'));assert.ok(f.fact.length>40);assert.ok(f.observeBody.length>20);}
 assert.match(COREAD_FRAGMENTS[0].fact,/1\/30/);assert.match(COREAD_FRAGMENTS[1].fact,/3 秒/);
 assert.match(COREAD_FRAGMENTS[2].fact,/2700 万/);assert.match(COREAD_FRAGMENTS[3].fact,/垂直/);
});
test('knowledge-card echoes answer grounded questions and never invent',()=>{
 assert.match(coreadReply(COREAD_FRAGMENTS[0],'它有多快？').echo,/1\/30/);
 assert.match(coreadReply(COREAD_FRAGMENTS[1],'谁在领头？').echo,/没有/);
 assert.match(coreadReply(COREAD_FRAGMENTS[2],'pen 是什么词？').echo,/penna/);
 assert.match(coreadReply(COREAD_FRAGMENTS[3],'要助跑吗？').echo,/助跑/);
 assert.equal(coreadReply(COREAD_FRAGMENTS[0],'我喜欢这个').echo,COREAD_FRAGMENTS[0].echo);
});
test('story pages are long enough to paginate on the e-ink reader',()=>{
 const p=coreadTaskPack(COREAD_FRAGMENTS[0]);assert.ok(p.pages[0].body.length>80);
});