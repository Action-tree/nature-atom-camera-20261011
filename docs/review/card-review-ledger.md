# 火/云卡面校对台账（P2 管线，spec 2026-11-21-fire-cloud-content-pipeline-design.md §6）

> 每批候选生成与发布各记一行；approved/rejected 状态以 server/data/card-candidates/*.json 的 status 字段为准，本台账是人工过程记录。随「每次汇总必提交」纪律走。

## 2026-11-21 · 管线建立
- 台账创建；候选目录 server/data/card-candidates/；发布器 scripts/promote-stack-cards.mjs。
| 2026-11-22 | 校对调整：问句改观察式（火1/火2/云1 换问句），sourceNote 假引用待清理 | freenote-20261121-b1 | fire-20261121-b1-1/2、cloud-20261121-b1-1 | pending | 等家庭终审 |

## 2026-11-21T16:15:54.875Z · 批次发布
- 队列 code: 7df4fa054501f345f7925645538a0650；taskId: 607f2ae4-b672-43b4-83d6-d7aff048269c
- 火 6 张 / 云 3 张（approved，候选见 server/data/card-candidates/）
- 领取状态: 待板子连网（GET /api/device/:code/task）

## 2026-11-21T16:19:45.579Z · 批次发布
- 队列 code: 30906b552292f232bb77b27166e6cec9；taskId: 4973078f-e799-4dda-a764-b81064c5564b
- 火 6 张 / 云 3 张（approved，候选见 server/data/card-candidates/）
- 领取状态: 待板子连网（GET /api/device/:code/task）

## 2026-11-21T16:20:38.734Z · 批次发布
- 队列 code: 03a4d77cbfdfb4cc97cd99ec0adfe9e1；taskId: 59731e66-859a-4551-ba7b-e06df3c8003a
- 火 6 张 / 云 3 张（approved，候选见 server/data/card-candidates/）
- 领取状态: 待板子连网（GET /api/device/:code/task）

## 2026-11-21T23:54:02.056Z · 批次发布
- 队列 code: 88c0860ed27e31400b3735589ef5d992；taskId: c81d157b-0430-47dd-961e-01b0a63d1bad
- 火 6 张 / 云 3 张（approved，候选见 server/data/card-candidates/）
- 领取状态: 待板子连网（GET /api/device/:code/task）
