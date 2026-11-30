# P2「火」「云」内容生产管线 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立火/云卡面「AI 生成候选→人工台账校对→approved 单向晋级→任务包+网站双发布」管线，并把板端卡面从编译期常量改为任务包数据通道（缺失回退，免烧录轮换）。

**Architecture:** 纯函数库 `scripts/stack-cards-lib.mjs` 承载校验与文本重写；`generate-stack-cards.mjs`（读 FreeNote 低敏批次，调 AI_GATEWAY，产 pending 候选）与 `promote-stack-cards.mjs`（只灌 approved，重写 chars.js 数据段＋写权威文件＋发队列）两个入口脚本；固件 v14 在 `refreshCards()` 把 `taskDoc["stackCards"]` 装入动态卡池，`Display.cpp` 字堆元数据经 `setStackMeta()` 注入实现单源化。

**Tech Stack:** Node 原生 fetch（AI_GATEWAY `/api/v1/chat/completions`，同 server/index.js:41-47）、node:test、ArduinoJson v7、ESP32-S3（PlatformIO）。

**边界（覆盖技能默认流程）：不 commit；attempt14 烧录须用户另行授权；FreeNote 批次须会话确认；AI_GATEWAY 先小批量（火 2＋云 1）；不擦 LittleFS、不碰 outbox、测试脚本对真板只读。**

**事实基线（写计划前已核实）：**
- 板卡结构 `struct Card{name,imagine,fact,question}`（firmware/src/main.cpp:13）——板端**不渲染 act**，act 是网站专用字段。
- 卡池 `CARD_POOLS={wind,fire,cloud,water,wave,light}`、`CARD_COUNTS={8,6,3,3,3,3}`（main.cpp:20-21）——**火 6 张、云 3 张**；`islandSeen` 是 `uint8_t` 位图（1<<id），单字上限 8 张。
- `showIsland`（main.cpp:35-40）/`drawIsland`（:41-43）消费 CARD_COUNTS/CARD_POOLS；`enterChar`（:45）非 atlas 字进岛。
- Display.cpp:234-236 `STACK_CHARS/STACK_PINYIN/STACK_WHISPER` 是 main.cpp `CHARS[]`（:12）的第二份硬编码；`blitGlyph`（:228）渲染字形。
- 领包链：`Network.cpp fetchTask`（:88-97）校验 `schema=="nature-atom.task.v1"&&pages.size()==3&&id` 后 `saveJson("/task.json",d);taskDoc=d`（stateLock 内）→ **只加字段不动 schema 即可透明通过**；启动时 `loadJson("/task.json",taskDoc)`（main.cpp:157）。
- `server/data/queueStore.js` 持久化队列；`GET /api/device/:code/task` 返回 pack 原文。
- AI 调用范式：`${AI_GATEWAY_BASE_URL}/api/v1/chat/completions`，model=`NATURE_ATOM_MODEL||'openai/gpt-5.6-luna'`，`response_format:{type:'json_object'}`（server/index.js:15,41-47）；`server/.env` 用 `process.loadEnvFile` 加载（:10）。
- 网站卡 `src/chars.js:27-40` `FIRE_CARDS/CLOUD_CARDS`，结构 `{id,name,imagine,fact,act,question}`；`chars.test.js:15-18` 断言 counts（fire 6/cloud 3）与字段长度（imagine≤40/fact≤60/act≤48/question≤30）——promote 级预算（spec §2）更严，两者不冲突。
- `scripts/gen-board-preview.mjs` 不引用 chars.js（已 grep 核实）——chars.js 数据轮换**无需**重生成预览。
- `scripts/make-board-pack.mjs`：storyPack→POST `/api/device/queue`，输出 `{code,taskId,flags,expiresAt}`。

---

### Task 1: 卡片校验器与共享库骨架（stack-cards-lib.mjs）

**Files:**
- Create: `scripts/stack-cards-lib.mjs`
- Create: `tests/stackPipeline.test.js`

- [ ] **Step 1: 写失败测试**

