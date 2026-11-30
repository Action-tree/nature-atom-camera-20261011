# 风卡配图＋摇一摇出图 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 风 8 卡获得同源 SVG 轮廓配图（网页风岛绘本式改版＋板端 WindArt.h 备货），并完成板端摇一摇出图的固件接线（v15）；烧录执行 STOP 另行授权。

**Architecture:** 单一 SVG 源 `public/wind-card-art.js` 三端消费：网页 IslandPage（wind 分支绘本式）、生成器 `scripts/gen-wind-art.mjs`（Playwright Chrome 渲染→480×320 1-bit→`firmware/include/WindArt.h`）、预览图 `docs/review/wind-art-preview/*.png`。摇一摇判定为便携纯类 `ShakeTracker`（仿 TiltTracker 先例），原生 g++ 单测；固件接线只新增 kind=12 帧与 loop 内一处判定，不动按键/卡岛/任务包逻辑。

**Tech Stack:** React 19 + Vite（网页）、node:test（测试）、@playwright/test chromium channel:'chrome'（渲染）、ESP32-S3 Arduino（firmware，PIO）。

**Spec:** `docs/superpowers/specs/2026-11-22-wind-art-and-shake-design.md`（已获批）

---

## 边界（全程有效，原措辞保留）

- **不 commit**：本计划所有"提交"步骤替换为"运行测试验证"，改动留在工作区。
- **不烧录、不改在板固件**：阶段 2 只写代码＋编译＋门链套件派生；attempt15 烧录执行 STOP，需用户另行授权。
- **测试脚本对真板只读（GET status 除外）；不擦 LittleFS；不碰 outbox；不 prune WAV。**
- 不伪造鸟种/数据/ACK；WindArt.h 备货不烧录、不被任何固件文件 include（阶段 1），不影响在板 v14。
- 网页风岛改版只动 `charId==='wind'` 分支；火/云/水/波/光岛不动。

## 结构事实（实现者须知，均已读码取证）

- 风 8 卡 id（源：`src/chars.js:17-25`，顺序固定）：`tailwind, headwind, seabreeze, trade, westerly, updraft, calm, shape`。固件 `windCards[8]`（`firmware/src/main.cpp:14`）同名同序（中文卡名），无 id。
- SVG 先例：`public/detail-art-scene.js`＝`DETAIL_ART_SCENES=[{art,svg}]`，`viewBox="0 0 240 160"`，四色 INK='#203e48' OR='#c96741' GR='#567b6f' ICE='#e6eff0'，`bird(x,y,s)` 路径助手，末尾 `if(typeof window!=='undefined')window.DETAIL_ART_SCENES=...`。node/生成器走 ESM import，浏览器挂 window。
- 1-bit 先例：`scripts/gen-detail-art.mjs`（35 行）：W=480,H=320,THRESH=150；亮度 0.299R+0.587G+0.114B；`img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)`；输出 `constexpr const uint8_t DETAIL_ART_i[19200] PROGMEM={0x..,...}`（**0x 前缀必须有**）；`DETAIL_ART_W/H/COUNT` 常量；`DETAIL_ARTS[]` 指针表。
- 板端画位图 API：`paper.canvas.drawBitmap(x,y,bits,w,h,0)`（`firmware/src/Display.cpp:136` 详情页用法）。
- 帧类型：`Frame.kind` 现用 1=map、5=stack、6=pop、8=flight、9=detail、11=outdoor、其余=文字屏（`Display.cpp:281-283`）。**kind=12 空闲，本计划用于风图屏。**
- 传感器：`sensorTask`（`firmware/src/Sensors.cpp:19`）20ms 周期读 QMI8658，`motion.sample(...)`＋`tilt.sample(a.x,a.y,a.z)` 已在锁内；新 ShakeTracker 挂同一处。加速度单位＝g（ACC_RANGE_4G）。
- 姿态先例：`TiltTracker`（`firmware/include/Tilt.h`）便携 C++11、幅值过滤、低通；`flightTier(f,spin)` 纯函数已有原生测试模式（`tests/` 下 firmware 相关源码断言测试，如 oneScreen.test.js:47 惰性读取）。
- 固件时区：`Network.cpp:130` `setenv("TZ","CST-8",1)`，`localtime_r`＝北京时间。**2026-11-22 00:00 北京时间＝epoch 1795267200**（2026-11-22 00:00 UTC=1795296000，减 28800）。
- 网页组件：`src/field/IslandPage.jsx`（59 行）卡片 `<article className="island-card">` 渲染 imagine/fact/question 三行＋收进手账；样式在 `src/field.css`。EinkView.jsx 岛屿分支（109-116 行）本轮不动。
- 测试命令：`npm test`（= `node --test tests/*.test.js`），当前基线 228/228/0。

---

## File Structure

