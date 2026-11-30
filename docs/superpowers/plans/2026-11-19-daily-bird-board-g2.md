# Daily Bird Board G2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让已连接的 ESP32 墨水屏在静息时直接显示 n5 当前相遇，两次明确按键内完成一次纸上自然比较，离线可恢复，并与网页按同一旅程事件/决策合同同步。

**Architecture:** 保留 `nature-atom.activity-event.v1` 和 `applyJourneyEvent` 为唯一决策入口，新增真实 `board_choice` 来源；设备 queue 增加独立 journey 归档，网页按 eventId 双向合并。固件用独立 Journey 状态/事件文件，复用 `saveJson/loadJson` 和现有显示/网络任务，绝不把旅程事件塞入录音 outbox，也不重写 task.v1。

**Tech Stack:** React 19、Express 5、Node `node:test`、Playwright Chromium、Arduino/PlatformIO、ArduinoJson 7、LittleFS、原生 C++ 主机测试。

**执行边界:** 当前 `story-chain` 工作区保留历史未提交修改；不 commit、不 merge、不 push、不发布、不 repack、不擦 LittleFS、不清理 WAV。写板仅允许 app 分区且目标必须显式为 `/dev/cu.usbmodem14401`；不得操作 `/dev/cu.usbmodem14301`。真实家庭采用与 G4 玩法选择是人工门，不由自动测试代替。

---

## 文件职责

- `public/m23-progress.html` / `public/m23-progress.json`：只读本机进度仪表盘，数据来自人工维护的真实验证状态，不伪造运行中的任务。
- `src/journey/engine.js`：允许 `board_choice` 使用同一 choice 适配器，其他来源和决策规则不变。
- `server/deviceJourney.js`：每个设备 queue 的 journey 初始化、事件接收、去重与当前卡投影。
- `server/device.js`：暴露 journey 只读状态和事件上传；不改录音上传状态机。
- `src/useDeviceSync.js`：网页与设备 queue 按 eventId 双向同步，远端不可用时不阻塞本地游戏。
- `firmware/include/JourneyLogic.h`：无 Arduino 依赖的纯 C++ 选择、比例、run 状态和重放逻辑。
- `firmware/src/Journey.cpp`：ArduinoJson 事件序列化、LittleFS 恢复、服务端同步和当前卡文案。
- `firmware/src/main.cpp`：JOURNEY 视图和按键路由。
- `firmware/src/Display.cpp`：邀请、选择、结果、离线和存储错误屏。
- `tests/firmware-journey.cpp`：不依赖硬件的固件逻辑回归。
- `scripts/board-m23-preflight.sh`：显式串口、app-only 与受保护文件只读预检，不执行烧录。

### Task 1: 本机真实进度页

**Files:**
- Create: `public/m23-progress.html`
- Create: `public/m23-progress.json`
- Create: `tests/m23-progress-browser.mjs`

- [ ] **Step 1: 写失败的浏览器测试**

启动现有 Vite/Express 后访问 `/m23-progress.html`，断言页面显示 G1 已完成、G2 进行中、真实家庭门未验收；390px 无横向溢出，五秒后无 `pageerror`。测试应从 JSON 读取预期阶段，而不是把完成状态写死在 DOM 断言里。

```js
const progress=await (await fetch('http://localhost:5173/m23-progress.json')).json();
await page.goto('http://localhost:5173/m23-progress.html');
await page.getByTestId('m23-updated').waitFor();
for(const stage of progress.stages){
 const row=page.getByTestId(`stage-${stage.id}`);
 await row.waitFor();
 if(stage.status==='complete')await row.getByText('已完成',{exact:true}).waitFor();
}
expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
expect(errors).toEqual([]);
```

- [ ] **Step 2: 运行并确认 RED**

Run: `node tests/m23-progress-browser.mjs`
Expected: FAIL，静态文件 404，不能仅因页面有标题就通过。

- [ ] **Step 3: 最小实现**

JSON 使用以下真实初始状态，后续每轮只根据新证据更新 `updatedAt`、`stages` 和 `checks`：