```js
// tests/stackPipeline.test.js
import {test} from 'node:test';import assert from 'node:assert/strict';
import {validateCard,revalidateCard,approvedCards,rewriteCharsData,toBoardChars} from '../scripts/stack-cards-lib.mjs';
import {readFileSync} from 'node:fs';

const ok={char:'火',name:'热量研究员',imagine:'火星闪一下就不见，像眨眼的星。',fact:'火星小、散热快，温度掉到燃点以下就熄。',act:'看图：火星和烛火，谁撑得久？',question:'火星为什么也要远离？',sources:['freenote-2026-11-21-batch1']};

test('validateCard 合格卡通过并回填 id',()=>{const c=validateCard({...ok},'fire',1,'20261121b1');assert.equal(c.id,'fire-20261121b1-1');assert.equal(c.status,'pending');});
test('revalidateCard 只验不改（保留原 id/status）',()=>{const a={...ok,id:'f1',status:'approved'};const r=revalidateCard(a);assert.equal(r.id,'f1');assert.equal(r.status,'approved');});
test('validateCard 超长/缺字段/缺来源拒绝',()=>{
 assert.throws(()=>validateCard({...ok,fact:'长'.repeat(35)},'fire',1,'b'),'fact 超长');
 assert.throws(()=>validateCard({...ok,fact:undefined},'fire',1,'b'),'缺 fact');
 assert.throws(()=>validateCard({...ok,sources:[]},'fire',1,'b'),'sources 空');
 assert.throws(()=>validateCard({...ok,name:'七个字的名字'},'fire',1,'b'),'name 超长');
});
test('approvedCards 只收 approved 且保留顺序',()=>{
 const a={...ok,id:'f1',status:'approved'},p={...ok,id:'f2',status:'pending'},r={...ok,id:'f3',status:'rejected',reviewNote:'事实存疑'};
 const out=approvedCards([p,a,r]);assert.deepEqual(out.map(c=>c.id),['f1']);});
test('toBoardChars 输出板端四字段结构（不含 act）',()=>{
 const b=toBoardChars([{...ok,id:'f1',status:'approved'}],[{...ok,char:'云',name:'云被子',id:'c1',status:'approved'}]);
 assert.deepEqual(b,[{ch:'火',cards:[{name:ok.name,imagine:ok.imagine,fact:ok.fact,question:ok.question}]},{ch:'云',cards:[{name:'云被子',imagine:ok.imagine,fact:ok.fact,question:ok.question}]}]);});
test('rewriteCharsData 只替换标记段且幂等',()=>{
 const src='// head\n// CARD-DATA-BEGIN\nexport const FIRE_CARDS=[];\nexport const CLOUD_CARDS=[];\n// CARD-DATA-END\nexport const CHAR_CARDS={wind:[],fire:FIRE_CARDS,cloud:CLOUD_CARDS};\n';
 const out1=rewriteCharsData(src,[{...ok,id:'f1',status:'approved'}],[]);
 assert.match(out1,/export const FIRE_CARDS=\[\{id:'f1'/);assert.match(out1,/CARD-DATA-BEGIN/);
 assert.doesNotMatch(out1,/export const CHAR_CARDS=\[\{id/,'标记外内容不动');
 const out2=rewriteCharsData(out1,[{...ok,id:'f1',status:'approved'}],[]);
 assert.equal(out1,out2,'幂等');});
test('rewriteCharsData 缺标记直接失败',()=>{assert.throws(()=>rewriteCharsData('no markers',[],[]),'缺 CARD-DATA 标记');});
test('chars.js 已含 CARD-DATA 标记对',()=>{
 const src=readFileSync(new URL('../src/chars.js',import.meta.url),'utf8');
 assert.match(src,/\/\/ CARD-DATA-BEGIN/);assert.match(src,/\/\/ CARD-DATA-END/);});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/stackPipeline.test.js`
Expected: FAIL（Cannot find module scripts/stack-cards-lib.mjs；Task 2 前最后一个测试也 FAIL——标记对尚未加）

- [ ] **Step 3: 实现共享库**

```js
// scripts/stack-cards-lib.mjs
// 「火」「云」卡面管线共享纯函数（P2，spec 2026-11-21-fire-cloud-content-pipeline-design.md §2/§6）。
// 校验预算为 promote 级（严于 chars.test.js 的站点级上限），超长即拒——错一句不上屏。
export const BUDGETS={name:6,imagine:30,fact:34,act:28,question:16};
export const COUNTS={fire:6,cloud:3}; // 与 CARD_COUNTS（固件）和 chars.test.js counts 同源，发布时必须维持

export function validateCard(c,char,seq,batchId){
 revalidateCard(c);
 return {...c,id:`${char}-${batchId}-${seq}`,char,status:'pending'};
}
// 二次校验：只验不改——保留候选原 id 与 status（promote 用于校对后可能被人工改过文案的卡）
export function revalidateCard(c){
 for(const k of ['name','imagine','fact','act','question'])
  if(typeof c[k]!=='string'||!c[k].trim())throw new Error(`缺字段 ${k}`);
 for(const [k,n] of Object.entries(BUDGETS))
  if(c[k].length>n)throw new Error(`${k} 超长（${c[k].length}>${n}）`);
 if(!Array.isArray(c.sources)||c.sources.length===0)throw new Error('sources 为空，不可溯源');
 return c;
}
export function approvedCards(all){return all.filter(c=>c&&c.status==='approved');}
export function toBoardChars(fireApproved,cloudApproved){
 const g=(ch,cs)=>({ch,cards:cs.map(c=>({name:c.name,imagine:c.imagine,fact:c.fact,question:c.question}))});
 return [g('火',fireApproved),g('云',cloudApproved)];
}
export function cardJsLine(char,constName,cards){
 const body=cards.map(c=>` {id:${JSON.stringify(c.id)},name:${JSON.stringify(c.name)},imagine:${JSON.stringify(c.imagine)},fact:${JSON.stringify(c.fact)},act:${JSON.stringify(c.act)},question:${JSON.stringify(c.question)}}`).join(',\n');
 return `export const ${constName}=[\n${body}\n];`;
}
export function rewriteCharsData(src,fireApproved,cloudApproved){
 const begin='// CARD-DATA-BEGIN',end='// CARD-DATA-END';
 const i=src.indexOf(begin),j=src.indexOf(end);
 if(i<0||j<0||j<i)throw new Error('src/chars.js 缺 CARD-DATA 标记对，拒绝重写');
 const inner=cardJsLine('fire','FIRE_CARDS',fireApproved)+'\n'+cardJsLine('cloud','CLOUD_CARDS',cloudApproved)+'\n';
 return src.slice(0,i+begin.length)+'\n'+inner+src.slice(j);
}
```