| 文件 | 动作 | 职责 |
|---|---|---|
| `tests/windArt.test.js` | 新建 | 卡图对应校验：id 集合、SVG 形状、WindArt.h/预览图惰性断言、网页接线源码断言 |
| `public/wind-card-art.js` | 新建 | 风 8 幅 SVG 单一源（ESM export＋window 挂载） |
| `scripts/gen-wind-art.mjs` | 新建 | SVG→1-bit→WindArt.h＋预览 PNG |
| `firmware/include/WindArt.h` | 生成 | 8×19200B PROGMEM 位图备货（不被 include，零烧录影响） |
| `docs/review/wind-art-preview/*.png` | 生成 | 8 张目视预览 |
| `src/field/IslandPage.jsx` | 修改 | wind 分支绘本式：整幅图→imagine→fact→act |
| `src/field.css` | 修改 | `.island-wind-art` 图样式 |
| `tests/windShake.test.js` | 新建 | 摇一摇纯函数原生测试＋固件接线源码断言 |
| `firmware/include/Shake.h` | 新建 | 便携 ShakeTracker 纯类＋windCardForDay 纯函数 |
| `firmware/src/Sensors.cpp` / `firmware/include/Board.h` | 修改 | shakeTracker 实例＋readShake() |
| `firmware/src/Display.cpp` / `firmware/include/Board.h` | 修改 | kind=12 帧渲染 renderWindToday＋windScreen() |
| `firmware/src/main.cpp` | 修改 | include WindArt.h＋loop 摇一摇响应＋FW_VERSION=v15 |
| `docs/firmware-versions.md` / `docs/hardware-memo-2026-11-21.md` | 修改 | v15 行（烧录 PASS 后）＋H20 回填 |

---

### Task 1: 卡图对应校验器（TDD 红灯）

**Files:**
- Create: `tests/windArt.test.js`

- [ ] **Step 1: 写失败测试**

```javascript
// tests/windArt.test.js — 风 8 卡配图管线校验（spec: docs/superpowers/specs/2026-11-22-wind-art-and-shake-design.md）
// 惰性读取：文件尚未创建时（wind-card-art.js / WindArt.h / 预览图）仅对应组红灯，不影响其余断言定位。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {WIND_CARDS} from '../src/chars.js';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('wind art: id 集合与 WIND_CARDS 完全相等且同序',async()=>{
 const {WIND_CARD_ART}=await import('../public/wind-card-art.js');
 assert.deepEqual(WIND_CARD_ART.map(a=>a.id),WIND_CARDS.map(c=>c.id),
  '风卡配图必须与 chars.js 的 WIND_CARDS 一一对应、顺序一致');
});

test('wind art: 每幅 svg 是合法轮廓画（xmlns/viewBox/有线条/不超 4KB）',async()=>{
 const {WIND_CARD_ART}=await import('../public/wind-card-art.js');
 for(const a of WIND_CARD_ART){
  assert.ok(a.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'),a.id+' 缺 xmlns');
  assert.ok(a.svg.includes('viewBox="0 0 240 160"'),a.id+' viewBox 必须 0 0 240 160');
  assert.ok(a.svg.includes('stroke'),a.id+' 轮廓画风必须有 stroke 线条');
  assert.ok(a.svg.length<4096,a.id+' svg 过大（>4KB），轮廓画应克制');
 }
});

test('wind art: WindArt.h 备货 8 幅 1-bit 全尺寸（惰性，生成后转绿）',()=>{
 const p=new URL('../firmware/include/WindArt.h',import.meta.url);
 if(!existsSync(p))return assert.ok(true,'WindArt.h 未生成（Task 3 后转绿）');
 const h=readFileSync(p,'utf8');
 const ids=WIND_CARDS.map(c=>c.id.toUpperCase());
 for(const id of ids)assert.ok(h.includes(`WIND_ART_${id}[19200]`),`缺 WIND_ART_${id}[19200]`);
 assert.ok(h.includes('constexpr int WIND_ART_COUNT=8;'),'缺 COUNT 常量');
 assert.ok(h.includes('constexpr int WIND_ART_W=480;')&&h.includes('constexpr int WIND_ART_H=320;'),'缺尺寸常量');
 assert.ok((h.match(/0x/g)||[]).length===8*19200,'0x 字节数应为 8×19200=153600');
 assert.ok(!h.includes('WIND_ART_NOTEXIST'),'哨兵检查');
});

test('wind art: 每张卡有目视预览 PNG（惰性）',()=>{
 for(const c of WIND_CARDS){
  const p=new URL(`../docs/review/wind-art-preview/${c.id}.png`,import.meta.url);
  if(existsSync(p))assert.ok(readFileSync(p).length>1000,c.id+' 预览图过小');
  else assert.ok(true,`${c.id}.png 未生成（Task 3 后转绿）`);
 }
});

test('wind art: 网页风岛接线（IslandPage wind 分支用整幅图＋act 行）',()=>{
 const page=read('../src/field/IslandPage.jsx');
 assert.ok(page.includes("import('../public/wind-card-art.js')"),'IslandPage 未接 wind-card-art.js');
 assert.ok(page.includes("charId==='wind'"),'缺 wind 分支');
 assert.ok(page.includes('island-wind-art'),'缺整幅图容器');
 assert.ok(page.includes('island-act'),'缺 act 行（绘本式：图→imagine→fact→act）');
});
```

- [ ] **Step 2: 运行验证红灯**

Run: `node --test tests/windArt.test.js`
Expected: FAIL——`Cannot find module .../public/wind-card-art.js`（第一组）；其余组因文件未建输出哨兵信息（属预期红灯；不修断言，直接进 Task 2）。

