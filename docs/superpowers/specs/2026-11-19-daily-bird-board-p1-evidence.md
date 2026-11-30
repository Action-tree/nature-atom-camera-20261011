# 每日观鸟 M23-G2 / P1 真实证据

首次记录：2026-11-20 00:35 +08:00；写板进展：2026-11-20 13:43 +08:00。

## 当前结论

用户已明确授权按现有工程完成目标板固件写入，不再展开上一轮新玩法设计。16MiB 整片备份与板内 8 条 outbox / 8 个 WAV 基线已取得，先前的备份阻断已解除。首次 app0 写入、烧录哈希、整片读回和录音保护均通过，但真实启动在 READY 前崩溃，不能判定可用。大栈临时数组已最小修复，第二次写入与完整读回通过；应用扇区外和原始 LittleFS 逐字节不变。正在观察真实启动。新增连续两局重启回放测试又复现了一处恢复缺陷，已最小修复并通过主机测试，尚待新镜像编译与写入。P1 成人五局、六类真机屏幕目视、G3 家庭门与 G4 选择门仍未完成。本文不把源码、模拟、编译或 ACK 当作真板与家庭证据。

本次交付是现有自然比较工程版，不声称新的开放共编体验、声音/动作自动唤醒或家庭兴趣验证已经完成。

## 自动验证

- `npm test`：179/179，0 失败。
- `npm run build`：Vite 生产构建成功；仅有 chunk 超过 500 kB 的提示，没有构建错误。
- `node tests/journey-browser.mjs`：PASS。跳过不推进、4 公斤纸上结果、n5→n17、三次重开不重复、同源手账、390 px 无横溢和已加载页面断网闭环通过；未验证断网冷启动或真板。
- `node tests/m21-path-browser.mjs`：PASS。
- `node tests/m21-context-browser.mjs`：PASS。
- `node tests/journey-device-browser.mjs`：PASS。parent 顺序、伪造快照拒绝、晚到归档、离线保留、坏快照与完成后停止重复上传通过。
- `node tests/m23-progress-browser.mjs`：PASS。五阶段与 JSON 同源，390 px 无横溢，轮询更新、失败保留与异常 JSON 拒绝通过。
- `node tests/device.mjs`：PASS。使用隔离队列，覆盖 board_choice、归档 eventId 回带、重试幂等与磁盘持久化；不是物理 ESP32 测试。
- `node --test tests/displayLayout.test.js tests/firmware-journey-source.test.js`：7/7。连续两局、六态 footer、事件容量失败与旧任务/录音语义守护通过。
- `c++ -std=c++17 -Ifirmware/include tests/firmware-journey.cpp -o /tmp/firmware-journey-test && /tmp/firmware-journey-test`：exit 0。
- `git diff --check`：exit 0。

## 首次固件编译（00:28；本轮重编译见下文）

命令：`$HOME/.platformio/penv/bin/python scripts/pio-run.py run --project-dir firmware`

结果：SUCCESS，57.13 秒。RAM 38.0%（124,492 / 327,680 bytes），Flash 30.9%（1,622,634 / 5,242,880 bytes）。`firmware.bin` 为 1,623,040 bytes，时间 2026-11-20 00:28:21 +08:00，晚于本轮 Journey、Display、Network 与 main 源码。

该结果只证明最新工作树可编译，不证明已烧录、屏幕无裁切或真板可玩。

## 00:35 首次写板阻断（历史记录，现已解除）

- 当前只读枚举同时看到 14401 与 14301；目标仅允许显式 `/dev/cu.usbmodem14401`，不操作 14301。
- `node --test tests/boardPreflight.test.js`：3/3。无参数、错误串口与不存在的目标均被拒绝；烧录入口不再默认选择第一个 usbmodem。
- `bash scripts/board-m23-preflight.sh /dev/cu.usbmodem14401`：PASS。固件存在且新于本轮源码；分区表 app0 / ota_0 目标为 `0x10000`，大小 `0x500000`。
- 预检脚本没有打开串口，没有 upload、erase、filesystem image 或 repack。

保护基线结论：现有固件只提供 `EXPORT_TASK` 与 `EXPORT_JOURNAL`，没有 outbox 数量或 WAV 文件名/大小导出。服务端 status 不能证明板内 LittleFS 文件不变。因此 **基线不足，禁止烧录**。本轮未执行 upload、erase、repack，未清理 outbox/WAV，也没有用 app-only 推断替代前后基线。

