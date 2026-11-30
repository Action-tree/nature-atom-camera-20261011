import test from 'node:test';import assert from 'node:assert/strict';
import {CHARS,STACK_CHARS,charById,islandCards,nextDraw,shuffleBag,readIsland,drawIslandState,resetIslandState,readStack,cycleStackState,popStackState,unpopStackState} from '../src/chars.js';
import {hashSeed,seedFromWav,seedFromText} from '../src/natureSeed.js';

test('字池六字数据保留：风火云水波光字段齐全，风进地图其余进岛（入口只上三字见下测）',()=>{
 assert.deepEqual(CHARS.map(c=>c.char),['风','火','云','水','波','光']);
 for(const c of CHARS){for(const k of ['id','char','pinyin','whisper','stance','world'])assert.ok(typeof c[k]==='string'&&c[k].length>0,k);
  assert.ok(c.whisper.length<=8,'耳语短句');assert.equal(c.char.length,1);}
 assert.equal(charById('wind').world,'atlas');
 for(const id of ['fire','cloud','water','wave','light'])assert.equal(charById(id).world,'island');
});

test('卡池：风8火6云水波光各3，共26张，儿童短句字段齐全',()=>{
 const counts={wind:8,fire:6,cloud:3,water:3,wave:3,light:3};let total=0;
 for(const [id,n] of Object.entries(counts)){const cards=islandCards(id);assert.equal(cards.length,n,id);total+=n;
  assert.equal(new Set(cards.map(c=>c.id)).size,n);
  for(const c of cards){for(const k of ['id','name','imagine','fact','act','question'])assert.ok(typeof c[k]==='string'&&c[k].length>0,k);
   assert.ok(c.question.length<=30,'问句短句');
   assert.ok(c.imagine.length<=40&&c.fact.length<=60&&c.act.length<=48,'短句控阅读负载');}}
 assert.equal(total,26);
});

test('火六卡安全：stance 不点火，act 不点火/不碰/不采集/不拆装',()=>{
 assert.equal(charById('fire').stance,'不点火，也能玩');
 for(const c of islandCards('fire'))assert.ok(/不点火|不碰|不折枝|不触摸|只看只说|看图或听讲解|讲一个|纸条/.test(c.act),c.id+' 缺安全约束');
 const facts=islandCards('fire').map(c=>c.fact).join('');
 assert.ok(/氧气/.test(facts)&&/可燃物/.test(facts)&&/温度/.test(facts),'燃烧三条件齐');
});

test('抽卡不邻重：每岛 200 次连续抽取无相邻相同',()=>{
 for(const ch of CHARS){const ids=islandCards(ch.id).map(c=>c.id);let bag=[],last=null;const rnd=mulberry(7);
  for(let i=0;i<200;i++){const r=nextDraw(ids,bag,last,rnd);assert.notEqual(r.id,last,ch.id);bag=r.bag;last=r.id;}}
});

test('空袋一轮必集齐：风8抽集8、火6抽集6',()=>{
 for(const [id,n] of [['wind',8],['fire',6]]){const ids=islandCards(id).map(c=>c.id);let bag=[],last=null;const seen=new Set();const rnd=mulberry(3);
  for(let i=0;i<n;i++){const r=nextDraw(ids,bag,last,rnd);seen.add(r.id);bag=r.bag;last=r.id;}
  assert.equal(seen.size,n,id);}
});

test('字堆入口只上三字：风火云顺序固定，上下拨动循环切换（M16 用户主动选择）',()=>{
 assert.deepEqual(STACK_CHARS.map(c=>c.char),['风','火','云']);
 assert.deepEqual(STACK_CHARS.map(c=>c.id),['wind','fire','cloud']);
 let s={};assert.deepEqual(readStack(s),{sel:'wind',pop:false});
 s=cycleStackState(s,1);assert.equal(readStack(s).sel,'fire');
 s=cycleStackState(s,1);assert.equal(readStack(s).sel,'cloud');
 s=cycleStackState(s,1);assert.equal(readStack(s).sel,'wind','循环回绕');
 s=cycleStackState(s,-1);assert.equal(readStack(s).sel,'cloud','反向回绕');
 assert.deepEqual(readStack({stack:{sel:'water',pop:true}}),{sel:'wind',pop:false},'未上线的字防御式回落');
});