```json
{
  "schema":"nature-atom.m23-progress.v1",
  "updatedAt":"2026-11-19T00:00:00+08:00",
  "current":"G2 真板按一下就能玩",
  "stages":[
    {"id":"g1","title":"G1 确定性网页竖切","status":"complete","evidence":"159/159；三条浏览器脚本 PASS；构建通过"},
    {"id":"g2","title":"G2 真板当前卡与同源同步","status":"in_progress","evidence":"实施中；尚未编译、烧录或真板验收"},
    {"id":"p1","title":"P1 成人真板技术门","status":"blocked","evidence":"等待 G2 固件与真实按键/屏幕检查"},
    {"id":"g3","title":"G3 本家庭三次自然相遇","status":"blocked","evidence":"必须由真实家庭参与，不能自动判定"},
    {"id":"g4","title":"G4 第二玩法与 FreeNote 异步旁路","status":"blocked","evidence":"等待家庭反馈后选择玩法"}
  ],
  "checks":[]
}
```

HTML 每五秒带缓存破坏参数读取同目录 JSON；失败时保留最后成功数据并显示“进度数据暂时未更新”，不得显示假在线。页面只读，无写接口、无外部字体或脚本。

- [ ] **Step 4: 运行并确认 GREEN**

Run: `node tests/m23-progress-browser.mjs`
Expected: PASS，所有阶段与 JSON 一致、无 JS 错误、390px 无横溢。

- [ ] **Step 5: 规格与质量双审查并记录检查点**

核对状态真实、无儿童原话、无密钥、无公开发布。更新任务状态，不 commit。

### Task 2: 真实 board_choice 合同与设备 journey 归档

**Files:**
- Modify: `src/journey/engine.js`
- Create: `server/deviceJourney.js`
- Modify: `server/device.js`
- Test: `tests/journey.test.js`
- Create: `tests/deviceJourney.test.js`

- [ ] **Step 1: 写失败测试**

在现有 journey 测试中新增板端完成事件，断言 n5→n17、24kg→4kg、truth=fiction；把 source 改成 `board_imu` 必须拒绝。设备测试构造 `{code:'a'.repeat(32),records:[]}` queue，依次接收 started/finished，重复 finished 不增加 revision；缺 parent 的 finished 不推进。

```js
const started=activityEvent(initialJourney(),{
 eventId:'board-start-1',runId:'board-run-1',gameId:'heron-meal-ratio',
 semantic:'started',source:'board_choice',nodeId:'n5'});
const first=acceptQueueJourneyEvent(queue,started);
const finished={...started,eventId:'board-finish-1',semantic:'finished',
 parentEventId:started.eventId,truth:'fiction',
 payload:{comparisonId:'heron-meal-ratio',bucketId:'bucket-24'},
 receivedAt:'2026-11-19T00:00:01.000Z'};
const second=acceptQueueJourneyEvent(queue,finished);
const duplicate=acceptQueueJourneyEvent(queue,finished);
assert.equal(second.journey.currentNodeId,'n17');
assert.equal(second.journey.lastOutcome.foodEquivalentKg,4);
assert.equal(duplicate.journey.revision,second.journey.revision);
assert.equal(second.journey.lastDecision.mode,'rules');
```

- [ ] **Step 2: 运行并确认 RED**

Run: `node --test tests/journey.test.js tests/deviceJourney.test.js`
Expected: FAIL，`board_choice` 不在 SOURCES，且 `deviceJourney.js` 尚不存在。

- [ ] **Step 3: 最小实现**

`SOURCES` 增加 `board_choice`。choice 适配器仅允许：

```js
if(game.inputAdapter==='browser_choice'){
 if(!['browser_game','board_choice'].includes(e.source))return false;
 // 保留现有 semantic、payload、truth 和 parent 校验，不增加任何传感器数值。
}
```

新服务端纯函数：

