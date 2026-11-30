# 「火」「云」内容生产管线 SPEC（P2 智能生产泛化，2026-11-21）

> 来源：docs/superpowers/specs/2026-11-21-one-screen-and-production-roadmap-spec.md §3（P2）＋本轮脑暴五项决策。
> 定位：P2 首批闭环设计定稿。上游优先级单一事实源仍是 one-screen-and-production-roadmap-spec；硬件账本见 docs/hardware-memo-2026-11-21.md（本轮新增 H19）。

## 0. 脑暴决策锚点（2026-11-21，用户逐项拍板）

| # | 决策 | 结论 |
|---|---|---|
| D1 | 首批生产内容 | 火/云字堆卡面（imagine/fact/act/question 四字段） |
| D2 | AI 执行者 | server AI_GATEWAY 脚本（复用 server/index.js:42-47 链路；消耗 API 费用，先小批量试再放量） |
| D3 | 板端通道 | 火/云卡面改走任务包（taskDoc 读取＋内置回退），新内容免烧录 |
| D4 | 校对门形态 | 文件台账＋会话确认（候选 JSON＋docs 台账，approved 才进包） |
| D5 | FreeNote 语料 | 本轮接入：MCP 只读拉取→低敏批次→成人本机确认→生成脚本读批次文件 |

## 1. 管线架构（方案 A：候选目录＋单向晋级）

```
FreeNote 低敏批次（PatchX MCP 只读→会话确认→落 JSON）
        ↓
scripts/generate-stack-cards.mjs（读批次＋口吻规范，调 AI_GATEWAY）
        ↓
server/data/card-candidates/（候选 JSON，status=pending）
        ↓
docs/review/card-review-ledger.md（用户会话圈选/驳回→approved/rejected）
        ↓
scripts/promote-stack-cards.mjs（只灌 approved，两处发布）
        ├─→ 任务包 stackCards 字段 → make-board-pack 注入 → POST 队列 → 板子连网即换
        └─→ src/chars.js 数据段重写（生成器产物，网站同源）
```

单向晋级 pending→approved 是校对门的结构保证：生成≠发布，校对通过才进包。生成与发布分两步脚本，各自可独立重跑（同批候选重生成会覆盖 pending，不覆盖 approved）。

## 2. 候选卡数据结构

`server/data/card-candidates/fire.json` / `cloud.json`（数组）：

```json
{
  "char": "火", "id": "fire-heat-researcher-3",
  "name": "热量研究员",
  "imagine": "…", "fact": "…", "act": "…", "question": "…",
  "sources": ["freenote-2026-11-21-batch1"],
  "status": "pending",
  "generatedAt": "2026-11-21T…",
  "reviewNote": ""
}
```

- 字段预算按 src/chars.js 现有卡面实测上限（2026-11-21 核对 FIRE/CLOUD 卡原文）：name≤6、imagine≤30、fact≤34、act≤28、question≤16（全角计）。promote 校验超长即拒。
- `sources` 必非空：至少一个低敏批次 id（FreeNote 派生）或 `hand-2026-11-21`（人工基线），保证每张卡可溯源。
- id 规则 `{char}-{批次}-{seq}`（如 `fire-20261121-b1-1`），批次来自 FreeNote 批次 id，同批不重号。
- 卡面结构 `{id,name,imagine,fact,act,question}` 与 chars.js `FIRE_CARDS/CLOUD_CARDS` 同形，网站/固件零字段映射成本。

## 3. 口吻规范（生成脚本内置 system 提示，不外置可漂移）

1. 鸟语/自然视角第一人称，去教育感、去"被看的鸟"视角（沿用 arctic-tern 内容标准）。
2. fact 必须可查证的自然事实，不伪造鸟种/数据；question 是开放想象钩子不是测验题。
3. 不逐字复制帕奇Go《火的想象·嘉北小镇六卡探索手册》原卡文案（改编关系保留在 chars.js 注释）；不逐字复制 FreeNote 口述原话（只吸收主题与兴趣信号）。
4. 每张卡输出 sources 提示词要求引用批次依据；无法溯源的产出直接丢弃。

## 4. FreeNote 语料接入（三步，沿用 2026-11-19 spec 成文边界）