- [ ] **Step 4: 给 chars.js 加标记对（不改任何卡内容）**

`src/chars.js` 第 27 行 `export const FIRE_CARDS=[` 之前插入 `// CARD-DATA-BEGIN`，第 40 行 `];`（CLOUD_CARDS 结尾）之后插入 `// CARD-DATA-END`。夹在标记内的只有 FIRE_CARDS 与 CLOUD_CARDS 两个导出；WIND/WATER/WAVE/LIGHT 与 shuffleBag/nextDraw 逻辑不动。文件头追加一行注释：`// FIRE_CARDS/CLOUD_CARDS 数据段由 scripts/promote-stack-cards.mjs 重写（CARD-DATA 标记内），勿手改。`

- [ ] **Step 5: 跑测试确认通过**

Run: `node --test tests/stackPipeline.test.js`
Expected: 7 pass / 0 fail

---

### Task 2: FreeNote 低敏批次确认门（generate 前置）

**Files:**
- Create: `server/data/freenote-corpus/.gitkeep`（目录占位）
- Modify: `scripts/stack-cards-lib.mjs`（追加 readCorpus）

- [ ] **Step 1: 写失败测试（追加到 tests/stackPipeline.test.js）**

```js
import {readCorpus} from '../scripts/stack-cards-lib.mjs';
test('readCorpus 未确认批次拒绝',()=>{
 const unconfirmed={id:'freenote-20261121-b1',confirmedByAdult:false,signals:[{tag:'鸟',note:'x'}]};
 assert.throws(()=>readCorpus(unconfirmed),'批次未确认');
});
test('readCorpus 确认批次返回 id+文本（≤800 字）',()=>{
 const c=readCorpus({id:'freenote-20261121-b1',confirmedByAdult:true,signals:[{tag:'迁徙',note:'娃对雁阵队形好奇'}]});
 assert.equal(c.id,'freenote-20261121-b1');assert.match(c.text,/迁徙: 娃对雁阵队形好奇/);assert.ok(c.text.length<=800);
});
```

- [ ] **Step 2: 跑测试确认失败** — `node --test tests/stackPipeline.test.js` → readCorpus 未导出 FAIL

- [ ] **Step 3: 实现（追加到 stack-cards-lib.mjs）**

```js
// FreeNote 低敏批次三步门的最后一步（spec §4）：MCP 只读拉取→落 batch JSON→成人本机确认（confirmedByAdult）。
// 原始口述永不进批次文件；这里只收低敏标签与释义。
export function readCorpus(batch){
 if(!batch||batch.confirmedByAdult!==true)throw new Error('FreeNote 批次未经成人确认（confirmedByAdult!==true），拒读');
 if(!batch.id||!Array.isArray(batch.signals))throw new Error('批次缺 id/signals');
 const text=batch.signals.map(s=>`${s.tag}: ${s.note}`).join('\n').slice(0,800);
 return {id:batch.id,text};
}
```

- [ ] **Step 4: 跑测试确认通过** — `node --test tests/stackPipeline.test.js` → 9 pass / 0 fail

---

### Task 3: 生成器 generate-stack-cards.mjs

**Files:**
- Create: `scripts/generate-stack-cards.mjs`
- Modify: `tests/stackPipeline.test.js`（追加生成器纯函数测试）

- [ ] **Step 1: 写失败测试**

```js
import {buildMessages,parseAiCards} from '../scripts/generate-stack-cards.mjs';
test('buildMessages 含口吻规范与红线',()=>{
 const m=buildMessages('火',3,['风的侦察员','空气建筑师'],'迁徙: 娃对雁阵好奇');
 assert.match(m[0].content,/不伪造鸟种/);assert.match(m[0].content,/不逐字复制/);
 assert.match(m[0].content,/name≤6/);assert.match(m[1].content,/风的侦察员/);assert.match(m[1].content,/迁徙: 娃对雁阵好奇/);
});
test('parseAiCards 剥围栏并取数组',()=>{
 const raw='```json\n{"cards":[{"name":"测试卡","imagine":"a","fact":"b","act":"c","question":"d","sourceNote":"e"}]}\n```';
 assert.equal(parseAiCards(raw).length,1);
 assert.throws(()=>parseAiCards('{"cards":{}}'),'非数组');
});
```

- [ ] **Step 2: 跑测试确认失败** — 模块不存在 FAIL

- [ ] **Step 3: 实现生成器**