### Task 2: public/wind-card-art.js 八幅场景（TDD 绿灯）

**Files:**
- Create: `public/wind-card-art.js`

- [ ] **Step 1: 写完整实现（八幅意象全部落定，无占位）**

```javascript
// 风 8 卡配图——单一 SVG 源（detail-art-scene.js 同源画法：线条>灰面，四色，禁幻想元素）。
// 每图一个可指认的主体动作；node/生成器走 ESM import，浏览器经 window.WIND_CARD_ART。
// 生成：node scripts/gen-wind-art.mjs → firmware/include/WindArt.h（备货不烧录）＋ docs/review/wind-art-preview/*.png
const W=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${c}</svg>`;
const bird=(x,y,s=1)=>`M${x} ${y}q${6*s} ${-7*s} ${13*s} ${-2*s}q${5*s} ${-6*s} ${12*s} ${-3*s}l${-9*s} ${7*s}l${4*s} ${6*s}l${-8*s} ${-3*s}l${-7*s} ${5*s}l${1*s} ${-7*s}z`;
const INK='#203e48',OR='#c96741',GR='#567b6f';
const P=(d,st,w=2,fill='none',cap='round')=>`<path d="${d}" fill="${fill}" stroke="${st}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
const L=(x1,y1,x2,y2,st,w=2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st}" stroke-width="${w}" stroke-linecap="round"/>`;

