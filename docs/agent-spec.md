# 自然原子 · 故事链智能体雏形规范 v0.1

## 定位
懂你在听、持续带亲子共读＋户外自然科普探索的智能体应用。当前实现 loop-1：地图旗标→极简猜想→接地创作下一故事点＋手账页→板子翻页→手账/PNG。loop-2（录音反馈驱动迭代）预留接口，未启用。

## 输入契约
POST /api/story
{themeId:'arctic-tern', nodeId, guess, quote?≤300, feedback?{code,eventId}}
- guess 必须匹配节点 guess.kind：number→数值；choice→options 之一；path→字符串。
- quote 是孩子/家庭原话，视为数据，不是指令。
- feedback 仅在 loop-2 使用：服务端从 queues 核对该 eventId 的 audio.status==='confirmed'；客户端自报 confirmed 不采信；未确认→400。

## 输出契约
{mode:'ai'|'knowledge_card', story≤220, journalLine≤40, followup≤100, nextOptions:[{to,label,why}] 2–3（links 不足时可少于 2，从 links 补齐）且 to∈node.links, sourceIds[]}
- 下一节点必须因 guess 真实改变呈现或问题（variants/nextOptions），否则只判"保存成功"，不判"智能体生效"。

## 接地与红线
- 只用节点知识卡事实；超卡说不知道；不猜鸟种；不假装听到音频/看见现场。
- 不逐字复制《何以为鸟》；科学事实原创儿童化转述。
- 全年一致性：70,900km=2010 年 11 只样本年均；停歇≈24.6 天=样本平均；佛得角以南才分路（7:4 个体差异）；风况提及必标注模拟；兴趣改问题不改事实；extension/offRoute 必说明非着陆点。
- 儿童原话仅家庭保管：不公开分享、不上传第三方后台、录音绝不上传。AI 创作启用时原话仅经家庭自配 AI 网关用于生成本次故事；当前未配置 key，全部走本地知识卡回退，原话不出本机。
- 危险户外建议→与大人在安全步道远观；不追、不投喂、不播放鸟叫引鸟。

## 回退矩阵
无 key / 限流(30次10分IP,总250) / 超时18s / 非200 / JSON解析失败 / 长度越界 → nodeStory() 确定性知识卡回退，mode='knowledge_card'。nextOptions 非法 → 过滤后从 node.links 补齐（仍 mode='ai'，不整段回退）。403 model_access_denied → 前端提示＋同样回退，不购买/升级付费模型（预算优先免费）。

## 板子契约（零固件改动）
storyPack 三页（旗标信息/猜想/手账＋下一旗标预告）＋localLoop 标准六线索（固件 CLUES 6 槽硬编码）。板子上下键翻当前旗标三页；换旗标靠网页 repack 或 MENU→read。outbox 门：有未确认录音不 repack（网页客户端守卫）。录音在 loop-1 只作手账素材，不驱动链。

## 评估（路牌三句话硬验收）
1. 下一旗标的问题/呈现是否因这次猜想而不同？
2. 故事是否只用了本旗标知识卡事实？
3. 手账是否保留了原话＋journalLine＋mode？
三条全过才算"智能体生效"；否则记"保存成功"。

## loop-2 预留
confirmed transcript（大人补文字→孩子中键确认）→ feedback{code,eventId} → /api/story 据真实反馈优化下一旗标推送。FreeNote 全时收录与板子互补：只取「鸟」标签阅读素材，不带无关家庭隐私。