```js
// 「火」「云」候选卡面生成器（P2 管线，spec §1/§3/§4）。
// 用法: node scripts/generate-stack-cards.mjs --corpus server/data/freenote-corpus/batch-YYYYMMDD.json [--fire 2] [--cloud 1]
// 读 server/.env AI_GATEWAY_*；候选写 server/data/card-candidates/{fire,cloud}.json（status=pending）。
// 校验全过才落盘——API 失败或超长不产半截候选（spec §8，管线不静默降级）。生成≠发布。
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {validateCard,readCorpus} from './stack-cards-lib.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
try{process.loadEnvFile(path.join(root,'server/.env'));}catch{}
const intArg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>=0?Math.max(0,parseInt(process.argv[i+1],10)||0):d;};

export function buildMessages(char,count,existingNames,corpusText){
 return [
  {role:'system',content:`你是"自然原子相机"亲子观鸟板字堆游戏的卡面写手。中文，面向6至9岁孩子与同行大人，主题字「${char}」，共写 ${count} 张全新卡面。
口吻规范：①imagine 用自然视角第一人称想象，去教育感、不说教；②fact 必须是可查证的自然事实或身边可观察现象，不伪造鸟种与数据；③act 是与大人一起安全完成的小动作，涉及火/热时保留"不点火、不触摸"类安全边界；④question 是开放想象钩子，不是测验题；⑤可呼应语料信号里的季节/地点/兴趣，但不得虚构孩子的经历。
字段长度（全角计）：name≤6、imagine≤30、fact≤34、act≤28、question≤16。
红线：不逐字复制参考卡与语料原文；每张卡 sourceNote 写明依据（语料标签或常识事实类型）。
返回JSON {"cards":[{"name":"...","imagine":"...","fact":"...","act":"...","question":"...","sourceNote":"..."}]}。`},
  {role:'user',content:`主题字：${char}\n已有卡名（避免重复与换汤不换药）：${JSON.stringify(existingNames)}\nFreeNote 低敏语料信号（只吸收主题与兴趣，不复制原话）：\n${corpusText}\n请写 ${count} 张全新卡面。`}
 ];
}
export function parseAiCards(raw){
 const json=JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g,''));
 if(!Array.isArray(json.cards)||!json.cards.length)throw new Error('AI 返回 cards 非数组');
 return json.cards;
}
async function callAi(messages){
 const base=process.env.AI_GATEWAY_BASE_URL.replace(/\/$/,'');
 const r=await fetch(`${base}/api/v1/chat/completions`,{method:'POST',signal:AbortSignal.timeout(30000),
  headers:{'Content-Type':'application/json',Authorization:`Bearer ${process.env.AI_GATEWAY_API_KEY}`},
  body:JSON.stringify({model:process.env.NATURE_ATOM_MODEL||'openai/gpt-5.6-luna',max_tokens:1200,temperature:.6,response_format:{type:'json_object'},messages})});
 if(!r.ok)throw new Error(`AI_GATEWAY ${r.status}: ${await r.text()}`);
 const data=await r.json();
 return data.choices?.[0]?.message?.content||'';
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 if(!process.env.AI_GATEWAY_API_KEY||!process.env.AI_GATEWAY_BASE_URL){console.error('缺 AI_GATEWAY_API_KEY/AI_GATEWAY_BASE_URL（server/.env）');process.exit(1);}
 const cp=process.argv[process.argv.indexOf('--corpus')+1];
 if(!cp){console.error('用法: node scripts/generate-stack-cards.mjs --corpus server/data/freenote-corpus/batch-X.json [--fire 2] [--cloud 1]');process.exit(1);}
 const corpus=readCorpus(JSON.parse(readFileSync(path.join(root,cp),'utf8')));
 const jobs=[['fire','火',intArg('fire',2)],['cloud','云',intArg('cloud',1)]].filter(j=>j[2]>0);
 const dir=path.join(root,'server/data/card-candidates');mkdirSync(dir,{recursive:true});
 for(const [slug,ch,count] of jobs){
  const fp=path.join(dir,`${slug}.json`);
  const existing=existsSync(fp)?JSON.parse(readFileSync(fp,'utf8')):[];
  const names=[...new Set(existing.map(c=>c.name))];
  const raw=await callAi(buildMessages(ch,count,names,corpus.text));
  const cards=parseAiCards(raw); // 全部校验通过才写（任一失败 throw，不产半截候选）
  const fresh=cards.map((c,i)=>validateCard({...c,sources:[corpus.id]},slug,i+1,corpus.id.replace(/^freenote-/,'')));
  const merged=[...existing,...fresh];
  writeFileSync(fp,JSON.stringify(merged,null,1)+'\n');
  console.log(`${ch}: +${fresh.length} 张候选（pending）→ ${path.relative(root,fp)}，共 ${merged.length} 张`);
 }
}
```

- [ ] **Step 4: 跑测试确认通过** — `node --test tests/stackPipeline.test.js` → 11 pass / 0 fail（不真调 API）

---

### Task 4: make-board-pack.mjs 注入 stackCards（重构出可测入口）

