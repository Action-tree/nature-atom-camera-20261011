# 自然原子高山 3D 开机 Demo 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **用户边界优先：** 本轮不 commit、不发布、不操作硬件；保留所有既有未提交文件。

**Goal:** 交付一个可本地打开的高山 3D 开机交互 Demo：按压主锁回弹后进入 8 秒帐篷到高山的沉浸切片。

**Architecture:** 纯 JavaScript 状态机负责主锁、拉链和 8 秒时间线；Three.js 只负责渲染；Web Audio API 只负责声音。入口文件把三者粘合，构建脚本将 Three.js 与优化后的本地照片内联到一个 HTML。

**Tech Stack:** Vite/ESBuild 现有工具链、Three.js、Web Audio API、Node 原生测试、Playwright/Chrome 无头浏览器。

---

## 文件结构

- Create: `demo/alpine-boot/logic.js` — 纯状态机与时间线，不依赖 DOM/WebGL。
- Create: `demo/alpine-boot/audio.js` — Web Audio 程序合成与静音状态。
- Create: `demo/alpine-boot/scene.js` — Three.js 场景、主锁、帐篷、山体、雾和相机动画。
- Create: `demo/alpine-boot/main.js` — DOM、指针/键盘事件、渲染循环与状态机接线。
- Create: `demo/alpine-boot/styles.css` — 极简户外 UI、字卡、响应式与 reduced-motion。
- Create: `demo/alpine-boot/index.html` — Demo 页面骨架。
- Create: `demo/alpine-boot/assets/night.jpg` — 优化后的星空参考图。
- Create: `demo/alpine-boot/assets/moon-ridge.jpg` — 优化后的月牙山脊参考图。
- Create: `demo/alpine-boot/assets/camp.jpg` — 优化后的营地帐篷参考图。
- Create: `demo/alpine-boot/assets/valley.jpg` — 优化后的高山谷地参考图。
- Create: `scripts/build-alpine-demo.mjs` — 将模块与图片打包成单文件 HTML。
- Create: `tests/alpineBoot.test.js` — 状态机与声音计划的 Node 测试。
- Create: `tests/alpine-boot-browser.mjs` — 无头浏览器交互回放与截图。
- Modify: `package.json` — 加入 `three` 依赖和构建命令。
- Do not modify: 固件、server、现有 React 页面与历史文档。

### Task 1: 建立独立 Demo 骨架与本地素材

**Files:**
- Create: `demo/alpine-boot/` 及上述 assets。
- Modify: `package.json`。

- [ ] **Step 1: 检查父目录与依赖**

Run:

```bash
ls -ld demo docs/superpowers/plans
npm ls three --depth=0 || true
```

Expected: `demo` 存在；`three` 未安装或明确显示版本。

- [ ] **Step 2: 创建目录并复制/优化四张照片**

Run:

```bash
mkdir -p demo/alpine-boot/assets
SRC="/Users/gaomai/.qoder/tmp/-Users-gaomai-Desktop-------/images/0abc39e7-e00b-41ea-8619-ba444ac1f7c2"
sips -Z 1600 "$SRC/0d895686-344a-4721-a5b6-561f9cc22f15.jpg" --out demo/alpine-boot/assets/night.jpg >/dev/null
sips -Z 1600 "$SRC/8fdb7465-4f78-47b5-9b6e-9c479bad8857.jpg" --out demo/alpine-boot/assets/moon-ridge.jpg >/dev/null
sips -Z 1600 "$SRC/ce450297-eef3-47ac-ac70-3cd0f323f5dd.jpg" --out demo/alpine-boot/assets/camp.jpg >/dev/null
sips -Z 1600 "$SRC/f3576c5d-f5be-4ab6-a735-670c9b016480.jpg" --out demo/alpine-boot/assets/valley.jpg >/dev/null
```

Expected: 四张 `assets/*.jpg` 存在；不复制吸烟照片。

- [ ] **Step 3: 安装 Three.js 并添加构建命令**

Run:

```bash
npm install three
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json'));p.scripts['build:alpine-demo']='node scripts/build-alpine-demo.mjs';fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\n')"
```

Expected: `package.json`/`package-lock.json` 更新，`three` 出现在 dependencies。

- [ ] **Step 4: 创建最小 HTML/CSS/JS 文件**