1. **只读拉取**：会话内经 PatchX Freenote MCP 取兴趣标签/摘要（platform=mobile，limit 受控；原始口述只作分析，不写入任何交付物）。
2. **低敏批次**：整理为 `server/data/freenote-corpus/batch-YYYYMMDD.json`——仅含标签、主题词、年龄段/时段信号，无原话、无姓名。
3. **成人本机确认**：用户在会话确认批次内容后，generate 脚本才读取该文件；未确认批次脚本拒读。

## 5. 固件改造（v14，attempt14 烧录另行授权）

- `main.cpp`：`taskDoc` 含 `stackCards`（按 char 分组的数组）时，`drawIsland` 抽卡池从它构建；缺失或字段残缺→回退现有 `fireCards/cloudCards` 编译期常量（旧包永远可玩，回退是默认路径不是异常路径）。
- `Display.cpp`：删除 `STACK_CHARS/PINYIN/WHISPER` 第二份硬编码，字面量与 main 同源（改由 taskDoc/常量单源提供）。
- 资源预算：火 6＋云 3 卡（CARD_COUNTS={8,6,3,3,3,3}，fire=6）× 四字段 ≈ 5KB 文本（taskDoc JSON 内），LittleFS 3.58/6MB 无压力；无新增大缓冲，走既有 taskDoc JsonDocument；`Journey::begin()` 栈帧门链继续断言。
- 交互不变：字堆拨杆切换字牌、中键进卡、岛底返回；卡面轮换对按键零感知。

## 6. 发布链路

- `promote-stack-cards.mjs`：校验 approved（字段长度/必填/sources 非空）→ 重写 `src/chars.js` 数据段（以标记对 `// CARD-DATA-BEGIN/END` 包裹，只替换标记间的卡数组；shuffleBag/nextDraw 等逻辑与改编注释不动；加「勿手改」头）→ 调 make-board-pack 注入 `stackCards` → POST `/api/device/queue`。
- 板子连网领取即换（GET /api/device/:code/task 已有），无需 repack/烧录。
- 发布记录落台账：批次、各卡状态、驳回理由、发布包 taskId、领取状态。

## 7. 测试

- generate：假响应单测（mock AI_GATEWAY，不真调 API）；system 提示含口吻规范断言；未确认批次拒读。
- promote：approved-only 断言（pending/rejected 拒灌）；字段校验（超长/缺 sources 拒）；chars.js 重写幂等（两次跑 diff 为空）。
- 固件：displayLayout 断言 taskDoc 卡面读取＋回退分支；协议级验证：buildPack 注入 stackCards 后 schema/pages 校验项不变（Network.cpp:90 只查 schema/pages/id，新字段透明通过）；板端解析真板 observe 取证。
- 全量门：npm test＋pio run＋预览页对照（board-preview 生成器同步读 chars.js 数据段）。

## 8. 错误处理

- AI_GATEWAY 失败：脚本退出非零，不产半截候选（管线不静默降级，区别于 server/index.js 的运行时回退）。
- 校验失败候选：标 rejected 留台账，不进包。
- 板子未连网：队列过期（expiresAt）后重跑 promote 重发即可，数据无状态丢失。
- 旧包/缺字段：回退内置卡面，不做版本握手。

## 9. 边界（沿用 SPEC §6，不重复论证）

只写 app 分区、不擦 LittleFS、不 prune WAV、不碰 outbox（除非显式授权）；不 commit；儿童录音家庭保管；无公网 tunnel；不伪造鸟种/数据/ACK；测试脚本对真板只读（GET status 除外）；attempt14 烧录须单独授权；AI_GATEWAY 消耗 API 费用，先小批量（火 2 张＋云 1 张）验证质量再放量。

## 10. 验收门

1. 生成门：小批量 3 张候选通过口吻/长度/溯源人工抽检。
2. 校对门：台账记录首批 approved/rejected 全过程。
3. 发布门：promote 后 chars.js 数据段一致断言绿、任务包含 stackCards。
4. 板端门：attempt14 烧录门链（待授权）＋串口取证回退/读取路径。
5. 家庭门：真板连网领取新卡面目视＋网页同源目视。