**Files:**
- Modify: `scripts/make-board-pack.mjs`（全文重写，见下）
- Modify: `tests/stackPipeline.test.js`（追加注入测试）

- [ ] **Step 1: 写失败测试**

```js
import {buildPack} from '../scripts/make-board-pack.mjs';
test('buildPack 可注入 stackCards 且保留 schema/flags',()=>{
 const p1=buildPack();assert.ok(p1.schema);assert.ok(p1.flags.length);assert.equal(p1.stackCards,undefined);
 const p2=buildPack({stackCards:[{ch:'火',cards:[{name:'a',imagine:'b',fact:'c',question:'d'}]}]});
 assert.equal(p2.stackCards.length,1);assert.equal(p2.schema,p1.schema);
 assert.ok(p2.pages.length===3,'领包校验 Network.cpp:90 要求 pages=3');
});
```

- [ ] **Step 2: 跑测试确认失败** — buildPack 未导出 FAIL

- [ ] **Step 3: 重写 make-board-pack.mjs（全文）**

```js
// 生成新版今日观鸟任务包（12 航段鸟语内容）并创建新队列。
// 用法: node scripts/make-board-pack.mjs [SERVER_BASE]
// 若存在 server/data/stack-cards-approved.json（promote 产物），自动注入 pack.stackCards（v14 板端数据通道）。
// 输出: { code, taskId, flags, stackCards, expiresAt } —— code 用于 repack / 板子配网 JSON，只含连接码不含密码。
import {THEME,nodeById,storyPack} from '../src/storyEngine.js';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function buildPack({stackCards}={}){
 const pack=storyPack(nodeById(THEME.entry),{city:'家庭'},[]);
 if(stackCards)pack.stackCards=stackCards;
 return pack;
}
export async function postQueue(pack,base){
 const res=await fetch(base+'/api/device/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});
 if(!res.ok)throw new Error(`创建队列失败: ${res.status} ${await res.text()}`);
 return res.json();
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const base=(process.argv[2]||process.env.SERVER||'http://127.0.0.1:5173').replace(/\/+$/,'');
 const ap=path.join(root,'server/data/stack-cards-approved.json');
 const stackCards=existsSync(ap)?JSON.parse(readFileSync(ap,'utf8')).chars:undefined;
 const pack=buildPack({stackCards});
 const j=await postQueue(pack,base);
 console.log(JSON.stringify({code:j.code,taskId:pack.id,flags:pack.flags.length,
  stackCards:stackCards?stackCards.reduce((n,g)=>n+g.cards.length,0):0,expiresAt:j.expiresAt},null,1));
}
```

- [ ] **Step 4: 跑测试确认通过** — `node --test tests/stackPipeline.test.js` → 12 pass / 0 fail

---

### Task 5: 发布器 promote-stack-cards.mjs 与校对台账

**Files:**
- Create: `scripts/promote-stack-cards.mjs`
- Create: `docs/review/card-review-ledger.md`

- [ ] **Step 1: 创建台账文件**

```markdown
# 火/云卡面校对台账（P2 管线，spec 2026-11-21-fire-cloud-content-pipeline-design.md §6）

> 每批候选生成与发布各记一行；approved/rejected 状态以 server/data/card-candidates/*.json 的 status 字段为准，本台账是人工过程记录。随「每次汇总必提交」纪律走。

## 2026-11-21 · 管线建立
- 台账创建；候选目录 server/data/card-candidates/；发布器 scripts/promote-stack-cards.mjs。
```

- [ ] **Step 2: 实现发布器**