Create `demo/alpine-boot/index.html`:

```html
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>自然原子 · 高山开机</title>
<link rel="stylesheet" href="./styles.css">
</head>
<body>
<main id="app" data-phase="boot">
  <canvas id="world" aria-label="自然原子高山三维场景"></canvas>
  <header class="hud"><span>自然原子</span><button id="sound" type="button" aria-pressed="false">声音关</button></header>
  <section id="copy" aria-live="polite"></section>
  <button id="carabiner" class="hit" type="button" aria-label="按住主锁，松手进入高山"></button>
  <button id="zipper" class="hit zipper" type="button" aria-label="上滑或点击打开帐篷"></button>
  <button id="replay" class="replay" type="button" hidden>再看一眼山</button>
  <div id="fallback" hidden>当前浏览器无法启动 WebGL。请开启硬件加速后重试。</div>
</main>
<script type="module" src="./main.js"></script>
</body>
</html>
```

Create `demo/alpine-boot/styles.css`:

```css
:root{color-scheme:dark;font-family:"PingFang SC","Noto Sans SC",system-ui,sans-serif;background:#071317;color:#eef2ec}
*{box-sizing:border-box}html,body,#app{width:100%;height:100%;margin:0;overflow:hidden}
#app{position:relative;isolation:isolate;background:radial-gradient(circle at 50% 30%,#17333a,#071317 70%)}
#world{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.hud{position:absolute;z-index:3;top:max(18px,env(safe-area-inset-top));left:max(20px,env(safe-area-inset-left));right:max(20px,env(safe-area-inset-right));display:flex;justify-content:space-between;align-items:center;font-size:12px;letter-spacing:.14em;color:#d7e6e3}
.hud button,.replay{min-height:44px;padding:10px 14px;border:1px solid #bfd7da55;border-radius:999px;background:#07131755;color:#eef2ec;backdrop-filter:blur(10px)}
.hit{position:absolute;z-index:4;background:transparent;border:0;touch-action:none;cursor:grab}.hit:active{cursor:grabbing}
#carabiner{left:50%;top:50%;width:min(46vw,320px);height:min(62vh,520px);transform:translate(-50%,-50%);border-radius:46%}
.zipper{left:50%;bottom:20%;width:120px;height:44px;transform:translateX(-50%)}
#copy{position:absolute;z-index:3;left:8%;right:8%;bottom:12%;text-align:center;pointer-events:none;font-family:"Songti SC","Noto Serif SC",serif;font-size:clamp(24px,5vw,54px);letter-spacing:.08em;text-shadow:0 2px 24px #000}
.replay{position:absolute;z-index:5;left:50%;bottom:8%;transform:translateX(-50%)}
#fallback{position:absolute;z-index:10;inset:0;display:grid;place-items:center;padding:24px;background:#071317;text-align:center}
[hidden]{display:none!important}
button:focus-visible{outline:3px solid #e77745;outline-offset:4px}
@media(prefers-reduced-motion:reduce){.hud button,.replay{backdrop-filter:none}}
```

Create `demo/alpine-boot/main.js`:

```js
document.querySelector('#app').dataset.phase='boot';
```

- [ ] **Step 5: 运行最小页面检查**

Run:

```bash
node --input-type=module -e "import fs from 'node:fs'; for (const f of ['demo/alpine-boot/index.html','demo/alpine-boot/styles.css','demo/alpine-boot/main.js']) { if (!fs.existsSync(f)) throw new Error(f); } console.log('scaffold ok')"
```

Expected: `scaffold ok`。

### Task 2: 状态机与 8 秒时间线（TDD）

**Files:**
- Create: `tests/alpineBoot.test.js`。
- Create: `demo/alpine-boot/logic.js`。

- [ ] **Step 1: 写失败测试**

