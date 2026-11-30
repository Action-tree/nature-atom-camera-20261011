// tests/stackPipeline.test.js
import {test} from 'node:test';import assert from 'node:assert/strict';
import {validateCard,revalidateCard,approvedCards,rewriteCharsData,toBoardChars,readCorpus} from '../scripts/stack-cards-lib.mjs';
import {buildMessages,parseAiCards,chatCompletionsUrl} from '../scripts/generate-stack-cards.mjs';
import {buildPack} from '../scripts/make-board-pack.mjs';
import {readFileSync} from 'node:fs';

const ok={char:'火',name:'热量研究员',imagine:'火星闪一下就不见，像眨眼的星。',fact:'火星小、散热快，温度掉到燃点以下就熄。',act:'看图：火星和烛火，谁撑得久？',question:'火星那么小，为什么也要远离？',sources:['freenote-2026-11-21-batch1']};

test('validateCard 合格卡通过并回填 id',()=>{const c=validateCard({...ok},'fire',1,'20261121b1');assert.equal(c.id,'fire-20261121b1-1');assert.equal(c.status,'pending');});
test('revalidateCard 只验不改（保留原 id/status）',()=>{const a={...ok,id:'f1',status:'approved'};const r=revalidateCard(a);assert.equal(r.id,'f1');assert.equal(r.status,'approved');});
test('validateCard 超长/缺字段/缺来源拒绝',()=>{
 assert.throws(()=>validateCard({...ok,fact:'长'.repeat(35)},'fire',1,'b'),'fact 超长');
 assert.throws(()=>validateCard({...ok,fact:undefined},'fire',1,'b'),'缺 fact');
 assert.throws(()=>validateCard({...ok,sources:[]},'fire',1,'b'),'sources 空');
 assert.throws(()=>validateCard({...ok,name:'七个字的名字啊'},'fire',1,'b'),'name 超长');
});
test('恰好等于预算的字段长度合规',()=>{assert.doesNotThrow(()=>validateCard({...ok,name:'六个字的名字',imagine:'十'.repeat(30),fact:'十'.repeat(34),act:'十'.repeat(28),question:'问'.repeat(16)},'fire',2,'b'));});
test('超过预算一个字即拒绝',()=>{assert.throws(()=>validateCard({...ok,name:'六个字的名字超'},'fire',3,'b'),'name 超长');assert.throws(()=>validateCard({...ok,question:'问'.repeat(17)},'fire',5,'b'),'question 超长');});
test('approvedCards 只收 approved 且保留顺序',()=>{
 const a={...ok,id:'f1',status:'approved'},p={...ok,id:'f2',status:'pending'},r={...ok,id:'f3',status:'rejected',reviewNote:'事实存疑'};
 const out=approvedCards([p,a,r]);assert.deepEqual(out.map(c=>c.id),['f1']);});
test('question 必填：缺问句、空问句、幻想假设问句都要在生成端挡住（校验层管长度与存在性）',()=>{
 assert.throws(()=>validateCard({...ok,question:undefined},'fire',4,'b'),'缺 question');
 assert.throws(()=>revalidateCard({...ok,id:'x',status:'approved',question:''}),'question 空');
 assert.throws(()=>revalidateCard({...ok,id:'x',status:'approved',question:'   '}),'question 全空白');
});
test('toBoardChars 输出板端四字段结构（含 question，不含 act）',()=>{
 const b=toBoardChars([{...ok,id:'f1',status:'approved'}],[{...ok,char:'云',name:'云被子',id:'c1',status:'approved'}]);
 assert.deepEqual(b,[{ch:'火',cards:[{name:ok.name,imagine:ok.imagine,fact:ok.fact,question:ok.question}]},{ch:'云',cards:[{name:'云被子',imagine:ok.imagine,fact:ok.fact,question:ok.question}]}]);
 assert.ok(b.every(g=>g.cards.every(c=>!('act' in c))),'板端数据无 act');});