```js
// 「火」「云」卡面发布器（P2 管线，spec §1/§6）——校对门的结构实现：只有 approved 进包。
// 用法: node scripts/promote-stack-cards.mjs [SERVER_BASE]
// 1) card-candidates/{fire,cloud}.json 取 status==='approved'，二次校验＋张数门（火 6/云 3，与固件 CARD_COUNTS、chars.test.js counts 同源）
// 2) 重写 src/chars.js CARD-DATA 标记段；写 server/data/stack-cards-approved.json
// 3) buildPack 注入 → postQueue 发队列（板子连网领取即换，免烧录）
// 4) 台账 docs/review/card-review-ledger.md 追加发布记录
import {readFileSync,writeFileSync,existsSync,appendFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateCard,revalidateCard,approvedCards,toBoardChars,rewriteCharsData,COUNTS} from './stack-cards-lib.mjs';
import {buildPack,postQueue} from './make-board-pack.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base=(process.argv[2]||process.env.SERVER||'http://127.0.0.1:5173').replace(/\/+$/,'');
const load=slug=>existsSync(path.join(root,`server/data/card-candidates/${slug}.json`))?JSON.parse(readFileSync(path.join(root,`server/data/card-candidates/${slug}.json`),'utf8')):[];
const fireAll=load('fire'),cloudAll=load('cloud');
const fireApproved=approvedCards(fireAll),cloudApproved=approvedCards(cloudAll);
if(!fireApproved.length&&!cloudApproved.length){console.error('没有 approved 候选。先在校对台账流程里把卡的 status 改为 approved。');process.exit(1);}
// 二次校验（校对时可能改过文案）：只验不改——超长/缺字段即退出；rejected/pending 留在候选文件不动
const revalidate=approved=>approved.map(c=>revalidateCard(c));
let fire,cloud;
try{fire=revalidate(fireApproved);cloud=revalidate(cloudApproved);}catch(e){console.error('二次校验失败：',e.message);process.exit(1);}
// 张数门：两字必须齐备且与 COUNTS 同源（火 6/云 3）——chars.js 数据段整体重写，单字发布会清空另一字现役卡
for(const [slug,cs] of [['fire',fire],['cloud',cloud]])
 if(cs.length!==COUNTS[slug]){console.error(`${slug} approved ${cs.length} 张 ≠ 需要的 ${COUNTS[slug]} 张（固件 CARD_COUNTS/chars.test.js counts 同源）；不足请补生成或把现役卡标记 approved`);process.exit(1);}
// 发布
const chars=toBoardChars(fire,cloud);
writeFileSync(path.join(root,'src/chars.js'),rewriteCharsData(readFileSync(path.join(root,'src/chars.js'),'utf8'),fire,cloud));
const promotedAt=new Date().toISOString();
writeFileSync(path.join(root,'server/data/stack-cards-approved.json'),JSON.stringify({promotedAt,chars},null,1)+'\n');
const pack=buildPack({stackCards:chars});
const j=await postQueue(pack,base);
appendFileSync(path.join(root,'docs/review/card-review-ledger.md'),
 `\n## ${promotedAt} · 批次发布\n- 队列 code: ${j.code}；taskId: ${pack.id}\n- 火 ${fire.length} 张 / 云 ${cloud.length} 张（approved，候选见 server/data/card-candidates/）\n- 领取状态: 待板子连网（GET /api/device/:code/task）\n`);
console.log(`发布完成：code=${j.code} taskId=${pack.id} 火 ${fire.length}/云 ${cloud.length}；板子连网后自动领取`);
```

- [ ] **Step 3: 冒烟验证（不起 server，只走本地分支）**

Run: `node scripts/promote-stack-cards.mjs http://127.0.0.1:59999`（无 approved 时）
Expected: `没有 approved 候选…` 退出码 1，不写任何文件——校对门默认关闭态验证。

---

### Task 6: 固件 v14——stackCards 数据通道（main.cpp + Runtime.h + Network.cpp）

**Files:**
- Modify: `firmware/src/main.cpp`（:28 后插刷新与取卡函数；:35-43 改造；:157 后调用）
- Modify: `firmware/src/Runtime.h`（跨文件声明）
- Modify: `firmware/src/Network.cpp:95-96`（领新包后刷新）

- [ ] **Step 1: Runtime.h 加声明**（在 popScreen/detailScreen 等 cross-module 屏幕函数声明旁）

```cpp
void setStackMeta(int i,const char* ch,const char* py,const char* wh); // v14：字堆元数据注入（Display 同源化）
void refreshCards(); // v14：taskDoc stackCards → 动态卡池（缺失回退内置常量，H19）
```

- [ ] **Step 2: main.cpp :28（islandSeen/islandBag 声明行）之后插入**

```cpp
// v14（H19）：任务包 stackCards 数据通道。taskDoc["stackCards"]=[{ch:"火",cards:[{name,imagine,fact,question}…]}…]
// 有包数据→动态卡池（≤8 张＝islandSeen 位图上限）；缺失/残缺→回退 CARD_POOLS 编译期常量（旧包永远可玩）。
// 板端不渲染 act（Card 四字段），act 仅供网站。换包时重置该字的逛卡进度，索引空间与新卡池对齐。
static String rcName[6][8],rcImagine[6][8],rcFact[6][8],rcQuestion[6][8];static int rcCount[6]={0,0,0,0,0,0};
void refreshCards(){
 xSemaphoreTake(stateLock,portMAX_DELAY);
 for(int ci=0;ci<6;ci++)rcCount[ci]=0;
 JsonArray sc=taskDoc["stackCards"].as<JsonArray>();
 for(JsonObject g:sc){
  const char* ch=g["ch"]|"";int ci=-1;for(int i=0;i<6;i++)if(!strcmp(CHARS[i].ch,ch)){ci=i;break;}
  if(ci<0)continue;
  int n=0;for(JsonObject c:g["cards"].as<JsonArray>()){
   if(n>=8)break;String nm=c["name"]|"";if(nm.isEmpty())continue;
   rcName[ci][n]=nm;rcImagine[ci][n]=c["imagine"]|"";rcFact[ci][n]=c["fact"]|"";rcQuestion[ci][n]=c["question"]|"";n++;}
  if(n>0){rcCount[ci]=n;islandSeen[ci]=0;islandBagLen[ci]=0;islandLast[ci]=-1;islandDone[ci]=false;}
 }
 xSemaphoreGive(stateLock);
}
static int cardCount(int ci){return rcCount[ci]>0?rcCount[ci]:CARD_COUNTS[ci];}
static String cardField(int ci,int i,int f){ // f: 0 name 1 imagine 2 fact 3 question
 if(rcCount[ci]>0){String* tab[4]={rcName[ci],rcImagine[ci],rcFact[ci],rcQuestion[ci]};return tab[f][i];}
 const Card& c=CARD_POOLS[ci][i];const char* tab[4]={c.name,c.imagine,c.fact,c.question};return tab[f];
}
```

