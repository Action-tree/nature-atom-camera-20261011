# 一屏事实收口＋详情页12幅主图＋回音石图标 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 故事页 fact 一屏读完（去 24 字翻段）、详情页 12 航段主图各自成图（与网站 NodeArt 同源）、陈旧「18」标签清理、回音石换图标、内容钩子化微调、任务包重发、attempt13 烧录上板。

**Architecture:** 固件与预览页同源渲染；主图位图由 Playwright 无头 Chrome 把 SVG 场景栅格化为 1-bit C 数组（编译进固件 rodata，约 230KB，不动 LittleFS）；task.json flags 新增 art 字段驱动详情页选图，旧包缺字段时回退燕鸥线稿。

**Tech Stack:** Node --test（源码 regex 断言）、ESP32-S3 Arduino/PlatformIO、@playwright/test（channel:'chrome' headless）、vite+React。

**边界（全程有效）:** 不 commit；只写 app 分区、不擦 LittleFS、不 prune WAV、不碰 outbox；串口只读观察；儿童录音家庭保管；无公网 tunnel。

**关键路径速查：** pio=/Users/gaomai/.platformio/penv/bin/pio（在 firmware/ 目录跑）；测试 `npm test`（=node --test tests/*.test.js）；串口 /dev/cu.usbmodem14401；烧录门链脚本与上次归档在 server/data/board-backups/（Task 10 里 find 定位）；dev server http://127.0.0.1:5173。

---

### Task 1: 红灯测试套件 tests/oneScreen.test.js

**Files:**
- Create: `tests/oneScreen.test.js`

- [ ] **Step 1: 写测试（覆盖 S1/S2/S3/S5/S6/A1–A4 的事实断言）**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOARD_FLAG_IDS} from '../src/boardMap.js';
import {ARCTIC_TERN} from '../src/themes/arctic-tern.js';

const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
const preview=readFileSync(new URL('../public/board-preview.html',import.meta.url),'utf8');
const atlas=readFileSync(new URL('../src/field/AtlasEntry.jsx',import.meta.url),'utf8');
const eink=readFileSync(new URL('../src/field/EinkView.jsx',import.meta.url),'utf8');
const reader=readFileSync(new URL('../src/field/FieldReader.jsx',import.meta.url),'utf8');
const storyBook=readFileSync(new URL('../src/storyBook.js',import.meta.url),'utf8');
const engine=readFileSync(new URL('../src/storyEngine.js',import.meta.url),'utf8');
const scenes=readFileSync(new URL('../public/detail-art-scene.js',import.meta.url),'utf8');
const detailArt=readFileSync(new URL('../firmware/include/DetailArt.h',import.meta.url),'utf8');
const museum=readFileSync(new URL('../tests/board-museum.mjs',import.meta.url),'utf8');

test('S1 故事页 fact 一屏：固件去 24 字翻段',()=>{
 assert.doesNotMatch(main,/pieceN\(fact,storyPart\+1,24\)/,'不再按24字切段翻页');
 assert.doesNotMatch(main,/storyPart/,'storyPart 变量整体移除');
 assert.doesNotMatch(display,/pieceOf\(fl\["fact"\]/,'地图故事页渲染整条 fact');
});
test('S2 预览页同源去截断',()=>{
 assert.doesNotMatch(preview,/fact\.slice\(0,24\)/,'预览不再截断 fact');
});
test('S3 陈旧 18 标签清理为 12',()=>{
 assert.match(atlas,/展开 12 面旗标/);
 assert.doesNotMatch(atlas,/展开 18 面旗标/);
 assert.match(eink,/12 页故事落脚点/);
 assert.doesNotMatch(eink,/18 页故事落脚点/);
 assert.doesNotMatch(storyBook,/18 页顺序叙事/);
 assert.doesNotMatch(museum,/flags\.length,18\)/);
 assert.match(museum,/flags\.length,12\)/);
});
test('S5 回音石图标：麦克风换成 AudioLines，名字不动',()=>{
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
test('A1/A4 12 幅主图场景：art 顺序与 BOARD_FLAG_IDS 一致',()=>{
 const {DETAIL_ART_SCENES}=/* 动态 import 见下 */{};
});
```

最后一个断言用动态 import（ESM 顶层），把 Task 1 测试文件里最后一段改为：

```js
test('A1/A4 12 幅主图场景：art 顺序与 BOARD_FLAG_IDS 一致',async()=>{
 const {DETAIL_ART_SCENES}=await import('../public/detail-art-scene.js');
 assert.equal(DETAIL_ART_SCENES.length,BOARD_FLAG_IDS.length);
 assert.deepEqual(DETAIL_ART_SCENES.map(s=>s.art),BOARD_FLAG_IDS);
 assert.match(scenes,/const bird=/,'bird() 助手与 NodeArt 同源');
});
test('A3 固件：DetailArt.h 存在且 renderDetail 按航段取图、回退燕鸥',()=>{
 assert.equal([...detailArt.matchAll(/DETAIL_ART_\d+\[/g)].length,13,'12 个数据数组＋1 个指针表（数组名各出现一次）');
 assert.match(detailArt,/DETAIL_ART_COUNT=12/);
 assert.match(display,/DETAIL_ARTS\[ai\]/,'详情页按 art 取位图');
 assert.match(display,/drawTernLine\(paper,240,248,3\)/,'未知 art 回退燕鸥线稿');
 assert.match(engine,/art:n\.art/,'task.json flags 携带 art 字段');
});
```

- [ ] **Step 2: 跑测试确认失败（红灯）**

Run: `npm test 2>&1 | tail -20`
Expected: oneScreen.test.js 多项 FAIL（detail-art-scene.js 与 DetailArt.h 不存在会直接报 ENOENT——属预期红灯；若想分阶段，可先注释 A 断言组，Task 5/6 完成后放开）。

### Task 2: 网站小修（S3 标签＋S5 图标＋S2 预览截断）

**Files:**
- Modify: `src/field/AtlasEntry.jsx:16`、`src/field/EinkView.jsx:31`、`src/storyBook.js:3`、`src/field/FieldReader.jsx:2,100,111`、`tests/board-museum.mjs:9,22,38`、`public/board-preview.html:234`

- [ ] **Step 1: 标签 18→12**

AtlasEntry.jsx:16：`title="展开 18 面旗标：与板子同源的发现视角"` → `title="展开 12 面旗标：与板子同源的发现视角"`。
EinkView.jsx:31：`aria-label="墨水屏竖版全局航迹图，18 页故事落脚点"` → `...12 页故事落脚点`。
storyBook.js:3 注释：`18 页顺序叙事（＝地图 18 个落脚点）` → `12 页顺序叙事（＝地图 12 个落脚点）`。

- [ ] **Step 2: board-museum.mjs 断言 18→12**

:9 `assert.equal(pack.flags.length,18)` → `12`；:22 `assert.equal(r.body.flags.length,18)` → `12`；:38 文案 `18 旗标一屏一事` → `12 旗标一屏一事`。

- [ ] **Step 3: 回音石图标**

FieldReader.jsx:2 import 行：把 `Mic` 从 lucide import 列表删掉、加入 `AudioLines`（保持字母序不必强求）。:100 `<Mic size={15}/>` → `<AudioLines size={15}/>`；:111 `<Mic size={14}/>` → `<AudioLines size={14}/>`。文案「回音石」三处不动。

- [ ] **Step 4: 预览页去截断**

board-preview.html:234：`fwWrapS(ctx,p.fact.slice(0,24),326,360)` → `fwWrapS(ctx,p.fact,326,368)`（与固件 326..368 同源）。

- [ ] **Step 5: 跑测试确认 S1–S3/S5 相关断言转绿**

Run: `npm test 2>&1 | grep -E "oneScreen|pass |fail "`
Expected: S1/S2/S3/S5 断言 PASS（storyPart 相关断言此刻可能仍绿——因为 Task 1 红灯断言 doesNotMatch 类型，只有 A 组与 S6 未完成）。

### Task 3: 内容钩子化（S6，只动两条）

**Files:**
- Modify: `src/themes/arctic-tern.js`（n6、n14 的 fact）

- [ ] **Step 1: 改写（保持可查证＋鸟语视角）**

n6 fact：`繁殖羽黑帽延伸到红嘴基；非繁殖羽额头变白、黑帽退到后脑。` → `夏天我戴全黑帽子；冬天额头变白，帽子退到脑后。`（22 字）
n14 fact：`佛得角以南，样本 7 只沿非洲岸、4 只沿巴西岸。各自的路。` → `同一段海路上，我们分成两队：7 只沿非洲岸，4 只沿巴西岸。`（28 字）

- [ ] **Step 2: 跑 S6 断言**

Run: `npm test 2>&1 | grep "S6\|超长"`
Expected: PASS（其余 fact 已 ≤52，测试兜底）。

### Task 4: task.json 携带 art 字段

**Files:**
- Modify: `src/storyEngine.js:78`、`src/storyBook.js:4`

- [ ] **Step 1: flags 加 art**

storyEngine.js:78 flags map 里 `coord:n.coord,` 后插入 `art:n.art,`。
storyBook.js:4 STORY_PAGES map 里 `title:n.title,` 前插 `art:n.art,`（预览页 DATA 需要它选图）。

- [ ] **Step 2: 验证**

Run: `node -e "import('./src/storyEngine.js').then(async m=>{const p=m.storyPack(m.nodeById(m.THEME.entry),{city:'x'},[]);console.log(p.flags.map(f=>f.art).join(','))})"`
Expected: `two-summers,wing-tail,plumage-cap,flock-vs-v,stopover-clock,plunge-dive,cape-verde-split,upwelling,sargasso-mat,ascension-turtle,krill-web,s-route`

### Task 5: 12 幅主图场景源 public/detail-art-scene.js

**Files:**
- Create: `public/detail-art-scene.js`

- [ ] **Step 1: 写场景模块（从 NodeArt.jsx 移植 12 个 flag 场景，art 顺序＝BOARD_FLAG_IDS）**

```js
// 详情页 12 幅主图 SVG 场景（移植自 src/components/NodeArt.jsx，2026-11-21）。
// art 顺序 = BOARD_FLAG_IDS（tests/oneScreen.test.js 有守卫）；bird() 助手与 NodeArt 同款。
const bird=(x,y,s=1)=>`M${x} ${y}q${6*s} ${-7*s} ${13*s} ${-2*s}q${5*s} ${-6*s} ${12*s} ${-3*s}l${-9*s} ${7*s}l${4*s} ${6*s}l${-8*s} ${-3*s}l${-7*s} ${5*s}l${1*s} ${-7*s}z`;
const INK='#203e48',OR='#c96741',GR='#567b6f',ICE='#e6eff0';
const W=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${c}</svg>`;
export const DETAIL_ART_SCENES=[
 {art:'two-summers',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.6"><circle cx="46" cy="42" r="16" stroke="${OR}"/><circle cx="194" cy="118" r="16" stroke="${OR}"/><path d="M20 80H220" stroke-dasharray="4 6" opacity=".5"/><path d="${bird(104,74,1.4)}" fill="${INK}" stroke="none"/><text x="46" y="76" text-anchor="middle" font-size="10" fill="${GR}" stroke="none">北·夏</text><text x="194" y="152" text-anchor="middle" font-size="10" fill="${GR}" stroke="none">南·夏</text></g>`)},
 {art:'wing-tail',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.7"><path d="M40 80q60 -46 150 -30q-70 16 -110 40z" fill="${ICE}"/><path d="M150 84l40 26M150 84l44 6M150 84l30 34" stroke="${OR}"/><circle cx="60" cy="70" r="3" fill="${INK}"/><text x="120" y="140" text-anchor="middle" font-size="10" fill="${INK}" stroke="none">长尖翼 · 深叉尾</text></g>`)},
 {art:'plumage-cap',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.6"><circle cx="70" cy="70" r="24"/><path d="M46 62a24 24 0 0 1 48 0z" fill="${INK}" stroke="none"/><path d="M94 70l16 4l-16 4" stroke="${OR}"/><circle cx="170" cy="70" r="24"/><path d="M152 56a24 24 0 0 1 36 6l-30 4z" fill="${INK}" stroke="none"/><path d="M194 70l16 4l-16 4" stroke="${OR}"/><text x="70" y="118" text-anchor="middle" font-size="10" fill="${INK}" stroke="none">繁殖羽</text><text x="170" y="118" text-anchor="middle" font-size="10" fill="${INK}" stroke="none">非繁殖羽</text></g>`)},
 {art:'flock-vs-v',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.5"><g fill="${INK}" stroke="none">${[[40,50],[62,66],[50,84],[78,44],[86,78],[66,100],[40,104]].map(([x,y])=>`<path d="${bird(x,y,.7)}"/>`).join('')}</g><path d="M140 50l20 14l20 -14M160 64v20" stroke="${GR}"/><path d="M132 42l64 64M196 42l-64 64" stroke="${OR}" opacity=".7"/><text x="64" y="130" text-anchor="middle" font-size="10" fill="${INK}" stroke="none">松散成群</text><text x="168" y="130" text-anchor="middle" font-size="10" fill="${INK}" stroke="none">人字≠迁徙</text></g>`)},
 {art:'stopover-clock',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.6"><circle cx="86" cy="72" r="30"/><path d="M86 72V52M86 72l14 10"/><path d="M20 126q30 -10 60 0t60 0t60 0" stroke="${GR}"/><path d="${bird(150,60,1.2)}" fill="${INK}" stroke="none"/><text x="86" y="118" text-anchor="middle" font-size="10" fill="${OR}" stroke="none" font-family="monospace">≈25 天</text></g>`)},
 {art:'plunge-dive',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.6"><path d="M20 96H220" stroke="${GR}"/><path d="M120 30l16 40l-10 -4l-6 14l-6 -14l-10 4z" fill="${INK}" stroke="none"/><path d="M104 100q16 10 32 0M96 108q24 14 48 0" stroke="${OR}"/><path d="M150 124q10 -8 20 0q-10 8 -20 0z" fill="${GR}" stroke="none"/></g>`)},
 {art:'cape-verde-split',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.7"><circle cx="60" cy="80" r="7" fill="${OR}" stroke="none"/><path d="M67 76C110 50 150 40 200 36M67 84C110 108 150 120 200 124" stroke-dasharray="5 5"/><text x="200" y="28" text-anchor="end" font-size="11" fill="${GR}" stroke="none" font-family="monospace">7 非洲</text><text x="200" y="142" text-anchor="end" font-size="11" fill="${GR}" stroke="none" font-family="monospace">4 巴西</text><text x="60" y="112" text-anchor="middle" font-size="10" fill="${INK}" stroke="none">佛得角以南</text></g>`)},
 {art:'upwelling',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.6"><path d="M20 40H120l30 20"/><path d="M40 130V70M40 70l-6 10M40 70l6 10M80 130V80M80 80l-6 10M80 80l6 10" stroke="${GR}"/><path d="M150 30h40M190 30l-8 -5M190 30l-8 5" stroke="${OR}"/><circle cx="160" cy="90" r="3" fill="${INK}"/><circle cx="180" cy="104" r="3" fill="${INK}"/><circle cx="146" cy="112" r="3" fill="${INK}"/><path d="${bird(150,52,1)}" fill="${INK}" stroke="none"/></g>`)},
 {art:'sargasso-mat',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.5"><path d="M20 70q30 -12 60 0t60 0t60 0" stroke="${GR}"/><g stroke="${GR}">${[[50,60],[90,66],[140,58],[180,64]].map(([x,y])=>`<path d="M${x} ${y}q6 -14 12 0M${x+4} ${y}q4 -10 8 0"/>`).join('')}</g><path d="M60 116q40 -18 80 0q-30 10 -60 2" stroke="${OR}"/><circle cx="146" cy="112" r="2" fill="${OR}"/></g>`)},
 {art:'ascension-turtle',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.6"><path d="M20 116H220" stroke="${GR}"/><ellipse cx="110" cy="92" rx="30" ry="18"/><path d="M80 92l-14 -6M80 98l-14 8M140 92l14 -6M140 98l14 8M110 74v-8"/><circle cx="112" cy="64" r="5"/><circle cx="186" cy="40" r="12" stroke="${OR}"/><path d="M96 86q14 -8 28 0M96 98q14 8 28 0" opacity=".6"/></g>`)},
 {art:'krill-web',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.5"><path d="M104 84q16 -10 32 0q-16 10 -32 0z" fill="${OR}" stroke="none"/><path d="M104 84l-10 -6M104 84l-10 6M136 84l10 -6M136 84l10 6"/><path d="M120 74V44M120 44l-30 -14M120 44l30 -14M120 94v26M120 120l-34 14M120 120l34 14" stroke="${GR}"/><text x="60" y="26" font-size="10" fill="${INK}" stroke="none">企鹅</text><text x="164" y="26" font-size="10" fill="${INK}" stroke="none">鲸</text><text x="56" y="146" font-size="10" fill="${INK}" stroke="none">海豹</text><text x="164" y="146" font-size="10" fill="${INK}" stroke="none">鱼</text></g>`)},
 {art:'s-route',svg:W(`<g fill="none" stroke="${INK}" stroke-width="1.6"><path d="M60 130C20 90 150 80 120 50S180 20 190 34" stroke="${OR}" stroke-width="2.4"/><path d="M40 40h30M70 40l-7 -4M70 40l-7 4M150 110h30M180 110l-7 -4M180 110l-7 4" stroke="${GR}"/><path d="${bird(112,44,1)}" fill="${INK}" stroke="none"/></g>`)},
];
```

- [ ] **Step 2: 跑 A1 断言**

Run: `npm test 2>&1 | grep "A1"`
Expected: PASS（顺序守卫绿）。

### Task 6: 位图生成器 scripts/gen-detail-art.mjs → firmware/include/DetailArt.h

**Files:**
- Create: `scripts/gen-detail-art.mjs`
- Create(生成物): `firmware/include/DetailArt.h`

- [ ] **Step 1: 写生成器**

```js
// 详情页 12 幅主图 → 1-bit C 数组（PROGMEM）。运行：node scripts/gen-detail-art.mjs
// 依赖本机 Chrome（Playwright channel:'chrome'，脚本须在项目目录内运行）。
import {chromium} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {DETAIL_ART_SCENES} from '../public/detail-art-scene.js';
const W=480,H=320,THRESH=150;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();
const rows=[];
for(const {art,svg} of DETAIL_ART_SCENES){
 const hex=await page.evaluate(({svg,W,H,THRESH})=>new Promise((res,rej)=>{
  const img=new Image();
  img.onload=()=>{try{
   const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,W,H);
   const d=ctx.getImageData(0,0,W,H).data,out=[];
   for(let y=0;y<H;y++)for(let xb=0;xb<W/8;xb++){let b=0;
    for(let k=0;k<8;k++){const i=(y*W+xb*8+k)*4;
     const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
     if(lum<THRESH)b|=(0x80>>k);}
    out.push(b.toString(16).padStart(2,'0'));}
   res(out.join(''));}catch(e){rej(e);}};
  img.onerror=()=>rej(new Error('svg load fail'));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }),{svg,W,H,THRESH});
 rows.push({art,hex});console.log(art,'ok',hex.length/2,'bytes');
}
await browser.close();
const rowBytes=W/8*H;
let h='// 生成文件：node scripts/gen-detail-art.mjs（源自 public/detail-art-scene.js）——勿手改\n#pragma once\n#include <pgmspace.h>\n';
h+=`constexpr int DETAIL_ART_W=${W};\nconstexpr int DETAIL_ART_H=${H};\nconstexpr int DETAIL_ART_COUNT=${rows.length};\n`;
rows.forEach((r,i)=>{h+=`constexpr const uint8_t DETAIL_ART_${i}[${rowBytes}] PROGMEM={${r.hex.match(/../g).join(',')}};\n`;});
h+=`constexpr const uint8_t* const DETAIL_ARTS[${rows.length}]={${rows.map((_,i)=>`DETAIL_ART_${i}`).join(',')}};\n`;
writeFileSync(new URL('../firmware/include/DetailArt.h',import.meta.url),h);
console.log('DetailArt.h written:',rows.length,'arts,',rowBytes*rows.length,'bytes total');
```

- [ ] **Step 2: 生成并核对体积**

Run: `node scripts/gen-detail-art.mjs`
Expected: 12 行 `ok 19200 bytes`；末行 `230400 bytes total`（≈225KB rodata，app 分区余量充足）。

### Task 7: 固件改造（S1 一屏＋A3 详情页选图＋v13）

**Files:**
- Modify: `firmware/src/main.cpp:45-62`、`firmware/src/Display.cpp:85-124,127-148`、`firmware/include/Board.h:10`

- [ ] **Step 1: main.cpp 去 storyPart**

:45 `storyIdx=-1;storyPart=0;showMap();` → `storyIdx=-1;showMap();`
:47 `mapScreen(storyIdx,storyPart)` → `mapScreen(storyIdx)`
:48 注释改为「storyIdx -1＝封面，0..11＝12 页顺序讲述，拨杆切旗标，中键进详情」
:56 `storyIdx=0;storyPart=0;showMap();` → `storyIdx=0;showMap();`
:59 删除 `if(!pieceN(fact,storyPart+1,24).isEmpty()){storyPart++;showMap();return;}` 与其上的 fact 读取块（`String fact;{...}` 四行一并删——fact 不再被 storyNext 用到）
:60 保留 `if(storyIdx+1<n){storyIdx++;showMap();return;}`（去掉 `storyPart=0`）
:62 storyPrev 改为：`static void storyPrev(){if(storyIdx<0)return;markOpened();if(storyIdx==0){storyIdx=-1;showMap();return;}storyIdx--;showMap();}`
然后 `grep -n storyPart firmware/src` 确认零残留（mapScreen 形参与调用点一并清）。

- [ ] **Step 2: Display.cpp renderMap 一屏**

:85 `pieceOf` 若仅 :119 使用则整段删除（先 grep 确认）。
mapScreen/renderMap 形参去掉 `uint8_t part`。
:119 `wrapS(pieceOf(fl["fact"].as<String>(),part,24).c_str(),326,360);` → `wrapS(fl["fact"].as<String>().c_str(),326,368);`
:122 版本注释 `// v9 版本标注` 更正为 `// v13 版本标注`。
正文区注释（:111-112）补一句：`v13：fact 整条一屏（≤52 字预算），拨杆＝切旗标`。

- [ ] **Step 3: renderDetail 按航段选图**

文件顶部（现有 include 区）加 `#include "DetailArt.h"`。
renderDetail 内：把 `JsonObject fl=flags[sel];`（:137）上移到线稿绘制（:133）之前，然后：

```cpp
 JsonObject fl=flags[sel];
 const char* artId=fl["art"]|nullptr;
 int ai=-1;
 static const char* const ART_IDS[]={"two-summers","wing-tail","plumage-cap","flock-vs-v","stopover-clock","plunge-dive","cape-verde-split","upwelling","sargasso-mat","ascension-turtle","krill-web","s-route"};
 for(int i=0;i<DETAIL_ART_COUNT;i++)if(artId&&strcmp(artId,ART_IDS[i])==0){ai=i;break;}
 if(ai>=0)paper.canvas.drawBitmap(0,40,DETAIL_ARTS[ai],DETAIL_ART_W,DETAIL_ART_H,0);
 else{paper.fillCircle(120,124,58,1);drawTernLine(paper,240,248,3);} // 旧包无 art 字段→回退燕鸥
```

（原 :133-134 的 fillCircle+drawTernLine 删除，由上面回退分支接管；art 位图 480×320 画在 canvas y=40..360，kicker 在 canvas y=444 不重叠。）

- [ ] **Step 4: 版本号**

Board.h:10 `FW_VERSION="v12"` → `"v13"`。

- [ ] **Step 5: 编译**

Run: `cd firmware && /Users/gaomai/.platformio/penv/bin/pio run 2>&1 | tail -5`
Expected: `SUCCESS`。若 DetailArt.h 的 PROGMEM 在 ESP32 报 aligned 警告可忽略；报错则检查 include 路径。

### Task 8: 预览页同源（S2 已做＋A4 详情页选图＋v13）

**Files:**
- Modify: `public/board-preview.html`

- [ ] **Step 1: 引入场景模块＋DATA 携带 art**

`<head>` 或现有脚本前加 `<script src="detail-art-scene.js"></script>`（普通 script，模块用 window.DETAIL_ART_SCENES——若文件是 ESM export 则改为 `detail-art-scene.js` 末尾补 `window.DETAIL_ART_SCENES=DETAIL_ART_SCENES;` 兼容双端）。
确认 preview 的 `DATA.pages` 来源含 art 字段（storyBook STORY_PAGES 已在 Task 4 加 art；若 preview 数据走 /api/story 则 storyPack 已带）。

- [ ] **Step 2: drawDetail 选图**

把详情页线稿绘制块（:244-247 fillCircle+燕鸥 T 数组）改为：

```js
 const sc=(window.DETAIL_ART_SCENES||[]).find(s=>s.art===p.art);
 if(sc){const img=new Image();img.onload=()=>ctx.drawImage(img,0,40,480,320);
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sc.svg);}
 else{/* 原燕鸥线稿代码保留为回退 */}
```

- [ ] **Step 3: 版本标注**

:237 `'v12'` → `'v13'`（两处字符串：绘制值与 fwWidthS 参数）。

- [ ] **Step 4: 真浏览器目检**

Run: 用既有 Playwright 回放模式（脚本放项目目录内跑后删除）：打开 http://127.0.0.1:5173/board-preview.html，切到详情页画布，截图确认两件不同航段显示不同线稿。
Expected: 两幅图肉眼可辨不同；无 console error。

### Task 9: 重发任务包（S7）

**Files:** 无代码改动；产出新队列 code。

- [ ] **Step 1: 确认 server 在跑**：`curl -s http://127.0.0.1:5173/api/status | head -c 200`（不通则先启动 vite＋node server）。
- [ ] **Step 2: 生成新队列**：`node scripts/make-board-pack.mjs` → 记录输出 `{code, taskId, flags:12}`（code 现场记录，不在聊天回显之外的敏感信息——code 本身非密钥，可记录在任务日志）。
- [ ] **Step 3: 校验队列**：`curl -s http://127.0.0.1:5173/api/device/<code>/task | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log(j.flags.length, j.flags.every(f=>f.art))})"`
Expected: `12 true`。板子在家庭 WiFi 下开机/联网即自动拉取此包。

### Task 10: attempt13 烧录门链（已授权）

**Files:** 归档产物在 `server/data/board-backups/`（先 `ls` 定位 m23-20261121 目录与上次 write-attempt12.py）。

- [ ] **Step 1: 定位上次门链脚本**：`ls server/data/board-backups/ | tail -5` 与 `find . -name "write-attempt12.py" -not -path "*/node_modules/*"`。
- [ ] **Step 2: 读前 16MB 备份**（与 attempt12 相同 esptool 读法，目标 /dev/cu.usbmodem14401，核对 USB serial_number 与 partition-probe.log 原始 MAC 一致，MAC 不回显聊天）。
- [ ] **Step 3: LittleFS 只增不减检查**（与 attempt12 同法；state_files 白名单沿用：task.json/outbox.json/local/journal.json 可变不消失）。
- [ ] **Step 4: app-only 写入**：复制 write-attempt12.py → write-attempt13.py，bin 指向本次 `firmware/.pio/build/esp32-s3/firmware.bin`，`previous` 指向 attempt12 归档 bin（sha 前缀 1c03102f4a8feaf7）。写 0x10000，只写 app 分区。
- [ ] **Step 5: 写后整片读回三项验证**（app sha、前后一致性、LittleFS sha 前后一致——录音/outbox 不变）。
- [ ] **Step 6: 串口只读观察 180 秒**：Expected `READY fw=v13 imu=1 audio=1 storage=1`。不发送任何写请求。
- [ ] **Step 7: 归档 manifest**（attempt13：时间、bin sha 前 16 位、门结果）入 server/data/board-backups/。

### Task 11: 全量验证＋文档回填＋记忆

- [ ] **Step 1:** `npm test` 全量绿（含新增 oneScreen.test.js；若有旧断言因标签变更失败，修断言不修事实）。
- [ ] **Step 2:** docs/firmware-versions.md：顶部「当前在板」换 v13/attempt13（sha、五项变更：一屏事实/详情页12主图/回音石图标/内容钩子/18→12标签），登记行表加 v13 行，板上核对方法更新（`READY fw=v13`、故事页一屏读完、详情页各航段不同线稿、右下角 v13）。
- [ ] **Step 3:** docs/hardware-memo-2026-11-21.md 更新记录加一行（attempt13；H18 位图资产落地 230KB rodata）。
- [ ] **Step 4:** 记忆文件 m24-v9-attempt9-state.md 追加本轮状态块。
- [ ] **Step 5:** 交付总结（真板目视门交家庭：故事页一屏、详情页 12 图、新包拉取）。不 commit。

---

## Self-Review

- **Spec 覆盖：** S1→Task 7/1；S2→Task 2/8；S3→Task 2；S4→Task 2 Step 4 隐含（footer 已同字号，无代码改动，spec 已注明）＋Task 8 目检；S5→Task 2；S6→Task 3；S7→Task 9；S8→Task 10；A1→Task 5；A2→Task 6；A3→Task 7；A4→Task 8；H18→Task 6/11。无缺口。
- **占位符：** Task 1 最后一个测试在 Step 1 中给出了最终形态（动态 import），无 TBD。
- **类型一致性：** `DETAIL_ART_SCENES`（public 模块）↔ 生成器 import ↔ 预览 window.DETAIL_ART_SCENES；`fl["art"]`（storyPack 注入）↔ 固件 ART_IDS ↔ 预览 p.art；fwWrapS(…,326,368) 固件与预览一致。