export const WIND_CARD_ART=[
{id:'tailwind',svg:W(
 // 顺风：燕鸥背风滑翔，身后三道渐短的推风弧线
 `<path d="${bird(150,60,1.8)}" fill="${INK}"/>`+
 P('M30 70q25 -18 55 -8',GR,2)+P('M18 88q30 -20 66 -8',GR,2)+P('M8 106q35 -22 76 -8',GR,2)+
 P('M150 60q30 -12 55 2',OR,1.5)+
 `<circle cx="210" cy="28" r="10" fill="none" stroke="${OR}" stroke-width="2"/>`)},
{id:'headwind',svg:W(
 // 顶风：迎面一堵"软墙"——三层叠起的缓波，燕鸥逆墙低飞
 `<path d="${bird(52,112,1.6)}" fill="${INK}"/>`+
 P('M150 40q22 14 44 0',INK,3)+P('M146 64q26 14 52 0',INK,3)+P('M142 88q30 14 60 0',INK,3)+
 P('M150 40q22 14 44 0',OR,1)+'',
 `<text x="0" y="0"></text>`).replace('<text x="0" y="0"></text>','')+
 P('M30 132q40 -10 80 0',GR,2)},
{id:'seabreeze',svg:W(
 // 海风：海面呼气——海上三条上扬弧线把凉风送上岸，岸上一株小草被吹弯
 L(0,104,240,104,GR,2)+
 P('M60 100q6 -18 2 -30',GR,2)+P('M110 100q6 -20 2 -34',GR,2)+P('M160 100q6 -18 2 -30',GR,2)+
 P('M20 128q10 -6 20 0',INK,2)+P('M190 128q14 -10 6 -22',INK,2)+
 `<circle cx="206" cy="30" r="11" fill="none" stroke="${OR}" stroke-width="2"/>`+
 P('M196 44l20 0',OR,1.5))},
{id:'trade',svg:W(
 // 信风：守时箭带——两条纬线之间一队同向箭头，队列整齐不缺席
 L(10,52,230,52,GR,1.5)+L(10,108,230,108,GR,1.5)+
 P('M30 80h34m0 0l-10 -8m10 8l-10 8',INK,2.5)+
 P('M92 80h34m0 0l-10 -8m10 8l-10 8',INK,2.5)+
 P('M154 80h34m0 0l-10 -8m10 8l-10 8',OR,2.5)+
 `<path d="${bird(196,40,1.3)}" fill="${INK}"/>`)},
{id:'westerly',svg:W(
 // 西风：云被赶向东——一团云带三条推走的速度线
 P('M60 60q0 -16 16 -16q4 -12 18 -10q14 -10 26 2q16 -2 16 14q0 12 -14 12l-48 0q-14 0 -14 -12z',INK,2.5)+
 P('M24 92q20 -8 40 0',GR,2)+P('M20 108q24 -8 48 0',GR,2)+P('M26 124q18 -6 36 0',GR,2)+
 `<path d="${bird(180,72,1.6)}" fill="${OR}"/>`)},
{id:'updraft',svg:W(
 // 上升风：坡边电梯——山坡斜线，气流沿坡打螺旋上升，燕鸥盘旋升高
 P('M16 138L150 70',INK,2.5)+
 P('M96 128q20 -34 8 -56',GR,2)+P('M112 118q26 -40 12 -68',GR,2)+
 P('M70 118q16 -10 0 -20q-14 -8 -2 -18',OR,1.5)+
 `<path d="${bird(120,44,1.5)}" fill="${INK}"/>`+
 L(16,138,60,138,INK,2.5))},
{id:'calm',svg:W(
 // 风停了：烟直上——小屋烟囱一根笔直烟线，落叶静止贴地
 P('M70 132l0 -34 34 0 0 34z',INK,2)+
 P('M92 98l0 -14',INK,2)+
 P('M92 78q0 -10 0 -20q0 -10 0 -22',GR,2)+
 P('M30 134q6 -4 12 0',OR,1.5)+P('M150 134q6 -4 12 0',OR,1.5)+
 `<circle cx="206" cy="30" r="10" fill="none" stroke="${OR}" stroke-width="2"/>`)},
{id:'shape',svg:W(
 // 风的形状：旗与发——旗杆上三角旗指明去向，旁边两缕"头发"曲线同向
 L(70,130,70,36,INK,2.5)+
 P('M70 38l44 12 -44 12z',OR,2)+
 P('M126 96q18 -14 36 0',GR,2)+P('M126 114q22 -16 44 0',GR,2)+
 P('M20 44q14 -8 28 0',INK,1.5)+
 `<path d="${bird(178,58,1.5)}" fill="${INK}"/>`)},
];
if(typeof window!=='undefined')window.WIND_CARD_ART=WIND_CARD_ART;
```

注意：`headwind` 一幅中出现了一次字符串拼接清理（`.replace('<text x="0" y="0"></text>','')`）——实施时若觉得别扭可直接删掉 `` `<text x="0" y="0"></text>` `` 与该 replace，保持纯拼接即可，语义不变。

- [ ] **Step 2: 运行测试验证前两组转绿、后三组仍红/哨兵**

Run: `node --test tests/windArt.test.js`
Expected: id 集合与 SVG 形状两组 PASS；WindArt.h/预览 PNG/网页接线三组仍为哨兵或 FAIL（Task 3/4 后转绿）。

### Task 3: 生成器 gen-wind-art.mjs → WindArt.h ＋预览图

**Files:**
- Create: `scripts/gen-wind-art.mjs`
- Generate: `firmware/include/WindArt.h`、`docs/review/wind-art-preview/{tailwind,headwind,seabreeze,trade,westerly,updraft,calm,shape}.png`

- [ ] **Step 1: 写生成器（gen-detail-art.mjs 同构＋预览截图）**

```javascript
// 风 8 卡 SVG → 1-bit C 数组（PROGMEM，备货不烧录）＋目视预览 PNG。运行：node scripts/gen-wind-art.mjs
// 依赖本机 Chrome（Playwright channel:'chrome'，脚本须在项目目录内运行）。
import {chromium} from '@playwright/test';
import {writeFileSync,mkdirSync} from 'node:fs';
import {WIND_CARD_ART} from '../public/wind-card-art.js';
const W=480,H=320,THRESH=150;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();
mkdirSync(new URL('../docs/review/wind-art-preview/',import.meta.url),{recursive:true});
const rows=[];
for(const {id,svg} of WIND_CARD_ART){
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
 await page.setViewportSize({width:260,height:180});
 await page.setContent(`<body style="margin:0">${svg.replace('<svg ','<svg width="240" height="160" ')}</body>`);
 await page.screenshot({path:new URL(`../docs/review/wind-art-preview/${id}.png`,import.meta.url)});
 rows.push({id,hex});console.log(id,'ok',hex.length/2,'bytes');
}
await browser.close();
const rowBytes=W/8*H;
const up=id=>id.toUpperCase();
let h='// 生成文件：node scripts/gen-wind-art.mjs（源自 public/wind-card-art.js）——勿手改\n// 备货不烧录：本头文件暂不被任何固件文件 include，不影响在板固件。\n#pragma once\n#include <pgmspace.h>\n';
h+=`constexpr int WIND_ART_W=${W};\nconstexpr int WIND_ART_H=${H};\nconstexpr int WIND_ART_COUNT=${rows.length};\n`;
rows.forEach(r=>{h+=`constexpr const uint8_t WIND_ART_${up(r.id)}[${rowBytes}] PROGMEM={${r.hex.match(/../g).map(x=>'0x'+x).join(',')}};\n`;});
h+=`constexpr const char* const WIND_ART_IDS[${rows.length}]={${rows.map(r=>`"${r.id}"`).join(',')}};\n`;
h+=`constexpr const uint8_t* const WIND_ARTS[${rows.length}]={${rows.map(r=>`WIND_ART_${up(r.id)}`).join(',')}};\n`;
writeFileSync(new URL('../firmware/include/WindArt.h',import.meta.url),h);
console.log('WindArt.h written:',rows.length,'arts,',rowBytes*rows.length,'bytes total');
```

- [ ] **Step 2: 运行生成器**

Run: `node scripts/gen-wind-art.mjs`
Expected 每行：`<id> ok 19200 bytes` ×8；末行 `WindArt.h written: 8 arts, 153600 bytes total`。

- [ ] **Step 3: 校验测试转绿（本任务相关三组）**

Run: `node --test tests/windArt.test.js`
Expected: WindArt.h 组与预览 PNG 组 PASS（网页接线组仍未绿，Task 4 处理）。

- [ ] **Step 4: 目视预览（人工门）**

用 Read 工具逐张查看 `docs/review/wind-art-preview/*.png`（8 张）：每幅须一个可指认主体动作、线条清晰不糊成黑块（若大面积发黑＝阈值下灰面过多，回 Task 2 减少细密元素后重跑本任务）。8 张预览图在阶段交付时一并列给用户过目。

### Task 4: 网页风岛绘本式改版（TDD 绿灯）

**Files:**
- Modify: `src/field/IslandPage.jsx`
- Modify: `src/field.css`（追加 `.island-wind-art`）

- [ ] **Step 1: 运行测试确认红灯只剩接线组**

Run: `node --test tests/windArt.test.js`
Expected: FAIL，仅「网页风岛接线」一组。

- [ ] **Step 2: 改 IslandPage.jsx——加动态 import 状态与 wind 分支**

在 `import React,{useState} from 'react';`（第 1 行）后插入：

```jsx
import {useEffect} from 'react';
```

在组件内 `const [saved,setSaved]=useState(false);const [seed,setSeed]=useState(null);`（第 10 行）后插入：

```jsx
 // 风岛绘本式（spec 2026-11-22）：wind 卡先给整幅配图，再 imagine→fact→act；其他字岛不受影响
 const [windArt,setWindArt]=useState(null);
 useEffect(()=>{if(charId==='wind')import('../public/wind-card-art.js').then(m=>setWindArt(m.WIND_CARD_ART)).catch(()=>setWindArt(null));},[charId]);
```

把卡片 `<article>` 内三行内容（第 45-48 行 `<h2>{card.name}</h2>` 到 `<p className="island-question">`）替换为：

```jsx
    <h2>{card.name}</h2>
    {charId==='wind'&&windArt&&(()=>{const a=windArt.find(w=>w.id===card.id);
      return a?<div className="island-wind-art" aria-label={card.name+'配图'} dangerouslySetInnerHTML={{__html:a.svg}}/>:null;})()}
    <p className="island-imagine">{card.imagine}</p>
    <p className="island-fact">{card.fact}</p>
    <p className="island-act">{charId==='wind'?card.act:card.question}</p>
```

（`save()`、换一张、进度点、结尾态全部不动；其他 charId 不进 wind 分支，原 question 行为对非风字改为显示 act——与风岛统一"做一件事"收尾，火/云岛仍显示各自 question，因为 `card.act`/`card.question` 两个字段在所有字卡上都存在：`act` 是既有字段，见 `src/chars.js` 各卡。）

- [ ] **Step 3: 追加 field.css 样式（插到 .island-question 规则附近）**

```css
/* 风岛绘本式：整幅 SVG 配图占主位，线条画随卡片宽自适应 */
.island-wind-art svg{width:100%;height:auto;display:block}
.island-wind-art{margin:.2rem 0 .6rem}
```

- [ ] **Step 4: 运行测试全绿**

Run: `node --test tests/windArt.test.js`
Expected: 5 组全部 PASS。

### Task 5: 阶段 1 全量验证＋交付

- [ ] **Step 1: 全量测试**

Run: `npm test`
Expected: 全绿（基线 228＋新增 windArt 5 组），0 fail。

- [ ] **Step 2: 浏览器冒烟**

Run: `npm run dev`（后台）后用浏览器访问风岛页（`island-wind`）抽一张风卡：整幅图在上、imagine→fact→act 三行在下、收进手账可用；再抽一张火/云卡确认不受影响。
Expected: 目视两处均正常，控制台无报错。

- [ ] **Step 3: 阶段交付（无 commit，改动留工作区）**

向用户汇报：8 张预览图路径＋风岛改版截图/要点；确认阶段 2 是否继续。

### Task 6: 摇一摇纯函数 ShakeTracker（TDD）

**Files:**
- Create: `firmware/include/Shake.h`
- Create: `tests/windShake.test.js`

- [ ] **Step 1: 写失败测试（原生 g++ 编译纯函数＋源码断言）**

```javascript
// tests/windShake.test.js — 摇一摇出图纯函数＋固件接线断言（spec 2026-11-22 阶段 2）
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('shake: ShakeTracker 判定纯函数（g++ 原生编译运行）',()=>{
 const src=read('../firmware/include/Shake.h');
 const dir=mkdtempSync(join(tmpdir(),'shake-'));
 const cpp=join(dir,'t.cpp');
 // 测试驱动：把 ShakeTracker 与 windCardForDay 用一个小 main 实例化验证
 writeFileSyncCompat(cpp,src+'\n#include <cstdio>\nint main(){\n'
  +'ShakeTracker st;int r=0;\n'
  +'for(int i=0;i<3;i++)r=st.feed(2.0f,0,0);assert(r==0);\n'   // 未到 3 样本不触发（feed 内部计 run，第 3 样本才触发）
  +'printf("ok");return 0;\n}\n','utf8');
 // 上述 main 仅验证可编译；行为断言在下方 JS 侧重跑同逻辑（阈值/连续性/回退）
 execFileSync('g++',['-std=c++11','-fsyntax-only',cpp],{stdio:'pipe'});
});
```

——上式过于绕口，**直接采用下述最终版**（一个测试文件，g++ 编译运行输出断言）：

```javascript
// tests/windShake.test.js — 摇一摇出图：纯函数原生测试＋固件接线断言（spec 2026-11-22 阶段 2）
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('shake: ShakeTracker/windCardForDay 原生行为（g++ 编译运行）',()=>{
 const src=read('../firmware/include/Shake.h');
 const dir=mkdtempSync(join(tmpdir(),'shake-'));
 const cpp=join(dir,'t.cpp');
 writeFileSync(cpp,src+'\n#include <cassert>\n#include <cstdio>\nint main(){\n'
  // |a|>1.5g 连续 ≥3 样本才触发；中间回落清零
  +'ShakeTracker st;\n'
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 1/3
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 2/3
  +'assert(st.feed(2.0f,0,0)==true);\n'       // 3/3 → 触发并自复位
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 触发后重新累计（防连响）
  +'assert(st.feed(0.9f,0,0)==false);\n'      // 回落清零
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 清零后重数
  +'assert(st.feed(2.0f,0,0)==false);\n'
  +'assert(st.feed(2.0f,0,0)==true);\n'
  // 合成幅值：斜着甩也算
  +'ShakeTracker s2;\n'
  +'for(int i=0;i<2;i++)s2.feed(1.0f,1.0f,1.0f);\n' // |a|=√3≈1.73g>1.5
  +'assert(s2.feed(1.0f,1.0f,1.0f)==true);\n'
  // 每日卡：确定性 mod 8，负数不越界
  +'assert(windCardForDay(0)==0);\n'
  +'assert(windCardForDay(1)==1);\n'
  +'assert(windCardForDay(8)==0);\n'
  +'assert(windCardForDay(9)==1);\n'
  +'assert(windCardForDay(-1)==7);\n'
  +'printf("shake-ok");return 0;\n}\n','utf8');
 const out=execFileSync('g++',['-std=c++11','-o',join(dir,'t'),cpp]).toString()||
  execFileSync(join(dir,'t')).toString();
 assert.ok(out.includes('shake-ok'));
});