test('字堆两阶段：拨选→弹出大字→进去／回字堆，state 持久',()=>{
 let s=cycleStackState({},1);s=popStackState(s);assert.deepEqual(readStack(s),{sel:'fire',pop:true});
 s=cycleStackState(s,1);assert.deepEqual(readStack(s),{sel:'cloud',pop:true},'弹出态仍可拨字');
 s=unpopStackState(s);assert.deepEqual(readStack(s),{sel:'cloud',pop:false});
 assert.deepEqual(readStack({stack:{sel:'bogus',pop:'yes'}}),{sel:'wind',pop:false});
});

test('卡岛逛完有结尾：集齐后再抽→done 结尾态；再逛一遍重置重新洗牌（M16 岛底可返回）',()=>{
 let s={};for(let i=0;i<6;i++)s=drawIslandState(s,'fire');
 const full=readIsland(s,'fire');assert.equal(full.seen.length,6);assert.equal(full.done,false,'最后一张仍在展示');
 s=drawIslandState(s,'fire');const end=readIsland(s,'fire');assert.equal(end.done,true,'集齐后下一次抽＝结尾态');
 assert.equal(end.seen.length,6);assert.ok(end.last,'结尾态保留最后一张供回看');
 s=drawIslandState(resetIslandState(s,'fire'),'fire');const again=readIsland(s,'fire');
 assert.equal(again.done,false);assert.equal(again.seen.length,1);assert.ok(again.last);
});

test('卡岛状态：seen 累积、防御式过滤、风岛兼容旧 state.wind',()=>{
 let s={islands:{}};
 s=drawIslandState(s,'fire');const a=readIsland(s,'fire');assert.equal(a.seen.length,1);assert.ok(a.last);
 s=drawIslandState(s,'fire');const b=readIsland(s,'fire');assert.equal(b.seen.length,2);assert.notEqual(b.last,a.last);
 const legacy={wind:{seen:['tailwind','ghost'],bag:['calm','ghost'],last:'shape'}};
 const w=readIsland(legacy,'wind');assert.deepEqual(w.seen,['tailwind']);assert.deepEqual(w.bag,['calm']);assert.equal(w.last,'shape');assert.equal(w.done,false);
 assert.deepEqual(readIsland({},'cloud'),{seen:[],bag:[],last:null,done:false});
});

test('shuffleBag 不丢元素且排除 last',()=>{
 const ids=islandCards('wind').map(c=>c.id);
 const bag=shuffleBag(ids,'tailwind',mulberry(5));
 assert.equal(bag.length,7);assert.ok(!bag.includes('tailwind'));
 assert.deepEqual([...bag].sort(),ids.filter(i=>i!=='tailwind').sort());
});

test('声音版图：同种子同图，wav 八带能量出种子，文本兜底',()=>{
 assert.equal(seedFromText('风从背后推我','wind'),seedFromText('风从背后推我','wind'));
 assert.notEqual(seedFromText('风从背后推我','wind'),seedFromText('风从背后推我','fire'));
 assert.equal(seedFromWav(null),null);assert.equal(seedFromWav(new Uint8Array(10)),null);
 const wav=new Uint8Array(44+1600);for(let i=44;i<wav.length;i+=2){const v=Math.round(8000*Math.sin(i/9));wav[i]=v&255;wav[i+1]=(v>>8)&255;}
 const seed=seedFromWav(wav);assert.ok(/^[0-9a-f]{8}$/.test(seed));
 assert.equal(seedFromWav(wav),seed);
 assert.equal(hashSeed('abc'),hashSeed('abc'));
});

function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}