```js
export function queueJourney(queue){
 if(!validJourney(queue.journey))queue.journey=initialJourney();
 return queue.journey;
}
export function acceptQueueJourneyEvent(queue,input){
 const before=queueJourney(queue);
 const duplicate=before.events.some(e=>e.eventId===input?.eventId);
 const event=duplicate?input:{...input,receivedAt:new Date().toISOString()};
 const journey=applyJourneyEvent(before,event);
 const accepted=journey!==before;
 if(accepted){queue.journey=journey;saveQueues();}
 return {accepted,duplicate,journey,card:currentJourneyCard(journey)};
}
```

路由：

```js
deviceRouter.get('/:code/journey',(req,res)=>{
 const journey=queueJourney(req.queue);
 res.json({journey,card:currentJourneyCard(journey)});
});
deviceRouter.post('/:code/journey/events',(req,res)=>{
 const result=acceptQueueJourneyEvent(req.queue,req.body);
 res.status(result.accepted||result.duplicate?200:400).json(result);
});
```

`GET /:code/status` 增加同一 `journey` 和 `card` 投影；旧 `pack/records/outbox` 字段不变。坏 journey 不回退成“完成”，只恢复初始并保留其他 queue 字段。

- [ ] **Step 4: 运行并确认 GREEN**

Run: `node --test tests/journey.test.js tests/deviceJourney.test.js`
Expected: PASS；旧 browser_game 全部回归通过。

- [ ] **Step 5: 协议集成验证**

Run: `node tests/device.mjs`
Expected: PASS，既有 task/ACK/录音队列行为不回归；ACK 不被计为 JourneyDecision。

- [ ] **Step 6: 规格与质量双审查并记录检查点**

重点检查 source 不可伪造为 sensor、payload 重算、重复 eventId、服务端时间只写一次、queue 原子保存。更新进度 JSON，不 commit。

### Task 3: 网页与设备按 eventId 双向同步

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/useDeviceSync.js`
- Create: `src/journey/deviceJourneySync.js`
- Create: `tests/deviceJourneySync.test.js`
- Create: `tests/journey-device-browser.mjs`

- [ ] **Step 1: 写失败的纯函数与浏览器测试**

纯函数只返回本轮需要上传的事件，保持本地事件顺序，最多两条，parent 先于 terminal：

```js
const local=[started,finished];
assert.deepEqual(missingJourneyEvents(local,{events:[]}).map(e=>e.eventId),
 ['board-start-1','board-finish-1']);
assert.deepEqual(missingJourneyEvents(local,{events:[started]}).map(e=>e.eventId),
 ['board-finish-1']);
