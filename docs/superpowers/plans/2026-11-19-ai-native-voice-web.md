# M20 AI 原生语音 Web 实施计划

> **For agentic workers:** 本计划在当前会话内联执行（无可用通用 implementer subagent），每任务完成后立即跑对应验证（TDD/回归），全部完成后跑全量＋浏览器走查＋硬件同步。
> Spec：docs/superpowers/specs/2026-11-19-ai-native-voice-web-design.md（已拍板）

**Goal：** 删全部逐页话筒/输入框，代之以「回音石」实时语音入口；板子页简约；顶栏标题平行；三主题落名；同步至硬件端。

**Architecture：** 纯前端 React (src/field/*, src/components/*) 改造＋复用已建成的 /live DashScope 桥（零协议改动）；server 加只读 live 手账端点；板子经 repack 同步。

---

### T1 删除 VoiceInput 全部挂载（9 处）＋组件＋voiceCapture.js

- 改 src/components/{StoryPage→field/StoryPage, CoRead, Listen, Outdoor, MotionRace, field/IslandPage, field/EinkView}.jsx：删 import 与 `<VoiceInput .../>` 及其 state（quote/note 等）中仅服务该控件的残留；保留各自「保存进手账」按钮链路的降级路径（无 quote 时按钮禁用或收空记录——按各页现有 saved 逻辑最小改动）。
- 删文件：src/components/VoiceInput.jsx、src/voiceCapture.js。
- 回归点：Journey.jsx、StationPage.jsx 本就 0 引用，T5 一起删。
- 验证：`grep -rn "VoiceInput\|voiceCapture" src/` → 0 命中；`node --test` 全绿。

### T2 回音石实时语音入口（顶部栏常驻，web 模式）

- FieldReader.jsx：header `field-controls` 前加「回音石」pill（Mic 图标＋「回音石」）；点击打开应用内覆盖层（fixed 全屏 iframe src=/live.html，右上关闭按钮，Esc 关闭）；eink 模式隐藏。
- live.html：加返回入口（左上「← 回到自然原子」链接，history.length>1 时 history.back()，否则 location='/'）。
- 验证：浏览器走查点开→live.ready→关闭返回原页（verify 脚本或手动截图）；`npm test`。

### T3 板子页简约

- BoardGuide.jsx：删「博物馆式线路·一屏一件事」5 条说明整块与多状态长文案；保留连接码面板、DeviceInbox 收件箱、装地图按钮、页脚状态。面板 4→2。
- 验证：DOM 走查面板数；板子连接功能不回归（无板在线时 UI 降级正常）。

### T4 顶栏标题平行＋主题落名

- FieldReader.jsx header：logo 旁加 `<span class="brand-name">自然原子相机 · 每日观鸟</span>`（同行 flex）。
- field/pages.js：island 标签改「风岛 · 每日观鸟」「火岛 · 火的想象」「云岛 · 每日一山」。
- StackPage/IslandPage 若有硬编码「风岛·八种风」等旧名同步改（grep 核实，eink 同步）。
- number 猜想步进器：StoryPage guess-controls 的 `<input type=number>` 改 ＋/− 步进按钮（0 起步，步长 1，长按加速不做）。
- 验证：截图目视 logo 与标题同行；grep 无「八种风」残留（测试断言同步）。

### T5 死代码删除

- 删 src/components/Journey.jsx、src/field/StationPage.jsx（0 引用已核实）。CLUES 等被 StationPage 独占的导出若连带死则同删（grep 核实）。
- 验证：`npm test` 全绿。

### T6 手账页 live 行（server 端点＋Badge 展示）

- server/live.js 或 index.js：`GET /api/live/journal` 读 journalPath 末 50 行 JSON（只读本机；不加 Key）。测试：mock 落手账后 GET 返回含 child 行。
- Badge.jsx：加「回音石对话」小节 fetch 该端点显示孩子话/阿风话行（离线/无数据显示空态一句）。
- 验证：新测试例＋浏览器手账页走查。

### T7 全量验证＋浏览器走查

- `node --test --test-timeout=30000 --test-force-exit tests/*.test.js` 全绿。
- dev server 走查：atlas→story→islands→badge 各一屏，回音石入口开/关，板子页两面板。
- VALIDATION.md M20 段＋记忆更新。

### T8 硬件端同步（gated 板子在线）

- GET /api/device/<code>/status 只读确认在线→repack 最新 storyPack（含新主题名）；不在线则说明步骤留给用户，不伪造。
- 红线：固件不烧、不越权写。