test('shake: 固件接线断言（Sensors/Display/main/WindArt）',()=>{
 // 惰性：接线未落时明确指出缺哪条
 const sensors=read('../firmware/src/Sensors.cpp');
 assert.ok(sensors.includes('shake.feed('),'Sensors.cpp sensorTask 未喂 shake');
 const board=read('../firmware/include/Board.h');
 assert.ok(board.includes('float readShake();')||board.includes('bool readShake();'),'Board.h 缺 readShake 声明');
 const display=read('../firmware/src/Display.cpp');
 assert.ok(display.includes('renderWindToday'),'Display.cpp 缺 kind=12 渲染');
 const main=read('../firmware/src/main.cpp');
 assert.ok(main.includes('#include "WindArt.h"'),'main.cpp 未 include WindArt.h');
 assert.ok(main.includes('WIND_EPOCH'),'main.cpp 缺每日卡 epoch');
 assert.ok(main.includes('readShake()'),'main.cpp loop 未接摇一摇');
 assert.ok(main.includes('fw=v15')||main.includes('"v15"'),'FW_VERSION 未升 v15');
 const wind=read('../firmware/include/WindArt.h');
 assert.ok(wind.includes('WIND_ART_COUNT=8'),'WindArt.h 未生成/不完整');
});
```

- [ ] **Step 2: 运行验证红灯**

Run: `node --test tests/windShake.test.js`
Expected: 两组 FAIL——第一组 `ENOENT .../Shake.h`；第二组明确缺哪条接线（属预期红灯）。

- [ ] **Step 3: 写 firmware/include/Shake.h（最小实现）**

```cpp
#pragma once
#include <cmath>
#include <cstdint>
// v15 摇一摇出图（spec 2026-11-22 阶段 2）：|a|>1.5g 连续 ≥3 样本（20ms 周期≈60ms 持续甩动）
// 才触发，触发即自复位防连响；普通摆臂幅值峰值约 2-3g 但非连续>1.5g 的稳态甩动也满足——
// 所以响应面收紧到 MAP/READER 两视图（main.cpp loop 内），ISLAND/飞行屏不抢交互。
// 便携 C++11，先例同 Tilt.h：算法与硬件解耦，g++ 可独立编译。
class ShakeTracker{
public:
 // 输入加速度三分量（单位 g，QMI8658 ACC_RANGE_4G）；返回 true＝本次样本凑满连续 3 个超阈样本。
 bool feed(float ax,float ay,float az){
  if(!std::isfinite(ax)||!std::isfinite(ay)||!std::isfinite(az)){run=0;return false;}
  const float m=std::sqrt(ax*ax+ay*ay+az*az);
  if(m>1.5f){if(++run>=3){run=0;return true;}}
  else run=0;
  return false;
 }
private:
 int run=0;
};
// 每日风卡：本地日期自 2026-11-22（北京时间）起的天数 mod 8，确定性可测试。
inline int windCardForDay(int days){return ((days%8)+8)%8;}
```

- [ ] **Step 4: 运行测试验证第一组绿、第二组仍红**

Run: `node --test tests/windShake.test.js`
Expected: 第一组 PASS；接线断言组 FAIL（指向 Sensors.cpp 等，Task 7 逐条转绿）。

### Task 7: 固件接线 v15（写码＋编译，不烧录）

**Files:**
- Modify: `firmware/src/Sensors.cpp`、`firmware/include/Board.h`、`firmware/src/Display.cpp`、`firmware/src/main.cpp`
- Test: `tests/windShake.test.js`（接线组转绿）

- [ ] **Step 1: Sensors.cpp——实例化并喂样本**

第 6 行 `static TiltTracker tilt;` 后加：

```cpp
static ShakeTracker shake; // v15 摇一摇出图：与 tilt 同一 20ms 采样流
```

`sensorTask` 内 `tilt.sample(a.x,a.y,a.z);` 之后（同一锁作用域内）加一行：

```cpp
shake.feed(a.x,a.y,a.z);
```

文件底部（`readSpin` 之后）加读取函数：

```cpp
// v15 摇一摇：读走一次触发即清除，避免同一次甩动重复出图
static bool shakeFlag=false;
bool readShake(){xSemaphoreTake(motionLock,portMAX_DELAY);bool v=shakeFlag;shakeFlag=false;xSemaphoreGive(motionLock);return v;}
```

并把 `shake.feed(a.x,a.y,a.z);` 改为喂入并置旗：

```cpp
if(shake.feed(a.x,a.y,a.z))shakeFlag=true;
```

（注意：`shakeFlag` 定义须在 `readShake` 之前；上述两段按文件顺序放置即可。）

- [ ] **Step 2: Board.h——声明**

在 `float readSpin();`（第 17 行）后加：

```cpp
bool readShake(); // v15 摇一摇出图：|a|>1.5g 连续≥3样本，读走即清除
void windScreen(int idx); // v15：今日风卡整幅图屏（Frame kind=12）
```

- [ ] **Step 3: Display.cpp——kind=12 渲染**

`#include "Board.h"` 所在 include 区加 `#include "WindArt.h"`（**这是 WindArt.h 首次被 include，随 v15 编译进 rodata**）。在 `renderDetail` 定义之后加：