## 11:31 写板与保护基线

- 仅 `/dev/cu.usbmodem14401`：USB 身份与读回日志中的目标身份相符，ESP32-S3 rev 0.2，16MB Flash；Secure Boot 与 Flash Encryption 均关闭。未操作其他设备。
- 真实分区表（含 MD5 校验）：nvs `0x9000/0x5000`、otadata `0xe000/0x2000`、app0 `0x10000/0x500000`、app1 `0x510000/0x500000`、LittleFS `0xa10000/0x5e0000`、coredump `0xff0000/0x10000`。
- 写前整片备份 16,777,216 bytes，SHA256 `602c62131a502fd16eff7f80def11143e217e8e46630266055a534782b901c99`。备份仅存于已被 git 忽略的本机 `server/data/board-backups/m23-20261120/`；包含家庭录音和 NVS，不公开、不提交。
- LittleFS 只读解析：12 个文件、8 条 outbox、8 个 WAV 共 2,048,352 bytes，索引引用缺失 0。保存逐文件大小/hash 与索引基线；解析器禁止 prog/erase，实际写尝试 0。写前尚无 `/journey-board.json`，不是清空了既有旅程。
- LittleFS SHA256 `f5554144ca6133e95d1805e6fc3aa6a702d400ea9b1f8205af26af6a8bf21689`。
- 本轮重新运行 `npm test` 179/179、网页生产构建、journey-browser、journey-device-browser 均通过；固件增量重编译 SUCCESS（56.73 秒），无产品源码修改。
- 固件文件 SHA256 `4f6c35df06e92a73189c8838c61bd95d040ba26e1b46e4dc929d97a5f058950a`，1,623,040 bytes；ESP32-S3 镜像 checksum 与 validation hash 均有效。
- 实际写入使用 esptool 4.8.9：`--chip esp32s3 --port /dev/cu.usbmodem14401 --baud 921600 --before default_reset --after no_reset_stub write_flash -z --flash_mode keep --flash_freq keep --flash_size keep 0x10000 firmware/.pio/build/nature_atom/firmware.bin`。只自动擦写应用对应扇区 `0x10000–0x19cfff`；不写 bootloader、分区表、otadata 或 LittleFS。8.8 秒完成，`Hash of data verified.`；保持 flasher stub，尚未启动应用。
- 未使用旧 `board-flash.sh` 的 PIO upload：该构建器可能追加 `FLASH_EXTRA_IMAGES`，不能以脚本名称推断 app-only。未执行 erase_flash、erase_region、格式化、repack、WiFi 配置或录音清理。
- 11:35 写后重新读回 16,777,216 bytes，279.9 秒完成。应用逐字节与本机固件匹配；`0x10000–0x19cfff` 以外的所有字节均与写前一致，覆盖 bootloader、分区表、NVS、otadata、app1、LittleFS、coredump 与未使用应用空间。写后整片 SHA256 `3cbd8bd463a09274d42e77d9e35c14b14c42d379a9ac254c2a48229c5ee8ea1b`。
- 写后 LittleFS 独立禁写解析再次通过，12 个文件的 path/size/hash、8 条 outbox 内容与写前 manifest 完全相同。数据保护以实际前后读回为证，不仅依赖 app-only 命令。
- 最终回归发现只读预检脚本在 `en_US.UTF-8` 下把全角标点误吞入变量名，C locale 正常。先用双 locale 测试复现失败，再仅给相邻中文标点的变量加 `${…}` 边界。3/3 预检回归与全量 179/179 再次通过；未改变烧录范围、串口门或固件字节。

### 本机工具问题与处理

首次大块读取超时后，使用 `default_reset + no_reset_stub` 的 4KB 最小读实验通过，再以相同方式取得完整备份。旧 mklittlefs 在帮助输出后 abort，列目录也未能解析；不能据此宣称板内文件损坏。实际磁盘为 LittleFS 2.1、name_max=255，隔离安装的 littlefs-python 0.19.0 按磁盘配置、禁写挂载后完整读出文件。未修改备份、板内文件系统或全局依赖。

## 11:37 首次启动失败与最小修复