```

浏览器用 Playwright route 模拟已配对设备和 status：先返回空 journey，POST 收到 started/finished 后返回 n17；网页完成 24kg 后应上传两个原 eventId，再把一个只存在于远端的合法 board_choice run 合入本地，不重复决策。

- [ ] **Step 2: 运行并确认 RED**

Run: `node --test tests/deviceJourneySync.test.js && node tests/journey-device-browser.mjs`
Expected: FAIL，status 当前只合并 records，没有 journey 上传/合并。

- [ ] **Step 3: 最小实现**

新文件：

```js
export function missingJourneyEvents(localEvents,remoteJourney){
 const ids=new Set(remoteJourney?.events?.map(e=>e.eventId)||[]);
 return (localEvents||[]).filter(e=>!ids.has(e.eventId)).slice(0,2);
}
export async function postJourneyEvent(code,event){
 const r=await fetch(`/api/device/${code}/journey/events`,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(event),signal:AbortSignal.timeout(2500)});
 if(!r.ok)throw Error('旅程暂未同步');
 return r.json();
}
```

`useDeviceSync(setState,state)` 用 ref 保存最新 state，不把整个 state 放进轮询依赖。每轮 GET status 后：

1. 按远端 `journey.events` 顺序调用 `applyStateJourneyEvent`；返回的 `chain` 若存在也一次性更新。
2. 从最新本地 journey 取 `missingJourneyEvents`，顺序 POST 最多两条。
3. 网络失败只设置现有 `lastError`，不清空本地 journey、不撤回结果、不重发已见 eventId。
4. 保留 records 合并、`usableMotion` 和 1 秒轮询。

`App.jsx` 改为 `useDeviceSync(setState,state)`。不引入第二份 journeyMemory，不直接信任远端 currentNodeId，必须重放事件生成决策。

- [ ] **Step 4: 运行并确认 GREEN**

Run: `node --test tests/deviceJourneySync.test.js && node tests/journey-device-browser.mjs`
Expected: PASS；双向 eventId 稳定，重复合并不增加 revision/decision。

- [ ] **Step 5: 网页回归**

Run: `node tests/journey-browser.mjs && node tests/m21-path-browser.mjs && node tests/m21-context-browser.mjs`
Expected: 三条 PASS；无配对设备时本地离线路径不变。

- [ ] **Step 6: 规格与质量双审查并记录检查点**

重点检查 effect 依赖、busy 防重入、异步卸载、乱序 parent、远端重复事件、错误不打断本地游戏。更新进度 JSON，不 commit。

### Task 4: 固件纯逻辑、事件恢复与离线结果

**Files:**
- Create: `firmware/include/JourneyLogic.h`
- Create: `firmware/src/Journey.cpp`
- Create: `firmware/include/Journey.h`
- Create: `tests/firmware-journey.cpp`

- [ ] **Step 1: 写失败的主机 C++ 测试**

纯逻辑不引用 Arduino.h，覆盖：初始邀请、开始后选 24kg、完成得 4.00kg、skipped 不移动节点、旧 terminal 不重开 run、序列化事件字段重放后恢复 PLAYING。

```cpp
int main(){
 JourneyLogic::State s{};
 assert(s.phase==JourneyLogic::Phase::Invitation);
 assert(JourneyLogic::start(s,"run-1","start-1"));
 assert(JourneyLogic::choose(s,1));
 auto r=JourneyLogic::finish(s,"finish-1");
 assert(r.ok && r.foodHundredthsKg==400 && r.toNodeId=="n17");
 auto before=s.eventCount;
 assert(!JourneyLogic::finish(s,"finish-1-late").ok);
 assert(s.eventCount==before);
 JourneyLogic::State skipped{};
 JourneyLogic::start(skipped,"run-2","start-2");
 assert(JourneyLogic::skip(skipped,"skip-2").ok);
 assert(skipped.nodeId=="n5" && skipped.phase==JourneyLogic::Phase::Invitation);
 return 0;
}
```

- [ ] **Step 2: 编译并确认 RED**

Run: `c++ -std=c++17 -Ifirmware/include tests/firmware-journey.cpp -o /tmp/firmware-journey-test && /tmp/firmware-journey-test`
Expected: 编译 FAIL，JourneyLogic.h 不存在。

- [ ] **Step 3: 最小实现**

`JourneyLogic.h` 使用 `std::string`、固定三档 `{12,24,48}` 和整数百分比 `{200,400,800}`，避免浮点显示误差。State 至少包含：

```cpp
enum class Phase{Invitation,Playing,Resolved};
struct State{
 Phase phase{Phase::Invitation};
 std::string nodeId{"n5"},runId,startEventId,bucketId;
 int bucketIndex{0},eventCount{0};
};
```

只有 Invitation 可 start；Playing 可 choose/skip/finish；finish 后 Resolved/n17，重复 terminal 返回 false。事件构建函数必须输出：

```cpp
struct Event{
 std::string eventId,runId,parentEventId,semantic,truth;
 const char* source{"board_choice"};
 const char* nodeId{"n5"};
 const char* gameId{"heron-meal-ratio"};
 std::string bucketId;
};
```

`Journey.cpp` 用 `/journey-board.json` 保存 state 与未上传事件数组，加载失败回初始邀请并暴露 `storageError=true`；保存失败保留内存结果但显示“存储不足，本次只留在屏幕上”。不得调用 outbox 清理、WAV 删除或 task pack 写入。`occurredAt` 使用 `board-ms:<millis>`，服务端首次接收时写真实 `receivedAt`。

- [ ] **Step 4: 编译运行并确认 GREEN**

Run: 同 Step 2
Expected: exit 0；离线完成、跳过、重复 terminal、恢复均通过。

- [ ] **Step 5: 静态保护扫描**

Run: `git diff -- firmware/src/Journey.cpp firmware/include/JourneyLogic.h`
Expected: 无 `outbox`、`prune`、`LittleFS.remove`、WAV 路径或 task repack 调用；只有独立 journey 文件写入。

- [ ] **Step 6: 规格与质量双审查并记录检查点**

检查两次按键内开始、比例整数化、事件 parent/run、存储失败不伪报持久化。更新进度 JSON，不 commit。

### Task 5: 墨水屏、按键与服务端同步集成

**Files:**
- Modify: `firmware/src/main.cpp`
- Modify: `firmware/src/Display.cpp`
- Modify: `firmware/src/Network.cpp`
- Modify: `firmware/include/Board.h`（仅声明 Journey 初始化所需接口时）
- Test: `tests/displayLayout.test.js`

- [ ] **Step 1: 写失败的显示与路由测试**

在现有 displayLayout 测试加入 journey 六种 Frame 文案，调用现有 `hostFooterRects` 验证 footer 不越界；文本必须包含“纸上比例想象”，离线结果必须包含“离线·结果已保存”，存储失败不得包含“已保存”。

- [ ] **Step 2: 运行并确认 RED**

Run: `node --test tests/displayLayout.test.js`
Expected: FAIL，journey 文案/布局尚不存在。

- [ ] **Step 3: 最小显示与按键实现**

新增 `View::JOURNEY` 和 kind=7 的 Journey Frame，复用 480×800 竖版安全区。显示状态：

- Invitation：标题“怎样抓到一条鱼”，邀请“大蓝鹭一口能吞下多大的鱼？”，footer“中键加入｜下键字堆”。
- Playing：当前档位 12/24/48kg，footer“上下选择｜中键想象”。
- Resolved：标题“冰下的磷虾”，正文“约 24 公斤 → 约 4 公斤食物；纸上比例想象，不是真实进食”，footer“中键字堆”。
- Offline：在 Resolved footer 明示“离线·结果已保存”，只有 `saveJson` 成功才可出现。
- Storage error：正文“存储不足，本次只留在屏幕上”，不显示保存成功。

按键：Invitation 中键 start、下键回 STACK；Playing 上下 choose、中键 finish；Resolved 中键回 STACK。长按中键保留停止 motion；JOURNEY 长按回 STACK，其余视图长按回 JOURNEY，使静息入口可恢复。setup 最终改为 Journey 初始化后 `showJourney()`，不调用 `showStack()`。

- [ ] **Step 4: 网络最小实现**

networkTask 每轮只处理 journey 待上传事件，POST `/api/device/<code>/journey/events`；200 且响应 eventId 已归档才从 journey pending 移除。GET `/api/device/<code>/journey` 仅在本地无 PLAYING/未上传事件时接收卡片投影，避免覆盖离线进行中状态。旧 `fetchTask()` 的 task.v1、三页 pack 校验和 ACK stored 保持原义，不能把 ACK 当 journey revision。HTTP 失败保留 pending，离线屏不冒充服务器同步。

- [ ] **Step 5: 运行测试并编译固件**

Run: `node --test tests/displayLayout.test.js && "$HOME/.platformio/penv/bin/python" scripts/pio-run.py run`（在 `firmware/` 目录）
Expected: 测试 PASS，PlatformIO `SUCCESS`；记录 firmware.bin 时间和大小，不把编译成功称为真板通过。

- [ ] **Step 6: 规格与质量双审查并记录检查点**

核对六类屏、按键返回路径、旧录音/任务/运动不回归、pending 上传幂等和锁粒度。更新进度 JSON，不 commit。

### Task 6: 写板预检与 app-only 烧录门

**Files:**
- Create: `scripts/board-m23-preflight.sh`
- Modify: `scripts/board-flash.sh`

- [ ] **Step 1: 写预检脚本**

脚本只读检查：参数串口必须非空且显式等于已核实目标；固件存在且比 Journey 源文件新；PlatformIO upload 命令不包含 erase；列出 app 分区目标；校验两个 usbmodem 时绝不回退 `head -1`。脚本不访问密码、不 repack、不擦除、不上传。

```bash
#!/bin/bash
set -euo pipefail
PORT="${1:-}"
[ "$PORT" = "/dev/cu.usbmodem14401" ] || {
 echo "拒绝：必须显式指定已核实的 ESP32 /dev/cu.usbmodem14401"; exit 1; }