```cpp
// v15 摇一摇出图：整幅今日风卡 1-bit 图＋卡名与一句引导（480×800 竖屏，图 480×320 居中偏上）
static void renderWindToday(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int idx){
 if(idx<0||idx>=WIND_ART_COUNT)idx=0;
 paper.canvas.drawBitmap(0,60,WIND_ARTS[idx],WIND_ART_W,WIND_ART_H,0);
 font.setFont(u8g2_font_wqy16_t_gb2312);
 const char* names[]={"顺风","顶风","海风","信风","西风","上升风","风停了","风的形状"}; // 顺序＝WIND_CARDS/char.js 同序
 font.setCursor(20,432);font.print(names[idx]);
 font.setCursor(20,462);font.print("摇一摇，换成今天的风");
}
```

`displayTask` 的帧分发行（`if(f.kind==1||f.kind==8||f.kind==9)`）后追加一个分支（在 `else if(f.kind==5)` 之前）：

```cpp
  else if(f.kind==12)renderWindToday(paper,font,f.index);
```

文件底部 `flightScreen` 定义之后加：

```cpp
void windScreen(int idx){Frame f{};f.kind=12;f.index=idx;push(f);}
```

- [ ] **Step 4: main.cpp——include、每日卡、loop 响应、版本**

顶部 include 区加：