Create `tests/alpineBoot.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBootState,pressLock,releaseLock,openZipper,tickStory,restart,phaseForTime} from '../demo/alpine-boot/logic.js';

test('主锁按住、回弹、打开后进入故事',()=>{
  let s=createBootState();
  assert.equal(s.phase,'IDLE');
  s=pressLock(s); assert.equal(s.phase,'PRESSED');
  s=releaseLock(s); assert.equal(s.phase,'REBOUND');
  s=tickStory(s,450); assert.equal(s.phase,'STORY');
});

test('拉链未达阈值不推进，点击兜底可打开',()=>{
  let s=createBootState(); s={...s,phase:'STORY',storyTime:1700};
  s=openZipper(s,20); assert.equal(s.zipperOpen,false);
  s=openZipper(s,0,true); assert.equal(s.zipperOpen,true);
});

test('8 秒切片覆盖五个阶段并可重播',()=>{
  assert.equal(phaseForTime(800),'COLD');
  assert.equal(phaseForTime(2200),'ZIPPER');
  assert.equal(phaseForTime(4000),'HANDS');
  assert.equal(phaseForTime(6800),'MOUNTAIN');
  let s={...createBootState(),phase:'REBOUND'};
  s=tickStory(s,450);
  for(let t=0;t<8000;t+=100)s=tickStory(s,100);
  assert.equal(s.phase,'REPLAY');
  s=restart(s); assert.equal(s.phase,'IDLE'); assert.equal(s.storyTime,0);
});
```

- [ ] **Step 2: 运行测试确认红灯**

Run: `node --test tests/alpineBoot.test.js`
Expected: FAIL，报错 `logic.js` 不存在。

- [ ] **Step 3: 写最小实现**

Create `demo/alpine-boot/logic.js`:

```js
export const STORY_DURATION=8000;
export function phaseForTime(ms){
  if(ms<1600)return 'COLD';
  if(ms<3200)return 'ZIPPER';
  if(ms<5000)return 'HANDS';
  if(ms<STORY_DURATION)return 'MOUNTAIN';
  return 'REPLAY';
}
export function createBootState(){return {phase:'IDLE',storyTime:0,zipperOpen:false,soundOn:false};}
export function pressLock(s){return s.phase==='IDLE'?{...s,phase:'PRESSED'}:s;}
export function releaseLock(s){return s.phase==='PRESSED'?{...s,phase:'REBOUND'}:s;}
export function openZipper(s,dragDistance=0,clicked=false){
  if(s.phase!=='STORY'||s.storyTime<1600||s.storyTime>=3200)return s;
  return (clicked||dragDistance>=80)?{...s,zipperOpen:true}:s;
}
export function tickStory(s,dt){
  if(s.phase==='REBOUND'){
    if(dt<450)return s;
    return {...s,phase:'STORY',storyTime:dt-450};
  }
  if(s.phase!=='STORY')return s;
  const storyTime=Math.min(s.storyTime+dt,STORY_DURATION);
  return {...s,storyTime,phase:phaseForTime(storyTime)};
}
export function restart(s){return {...createBootState(),soundOn:s.soundOn};}
```

- [ ] **Step 4: 运行测试确认绿灯**

Run: `node --test tests/alpineBoot.test.js`
Expected: 3 tests，0 fail。

### Task 3: Web Audio 程序声音

**Files:**
- Create: `demo/alpine-boot/audio.js`。
- Modify: `tests/alpineBoot.test.js`。

- [ ] **Step 1: 增加可测试的声音计划**

Append:

```js
import {audioCue} from '../demo/alpine-boot/audio.js';
test('声音计划不依赖外部音频文件',()=>{
  assert.deepEqual(audioCue('lock'),['metal','noise']);
  assert.equal(audioCue('zipper').includes('zipper'),true);
  assert.equal(audioCue('wind').includes('noise'),true);
});
```

- [ ] **Step 2: 运行确认红灯**

Run: `node --test tests/alpineBoot.test.js`
Expected: FAIL，`audio.js` 不存在。

- [ ] **Step 3: 实现音频引擎**

Create `demo/alpine-boot/audio.js`：