test('rewriteCharsData 只替换标记段且幂等',()=>{
 const src='// head\n// CARD-DATA-BEGIN\nexport const FIRE_CARDS=[];\nexport const CLOUD_CARDS=[];\n// CARD-DATA-END\nexport const CHAR_CARDS={wind:[],fire:FIRE_CARDS,cloud:CLOUD_CARDS};\n';
 const out1=rewriteCharsData(src,[{...ok,id:'f1',status:'approved'}],[]);
 assert.match(out1,/export const FIRE_CARDS=\[\{id:'f1'/);assert.match(out1,/CARD-DATA-BEGIN/);
 assert.match(out1,/question:'火星那么小，为什么也要远离？'/,'序列化产出 question 字段');
 assert.doesNotMatch(out1,/export const CHAR_CARDS=\[\{id/,'标记外内容不动');
 const out2=rewriteCharsData(out1,[{...ok,id:'f1',status:'approved'}],[]);
 assert.equal(out1,out2,'幂等');});
test('rewriteCharsData 缺标记直接失败',()=>{assert.throws(()=>rewriteCharsData('no markers',[],[]),'缺 CARD-DATA 标记');});
test('rewriteCharsData 产出可被 JS 解析（含引号/换行文案）',async()=>{
 const tricky={...ok,id:'f1',status:'approved',name:"说'不'的风",imagine:'第一行\n第二行',act:"引号'测试"};
 const out=rewriteCharsData('// head\n// CARD-DATA-BEGIN\n// CARD-DATA-END\n// tail\nconst y=1;\n',[tricky],[]);
 const mod=await import('data:text/javascript;base64,'+Buffer.from(out).toString('base64'));
 assert.equal(mod.FIRE_CARDS[0].name,"说'不'的风");
 assert.match(mod.FIRE_CARDS[0].imagine,/第一行 第二行/);
});
test('chars.js 已含 CARD-DATA 标记对',()=>{
 const src=readFileSync(new URL('../src/chars.js',import.meta.url),'utf8');
 assert.match(src,/\/\/ CARD-DATA-BEGIN/);assert.match(src,/\/\/ CARD-DATA-END/);});
test('readCorpus 未确认批次拒绝',()=>{
 const unconfirmed={id:'freenote-20261121-b1',confirmedByAdult:false,signals:[{tag:'鸟',note:'x'}]};
 assert.throws(()=>readCorpus(unconfirmed),'批次未确认');
});
test('readCorpus 确认批次返回 id+文本（≤800 字）',()=>{
 const c=readCorpus({id:'freenote-20261121-b1',confirmedByAdult:true,signals:[{tag:'迁徙',note:'娃对雁阵队形好奇'}]});
 assert.equal(c.id,'freenote-20261121-b1');assert.match(c.text,/迁徙: 娃对雁阵队形好奇/);assert.ok(c.text.length<=800);
});
test('buildMessages 含口吻规范与红线（question＝观察式提问，禁幻想假设）',()=>{
 const m=buildMessages('火',3,['风的侦察员','空气建筑师'],'迁徙: 娃对雁阵好奇');
 assert.match(m[0].content,/不伪造鸟种/);assert.match(m[0].content,/不逐字复制/);
 assert.match(m[0].content,/name≤6/);assert.match(m[0].content,/question≤16/,'字段长度含 question');
 assert.match(m[0].content,/观察\/发现\/对比式提问/,'question 口吻＝观察式');
 assert.match(m[0].content,/禁止幻想假设式提问/,'禁幻想假设');
 assert.doesNotMatch(m[0].content,/不写提问式问句/,'上一轮的矛盾口吻已删');
 assert.match(m[1].content,/风的侦察员/);assert.match(m[1].content,/迁徙: 娃对雁阵好奇/);
});
test('parseAiCards 剥围栏并取数组',()=>{
 const raw='```json\n{"cards":[{"name":"测试卡","imagine":"a","fact":"b","act":"c","question":"d","sourceNote":"e"}]}\n```';
 assert.equal(parseAiCards(raw).length,1);
 assert.throws(()=>parseAiCards('{"cards":{}}'),'非数组');
});

test('buildPack 可注入 stackCards 且保留 schema/flags',()=>{
 const p1=buildPack();assert.ok(p1.schema);assert.ok(p1.flags.length);assert.equal(p1.stackCards,undefined);
 const p2=buildPack({stackCards:[{ch:'火',cards:[{name:'a',imagine:'b',fact:'c',question:'d'}]}]});
 assert.equal(p2.stackCards.length,1);assert.equal(p2.schema,p1.schema);
 assert.ok(p2.pages.length===3,'领包校验 Network.cpp:90 要求 pages=3');
});

test('chatCompletionsUrl 兼容 DashScope compatible-mode 与 AI_GATEWAY 两种 base',()=>{
 assert.equal(chatCompletionsUrl('https://dashscope.aliyuncs.com/compatible-mode/v1'),'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions');
 assert.equal(chatCompletionsUrl('https://dashscope.aliyuncs.com/compatible-mode/'),'https://dashscope.aliyuncs.com/compatible-mode/chat/completions');
 assert.equal(chatCompletionsUrl('https://gw.example.com'),'https://gw.example.com/api/v1/chat/completions');
});