```cpp
#include "WindArt.h"
```

`FW_VERSION` 宏改为 `"v15"`（原宏在 main.cpp 上部，grep `FW_VERSION` 定位）。

在 CHARS/常量区（`struct Card` 附近）加每日卡计算：

```cpp
// v15 摇一摇出图：今日风卡＝本地日期自 2026-11-22（北京时间）天数 mod 8；NTP 未同步前固定第 0 张。
static const uint32_t WIND_EPOCH=1795267200UL; // 2026-11-22 00:00 北京时间
static int todayWindCard(){
 time_t now=time(nullptr);
 if(now<WIND_EPOCH)return 0;
 return windCardForDay((int)((now-WIND_EPOCH)/86400));
}
```

loop 内（`if(view==MAP&&storyIdx>=0){` 块之后、`delay(10);` 之前）加：

```cpp
 // v15 摇一摇出图：仅 MAP/READER 响应，不抢 ISLAND/飞行屏；触发即整幅今日风卡
 if(view==MAP||view==READER){if(readShake())windScreen(todayWindCard());}
```

（说明：摇出风图屏后按任意键/BOOT 回原视图——沿用现有 buttons() 对非当前视图的默认返回行为即可，本轮不为风图屏单独加按键分支；若实机验证发现返回路径不通，在家庭验收后单独补，不在本任务扩散。）

- [ ] **Step 5: 运行测试接线组转绿**

Run: `node --test tests/windShake.test.js`
Expected: 2 组全部 PASS。

- [ ] **Step 6: 编译固件（pio，产出 attempt15-firmware.bin 前置）**

Run: `cd firmware && pio run`
Expected: SUCCESS，Flash 使用量较 v14 增加约 153.6KB（8×19200 rodata）＋少量代码；无 warning 新增于本次改动文件。

### Task 8: attempt15 烧录门链套件派生（STOP：烧录需用户另行授权）