```js
export const CUES={lock:['metal','noise'],zipper:['zipper','noise'],wind:['noise'],rub:['rub','noise'],breath:['noise']};
export const audioCue=name=>CUES[name]||[];
export class NatureAudio{
  constructor(){this.ctx=null;this.master=null;this.on=false;}
  async unlock(){if(!this.ctx){const AC=window.AudioContext||window.webkitAudioContext;this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=.55;this.master.connect(this.ctx.destination);}if(this.ctx.state==='suspended')await this.ctx.resume();this.on=true;return true;}
  setEnabled(on){this.on=on;if(this.master)this.master.gain.setTargetAtTime(on?0.55:0,this.ctx.currentTime,.02);}
  noise(duration=.4){const b=this.ctx.createBuffer(1,Math.ceil(this.ctx.sampleRate*duration),this.ctx.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const src=this.ctx.createBufferSource();src.buffer=b;return src;}
  play(name){if(!this.on||!this.ctx)return;const now=this.ctx.currentTime;
    if(name==='lock'){for(const f of [780,1320,1960]){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(f*.72,now+.18);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.16,now+.006);g.gain.exponentialRampToValueAtTime(.0001,now+.28);o.connect(g).connect(this.master);o.start(now);o.stop(now+.3);}}
    else{const src=this.noise(name==='zipper'?.55:name==='wind'?1.4:.45);const filter=this.ctx.createBiquadFilter();filter.type=name==='wind'?'lowpass':'bandpass';filter.frequency.value=name==='zipper'?2400:name==='rub'?620:900;filter.Q.value=name==='zipper'?4:1;const g=this.ctx.createGain();g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(name==='wind'?.18:.1,now+.04);g.gain.exponentialRampToValueAtTime(.0001,now+(name==='wind'?1.4:.5));src.connect(filter).connect(g).connect(this.master);src.start(now);}
  }
}
```

- [ ] **Step 4: 运行测试确认绿灯**

Run: `node --test tests/alpineBoot.test.js`
Expected: 4 tests，0 fail。

### Task 4: Three.js 主锁与高山场景

**Files:**
- Create: `demo/alpine-boot/scene.js`。

- [ ] **Step 1: 实现可复用的三维物件与场景**

Create `demo/alpine-boot/scene.js`，包含：

```js
import * as THREE from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createCarabiner(){
  const group=new THREE.Group();
  const curve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.42,-1.1,0),new THREE.Vector3(-.72,-.55,0),new THREE.Vector3(-.62,.55,0),
    new THREE.Vector3(-.18,1.08,0),new THREE.Vector3(.48,.84,0),new THREE.Vector3(.62,.2,0)
  ]);
  const body=new THREE.Mesh(new THREE.TubeGeometry(curve,80,.12,12,false),new THREE.MeshStandardMaterial({color:0xb9ced1,metalness:.88,roughness:.24}));
  const gateCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(.62,.2,0),new THREE.Vector3(.42,-.08,0),new THREE.Vector3(.05,-.22,0),new THREE.Vector3(-.18,-.58,0)]);
  const gate=new THREE.Mesh(new THREE.TubeGeometry(gateCurve,36,.095,10,false),new THREE.MeshStandardMaterial({color:0xe77745,metalness:.75,roughness:.28}));
  group.add(body,gate);group.userData.gate=gate;return group;
}
export function createMountainLayer(color,z,scale,seed=0){
  const shape=new THREE.Shape();shape.moveTo(-12,-4);
  for(let i=0;i<=16;i++){const x=-12+i*1.5;const y=-.8+Math.sin(i*1.7+seed)*1.15+Math.sin(i*.63+seed)*.65;shape.lineTo(x,y);}
  shape.lineTo(12,-4);shape.closePath();
  const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));
  mesh.position.set(0,0,z);mesh.scale.setScalar(scale);return mesh;
}
export function createScene(canvas,quality='high'){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='high'?2:1.25));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x071317);scene.fog=new THREE.FogExp2(0x17333a,.035);
  const camera=new THREE.PerspectiveCamera(38,1,.1,80);camera.position.set(0,.1,8);
  scene.add(new THREE.HemisphereLight(0xbfd7da,0x071317,2.1));
  const key=new THREE.DirectionalLight(0xeef2ec,4);key.position.set(-3,5,6);scene.add(key);
  const rim=new THREE.PointLight(0xe77745,18,12);rim.position.set(3,-1,3);scene.add(rim);
  const carabiner=createCarabiner();carabiner.position.y=.25;scene.add(carabiner);
  const mountains=new THREE.Group();for(let i=0;i<6;i++)mountains.add(createMountainLayer(new THREE.Color().setHSL(.53+i*.012,.18,.12+i*.045),-4-i*4,1+i*.18,i*1.9));scene.add(mountains);
  const dust=new THREE.BufferGeometry();const count=quality==='high'?650:260;const pos=new Float32Array(count*3);for(let i=0;i<count;i++){pos[i*3]=(Math.random()-.5)*18;pos[i*3+1]=(Math.random()-.5)*10;pos[i*3+2]=(Math.random()-.5)*18;}dust.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const particles=new THREE.Points(dust,new THREE.PointsMaterial({color:0xbfd7da,size:.035,transparent:true,opacity:.42,depthWrite:false}));scene.add(particles);
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function render(s,t){const time=t/1000;carabiner.rotation.y=Math.sin(time*.45)*.13;carabiner.rotation.z=Math.sin(time*.7)*.025;
    carabiner.userData.gate.rotation.z=s.phase==='OPENING'?-1.1:s.phase==='PRESSED'?.16:0;
    const target=s.phase==='STORY'||s.phase==='REPLAY'?0:8;camera.position.z+=(target-camera.position.z)*.04;
    particles.rotation.y=time*.012;mountains.position.x=Math.sin(time*.08)*.25;renderer.render(scene,camera);}
  resize();addEventListener('resize',resize);return {render,renderer,scene,camera,carabiner,mountains,particles};
}
```