- [ ] **Step 3: showIsland/drawIsland 改走 cardCount/cardField（main.cpp:35-43）**

```cpp
static void showIsland(){view=ISLAND;int n=cardCount(islandChar);int seen=0;for(int i=0;i<n;i++)if(islandSeen[islandChar]&(1<<i))seen++;
 if(islandDone[islandChar]){screen(String(CHARS[islandChar].ch)+"岛，逛到底了",String(n)+" 张卡都见过了。换个字逛，或再逛一遍——卡会重新洗。","中键回字堆 下键再逛一遍");return;}
 int id=islandLast[islandChar];
 String body=String(CHARS[islandChar].stance)+"\n"+cardField(islandChar,id,1)+"\n"+cardField(islandChar,id,2)+"\n问："+cardField(islandChar,id,3);
 if(seen==n)body+="\n都见过了：中键看结尾";
 screen(String(CHARS[islandChar].ch)+"岛 "+String(seen)+"/"+String(n)+" · "+cardField(islandChar,id,0),body,"中键换卡 上键回字堆");}
static void drawIsland(){int n=cardCount(islandChar);int seen=0;for(int i=0;i<n;i++)if(islandSeen[islandChar]&(1<<i))seen++;
 if(seen==n){islandDone[islandChar]=true;showIsland();return;}
 if(islandBagLen[islandChar]==0)shuffleInto(islandBag[islandChar],islandBagLen[islandChar],n,islandLast[islandChar]);int id=islandBag[islandChar][--islandBagLen[islandChar]];islandLast[islandChar]=id;islandSeen[islandChar]|=1<<id;showIsland();}
```

- [ ] **Step 4: setup() :157 之后调用刷新**

```cpp
 if(storageReady){loadJson("/task.json",taskDoc);loadJson("/outbox.json",outbox);JsonDocument local;if(loadJson("/local.json",local)){localTitle=local["title"].as<String>();localBody=local["body"].as<String>();}}if(!outbox.is<JsonArray>())outbox.to<JsonArray>();
 refreshCards(); // v14：/task.json 若带 stackCards 则装动态卡池（无则全回退内置）
```

- [ ] **Step 5: Network.cpp fetchTask 领新包后刷新（:95 give 之后、:96 if(ok) 之前）**

```cpp
 xSemaphoreGive(stateLock);
 if(ok&&!same)refreshCards(); // v14：新包带 stackCards 时刷新卡池（give 之后调用，避免锁内重入）
```

---

### Task 7: Display.cpp 字堆元数据同源化（setStackMeta）

**Files:**
- Modify: `firmware/src/Display.cpp:233-252`

- [ ] **Step 1: 删除三份硬编码常量（:234-236），替换为注入存储**

```cpp
// v14：字堆三表面元数据由 main 注入（CHARS 单源），删除第二份硬编码（H19 同源化）。
static char stackGlyph[3][8];static char stackPyBuf[3][16];static String stackWhBuf[3];
void setStackMeta(int i,const char* ch,const char* py,const char* wh){
 if(i<0||i>2)return;snprintf(stackGlyph[i],sizeof(stackGlyph[i]),"%s",ch);
 snprintf(stackPyBuf[i],sizeof(stackPyBuf[i]),"%s",py);stackWhBuf[i]=wh;
}
```

- [ ] **Step 2: renderStack :242 改用注入字形**

`blitGlyph(paper,STACK_CHARS[i],x+34,y+51,2);` → `blitGlyph(paper,stackGlyph[i],x+34,y+51,2);`

- [ ] **Step 3: renderPop :249-251 改用注入数据**

```cpp
 blitGlyph(paper,stackGlyph[idx],24,52,8); // 192px 大字
 font.setCursor(96,272);font.print(stackPyBuf[idx]);
 font.setCursor(72,302);font.print(stackWhBuf[idx]);
```

- [ ] **Step 4: main.cpp setup() 注入（stateLock 创建之后任意位置，建议 :159 Wire.begin 前）**

```cpp
 for(int i=0;i<3;i++)setStackMeta(i,CHARS[i].ch,CHARS[i].pinyin,CHARS[i].whisper); // v14：字堆元数据单源注入
```

---

### Task 8: 版本号 v14 与测试断言

**Files:**
- Modify: `firmware/include/Board.h`（`FW_VERSION` "v13"→"v14"，注释加 v14 说明）
- Modify: `tests/displayLayout.test.js`（追加 v14 断言）

- [ ] **Step 1: 写失败断言（先读 displayLayout.test.js 顶部 helper，按其模式取 main/display/network 源码字符串；若无 network helper 则仿照新增）**