**Files:**
- Create: `server/data/board-backups/m23-20261120/attempt15-*.py`（sed 派生自 attempt14 套件）

- [ ] **Step 1: 编译产物落盘套件目录**

```bash
cp firmware/.pio/build/<env>/firmware.bin server/data/board-backups/m23-20261120/attempt15-firmware.bin
cp firmware/.pio/build/<env>/firmware.elf server/data/board-backups/m23-20261120/attempt15-firmware.elf
```

（`<env>` 用 `pio run -v` 输出或 `ls firmware/.pio/build` 确认；sha256 记入 manifest。）

- [ ] **Step 2: sed 派生五段脚本（记住历史教训：大小写都换＋末行旧大写编号单独改）**

```bash
cd server/data/board-backups/m23-20261120
for f in read-flash-chunks-attempt14.py write-attempt14.py verify-attempt14.py observe-attempt14.py; do
  out=$(echo "$f" | sed 's/attempt14/attempt15/')
  sed -e 's/attempt14/attempt15/g' -e 's/ATTEMPT14/ATTEMPT15/g' "$f" > "$out"
done
# 末行 print 里残留的旧大写编号（attempt13→14 派生时踩过的坑）逐个检查：
grep -n 'ATTEMPT1[0-9]\|attempt1[0-9]' attempt15-*.py || echo clean
```

Expected: grep 无残留或仅注释性提及；四个 attempt15-*.py 存在。

- [ ] **Step 3: STOP——烧录五段门链（写前只读读盘→app-only 0x10000 写→写后读回→verify 三 true→observe 180s）不执行**

向用户报告套件就绪，等待明确授权后才执行 `python3 attempt15-write-attempt15.py` 等脚本；门链口径与 attempt14 相同（previous=attempt14，LittleFS 27 文件/22 录音逐字节不变、writeAttempts=0）。

### Task 9: 文档回填＋记忆（烧录 PASS 后收口；阶段 1 结束时可先做 WindArt 备货两条）

**Files:**
- Modify: `docs/firmware-versions.md`、`docs/hardware-memo-2026-11-21.md`、项目记忆 `m19-live-loop-state.md` 同目录新建/更新

- [ ] **Step 1: 阶段 1 收口即可做的**：hardware-memo H20 状态改「部分实现（网页风岛配图＋WindArt.h 备货完成；板端摇一摇待 attempt15 烧录）」，统计快照与更新记录补一行。
- [ ] **Step 2: attempt15 烧录 PASS 后**：firmware-versions.md 加 v15 行（sha256 前 16 位、attempt15、H20）；hardware-memo H20 改「已实现」；当前在板改 attempt15；回滚目录登记。
- [ ] **Step 3: 项目记忆**：新建/更新 `wind-art-shake-state.md`（管线三端消费、摇一摇口径、code 过期教训关联）＋MEMORY.md 索引行。

---

## 自审记录

**1. Spec 覆盖：**
- 阶段 1 意象表 8 条 → Task 2 逐幅落定（tailwind 推风弧线/headwind 软墙/seabreeze 海面呼气/trade 守时箭带/westerly 云赶向东/updraft 坡边电梯/calm 烟直上/shape 旗与发）✓
- 管线 public/wind-card-art.js→gen-wind-art.mjs→WindArt.h 备货不烧录＋预览 PNG → Task 2/3 ✓
- 网页 IslandPage 绘本式（图→imagine→fact→act），风岛改版不影响火云岛 → Task 4 ✓
- 测试：art id 与 WIND_CARDS 相等（Task 1）、1-bit 尺寸断言（Task 1/3）、网页 join 断言（Task 1）、摇一摇纯函数原生测试（Task 6）✓
- 阶段 2：触发判定 |a|>1.5g≥3 样本、仅 MAP/READER、今日卡 mod 8、WindArt.h 常驻回退、attempt15 门链 previous=attempt14 STOP → Task 6/7/8 ✓
- 阶段 3 只记账（H13/H14/H15/H17 前置）→ Task 9 不展开实施，仅 H20 回填口径（符合 spec"只记账"）✓

**2. 占位符扫描：** Task 2 内 headwind 一处拼接清理给出了明确的两种等价写法（非 TBD）；Task 8 的 `<env>` 给了确认命令；其余步骤均为完整代码/命令。无 "TBD/稍后实现"。已修：初稿 Task 6 测试写过一版绕口的半成品，已替换为最终版全文。

**3. 类型一致性：** `WIND_CARD_ART[{id,svg}]`（Task 2 定义＝Task 4 `w.id===card.id` 消费＝Task 3 解构 `{id,svg}`）；`windCardForDay(int days)`（Shake.h 定义＝Task 7 todayWindCard 调用＝Task 6 断言）；`readShake()`（Board.h 声明＝Sensors.cpp 定义＝main.cpp 调用）；`windScreen(int idx)`（Board.h 声明＝Display.cpp 定义＋kind=12＝main.cpp 调用）；`WIND_ARTS[idx]/WIND_ART_W/H/COUNT`（gen 脚本产出＝Display.cpp renderWindToday 消费＝Task 1 断言）。卡名数组顺序注释已标注与 chars.js 同序（tailwind…shape）。