- 首次真实启动观测 75 秒：没有 READY、SCREEN、e-Paper busy release 或 WiFi 成功记录；出现 I²C NACK 与 `Stack canary watchpoint triggered (IDLE0)` 循环崩溃。随后停止在 flasher stub，避免反复重启。
- 崩溃日志的 ELF 前缀 `b8b18f9b0` 与实际镜像一致。符号化返回 panic 处理链，不能凭此把根因归给音频驱动；I²C 日志也不足以判定传感器损坏。
- 对实际 ELF 反汇编：`Journey::begin()` 的 `entry a1, 0x3d30` 分配 15,664 bytes，超过 Arduino 默认 loopTask 的 8,192 bytes；即使旅程文件不存在而提前返回，入口仍先分配该栈帧。
- `loaded` 虽为 static，原来的整数组赋空仍会生成大临时对象。先加强源码回归，实际 3/4 通过、该项失败；再改为逐元素重置，4/4 通过。保留恢复校验、原有数据、驱动和任务栈配置不变；仍须用新 ELF 和真实启动验收，源码回归不替代目标平台证据。
- 首次固件与 ELF 另存 `attempt1-firmware.bin` / `attempt1-firmware.elf`，原始备份和失败日志均保留。后续写入使用独立 attempt2 证据，不覆盖历史。
- 11:45 修复后编译 SUCCESS（87.48 秒）；新 ELF 中 `Journey::begin()` 栈帧为 3,904 bytes，通过本轮 4,096 bytes 函数帧预算检查，未扩任务栈。新固件 1,622,800 bytes，SHA256 `dd010da4e626bc1e1a9cc17d0a9a58a364b27381b6d493ab393d1912f2d3cf65`；ELF SHA256 `d550d4e9ab97cdfe21a94b813d4d969ecffbcfa32a5571e313ea6386865812db`。
- 编译进行中运行全量测试时，固件新鲜度门如实拒绝旧镜像（178/179）。等待编译完成后再次运行，179/179 通过，两个主机 C++ 旅程测试及目标只读预检均 exit 0。没有跳过或放宽新鲜度门。

## 第二次写入前保护复核

- 崩溃后的整片读取曾在 81% 出现 `OSError: Device not configured`，该次没有生成完整文件，也没有进行写入；原始备份保留。
- USB 恢复后重新核对同一目标，改为四个 4MiB 块分别留存，完整取得 16MiB。SHA256 `92b896bf7745fd42c708c7ee4a4e4b3729c6ce388ae5f838f5550d1c053c7e5f`。
- 与首次写后、启动前镜像比较：boot/metadata、app0、app1、LittleFS 全部相同，仅 coredump 有 9,753 个字节变化。不能把运行时崩溃转储变化误报为烧录破坏。
- 完整镜像比较表明 LittleFS 与最初原始镜像逐字节相同；后者已解析出 12 个文件、8 条 outbox / 8 个 WAV。第二次写入仍只允许 app0 单地址，并以本次基线检查应用擦写扇区之外所有字节。

## 第二次应用写入与读回

- 修复后镜像已单地址写入 app0，烧录哈希通过；前三个 4MiB 读回段成功，完整应用逐字节与新镜像一致。
- 最后一个 4MiB 段读到 647,168 bytes 后在 150 秒上限超时，没有生成该段文件。保留已有三段与失败日志，不重放写入；确认目标身份后改用 1MiB 小段、460800 波特率补读缺失区域，并仅在读取期间抑制本机空闲睡眠。
- 1MiB 补读中前三段通过，最后一段在 93% 出现 USB `Device not configured`，不是 Flash 校验失败。重新只读核对原目标身份后，将仅剩的 1MiB 分成四个 256KiB 小段，均成功。
- 13:43 合并取得完整 16,777,216 bytes。应用逐字节匹配，应用擦写扇区之外与本次写前逐字节相同，LittleFS 与最初原始镜像逐字节相同。整片 SHA256 `fb5e1ae28c7c1b08ce5e70f6c837f1c2cbe25b881bc2f88232c20c9429da3387`。未重放第二次写入；读回期间未启动应用。

## 连续两局后重启恢复修复

原测试覆盖实时两局，但不足以证明两局事件历史的冷启动回放。新增 `started → finished → started → finished` 主机测试实际在第二个 started 失败（exit 134）。原因是 `rest()` 只改变屏幕状态、不存事件，恢复时第一局仍为 Resolved，下一局 started 被实时 start 门拒绝。