- [ ] **Step 2: 补充帐篷与时间线镜头**

在 `scene.js` 中增加 `createTent()`：用两个斜面 `BufferGeometry` 组成帐篷，门缝用窄矩形；`render()` 根据 `s.storyTime` 在 `COLD/ZIPPER/HANDS/MOUNTAIN` 间移动相机、雾密度、门缝宽度和山体位置。确保 `REPLAY` 时停在最终山景。

- [ ] **Step 3: 静态验证 Three.js 可导入**

Run:

```bash
node --input-type=module -e "import('./demo/alpine-boot/scene.js').then(m=>console.log(Object.keys(m).sort().join(',')))"
```

Expected: 输出包含 `createCarabiner,createMountainLayer,createScene`。

### Task 5: 交互、字卡、键盘与无障碍

**Files:**
- Modify: `demo/alpine-boot/main.js`。
- Modify: `demo/alpine-boot/styles.css`。

- [ ] **Step 1: 实现事件接线**

`main.js` 完成以下行为：

```js
import {createBootState,pressLock,releaseLock,openZipper,tickStory,restart} from './logic.js';
import {NatureAudio} from './audio.js';
import {createScene} from './scene.js';

const app=document.querySelector('#app'),canvas=document.querySelector('#world');
const lock=document.querySelector('#carabiner'),zipper=document.querySelector('#zipper');
const copy=document.querySelector('#copy'),sound=document.querySelector('#sound'),replay=document.querySelector('#replay');
let state=createBootState(),audio=new NatureAudio(),world;
try{world=createScene(canvas);}catch(e){document.querySelector('#fallback').hidden=false;throw e;}
const copyFor=phase=>({COLD:'噗！',ZIPPER:'呼～丘',HANDS:'粗糙手摩擦的声音',MOUNTAIN:''}[phase]||'');
function paint(){app.dataset.phase=state.phase;copy.textContent=copyFor(state.phase);zipper.hidden=state.phase!=='ZIPPER';lock.hidden=!['IDLE','PRESSED','REBOUND'].includes(state.phase);replay.hidden=state.phase!=='REPLAY';}
async function down(e){if(e.button!==undefined&&e.button!==0)return;await audio.unlock();state=pressLock(state);lock.setPointerCapture?.(e.pointerId);}
async function up(){state=releaseLock(state);audio.play('lock');}
lock.addEventListener('pointerdown',down);lock.addEventListener('pointerup',up);lock.addEventListener('pointercancel',up);
lock.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();audio.unlock();state=pressLock(state);}});
lock.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();up();}});
let zStart=null;zipper.addEventListener('pointerdown',e=>{zStart=e.clientY;zipper.setPointerCapture?.(e.pointerId);});
zipper.addEventListener('pointerup',e=>{state=openZipper(state,zStart===null?0:zStart-e.clientY);audio.play('zipper');zStart=null;});
zipper.addEventListener('click',()=>{state=openZipper(state,0,true);audio.play('zipper');});
zipper.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='Enter'||e.key===' '){e.preventDefault();state=openZipper(state,0,true);audio.play('zipper');}});
sound.addEventListener('click',async()=>{await audio.unlock();audio.setEnabled(!audio.on);sound.textContent=audio.on?'声音开':'声音关';sound.setAttribute('aria-pressed',String(audio.on));});
replay.addEventListener('click',()=>{state=restart(state);paint();});
let last=performance.now();function frame(t){const dt=Math.min(t-last,80);last=t;state=tickStory(state,dt);paint();world.render(state,t);requestAnimationFrame(frame);}requestAnimationFrame(frame);
```

