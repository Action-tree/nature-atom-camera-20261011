# M19 核心闭环：在线听＋后台智能体（手机网页首发）

日期：2026-11-18 ｜ 状态：方向已获用户批准（已有 MOSS Key；手机网页先）

## 用户原话（M19）

「这个逻辑就是答题逻辑，没有启发和想象，也没有有意思的图像和轮廓……AI能在线听，不是录音，而是智能在后台有逻辑的智能体运作……先把这个核心能力和逻辑闭环弄清楚，不然一切细节的修改，都不是最高优先级！」

## 诊断

旧闭环＝题目→录音→对答案，闭环里没有智能体。新闭环：

孩子随时开口（无录音键、无提交）→ 麦克风流式上行 → MOSS-Live 前台（实时听＋语义轮次＋语音接话）⇄ 本地后台 executor（兴趣档案＋故事进度＋显影决策）→ 屏幕随话显影轮廓图 → 手账留存 → 下一轮。

## 架构（已核官方协议 /en/docs/reference/moss-live）

- 浏览器不能设 Authorization header → 本地 server 中转：浏览器 ⇄ WS `/live` ⇄ server ⇄ WSS `wss://api.mosi.cn/v1/realtime?model=moss-live-1.0`（Key 只在 server 握手 header，来自 server/.env `MOSS_API_KEY`，绝不进聊天/git/前端）。
- 会话流：attach_session → session.update（persona＋instructions＋tools）→ media.configure（上行 PCM16 16k 默认；下行 PCM16 24k；playback=server 免客户端回执）→ mic_state on → 持续上行（含静音）。
- 后台智能体 v1＝自定义 sync tools（本地毫秒级，无需 async/delegation）：
  - `show_silhouette(subject, caption?)`：把轮廓图显影到孩子屏幕（本地策展 SVG 集：燕鸥/风/云/火/猎户座/羽毛/浪/山）。
  - `remember_interest(subject, note)`：记兴趣档案，驱动后续故事排序。
- 有逻辑的部分在 server：每轮 input.transcript.done → 关键词兴趣 tally＋手账落盘 → session.instructions.append 注入最新状态（≤2000字），MOSS 接话始终带着孩子的兴趣与故事进度。
- 手账：server/data/live-journal.jsonl（儿童数据仅本地，目录已 gitignore，不发布）。

## 计费与控量（已如实告知用户）

免费期 2026-11-18 12:00 已结束；¥0.15/分钟按连接时长（含沉默），握手预冻结 ¥0.45，3 路并发。控量：浏览器断开即断 MOSS；LIVE_MAX_MINUTES（默认 10）硬顶自动断开；每轮测试汇报连接分钟数。不自动充值。

## 验收

真实对话 3 轮：无题目、无提交键；屏幕随话显影轮廓；手账有留存；npm test 全绿（桥接用 mock 上游，不花钱）。真机通话验收需用户放 Key 后进行。

## 边界

- 手机 getUserMedia 需安全上下文；且历史事实：Mac 有线/手机 WiFi 路由隔离。先在 Mac 浏览器 localhost 验收；手机第二步需热点同网或 HTTPS，届时另行处理。
- 板子第二步：固件录音改流式上行接同一 server（本轮不动固件）。
- 模拟测试≠真实通话；无 Key 时页面明确提示，不伪造。