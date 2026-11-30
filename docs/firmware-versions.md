# 固件版本登记表（自然原子相机 · 今日观鸟板）

每次烧录升级在此登记：版本号、日期、app 分区镜像 sha256（前 16 位）、主要变更、板端可见标志。版本号来源：`firmware/include/Board.h` 的 `FW_VERSION`（v9 起板子开屏卡与故事页 footer 右下角、串口 READY 行都会显示，可现场核对"板子跑的是哪一版"）。

## 当前在板

**attempt15 · v15**（2026-11-22）：风中心配图与摇一摇出图——WindArt.h 8×19,200B（1-bit SVG 轮廓配图，PROGMEM rodata，不占 LittleFS）、WIND_EPOCH=1795276800（2026-11-22 00:00 北京）按日取今日风卡、ShakeTracker |a|>1.5g 连续≥3 样本摇一摇触发风图屏。五段门链 PASS（app-only 0x10000 写入，LittleFS 与 22 条家庭录音逐字节不变）。见下方登记行。

| 版本 | attempt | 日期 | app sha256（前16位） | 主要变更 | 板端可见标志 |
|---|---|---|---|---|---|
| **v15** | **attempt15** | **2026-11-22** | `c648a35269983073` | ①风卡 SVG 轮廓配图：WindArt.h 8×19,200B 1-bit 位图（网页风岛 SVG → gen 脚本 → PROGMEM rodata，不占 LittleFS），网页与板端同源。②摇一摇出图：ShakeTracker |a|>1.5g 连续≥3 样本触发风图屏（今日风卡＝WIND_EPOCH 1795276800 按日 mod 8）。③航段语音只记账。烧录门链两处修正：outbox 断言放宽为「eventId 存在＋path 不变」（status 推进合法）、state_files 白名单补 /journey-board.json。 | 串口 `READY fw=v15 …`＋开机首屏 `SCREEN kind=1 idx=0`（observe 已取证）；摇一摇出今日风卡图（屏显待家庭目视）；MAP 内持续倾斜时 M24 分档可能覆盖风图屏 |
| **v14** | **attempt14** | **2026-11-22** | `3b9acc29eb2c28e8` | ①H19 任务包卡面数据通道：/task.json 带 `stackCards` 时动态卡池 rcName/rcImagine/rcFact/rcQuestion[6][8] 装载（refreshCards），缺失回退内置 26 张常量（回退是默认路径）；越界防御先 give 锁再返回。②字堆元数据（拨号/拼音/耳语）单源注入 setStackMeta，删除 Display.cpp 第二份硬编码。③卡岛问句行恢复（「问：」观察/发现/对比式新口吻）。 | 串口 `READY fw=v14 …`＋开机首屏 `SCREEN kind=1 idx=0`（observe 已取证）；无 stackCards 包时与 v13 同屏面（屏显待家庭目视）；连网领取 03a4d77c… 队列后火云卡面轮换 |
| **v13** | **attempt13** | **2026-11-21** | `3d1420054dd24bc9` | ①故事页 fact 整条一屏（≤52 字预算），拨杆＝切旗标、中键进详情，storyPart/pieceOf 翻段链路整体移除（main/Display/预览三表面）。②详情页 12 航段主图各自成图：public/detail-art-scene.js（12 幅 SVG，bird() 与 NodeArt 同源）→ gen-detail-art.mjs（Chrome 渲染→亮度阈值→1-bit）→ DetailArt.h PROGMEM 230,400B（rodata，不占 LittleFS）；renderDetail 按 flags[].art 取图，旧包/未知 art 回退燕鸥线稿。③回音石图标 Mic→AudioLines（中文名不动）。④内容钩子化：n6 帽子换羽、n14 分两队。⑤陈旧「18」标签清理为 12（AtlasEntry/EinkView/storyBook/board-museum/预览）。 | 串口 `READY fw=v13 …`＋开机首屏 `SCREEN kind=1 idx=0`（observe 已取证）；详情页逐段换图、故事页 fact 一屏（屏显待家庭目视） |
| **v12** | **attempt12** | **2026-11-21** | `1c03102f4a8feaf7` | ①旧流程下线：旅程卡/6关线索屏/BOOT录音入口全部删除（户外模式待用户单独设计），Journey 数据逻辑与网络同步保留为休眠资产。②BOOT 键位定版：短按＝返回上一级（详情→故事页→封面→字堆逐级；菜单/占位页回字堆），长按 1.2s＝状态卡，按住 6 秒＝配网；中键长按＝回字堆。③户外菜单壳：字堆 BOOT 进入，三项【自然观察/集体玩耍/户外手账】均标注"筹备中"（kind=11）。④姿态反转修正：按观看者视角重定四档（手持仰着看＝仰拍、平放静止＝俯拍海面、放平＋转动 spin>60°/s＝低空掠海、朝地陡角＝俯拍档）。⑤排版统一：mapTop 60、封面 294/318、故事页 kicker288/标题304/fact326 行距16、飞行屏 env288/seg304/body320/ask356 pitch16＋全角计宽。 | 串口 `READY fw=v12 …`＋开机首屏 `SCREEN kind=1 idx=0`（observe 已取证）；字堆 footer「BOOT户外」＋户外菜单三项（屏显待家庭目视） |
| **v11** | **attempt11** | **2026-11-21** | `6c92974948f3e585` | ①单线聚焦：开机直达故事地图封面（无任务包进阅读器），旅程卡只后台同步不抢屏；封面上键＝回字堆；录音线索确认后回地图/阅读器。②状态卡正文字距 ls=2（用户反馈字母间距太紧）。③状态卡电量＝AXP2101 PMU（I2C 0x34）真实读数：电池在位→百分比＋毫伏＋充/放电状态；仅 USB 无电池→"USB·未接电池"如实显示；卡内提示"配网：按住BOOT 6秒"。④手机热点配网：BOOT 按住 6 秒写 prov 标记重启→SoftAP captive portal（表单 WiFi/密码/服务器/32位设备码），密码不回显不落文件。 | 串口 `READY fw=v11 …`＋开机首屏 `SCREEN kind=1 idx=0`（observe 已取证）；**长按 BOOT** 状态卡、**按住 BOOT 6 秒** 进配网（屏显待家庭目视） |
| **v10** | **attempt10** | **2026-11-21** | `911f53b48bd99ccd` | BOOT 长按 1.2s＝状态卡（电源键语义）：自然原子相机＋燕鸥线稿图标＋供电（USB·无电池计量，不伪造电量）/日期（NTP 后北京时间，未同步如实标注）/版本/WiFi 状态，任意键返回原界面 | 串口 `READY fw=v10 …`（observe 已取证）；**长按 BOOT** 弹状态卡（屏显待家庭目视） |