最小改动仅在 `JourneyLogic::replay()`：先验证新 started 的合同、非空 ID、去重与容量，再在 Resolved 状态重建隐含 rest，仍通过原 start 进入下一局。没有放宽实时 start，没有复制大型 State 到生产栈。新增反例覆盖重复/空 eventId、空 runId、非法 parent/truth/bucket/source、容量已满及正在进行的局；拒绝后完整状态不变。先红后绿，主机测试 exit 0、源码栈守护 4/4。13:46 独立编译 SUCCESS（74.70 秒），新固件 1,622,848 bytes，SHA256 `0747cddbd5135bc8ffde81291e3427a6951bea2ece44b87fa8f666174c7fc6a5`，ELF SHA256 `ed5c3dd8b1e076e6f31178149c51fd7c1f29d435436a5512bf8b716f4b80464c`。镜像 checksum/hash 有效；真实 begin 栈帧仍 3,904 bytes、replay 128 bytes。179/179、两个主机 C++ 测试、ASan/UBSan、目标只读预检均通过；生产构建、四个网页脚本、进度页、隔离协议再次通过。不能把第二次镜像的写入证据当作此修复已上板。

## 第二次真实启动观察

13:46 完成 120.7 秒真实串口观察：`READY imu=1 audio=1 storage=1` 一次，首卡 `SCREEN kind=7 idx=1`，e-Paper busy/release 各四次，未见 panic/重启/存储错误。仍有初始化阶段 I²C 首地址失败日志，但后续 IMU 初始化报告为 1；未改传感器驱动，不把该报告当作真实动作轨迹已验。

没有 WiFi 成功日志。13:52 对原两条家庭队列只读 status：HTTP 均 200、acknowledged 均 false、没有 motion 遥测和旅程事件；原有音频计数仍为 8 / 1。未发送任何配置、repack、伪造事件或动作。联网同步未通过，不能据源码和隔离协议测试宣称在线闭环完成。

## P1 成人五局证据

以下所有局均未开始，等待真人按键与屏幕反馈。“—”表示没有真实测量值，不是零或合格。

| 局 | runId | startEventId | finishEventId | revision | 屏显时间 | 离线降级 | 重开后数量 | 状态 |
|---|---|---|---|---|---|---|---|---|
| 1 | — | — | — | — | — | — | — | 待真人按键与屏幕反馈 |
| 2 | — | — | — | — | — | — | — | 待真人按键与屏幕反馈 |
| 3 | — | — | — | — | — | — | — | 待真人按键与屏幕反馈 |
| 4 | — | — | — | — | — | — | — | 待真人按键与屏幕反馈 |
| 5 | — | — | — | — | — | — | — | 待真人按键与屏幕反馈 |

验收目标仍为：5/5 可追溯且重开不重复；至少 4/5 在结束后 60 秒内出现对应当前 revision 的新拍点，其余明确降级；静息到开始不超过两次明确板端动作；五局均不需要手机后台或成人补文字。当前没有任何一局可判定合格。

## 六类真实屏幕目视

| 屏幕 | 主机/布局证据 | 真机目视结论 |
|---|---|---|
| 静息 | 纯 C++ Frame 模型与按键测试 | 未目视，不判定零重叠/零裁切 |
| 邀请 | 同上 | 未目视，不判定零重叠/零裁切 |
| 选择/进行中 | 同上 | 未目视，不判定零重叠/零裁切 |
| 结果 | 同上；纸上比例边界有断言 | 未目视，不判定零重叠/零裁切 |
| 离线 | 同上；本地保存文案有断言 | 未目视，不判定零重叠/零裁切 |
| 存储不足 | 同上；不得伪报“已保存”有断言 | 未目视，不判定零重叠/零裁切 |

## 审查边界

已完成主会话规格与质量复核，覆盖六态、按键返回、连续多局、锁粒度、pending 顺序、200+eventId 归档确认、通知失败重试、10 秒静态卡片轮询和旧任务/录音/运动语义。独立审查子代理因 `opus` 不可用未启动，因此不声称独立双审查 APPROVED。

## G3 / G4 人工门

G3 保持 BLOCKED：需要本家庭三次自然使用机会，至少两次主动继续、两次独立完成、两次成人说清因果，并记录好玩/好用/够智能评分和反例。不得催孩子或由开发者代评分。

G4 保持 BLOCKED：只有家庭反馈后才在声音猜想、窗边共读、识别中确定第二玩法；之后另写同合同实施计划与人工审核 FreeNote 异步旁路。不预先自动选择，不自动生成模型内容，不读取全量历史。

本轮保留工作区，不 commit、不合并、不发布。