- [ ] **Step 2: 处理拉链自动示范与阶段声音**

`frame()` 在阶段首次变化时调用 `audio.play()`：`ZIPPER→zipper/wind`、`HANDS→rub/breath`、`MOUNTAIN→wind`。如果 `ZIPPER` 持续 1.4 秒仍未打开，调用一次 `openZipper(state,0,true)`，避免演示卡住。

- [ ] **Step 3: 减少动态效果**

`main.js` 读取 `matchMedia('(prefers-reduced-motion: reduce)')`，将该值传给 `createScene()`；减少主锁摆动、相机速度与粒子数，但不删除阶段变化。

- [ ] **Step 4: 浏览器交互冒烟**

Run:

```bash
node tests/alpine-boot-browser.mjs
```

Expected: 无 pageerror；`IDLE→PRESSED→REBOUND→STORY→ZIPPER→HANDS→MOUNTAIN→REPLAY` 可完成；截图写入 `demo/alpine-boot/artifacts/`。

### Task 6: 单文件构建与完整验收

**Files:**
- Create: `scripts/build-alpine-demo.mjs`。
- Create: `tests/alpine-boot-browser.mjs`。

- [ ] **Step 1: 写构建脚本**

Create `scripts/build-alpine-demo.mjs`：

```js
import {build} from 'esbuild';
import fs from 'node:fs';
const out='demo/alpine-boot/dist/nature-atom-alpine-boot.html';
fs.mkdirSync('demo/alpine-boot/dist',{recursive:true});
const result=await build({entryPoints:['demo/alpine-boot/main.js'],bundle:true,format:'iife',write:false,loader:{'.jpg':'dataurl'},minify:true});
let html=fs.readFileSync('demo/alpine-boot/index.html','utf8');
html=html.replace('<link rel="stylesheet" href="./styles.css">',`<style>${fs.readFileSync('demo/alpine-boot/styles.css','utf8')}</style>`);
html=html.replace('<script type="module" src="./main.js"></script>',`<script>${result.outputFiles[0].text.replaceAll('</script>','<\\/script>')}</script>`);
fs.writeFileSync(out,html);console.log(out,fs.statSync(out).size);
```

- [ ] **Step 2: 构建**

Run: `npm run build:alpine-demo`
Expected: 输出单个 HTML 路径与字节数；文件内无 `node_modules`、无 CDN URL。

- [ ] **Step 3: 写浏览器回放**

Create `tests/alpine-boot-browser.mjs`：用 Playwright 打开 `file:///Users/gaomai/Desktop/自然原子相机/demo/alpine-boot/dist/nature-atom-alpine-boot.html`，收集 `pageerror` 与 console error；按住主锁 120ms 后松开；等待 `data-phase="STORY"`；在拉链阶段点击打开；等待 `REPLAY`；检查字卡与重播按钮；截取主锁、拉链、山景三张图。

- [ ] **Step 4: 运行单元测试与构建验收**

Run:

```bash
node --test tests/alpineBoot.test.js
npm run build:alpine-demo
node tests/alpine-boot-browser.mjs
```

Expected: 单元测试全绿；浏览器回放无错误；三张截图存在；最终 HTML 可直接双击打开。

- [ ] **Step 5: 检查交付边界**

Run:

```bash
git status --short demo/alpine-boot scripts/build-alpine-demo.mjs tests/alpineBoot.test.js tests/alpine-boot-browser.mjs package.json package-lock.json
```

Expected: 只出现本轮新增/修改文件；不 commit、不 push、不发布。

## 自审清单

- [ ] Spec 的主锁、8 秒切片、三处字卡、声音、静音、重播、键盘、reduced-motion、WebGL 降级均有任务覆盖。
- [ ] 桨、前叉、营灯未假装实现。
- [ ] 吸烟照片与烟草情节未进入儿童版。
- [ ] 所有照片来自用户本地素材，构建后不依赖 CDN。
- [ ] 不修改固件、server、现有 React 页面。
- [ ] 不 commit、不发布、不操作硬件。