## 回滚方法（任一版本可回退）

1. 归档目录 `server/data/board-backups/m23-20261120/` 保存了 attempt1..14 的完整 `attemptN-firmware.bin`（写板前后均有整片读回验证）。
2. 回滚＝把目标版本的 bin 走与该次烧录完全相同的 app-only 门链写入：`write-attemptN.py` 的 `previous` 参数改为目标归档 bin，`baseline` 沿用最近一次 manifest；只写 app0（0x10000 起），**绝不擦 LittleFS**——家庭录音（outbox/WAV）与任务包在数据分区，回滚固件不会触碰。
3. 写后 `verify`＋`observe` 门链确认启动与 READY 行（v9 起 READY 行含 `fw=vN`，可直接核对版本）。

## 登记行

| 版本 | attempt | 日期 | appSha256 前16位 | 主要变更 | 板端可见标志 |
|---|---|---|---|---|---|
| （无标注期） | attempt1 | 2026-11-20 | `4f6c35df06e92a73` | M13 墨水屏硬件交互（四屏·一屏一事） | — |
| （无标注期） | attempt2 | 2026-11-20 | `dd010da4e626bc1e` | M14 风字入口三表面 | — |
| （无标注期） | attempt3 | 2026-11-20 | `0747cddbd5135bc8` | M15 字堆游戏入口（火六卡·声音版图） | — |
| （无标注期） | attempt4 | 2026-11-20 | `9e4febccf426b2c2` | M16 三字堆拨动＋岛底返回＋录音无门 | — |
| （无标注期） | attempt5 | 2026-11-20 | `d2ff08f594cd4b84` | 地图总图四项修复＋「今日观鸟」页眉 | 地图页眉「今日观鸟」 |
| （无标注期） | attempt6 | 2026-11-20 | `4f1667b34bb6d3e1` | 南北极完整＋版式留距＋去粗线（启动卡随 journey-board.json 恢复位置） | 封面/页眉版式 |
| （无标注期） | attempt7 | 2026-11-21 | `7bd0556123dfd468` | M24b 故事页鸟视角改版＋中键进详情＋BOOT 返回＋12 航段鸟语 | 故事页 footer「中键详情」 |
| （无标注期） | attempt8 | 2026-11-21 | `beb958ffadcfdd0a` | M24c footer 语义定版（去「BOOT录音」提示＋飞行屏 footer 同源） | 故事页 footer 无「BOOT录音」 |
| **v9** | **attempt9** | **2026-11-21** | `b2ee89207e89cb7b` | 版本标注上线：READY 行 `fw=v9`、开屏卡/故事页 footer 右下角显示版本号；内容更新链路（repack→新 12 页）验证中 | 串口 `READY fw=v9 …`（observe 已取证）；屏幕右下角 `v9`（待家庭目视） |
| **v10** | **attempt10** | **2026-11-21** | `911f53b48bd99ccd` | BOOT 长按 1.2s＝状态卡（电源键语义）：自然原子相机＋燕鸥线稿图标＋供电（USB·无电池计量，不伪造电量）/日期（NTP 后北京时间，未同步如实标注）/版本/WiFi 状态，任意键返回原界面 | 串口 `READY fw=v10 …`（observe 已取证）；**长按 BOOT** 弹状态卡（屏显待家庭目视） |