```js
test('v14 字堆卡面任务包通道＋回退（H19）',()=>{
 assert.match(main,/taskDoc\["stackCards"\]/,'读包数据');
 assert.match(main,/void refreshCards\(\)/,'刷新函数');
 assert.match(main,/rcCount\[ci\]>0\?rcCount\[ci\]:CARD_COUNTS\[ci\]/,'回退是默认路径');
 assert.match(network,/if\(ok&&!same\)refreshCards\(\);/,'领新包后刷新（give 之后，避免锁内重入）');
});
test('v14 Display 字堆元数据同源化',()=>{
 assert.doesNotMatch(display,/static const char\* STACK_CHARS\[/,'第二份硬编码已删');
 assert.match(display,/void setStackMeta\(int i,const char\* ch,const char\* py,const char\* wh\)/);
 assert.match(main,/setStackMeta\(i,CHARS\[i\]\.ch,CHARS\[i\]\.pinyin,CHARS\[i\]\.whisper\)/,'main 注入单源');
});
```

- [ ] **Step 2: 跑测试确认失败** — `node --test tests/displayLayout.test.js` → v14 两测 FAIL

- [ ] **Step 3: 改 Board.h FW_VERSION="v14"**

- [ ] **Step 4: 跑测试确认通过** — `node --test tests/displayLayout.test.js` → 全绿

---

### Task 9: 编译与全量验证

- [ ] **Step 1: 固件编译** — Run: `pio run -e esp32s3`（在 firmware/ 或项目根，按现有习惯）。Expected: SUCCESS，app 镜像 ≈2.1MB（新增代码量级 KB 级，无位图增量）
- [ ] **Step 2: 栈帧核对** — Run: `python3 scripts/elf-stack-frames.py`（按既有用法）。Expected: `Journey::begin()` 3904/4096 不变（本轮未触 Journey）；记录 refreshCards 无独立断言（在 setup/networkTask 既有栈内运行）
- [ ] **Step 3: 全量测试** — Run: `npm test`。Expected: 全绿（207＋新增）；若 chars.test.js/board-preview.test.js 有断言因标记注释行号偏移失败，修断言为 v14 事实（修断言不修事实）

---

### Task 10: 首批小批量真生成＋校对＋发布（GATED：用户在场）

- [ ] **Step 1: FreeNote 低敏批次**——会话内经 PatchX MCP 只读拉兴趣标签/摘要，整理为 `server/data/freenote-corpus/batch-20261121.json`（结构 `{id:"freenote-20261121-b1",createdAt,confirmedByAdult:false,signals:[{tag,note}]}`，无原话），**会话里给用户过目→用户确认后把 confirmedByAdult 改 true**。未确认不进 Step 2。
- [ ] **Step 2: 小批量生成** — Run: `node scripts/generate-stack-cards.mjs --corpus server/data/freenote-corpus/batch-20261121.json --fire 2 --cloud 1`。Expected: 火 +2、云 +1 张 pending 候选
- [ ] **Step 3: 台账校对**——候选逐张贴给用户（name/imagine/fact/act/question＋sourceNote）；用户逐张批准/驳回/改词；按用户结论改 status 与 reviewNote。approved 凑齐火 6/云 3（不足则补生成或沿用现役卡）
- [ ] **Step 4: 发布** — Run: `node scripts/promote-stack-cards.mjs`（dev server 需运行）。Expected: 输出 code/taskId；chars.js CARD-DATA 段更新；台账追加发布行
- [ ] **Step 5: 网站目视** — 浏览器打开本地站字堆火/云岛，确认新卡面渲染（无预览重生成需要，已核实 gen-board-preview.mjs 不读 chars.js）

---

### Task 11: attempt14 烧录门链（STOP——须用户另行授权后执行）

- [ ] 按既有五段门链执行（previous=attempt13，baseline=attempt13-manifest-after.json）：读前 16MB 全盘只读读盘→manifest→write-attempt14.py（app-only 0x10000，绝不擦 LittleFS）→写后读回三 true→observe 180s（`READY fw=v14`＋`SCREEN kind=1 idx=0` 门）。脚本从 attempt13 套件 sed 派生时**大小写都要替换**（attempt13 教训：末行 "ATTEMPT13" 大写残留）。
- [ ] 板端取证：串口观察无 stackCards 包时的回退路径（现役队列无 stackCards → rcCount 全 0 → 内置卡面，行为与 v13 一致）；发布新队列后板子连网领取，EXPORT_TASK 或行为观察确认动态卡池生效。

### Task 12: 文档回填＋记忆＋交付总结

- [ ] `docs/firmware-versions.md`：v14/attempt14 行（sha 回填）＋核对方法 v14 化
- [ ] `docs/hardware-memo-2026-11-21.md`：H19 状态改「已实现（v14）」＋更新记录
- [ ] `docs/superpowers/specs/2026-11-21-fire-cloud-content-pipeline-design.md` §5 笔误修正：火 8→6（CARD_COUNTS={8,6,3,…}，fire=6）
- [ ] 项目记忆 `p2-fire-cloud-pipeline-state.md` 追加实施结果
- [ ] 交付总结：软件门全绿证据＋家庭门清单（真板连网领新卡面目视）＋attempt14 授权待决