[ -c "$PORT" ] || { echo "目标串口不存在"; exit 1; }
[ -s firmware/.pio/build/nature_atom/firmware.bin ] || { echo "固件缺失"; exit 1; }
echo "预检通过：仅允许 app-only 上传；LittleFS/outbox/WAV 不在写入范围"
```

`board-flash.sh` 删除默认 `ls ... | head -1`，无参数直接退出，并提示 `bash scripts/board-flash.sh /dev/cu.usbmodem14401`。

- [ ] **Step 2: 运行只读预检**

Run: `bash scripts/board-m23-preflight.sh /dev/cu.usbmodem14401`
Expected: PASS；若端口、固件时间或设备身份任何一项不符则停止，不换端口猜试。

- [ ] **Step 3: 记录受保护数据基线**

用既有只读 status/串口日志可获得的证据记录 outbox 数量和 WAV 文件清单/大小；若当前工具无法安全枚举，明确写“基线不足，禁止烧录”，不能用 app-only 推断替代证据。

- [ ] **Step 4: 执行已授权 app-only 写板**

仅当 Step 2/3 都有证据，运行：

Run: `bash scripts/board-flash.sh /dev/cu.usbmodem14401`
Expected: PlatformIO upload SUCCESS；不使用 erase、不写 filesystem image、不操作 14301。

- [ ] **Step 5: 烧录后保护复核**

重读 outbox/WAV 清单并与基线一致；任何差异都标记 P1 BLOCKED，不自动清理、不再次烧录碰运气。更新进度 JSON，区分“已编译/已烧录/真机未验收”。

### Task 7: 全量验证、P1 成人门与后续人工门

**Files:**
- Modify: `public/m23-progress.json`
- Create: `docs/superpowers/specs/2026-11-19-daily-bird-board-p1-evidence.md`

- [ ] **Step 1: 自动回归**

Run: `npm test && npm run build && node tests/journey-browser.mjs && node tests/m21-path-browser.mjs && node tests/m21-context-browser.mjs && node tests/journey-device-browser.mjs && node tests/m23-progress-browser.mjs && git diff --check`
Expected: 全部 exit 0，记录实际测试数；任何失败先定位并修复，不更新为完成。

- [ ] **Step 2: P1 成人五局证据表**

证据文档逐局记录 `runId/startEventId/finishEventId/revision/屏显时间/离线降级/重开后数量`，目标 5/5 可追溯、至少 4/5 在 60 秒内出现对应新拍点、开始不超过两次动作、无手机补文字。无法实际按键或目视时状态保持 blocked，不用协议模拟代替。

- [ ] **Step 3: 六类屏幕目视**

保存静息、邀请、选择/进行中、结果、离线、存储不足的真实目视结论；只看过模拟布局不算真机零重叠/零裁切。

- [ ] **Step 4: G3 家庭门**

保持 blocked，直到真实家庭三次自然使用中有至少两次主动继续、两次独立完成、两次成人说清因果，以及好玩/好用/够智能评分和反例。不得催孩子、伪造原话或自动评分。

- [ ] **Step 5: G4 选择门**

只有家庭反馈后才在声音猜想、窗边共读、识别中确定第二玩法；之后另写同合同实施计划和人工审核 FreeNote 异步旁路，不预先自动生成模型内容。

- [ ] **Step 6: 最终边界报告**

进度页和最终答复分别列出：网页软件、协议模拟、固件编译、实际烧录、真板 P1、家庭 G3、G4 的真实状态。保留工作区，不 commit、不发布、不合并。