| **v11** | **attempt11** | **2026-11-21** | `6c92974948f3e585` | ①单线聚焦：开机直达故事地图封面（无任务包进阅读器），旅程卡只后台同步不抢屏；封面上键＝回字堆；录音线索确认后回地图/阅读器。②状态卡正文字距 ls=2。③状态卡电量＝AXP2101 PMU（I2C 0x34）真实读数：无电池→"USB·未接电池"如实显示。④手机热点配网：BOOT 按住 6 秒→SoftAP captive portal，密码不回显不落文件。 | 串口 `READY fw=v11 …`＋`SCREEN kind=1 idx=0`（observe 已取证） |
| **v12** | **attempt12** | **2026-11-21** | `1c03102f4a8feaf7` | 旧流程下线（旅程卡/6关线索/BOOT录音入口删除）＋BOOT 短按＝返回上一级＋字堆 BOOT 进户外菜单壳（三项筹备中）＋姿态反转修正（观看者视角四档）＋排版统一（mapTop 60/行距16/pitch16 全角计宽） | 串口 `READY fw=v12 …`＋`SCREEN kind=1 idx=0`（observe 已取证）；字堆 footer「BOOT户外」（屏显待家庭目视） |
| **v13** | **attempt13** | **2026-11-21** | `3d1420054dd24bc9` | 故事页 fact 一屏读完（storyPart 翻段移除）＋详情页 12 航段主图各自成图（DetailArt.h 230KB rodata，旧包回退燕鸥线稿）＋回音石图标 AudioLines＋n6/n14 内容钩子改写＋「18」标签清理为 12 | 串口 `READY fw=v13 …`＋`SCREEN kind=1 idx=0`（observe 已取证）；详情页逐段换图（屏显待家庭目视） |
| **v14** | **attempt14** | **2026-11-22** | `3b9acc29eb2c28e8` | H19 任务包 stackCards 动态卡池（缺失回退内置常量）＋字堆元数据单源注入 setStackMeta＋卡岛问句行恢复（观察/发现/对比式新口吻） | 串口 `READY fw=v14 …`＋`SCREEN kind=1 idx=0`（observe 已取证）；无 stackCards 包时与 v13 同屏面（屏显待家庭目视） |
| **v15** | **attempt15** | **2026-11-22** | `c648a35269983073` | 风卡配图（WindArt.h 8×19,200B rodata，网页/板端同源）＋摇一摇出图（ShakeTracker |a|>1.5g×3 样本，WIND_EPOCH 1795276800 按日 mod 8）＋航段语音只记账；门链修正＝outbox status 推进合法＋journey-board.json 入白名单 | 串口 `READY fw=v15 …`＋`SCREEN kind=1 idx=0`（observe 已取证）；摇一摇出今日风卡图（屏显待家庭目视） |

## 板上核对方法

- **串口**：观察 180 秒内 `READY fw=v15 imu=1 audio=1 storage=1`。
- **屏幕**：① 长按 BOOT 约 1.2 秒 → 状态卡（自然原子相机／供电·日期·版本·WiFi）；② 字堆界面 footer「BOOT户外」→ 户外菜单（自然观察/集体玩耍/户外手账，均筹备中）；③ 故事页 BOOT 返回、详情页 BOOT 回故事页；④ 开屏卡 footer 右下角、故事页 footer 右下角小字 `v15`（12px，右对齐 226 逻辑px）；⑤ 摇一摇（|a|>1.5g 连续≥3 样本）→ 今日风卡配图屏。
- **远端**：登记表与 `docs/roadmap-2026-11-21.md` 同步维护；每次 attempt 烧录后把实测 sha 回填本表。
