# 2026-10-11 验证记录

## 软件已通过

- `npm run build`：React/Vite 生产构建。
- `npm test`：17项内容门控、真实输入分支、金句来源、声音匹配、测量单位与遥测时效测试。
- `node tests/device.mjs`：任务领取、落盘ACK契约、确认观察、重试去重、凭证校验。
- `node tests/live-device.mjs`：命令游标、运动遥测、重启/迟到包、WAV格式、人工转写、原话确认和下一问。
- `node tests/voice-browser.mjs`：公开HTTPS入口，模拟麦克风采集→真实阿里云ASR→可编辑文字→确认保存；ASR成功不会自动生成记录。
- `node tests/asr-adapter.mjs`：模拟转写服务验证WAV→候选文字，不把候选文字自动保存成观察。
- `node tests/browser.mjs`：五站迁徙、动态分支、路牌导出、声音播放、离线导入、存档、二维码、四入口手机布局。
- `node tests/revision.mjs`：旧存档、金句、落脚和不确定性、直接速度对比、竞猜两人揭晓与手机布局。
- `node tests/motion-browser.mjs`：四入口、直接书页速度对比、点按→感受→路牌、模拟板端实时遥测、断联停止、手机宽度与文字兜底。
- `node tests/offline-loop.mjs`：独立HTML断网分支、说话者、刷新恢复、记录导出。
- `g++ -std=c++11 -Ifirmware/include firmware/test/motion.cpp`：静止、校准重置、零偏、0.5–2Hz平滑摆臂、传感器陈旧、停止和完成状态。

Playwright运行需已安装Chromium；本工作区使用 `PLAYWRIGHT_BROWSERS_PATH=../../tmp/browsers`。设备HTTP测试使用模拟遥测。真实ASR测试使用公开语音样本作为浏览器模拟麦克风输入，不能当成实体手机或板子收音验证。

## 本次固件构建与镜像验证

- PlatformIO 完成本次全部应用源文件编译。宿主 C++ 测试覆盖摆臂峰值估算、停止保留峰值、校准及完成状态。
- 常规链接受工作区随机写入延迟影响；使用同一原生链接器、同一输入参数和环境，将 ELF／map 输出到匿名内存，原生链接返回 0。随后顺序写回工作区。原先缓慢的链接任务主动停止，因此不把本次记作整条 `pio run` 的 SUCCESS。
- 使用平台构建脚本相同的 esptool 参数生成镜像：ESP32-S3、DIO、80 MHz、16 MB Flash。
- 新应用镜像 **1,539,280 字节**；六段，镜像 checksum 和 SHA-256 验证均通过，低于 5 MB 应用分区。
- ELF SHA-256：`be2d26d67b5d83923ffcfb7a099b20e9f6d0f735c9b24193d422c2edd0ee58c4`。
- 包中 bootloader、分区表与 boot_app0 沿用上次校验通过的同一配置。镜像包含新增 `peakKmh` 与“峰值估算”界面。

esptool 所示 `arduino-lib-builder` 与 2025 时间来自预编译 SDK 描述字段；源码为本项目当天开发，源码提交及各烧录文件 SHA-256 随包记录。此构建验证不代替实际烧录。

## 尚须现场确认
- 真机：USB识别、实际烧录、PSRAM、中文刷新、陀螺仪阈值、8秒录音声道/音量、Wi-Fi/TLS、离线断电恢复。
- ASR：阿里云真实接口与公开链接上的浏览器录音链路已通过；尚需现场验证孩子语音、口音及噪声环境的准确率。
- 现场：第二部真实手机扫码、麦克风权限与浏览器语音支持。
- AI回音：此前网关访问层返回HTML 403，实时LLM未验通；知识卡回音明确标记，不宣传为实时AI识别。

17:53开发冻结后，只按合并单做现场验收与阻断修复。所有真机结论由实际连接设备的Qoder环境补记。

---

# 2026-11-15 极小核心闭环执行记录（SPEC.md）

目标：孩子按键录音→选线索→板子给下一任务→原话确认→网页路牌。复用现有固件，不重写。

## P0 软件契约（已通过，模拟非真机）
- 服务 `npm run dev` 起于 5173，健康检查 HTTP 200。
- `node tests/device.mjs`：PASS（领取/落盘ACK/确认观察/去重/凭证校验）。
- `node tests/live-device.mjs`：PASS（WAV格式门→大人补文字→孩子确认→下一问/翅膀/→原声释放）。
- `npm test`：17 pass / 0 fail。
- 局域网可达 `http://192.168.1.29:5173` HTTP 200；macOS 防火墙关闭；node 监听 *:5173。

## P1 工具链与编译（已通过，本环境整条 pio run SUCCESS）
- PlatformIO Core 6.2.0（~/.platformio/penv），pioarduino 54.03.20 / Arduino ESP32 3.2.0。
- 超时根因：http.py:27 硬编码 (10,None) 无 env 开关。修复 scripts/pio-run.py 运行时覆盖 __default_requests_timeout__=(60,600)，不改项目/site-packages。
- 下载根因：registry 包实际 302 重定向到 GitHub（ivankravets/pioreg-ci-mirror），GFW 节流时直连仅 ~30–60 KB/s（riscv 工具链 ~569 MB 直连需约 2.6 小时）。修复：platform.json 把 github 包及 riscv/两个 GDB 的 registry 包统一改走 https://gh-proxy.com/ 镜像（实测 ~5 MB/s）；原 platform.json 备份 platform.json.bak。GDB 键不可删（builder 强制 optional=False，删键报 KeyError），故保留键并镜像。
- 磁盘根因：Data 卷 99% 满（仅 2.2 GB），riscv 解压末尾 Errno 28 No space left on device，安装不完整（缺 .piopm/cc1plus）。修复：删除损坏 riscv 残目录＋清空可再生下载缓存（~/.platformio/.cache/downloads，非用户数据），腾至 5.7 GB 后重装成功。未触碰已装完整包与用户文件。
- 结果：`pio run` **[SUCCESS] Took 601.83 s**，编译＋链接＋生成镜像全程通过（2026-10-11 当时未记整条 SUCCESS，本轮为本环境首次干净成功）。
- RAM 14.9%（48908/327680 字节）；Flash 29.3%（1537390/5242880 字节，低于 5 MB 应用分区）。
- firmware.bin **1,537,792 字节**，SHA-256 `66032579d58448d9bbaf521e52d529058c169c7103500fe10c084b69b8cc28b9`。
- firmware.elf SHA-256 `f1339555c38c8acd28aff0038482a2457a8284ef318e9cf964e64bce0607291c`；bootloader.bin 20208 字节、partitions.bin 3072 字节同目录生成。
- esptool v4.8.9：Creating esp32s3 image / Merged 2 ELF sections / Successfully created esp32s3 image。
- 此为本环境编译与镜像验证，不代替实际烧录；真机结论待 P2/P3 补记。

## P2 硬件门（真机全链路通过：烧录+格式化+启动+配网+领任务ACK+遥测）
- 板子曾枚举 /dev/cu.usbmodem14401（Espressif USB JTAG/serial，VID 303a/PID 1001，ESP32-S3）；2026-11-16 09:24 复查 USB 设备树仅 Apple 内置件＋蓝牙音频，无 Espressif，板子物理断开。已设监听等串口重现即烧录。
- 烧录脚本 scripts/board-flash.sh（pio run -t upload，经 pio-run.py wrapper）；配网 scripts/board-provision.sh（WiFi 密码本地静默输入，不进聊天）；核验 scripts/board-check.sh。
- 配网契约已对固件源码端到端核验：脚本下发 {ssid,password,server,code}+换行 → main.cpp:74-79 逐字符累积到 '\n'（忽略 '\r'，上限1024）→ main.cpp:76 校验 ssid/server 为字符串、code 长32 → main.cpp:77 存 prefs、打印 "Configuration saved; restarting. Credentials not echoed." 后 ESP.restart() → setup main.cpp:87 打印 "READY imu=%d audio=%d storage=%d" → networkTask 用 prefs 凭证联网领任务。脚本等待 "Configuration saved"/"READY" 与固件输出一致。
- LAN 用 http:// 明文，无需 TLS/SNTP（Network.cpp:12-13 确认）；server=http://192.168.1.29:5173，服务 HTTP 200。
- 2026-11-16 09:36 板子重新枚举并多次 ≥3s 稳定（Espressif USB JTAG/serial，VID 303a，MAC 28:84:85:42:43:F8）。首次烧录尝试 [FAILED]：pio 安装 tool-mkfatfs@2.0.1/tool-mkspiffs@2.230.0 耗时 ~23s，期间串口消失，esptool v4.8.9 报 "Could not open /dev/cu.usbmodem14401 … [Errno 2] No such file or directory"，[upload] Error 2。firmware.bin 未写入板子（脚本末尾"烧录完成"为误报，以 esptool [FAILED] 为准）。
- 根因判定：物理 USB 连接间歇掉线——板子可枚举并短暂稳定，但撑不过完整烧录窗口（需 ~20s 持续连接）。非软件/固件问题。mkfatfs/mkspiffs 现已缓存，重试可更快进入 esptool。
- 有界自动烧录结果：FLASH_GAVE_UP tries=0——120s 窗口内串口从未出现，板子完全断开。停止重试（断开板子无软件手段可烧录）。结论：须用户先修复物理连接（换数据线/直插/确认供电），板子持续稳定后再烧录。
- 2026-11-16 21:50 板子再次枚举（VID 303a），第二次 pio 烧录仍 [FAILED]：pio 上传前 LDF/依赖/尺寸扫描耗 ~32s，期间串口消失，esptool Errno 2。判定稳定窗口短于 pio 上传前开销。
- 改进：直连 esptool 绕过 pio 开销。参数从权威 builder 核实（platforms/espressif32/builder/main.py + frameworks/espidf.py）：ESP32-S3 bootloader@0x0、partitions@0x8000、boot_app0@0xe000、app@0x10000；--flash_mode keep --flash_freq keep（保留编译头，qio_opi→dio）、--flash_size detect、--baud 921600、--before default_reset --after hard_reset。esptool 连接后复位进 bootloader 下载模式，USB-Serial-JTAG 该模式下稳定，只需抓住串口出现瞬间开口。
- 已布常驻「一连上即烧」监听 b03g4x1qj（串口出现立即直连 esptool，成功输出 FLASH_SUCCESS，日志 /tmp/persist-flash.log），不会在用户换线前过期。
- 阻塞判定：板子物理连接间歇/断开已连续多回合（goal turn 6/7/8），软件侧无可推进的非重复工作，须用户修复 USB 物理连接（外部状态改变）。
- 【真机验证·烧录成功】2026-11-16 常驻直连监听 b03g4x1qj 捕获串口立即 esptool 写入：Wrote 1537792 bytes (1006508 compressed) at 0x00010000 in 8.4s (effective 1469.2 kbit/s)，**Hash of data verified**，Hard resetting via RTS pin。FLASH_SUCCESS /dev/cu.usbmodem14401。直连方案（绕过 pio 30s 开销）验证成立。
- 【真机验证·启动】esptool read_mac 确认芯片响应 MAC 28:84:85:42:43:f8。复位后串口实证：墨水屏显示阅读器页 `SCREEN 把屏幕放下，听一会儿 | …BOOT录下你的发现；中键选择线索。`＋e-Paper busy/release 刷新循环→**显示工作**。首启 `READY imu=1 audio=1 storage=0`（IMU/音频就绪，LittleFS 首用未格式化报 Corrupted dir pair mount failed -84）。
- 【真机验证·格式化】下发串口命令 FORMAT_FIRST_USE（main.cpp:75，仅 storageReady=false 允许；空板无儿童数据，安全首用步骤）→复位后 `READY imu=1 audio=1 storage=1`→**存储就绪**。三大子系统 imu/audio/storage 全 1，显示工作。
- 非致命警告：task_wdt "task not found"（看门狗订阅 quirk）、启动期 I2C nack/QMI8658 reset 瞬态报错（最终 imu=1）；板子正常运行、显示刷新、READY 正常，不阻断核心闭环。留待 P3 观察是否影响录音/按键。
- 【真机验证·配网】用户授权后非交互执行 board-provision.sh（凭证经 printf 喂入，密码静默不进日志）：生成 code=19c364f08b5f531133de96d55b2a052b，server=http://192.168.1.29:5173，串口下发 {ssid,password,server,code} → 板子回应 "Configuration saved; restarting. Credentials not echoed." → 重启。
- 【真机验证·联网+领任务】本机 en0 为有线 192.168.1.29，ChinaNet-pJyW WiFi 桥接同 LAN；服务监听 *:5173，http://192.168.1.29:5173/ HTTP 200（板子视角可达）。设备状态 motion 遥测 seq 持续递增（132→143/4s，source=qmi8658，receivedAt≈serverNow）→**板子已连 WiFi 并实时上报**。GET /task 返回 3651 字节（schema=nature-atom.task.v1，id 字符串，pages=3，localLoop=6，符合 Network.cpp:22 校验）；状态 acknowledged=true→**任务领取+ACK 落盘真机通过**。首查 ACK=false 仅为联网时序，数秒后转 true。
- 【真机验证·显示真实任务】POST /command{action:read}（seq2）→ 边抓串口边下发捕获 `SCREEN 把屏幕放下，听一会儿 | 和同行大人站在步道上…记录它停、跳、飞或取食的动作…`＝服务器领取的真实任务页（区别离线兜底文案）→**命令通道＋墨水屏渲染真实任务工作**。
- 【真机验证·重启恢复】esptool 硬复位后 → 串口恢复显示已存任务页（非兜底）、READY imu=1 audio=1 storage=1、服务端 ack=true motion.seq=13（自动重连 WiFi、遥测恢复）→**任务 LittleFS 持久化＋重启恢复真机通过（P3 第4项）**。
- P2 结论：软硬件衔接端到端真机验证成立。剩余 P3 显示翻页/录音/选线索/转写确认/网页路牌需物理按键，P4 需儿童真实使用，交用户操作。
- 待用户（关键）：换一根确认可传数据的 USB 线（多数掉线＝充电线/断芯），直插电脑不经 Hub，确认 PWR 常亮；必要时按住 BOOT 再插进下载模式。连接稳定后烧录→跑配网脚本输入同网段 WiFi→板子重启领任务。

## P3 真机验收（部分已真机验证；其余需物理按键）/ P4 真实使用（待用户）
- 六项：①显示翻3页 ②录音8秒 ③选线索换下一问 ④重启恢复 ⑤转写确认 ⑥网页路牌。
- ④重启恢复：【已真机通过】复位后任务页恢复显示、READY 全1、ack=true、WiFi 自动重连（见 P2）。
- ①显示：【部分真机通过】墨水屏渲染服务器真实任务页已验证（read 命令＋SCREEN 捕获）；翻3页需物理 UP/DOWN 按键，待用户。
- 命令通道：【已真机通过】POST /command→板子 polls /commands 执行 read（seq 递增）。
- 网页↔板子绑定：【已真机通过】不改源码，用浏览器设 localStorage['nature-atom-device-v1']={code:19c364f0…,expiresAt}（deviceClient.js 原生机制）→重载→「户外走起·同行大人墨水屏设备连接」显示板子 code＋「接口已确认存储」，DeviceInbox 就绪轮询板子录音。网页与板子共用同一 code，补文字/同步/路牌链路打通。
- ②录音8秒／③选线索换下一问／⑤转写确认／⑥网页路牌：需物理 BOOT/UP/DOWN/OK 按键＋网页大人补文字，待用户操作；服务端契约 P0 已验，真机证据待补。
- 【用户现场观察·2026-11-16】用户确认 P3 ①翻页 ②录音 ③选线索 按下物理按键后墨水屏「有变化」＝物理按键驱动显示/录音/选线索交互在真机响应。此为按键→屏显变化的现场观察，尚不等于②录音落盘上传→⑤大人补文字→孩子OK确认→⑥网页路牌的端到端契约真机贯通（⑤⑥仍需大人网页补文字＋孩子确认，待补记）。
- 红线：模拟通过不记真机通过；儿童原话仅家庭保管；无 ASR 不伪造转写（当前 DASHSCOPE_API_KEY/NATURE_ASR_URL 未设→大人网页补文字兜底，来源标成人转写）。
- P4：儿童真实使用测验＋据观察改1处，待用户。

---

# 2026-11-16 居家共读「何以为鸟」A 闭环（内容驱动，软件验证）

新方向：用户读《何以为鸟》的关键点/视角（FreeNote 录音，鸟标签）→ 自然原子科普导引 → 激励自然观察 → 游戏化（一块墨水屏板子即可）。用户选 A（内容驱动确定性导引，先执行、可粗糙但有审美），FreeNote 真实素材转入后作测验灌入。

## 已实现（复用现有能力，未改固件）
- 新增 `src/coread.js`：4 段原创鸟科普故事片段（速度·游隼俯冲/鸵鸟奔跑、食物·乌鸫吃蚯蚓、筑巢·织巢鸟/啄木鸟/燕鸥、迁徙·北极燕鸥）。科学事实可溯（PNAS 2010 燕鸥≈70,900km、《何以为鸟》书页鸵鸟≈97km/h、康奈尔鸟类实验室），故事文字原创不逐字复制版权书。`coreadReply()` 确定性知识卡回音，不冒充实时 AI。`material:'demo'` 标记示范片段，预留 FreeNote 真实素材接口。
- 新增 `src/components/BirdPlate.jsx`：4 只鸟原创线条轮廓（游隼/乌鸫/织巢鸟与巢/燕鸥），未答＝奶油色轮廓「藏在故事里」，答对＝显影上色（签名元素「阅读让鸟显影」）。
- 新增 `src/components/CoRead.jsx`：双栏图鉴书页（左深墨绿标本 plate＋右书页），复用 Journey 闭环模式（读事实→观察邀请→选线索/说发现→知识卡回音→确认显影＋翻下一段→路牌）。乌鸫段接真实录音 `/birds/blackbird.mp3`（已存在 193KB），其余诚实标注无参考录音。
- 接入：`App.jsx` 加 nav「共读·何以为鸟」＋路由；`memory.js` MEMORY_TYPES 加「共读手记」；`Badge.jsx` 加 coread 来源说明；`styles.css` 加标本 plate/显影动画/观察邀请卡＋移动端响应（reduced-motion 兼容）。

## 软件验证（已通过）
- `npm run build`：vite 生产构建 ✓（1785 modules，built 3.29s）。
- `npm test`：17 pass / 0 fail（无回归）。
- 浏览器端到端（accessibility 快照实证，dev 5173）：选线索→输入框填充→「让回音石听见」启用→知识卡回音＋鸟轮廓 aria-label 由「藏在故事里的鸟类轮廓」转「显影后的鸟类参考插画」＋plate 显示鸟名/学名→确认→进度 01/04→02/04 翻段（乌鸫段出现真实录音按钮）→Badge「共读手记 1」tab→金句「借重力俯冲的快」＋1 条回音＋「保存路牌图片」启用＋户外 CTA。
- 控制台 error/warn：0 条。

## 限制与待办（诚实标注）
- 视觉自检未完成：in-app 浏览器视口隐藏（NATIVE_BROWSER_VIEWPORT_UNAVAILABLE）＋本环境无头 Chromium 未安装（磁盘紧张不宜下载），未能亲自截图做美学 critique。功能与结构已验，视觉待用户打开应用查看或开启 in-app Browser 后补做。
- 板子共读任务包尚未灌入：本轮先做网页共读 UI（用户要求规划 UI）；板子 reader/clue 机制可承载同样 3 页文本，下一步把共读片段生成 taskPack 喂板子。
- FreeNote 真实素材：mobile 最新记录停 2026-11-14、desktop 停 11-07、web 空，搜索「鸟」空——今日阅读片段后台转入中，尚未到达授权会话。转入完成后检索鸟标签素材灌入替换/增补示范片段（任务#16）。只取鸟标签，不带无关家庭隐私。
- 红线：示范片段非真实儿童记录；无 ASR 不伪造转写（VoiceInput 录音转写失败时优雅降级为打字）；事实原创表达不逐字复制版权书。

---

# 2026-11-16 夜 · 软硬件同步共读 MVP（整夜自主执行）

用户指令：FreeNote 逐字稿/总结稿自由取用；明早要一个软硬件可同步、最小闭环跑通的小 MVP；可自主执行无需批准。另指令：字体/文字 UI 太丑需改，可粗糙但要有审美（附 FIELD ATLAS 图鉴参考图）。

## 服务端持久化＋repack（真机验证配对存活）
- 新增 `server/queueStore.js`：队列磁盘持久化（`server/data/queues.json`，audio WAV base64）。独立模块避免 device.js↔device-live.js 循环引用。只在有意义变更（queue/repack/ack/observations/audio/transcript）落盘；motion/commands 不落盘（遥测频繁）。
- `server/device.js` 新增 `POST /:code/repack`（validPack 校验：schema/id/pages=3/title≤80/body≤500/region.city）；status 暴露 taskId。
- **安全迁移实证**：旧进程队列仅在内存。重启前先 GET task/status/audio-wav 导出，重建 queues.json（含板子 code 19c364f0…＋真实录音 256044B），干加载验证 WAV 还原为 Buffer 后 kill 旧进程起新进程。新进程 status 返回 ack=true＋taskId＋待转写录音存活，且 motion bootId 换新、seq 递增、receivedAt≈serverNow → **板子实时重连新进程，配对与录音跨重启存活（真机）**。
- **repack 端点实证**（一次性队列，活服务）：create 200→ack ok→repack 200 后 taskId 换新、acknowledged 重置 false（板子需重新确认，符合设计）→task 返回 3 页共读内容＋localLoop 6 ids→非法包 400 拒绝。

## FreeNote 真实素材灌入（替换示范片段）
- `src/coread.js` 4 段改为 `material:'freenote'`，源自家庭共读《何以为鸟》FreeNote 逐字稿科学事实＋阅读者自己的游戏点子，原创儿童化转述不抄书：大蓝鹭 1/30 秒张嘴钳住（3kg 吞 0.5kg≈48kg 人吞 8kg）、鹬群无领头 <3 秒转向、小天鹅 2.5 万根羽毛/圣彼得堡 2700 万鹅毛笔、绿头鸭垂直升空＋孵卵 28 天。每段 sources:['book','freenote']，sound:null 诚实标注。
- `coreadTaskPack(f)` 生成固件合规 3 页包（story/detail/observe）＋localLoop 6 clues。`tests/coread.test.js` 5 测试：合规包/新 id/真实素材 grounded/回音不虚构/可翻页。
- `BirdPlate.jsx` 增 heron/flock/swan/mallard 标本轮廓。`content.js` SOURCES 增 freenote 来源（原话仅家庭保管不公开）。

## 网页同步面板＋outbox 门修复（真浏览器验证）
- `CoRead.jsx` 新增 E-INK 同步面板：自动/手动同步、远程 read 翻回第一页、板子实时状态 pill、eink 预览。`deviceClient.js` 增 repackDevice/deviceStatus。
- **发现并修复真 bug（outbox 死锁）**：autoSync 原先无条件 repack。板子有待确认录音时固件 outbox 门不加载新任务，且 repack 改掉 pack.id 会使那条录音确认时 taskId 对不上被拒 → 双流程死锁。修复：sync 先拉实时 status，若有未确认录音则跳过 repack 并诚实提示；新增 blocked 状态 pill＋指引；autoSync 依赖 board.pending，录音清空后自动重试。实证：修复后进共读页＋autoSync 开启，server 包保持 outdoor c379cd81/ack=true 不被覆盖；面板显示「板子有待确认录音」＋「先不覆盖…录音清空后会自动同步共读页」。
- 曾误触发一次 autoSync repack（预览浏览器 localStorage 存有配对），已用 taskPack('上海','park') 强制 id=c379cd81 repack 恢复＋ack=true，录音确认链路复原。

## 字体/文字 UI 提升至图鉴审美（真浏览器截图自检）
- 删 `@import Noto Serif SC`（离线加载失败回退宋体＝丑根源）；:root 增 --display 系统无衬线/--mono 等宽；h1/h2 无衬线 600＋修正中文字距；brand/数据大字等宽。
- 截图对照 FIELD ATLAS 参考图：旅程页冰蓝点阵地图＋奶油陆块＋陶土橙航线＋等宽 70,900 km；共读页深绿无衬线标题＋等宽 01/04＋FreeNote 真实阅读标签＋SPECIMEN 墨绿标本卡（1/30 秒等宽）＋E-INK 点阵同步面板。审美达标。
- 真浏览器共读闭环：选线索→grounded 知识卡回音→确认→标本显影（Ardea herodias）→翻 02 群体＋轮廓重置＋同步预览更新。控制台无 error。

## 验证汇总
- `npm test` 22 pass / 0 fail；`npm run build` ✓（1785 modules）。
- 真机：配对/录音跨重启存活、板子实时重连、repack 端点、outbox guard 不覆盖。
- 真浏览器：共读闭环＋同步面板 blocked 诚实门＋字体审美截图。

## 仍需家庭完成的一步（诚实标注，不绕过）
- 板子那条真实录音 542ce342… 仍 needs_transcript。闭环最后一环＝**大人网页补文字→孩子在板子按中键确认**（P3⑤⑥）。确认后 outbox 清空→共读 autoSync 自动把共读页装上板子（软硬件同步闭环贯通）。
- 不毁录音、不伪造转写、不绕过孩子确认（家庭主权红线）。无 ASR（DASHSCOPE_API_KEY/NATURE_ASR_URL 未设）→大人补文字兜底，来源标成人转写。

## ⑤→⑥ 网页腿真浏览器实证（模拟设备，非真板；2026-11-16 夜补）
缺口：⑤ 大人网页补文字 UI 与 ⑥ useDeviceSync→户外路牌→Badge 此前仅 API 级测试（tests/live-device.mjs），无真浏览器实证。本轮用 in-app 真浏览器＋真服务，对**一次性模拟设备队列**（code bc07a144…，明确标注模拟，不碰真板子队列）贯通：
- 模拟录音上传 202 needs_transcript → 户外页「同行大人·墨水屏设备连接」展开 → DeviceInbox 渲染录音播放器＋转写 textarea＋提交按钮（初始 disabled）。
- 大人填文字→提交按钮启用→点击 → 状态转「等待孩子在板子确认」＋提示「文字已交给板子，请孩子读完后按中键确认」（⑤ 网页 UI 实证）。
- 模拟孩子确认 POST observations{confirmed:true} 200 → records=1、audio=confirmed、wav 释放。
- useDeviceSync 3s 轮询自动拉取 → 户外页「真实世界的回音 1 条」＋回音＋下一问＋「显影这次的路牌」（⑥ 同步实证）。
- 点进 Badge → 「户外相遇 1」tab＋路牌金句收录该原话＋「1 条回音，被这块路牌收录」＋保存路牌图片启用（⑥ 路牌实证）。
- 实证后恢复预览浏览器配对到真板子 code、清除模拟 outdoor 记录，避免早晨混淆。
- 顺带修过时文案：Outdoor.jsx 设备凭证说明「服务重启会清除」→「已落盘，服务重启不丢失」（与 queueStore 持久化一致）。
- 回归：npm test 22 pass / 0 fail；build ✓。
- 结论：⑤→⑥ 的**网页＋服务端**腿已真浏览器贯通；真板上仅剩「孩子物理按中键确认」这一家庭动作未实证（红线不可代劳）。模拟通过≠真机通过，真板 ⑤⑥ 仍待家庭操作补记。

## 故事链引擎 L1 验证（2026-11-17 夜，T1–T11；模拟/真浏览器，非真机）
范围：Journey 重构为故事链单入口＋21 节点主题（北极燕鸥两个夏天）＋18 旗标全局地图（含鲁滨逊岛 offRoute 诚实标注）＋/api/story 接地创作端点＋v1→v2 迁移＋手账记忆。固件零改动（`git diff b15f1f3..HEAD -- firmware/` 为空）。

### 自动化证据
- `npm test`：**45 pass / 0 fail**（node --test tests/*.test.js，含 storyEngine 纯函数、迁移去重、memory 五路牌、outdoor 回归）。
- `npm run build`：exit 0。
- 协议脚本四连跑全 PASS：`tests/story-api.mjs`（guess 校验/feedback 门/无 key 回退/nextOptions 过滤补齐/限流）、`tests/story-device.mjs`、`tests/device.mjs`、`tests/live-device.mjs`（均用一次性模拟队列，不碰真板）。
- `/api/health`：mode `story-chain-v1`，aiConfigured:false（未配 key，全部走本地知识卡回退，原话不出本机）。

### 真浏览器实证（browser-use in-app 浏览器＋真服务）
- 全局地图：**18 旗标＋3 图例**；鲁滨逊岛 cx≈156.2 落在太平洋、52×52 虚线框＋「另一片海·太平洋」诚实标注（不在燕鸥航线上，不冒充沿途）。
- n0 数字猜想：输入 5000→揭示 70,900 km→「改一改」保留原输入→确认入 journal。
- n1 选择猜想：13,560 选项揭示正确。
- n5 变体硬验收：quote 含「风」→variant 命中，故事出现顺风/逆风内容（pickVariant 生效）。
- 持久化：journal 3 条原话逐字保留；`nature-atom-tern-v2` opened=['n0','n1','n5']；重载后状态完整。
- 手账屏（Badge）：3 条 conversation＋「手账：」行＋金句星选；console 无 error。
- 截图存 `/Users/gaomai/tmp/verification/`：story-desktop-home.png、story-n5-screen.png、story-journal-screen.png。
- 离线阅读器（file:// 自包含页，无任何外部请求，等效离线；browser-use 无法强制 offline:true，严格断言待 offline-loop.mjs 补跑）：clue 未选→「请选择」门；小队友＋landing→已保存 1 条；下一轮问题「落脚前后，翅膀或尾巴有什么变化？」；重载持久 ✓。
- 测试前后完整备份/恢复浏览器 localStorage（含真板配对凭证），恢复后 journal=0 验证，未污染家庭数据。

### 未跑项（诚实标注）
- `tests/browser.mjs`、`tests/revision.mjs`、`tests/offline-loop.mjs` 首跑报 **Executable doesn't exist**：Playwright chromium headless shell 下载中（~15KB/s，磁盘紧 836Mi）。按计划预案改用上述 browser-use 等效实证；**移动四屏溢出检查、路牌 PNG 导出、QR 码、browser.mjs 全量断言待 chromium 下完后补跑**。
- outbox 守卫（未确认录音→拒绝 repack）本轮未在浏览器重验：守卫在客户端 syncBoard，11-16 段已有模拟实证；browser.mjs 含该断言，待 chromium 补跑。
- 真板 ④原话确认、⑤⑥端到端仍 gated 在家庭物理动作（见下）。

### 真板队列 TTL 事故与恢复（红线记录）
- 事故：server/device.js cleanup() 按 expiresAt（6h TTL）清理队列，真板队列曾过期被清，板子 fetchTask 404。
- 恢复：按本文档 line 141 配方重建同 code 条目（taskPack('上海','park') 强制 id=c379cd81-fec3-4b6a-bc15-a4fc3bc36398，acknowledged:true）→板子 GET /audio/:id 404 自动重置 recorded 重传，**3 段录音从板子 flash 完整回到队列**。板子 flash 是录音最终真相源（WAV 只在 confirmed 后删）。旧段（11-16）记 1 条录音；现队列 3 个不同 eventId（板子其后又录了音），均从 flash 完整恢复，无丢失。
- 本轮红线 curl 核查（只读 GET status）：acknowledged:true、records:0、taskId c379cd81…、audio 3 条全 needs_transcript（542ce3422ce04e3b-54860／85e62914f05aba22-6217705／85e62914f05aba22-6249190）、motion idle。**未 repack、未发任何写请求，真板队列完好**。
- ⚠️ 再过期风险：当前 expiresAt=2026-11-17T19:09:58.951Z（本地 **11-18 03:09**）。若届时家庭未完成确认，队列会再次被 TTL 清掉；录音仍在板子 flash，可按上述配方再次恢复，不丢数据。建议家庭在 03:09 前完成「大人网页补文字→孩子板子按中键确认」，或接受夜间再恢复一次。

结论：**L1 软件闭环通过（模拟/真浏览器，非真机）**。L2 真机端到端仍 gated 在家庭物理动作；模拟通过≠真机通过。

### 最终整体审查修复（合并前）
- J1（Important）：数字猜想仅 1 位（如 n3 猜 5 天）且未写字时，listen() 的 `text.length<2` 门误拒（按钮可点却报错）。修复＝新增纯函数 `entryText(quote,guess)`（storyEngine.js，非空即可、300 字截断），Journey 接入；TDD 红→绿，新增 1 测试。
- M1（Minor）：「重新开始」只覆写 v2，v1 旧记录残留 localStorage 与清除措辞不符。修复＝重置时 removeItem(LEGACY_KEY)＋弹窗文案补「旧版遗留记录」。
- 修复后回归：**npm test 46 pass / 0 fail**；build exit 0。browser-use 真浏览器实证 J1：n3 只填数字 5（不写字）→「让回音石听见」可点→知识卡回音正常（揭示 25 天）、无误拒；测试后 localStorage 完整恢复（journal 0、配对凭证完好）。M2（v1 return→n9 语义）/M3（prompt 40 vs 校验 100）为计划固化/无实害，合并后跟进。

## L2 真机端到端（待家庭物理动作，红线不可代劳）
前置：大人网页给板子上 3 段录音（542ce3422ce04e3b-54860／85e62914f05aba22-6217705／85e62914f05aba22-6249190）补文字 → 孩子板子按中键逐条确认 → outbox 清空。
之后：网页点旗标 n5 → 装入板子（repack）→ 板子自动翻到燕鸥地图（上下选旗、中键开四页：简图/故事/猜想/揭示）→ 孩子在旗标页按 BOOT 录猜想 → 大人补文字 → 孩子确认 → 网页手账出现该条 → PNG。
验收：板子地图 18 旗标与航迹渲染正确、竖版方向合适（必要时串口 ROTATE）；旗标四页文字与 storyPack flags 一致；未确认录音时 repack 被网页守卫拒绝；确认后录音 wav 释放。
状态：未执行。模拟通过≠真机通过。注意队列 TTL：本地 11-18 03:09 再过期，届时按 L1 段配方从板子 flash 恢复，不丢录音。

## B1/B3 竖版地图固件＋网页去菜单化（2026-11-17 夜，commits 392bd09/c48150f/335e979）

### 固件（真机烧录＋串口实证）
- Display.cpp 重写：逻辑 480×800 竖版→软件转置到 800×480 面板；renderMap（海岸 bitmap＋航迹＋18 旗标＋选中/已打开/延伸图例）＋renderFlag 四页（简图导引/事实手账/猜想/揭示）；renderText 竖版重排。main.cpp：启动与 MENU 首项经 hasFlags 进地图；上下选旗、中键开四页、BOOT 任意页录音；选线索/确认原话后回地图；串口 ROTATE 运行时翻转。
- 审查修复（335e979）：displayTask 渲染前持 stateLock 深拷贝 taskDoc（消除与 Network repack 的跨任务竞争）；MAP/FLAG 按键 n=0 守卫回退阅读器；地图计数器与页脚缩至 240 逻辑宽内。
- 编译：pio run SUCCESS（RAM 30.2%、Flash 30.3%，1.59MB < 5MB app 分区）。首次编译错误 JsonObject.is<T>() 不存在→改 JsonVariant，已修。
- 烧录×2：均只写 0x10000（app），Wrote … Hash of data verified，无整片擦除；platformio.ini 无擦除标志。
- 串口实证：`Rotation toggled; redraw queued`＋e-Paper busy/release 刷新周期（ROTATE 往返各一次，rot 归 0）；`EXPORT_TASK` 返回 3653 字节旧任务包 id=c379cd81…——**两次烧录后 LittleFS 任务与录音索引完好**。
- 红线只读核查（GET status）：acknowledged:true、records:0、audio 3 条全 needs_transcript（eventId 同 L1 段）、taskId c379cd81。**未 repack、未发任何写请求**。
- 诚实边界：真板地图/旗标页渲染**尚未真机验证**——outbox 门禁止在 3 段录音确认前 repack 地图包，gated 在家庭动作（B4）。竖版文字阅读页与 ROTATE 已真机生效；地图页契约由 tests/board-map.test.js（投影/18 旗标/字段限长）与固件编译覆盖。

### 网页（真浏览器 Chrome 实证）
- NAV 4 项：燕鸥·两个夏天／一起跑一场／声音猜想／我的手账；共读不再独立菜单，CoRead embedded 内联 Journey 页尾（autoSync=false、隐藏 coread-sync，不会覆盖地图 pack）。storyPack 同步/下载携带 opened 旗标。
- browser-use DOM 实证：nav 4 项、.coread-embedded-intro 存在、.coread-sync 不存在、内联共读选项→回音闭环正常、console 干净；测试前后 localStorage 三 key 备份/恢复。截图因浏览器面板隐藏不可用，以 DOM 断言为证。
- 地图标签遮挡修复：.stop-label/.stop-sub pointer-events:none——相邻旗标标签原先拦截点击（真实 UX 缺陷，Playwright 首跑暴露）。
- **T9 补跑完成**（本机 Chrome channel:'chrome'，免 chromium 下载；六脚本统一加 channel）：
  - `tests/browser.mjs` **PASS**：18 旗标＋3 图例、数字/选择猜想、揭示、改一改门、确认→手账、nextOptions、n5 变体硬验收、outbox 守卫（模拟设备）、路牌 PNG、持久化、竞速、离线阅读器、导入去重、QR、移动四屏无溢出、console 零错误。
  - `tests/revision.mjs` **PASS**：旧进度保留、对话金句、PNG、落脚不确定循环、参与者来源、实时速度布局、错猜门、双人揭示、双标注录音、记忆持久、移动溢出。
  - `tests/offline-loop.mjs` **PASS**：离线线索确认、同伴归属、本地下一轮、任务持久、记录导出（严格 offline:true 上下文）。
  - `tests/motion-browser.mjs` **PASS**（附加）：4 导航、书本直比、点按估算＋感受＋记忆、实时遥测命令、过期停止、移动适配、语音文字回退、落脚循环（硬件遥测为模拟）。
  - 测试适配：内联共读带来重名按钮→选择器作用域 .story-panel；地图 g 包围盒中心被标签拉偏→点旗标圆形热区；motion-browser 旧 v1 key→v2。
- npm test **50/50**；vite build exit 0。

结论：**B1 固件竖版＋地图交互已烧录真机（文字页/ROTATE/存储保留实证）；B3 单入口 Demo 真浏览器全量通过。地图页真机端到端仍 gated 在家庭确认 3 段录音（B4）。模拟通过≠真机通过。**

## B1/B3 复审闭环（2026-11-17 夜，commits 80c733c/af4acaf）

复审（quality-guardian:quality-reviewer）确认原两 Important 已修，但指出新 Important：地图站名标签 pointer-events:none 致 18/18 站名点击落空，仅剩 r=20 热区（390px 屏≈19px<44px 触控标准）。

- **修复（80c733c）**：RouteMap.jsx 重构两层渲染——底层渲染全部站名标签（.stop-label/.stop-sub，保留 onClick 可点），顶层渲染全部交互旗标 g（r=20 透明热区圆＋marker）。热区圆压住邻标签（消除原拦截），标签自身可点（扩大触控目标）。撤销 styles.css 两条 pointer-events:none，改 cursor:pointer。
- **实证**：tests/browser.mjs 新增站名标签点击断言（点 .stop-label「怎样抓到一条鱼」→ story-panel h2 匹配 → 首图例回 n0「一只鸟的一年有多长」）**PASS**；npm test **50/50**。
- **固件页脚截断修复（af4acaf，复审 Minor 中唯一真实缺陷）**：reader/clue/review 页脚与「内容较长」提示原宽 240/240/256/224px > 212px 单行页脚可用宽，wrap 换行 y>end 丢尾字。缩至 ≤208px（上下翻页 中键线索 长按菜单／上下选择 中键确认 不猜鸟名／中键确认 BOOT退回 上翻回看／内容较长，请在手机看全文）。pio run **SUCCESS**；app-only 烧录 0x10000 Hash verified；EXPORT_TASK 返回 3653 字节任务包（板子响应新固件）；红线只读核查 acknowledged:true、records:0、audio 3×needs_transcript **完好**。
- **计数器重叠 Minor 经实测不成立**：最长 kicker（旗标 01·北方繁殖地 等）≈160px，起 x14 止 x174 < 计数器 x176，不重叠；复审 182px 为估算。保留原布局，不改。
- **诚实边界**：页脚文字未用相机目视确认（无摄像头），以字宽数学保证单行容纳；地图/旗标页真机端到端仍 gated B4（家庭确认 3 段录音后才能 repack 地图包）。模拟通过≠真机通过。
- **复审 APPROVED 后补完同类页脚（af4acaf 续）**：复审指出 main.cpp:20「原话还在路上」页脚「中键返回  不把待转写声音当成文字」256px 仍截断（3 段录音 needs_transcript 时可达）→缩为「中键返回 待转写不是文字」184px。pio run -t upload SUCCESS（0x10000 Hash verified）；EXPORT_TASK 3653 字节响应；红线核查 ack:true、records:0、3×needs_transcript 完好。
- **可选遗留（复审 Minor，未改，pre-existing）**：kicker 分隔符「·」(U+00B7) 不在 wqy16_t_gb2312 字库，板子上不可见（web 正常）；后续可在固件渲染时以字库内分隔符替换，不改共享数据。触控热区 <44px 为 inherent，已按复审建议以可点标签扩大目标。

## B4 试机就绪（gated 家庭动作，2026-11-17 夜）

地图包已预生成并只读校验（未写真实队列）：storyPack(n0,{city:'故事链'},[]) → validPack:true、flags 18、route 8 点、pages 3、14,858 字节（< 固件 JsonDocument 容量）、offRoute n18、guess kinds choice/number/path、title≤11/guide≤21/fact≤40 字。契约由 tests/board-map.test.js（投影边界/18 旗标/字段限长/BoardMap.h 一致）覆盖，npm 50/50。

**试机步骤（须家庭先完成第 1 步，红线不可代劳）：**
1. 家庭在板子 REVIEW 页逐段确认 3 段原话（中键确认）。确认后 outbox 清空（WAV 仅 confirmed 后删）。**这一步是孩子/家庭的物理动作，AI 不伪造、不绕过。**
2. outbox 空后，网页 Journey「把这面旗标装入板子」→ repack 地图包 → 板子 GET task → hasFlags()=true → 自动翻到燕鸥地图。
3. 板子：上下键选旗标 → 中键打开四页（简图/简介 → 故事 → 猜想 → 揭示）→ BOOT 录猜想 → 中键回地图。目视确认 e-ink 地图渲染（需相机/亲眼）。
4. 录音闭环仍可用：BOOT 录 8 秒 → 选线索 → 原话确认 → 网页路牌。

**TTL 恢复预案**：真实队列 expiresAt=1794942598951（本地 2026-11-18 03:09）。若试机前过期：taskPack('上海','park') 强制 id=c379cd81-fec3-4b6a-bc15-a4fc3bc36398 ＋ acknowledged:true 重建 queues.json（先导出备份），板子 GET /audio 404 自动重传 3 段录音。恢复操作须透明汇报。

**诚实边界**：地图/旗标页 e-ink 真机渲染尚未目视验证（gated 第 1 步）；竖版文字页/ROTATE/存储保留已真机实证。模拟通过≠真机通过。

## 分支决策＋真机排版统一（2026-11-17 夜，commit 见下）

- **分支决策（用户）**：选 3 保留 story-chain 现状；等家庭确认 3 段录音、B4 真机试机通过后再合并 main。不 merge、不清理。
- **阅读页排版真机确认**：用户回拍照片确认 c301dfe 生效——全角／页眉、汉字 2px 字距、全角标点、页脚与分隔线/底框无压线。
- **地图/旗标页排版统一（续 c301dfe）**：renderMap/renderFlag wrap 加 ls 参数＋全角标点归一；阅读区（map title、flag guide/fact/journal/prompt/reveal/options/next）ls=2，单行区（map note、各页脚提示）ls=0 保宽度；kicker 与选项前缀的不可见「·」(U+00B7 不在字库) 替换为「-」；offRoute 旗标 map note 改显示逗号后的安全子句（n18 原 20 字超单行→「不在本局大西洋航迹」9 字）。
- **宽度契约实证**：node 模拟 wrap（CJK16/全角标点16/ASCII8/·0＋ls）对 18 旗标全部区域（map title/note、guide/fact/journal/prompt/options/unit/reveal/journal3/next）行数≤容量 → **ALL REGIONS FIT**，无新增截断。
- 编译修复：Arduino String.replace 返回 void→改临时 String 两步。pio run -t upload SUCCESS（0x10000 Hash verified）；EXPORT_TASK 3653 字节响应；红线 ack:true、records:0、3×needs_transcript 完好；npm test 50/50。
- 诚实边界：地图/旗标页新排版尚未真机目视（gated B4 repack）；以宽度模拟＋编译覆盖。阅读页已真机目视确认。

## loop-2 软件腿（智能部分·确定性兴趣排序）— 2026-11-18
- 范围：实现已批准 agent-spec/spec 的 loop-2 软件腿——confirmed 反馈驱动下一旗标确定性排序。真机录音反馈仍 gated B4（家庭确认）。分支保持 story-chain，不 merge。
- 引擎（1a3dbab）：interestRank(node,{opened,clue,quote}) 只排序 node.links（clue→art 亲和+3、原话关键词×目标文本重叠+2/词、opened 新颖-1，稳定排序）；空 signals 保原序（向后兼容）；feedbackSignals 取 confirmed record 的 clue/quote；nodeStory 增可选 signals。
- 接线（05ae3c4）：/api/story 采信门通过后 signals＝feedbackSignals＋opened(q.pack.flags[].opened)；fallback 与 AI 路径均按 interestRank 排序（LLM 只排序不发明，无 key 回退同样排序）。queueStore 增 NATURE_ATOM_QUEUE_FILE env 覆盖（默认不变）供隔离测试。
- 复审闭环（8ce32ea）：quality-reviewer NEEDS_FIX→Important#1 landing 误用 motif 名 'island'（永不匹配 t.art）→改真实 island art ids；Important#2 opened 新颖项生产死代码→从 pack.flags 接线；Minor 复用目标节点/重命名遮蔽变量。修后复审 APPROVED。
- 实证（fresh）：npm test **60/60**；tests/browser.mjs 全链路 **PASS**（18 旗标/猜想/揭示/确认门/手账/PNG/持久化/离线/导入去重/QR/四移动屏）；tests/loop2-feedback.mjs 隔离模拟队列真 HTTP **PASS**——上传→needs_transcript→feedback 400、大人补文字→review→400、孩子中键确认→confirmed、clue 亲和 n10→n19、opened 新颖 n11→n16、links-only 不发明。
- 红线核查：模拟队列用独立临时 queue 文件（NATURE_ATOM_QUEUE_FILE），**真板 queues.json 未触碰**；测试用模拟原话非真实儿童录音；不绕过孩子确认（review≠confirmed 仍 400）；无付费模型升级。
- FreeNote 校准：鸟标签检索当前为空；近期片段为家庭健康/日常（含儿童就医），属无关隐私，**未抽取入项目**。兴趣规则以节点知识卡为接地来源（批准来源）；guess 统计排序记为后续细化（agent-spec 已录简化）。
- 诚实边界：loop-2 排序为软件模拟实证，真机「录音→确认→反馈→下一旗标」端到端仍待 B4 家庭动作；模拟通过≠真机通过。

## 板子交互最小闭环 · 博物馆式四屏（2026-11-17 夜，M1–M4）
- 意图：先最小范围跑通板子交互闭环，再分阶段构建核心能力；代码不臃肿；一屏一事、逐步揭示，不给阅读负载。
- 缺口定位（读 firmware/src＋server/device*＋storyEngine）：① renderFlag 旧四屏重复 fact（p0+p1）与 journal（p1+p3），p0 挤 guide+fact＝阅读负载；② BOOT 在猜想屏录音→选线索后跳回地图，孩子的猜想从未在板子上被揭示回答（闭环断点）；③ 地图无「已参观」进度。内容实测 guide≤21/fact≤40/journal≤20/reveal≤38 字，均 fit 单屏——负载来自重复而非长度。
- M1 一屏一事（Display.cpp renderFlag）：p0=motif+guide「先看」、p1=fact「事实」、p2=guess「猜想」、p3=reveal+journal+next「揭示」；去 fact/journal 重复；顶部加 `1/4 先看·事实·猜想·揭示` 步骤标，线路可见。
- M2 猜想→揭示回环＋进度（main.cpp）：guessOrigin 记住 FLAG p2 录音来源；chooseClue 后回到该旗标 p3 揭示（而非跳地图）；showFlag p3 标 opened=true 并持久化 task.json，地图实心点＝已参观。改动约 30 行，复用录音/网络/存储/outbox/REVIEW，未重写。
- M3 协议模拟（tests/board-museum.mjs，fresh PASS）：18 旗标一屏一事内容预算断言（guide≤26/fact≤52/journal≤26/reveal≤52/prompt≤20）＋queue→task(18旗标)→ack→audio(16kHz WAV 202 needs_transcript)→大人补文字→review→孩子 confirmed→status records=1→repack(n17,opened[n5])→ack→task opened=true 全闭环。story-device.mjs 回归 PASS；board-map 4/4、board-type 2/2、story 36/36，0 fail。
- M4 编译＋烧录＋只读观察：pio run SUCCESS（RAM 30.2%/Flash 30.3%，Display.cpp+main.cpp 编译）；board-flash.sh app-only 0x10000 Wrote 1590992 bytes Hash verified Hard reset（LittleFS 0xa10000 未擦）；串口 EXPORT_TASK 只读响应 id=c379cd81 **flags=0** pages=3，boot 日志「PAIR expired or server restarted; offline records retained」＝3 段离线录音完好。
- **gated（明示）**：真板当前 pack flags=0 → 开机进阅读页而非地图；新博物馆地图 loop 需装入含 18 旗标的 pack 才显现，而 fetchTask 在 outbox 非空时拒绝换包＋StoryPage.syncBoard 未确认录音门 → 仍挡 repack。故真机「地图选点→四屏→猜想录音→揭示→opened」目视与按键验证 gated B4 家庭确认 3 段录音。物理按键/家庭确认未做；模拟通过≠真机通过。
- 红线核查：未向真板 code 19c364f0 发写请求（仅串口只读 EXPORT_TASK＋授权 app-only 烧录）；未 repack、未擦 LittleFS、未绕过孩子确认；儿童录音仅家庭保管。

## M6 恢复过期队列＋板子试机引导（2026-11-18 凌晨）
- 用户回拍照片：板子停在 MENU「我现在想……」，不知怎么测。根因：真板队列 19c364f0 已过期被 cleanup 删除（now 04:11Z > expires 00:34Z）→板子「PAIR expired」→无法同步录音也无法装新包；且固件 same-id 不更新内容，地图必须 outbox 清空＋新 id 才装入。
- 恢复操作（透明汇报）：备份 queues.json.bak-1794975208 → 以**原 taskId c379cd81** 重建队列（storyPack 18 旗标，id 覆盖为 c379cd81，录音不被孤立）→ 重启本地服务（PID 21079→2013，先备份）→ 板子 22s 内重传 3 段录音 needs_transcript（GET status 只读核实 audio=3）。**未删除任何录音、未擦 LittleFS、未绕过孩子确认**；恢复属红线豁免的恢复操作。
- 网页引导（新 src/field/BoardGuide.jsx，装入「板子」弹窗顶部）：读真实 status 自动走 4 步——①大人听录音补文字（内嵌 DeviceInbox）②孩子板子确认（按键图：长按中键→确认我的原话→下翻读完→中键确认/BOOT退回）③装入燕鸥地图（repack 新 id，localStorage 记忆已装入）④博物馆线路按键图。deviceClient.pairedDevice 去掉客户端 expiresAt 门（服务端仍强制过期），连接码持久不再因过期隐藏 inbox；Outdoor 重复的 DeviceInbox 移除（单一来源）。
- 实证（fresh）：scripts/verify-board-guide.mjs **PASS**——模拟队列引导 1→2→3→4 全闭环（补文字→review→confirmed→装地图→线路图）＋真板只读显示第 1 步 3 段录音；截图 guide-1..4/guide-real 目视通过（步骤态/键帽/无压线）。npm run build ✓；verify-field.mjs 三视口 overflow clean、JS errors none；npm test **60/60**。
- 诚实边界：引导与恢复为软件＋只读实证；真机「大人补文字→孩子中键确认→装地图→逛四屏」仍需家庭物理按键（B4）。模拟通过≠真机通过。

## M7 修齐录音双上限＋确认链路顺滑化（2026-11-18 凌晨）
- 用户回拍两张照片：① CLUES 屏「2/6 看见飞行动作」；② 按 BOOT 显示「暂时还不能录音·已有8段声音待同步」。核对证据：队列未过期（余 5.6h）、板子在线（motion seq 428 实时到达）、服务器 audio=3 而板子 outbox=8。
- 根因：server/device-live.js 音频收件上限 3 vs 固件 outbox 上限 8 → 板子新录的 5 段每次上传被 429 拒收，永久卡「待同步」；CLUES 屏 BOOT 走 record() 会叠录（多出的 5 段由此而来）；满限提示不指去向；确认原话每段都要重进菜单。
- 修复（最小改动）：① 服务端上限 3→8 与板子齐平；② 固件 CLUES 屏 BOOT no-op 防叠录；③ 满限提示改「请同行大人打开网页『板子』听录音补文字，孩子再回板子确认」；④ confirmReview 成功后自动链到下一段 review（不回菜单），无下一段才显示完成屏；⑤ BoardGuide 第 2 步键帽图补「确认一段自动出现下一段」。
- 测试先行：tests/audio-cap.test.js 先红（第 4 段 429，与真板卡点一致）→ 修后绿（8 段 202、第 9 段 429、确认一段腾出名额）。
- 实证（fresh）：npm test **61/61**；board-museum.mjs PASS；pio run SUCCESS；board-flash.sh app-only 0x10000 Wrote 1591232 bytes Hash verified（LittleFS 未擦）；板子重启后 60s 内自动重传 5 段，GET status 只读 audio=8 全 needs_transcript（死锁解除）；verify-board-guide.mjs PASS（模拟 1→2→3→4＋真板只读 8 段；真板断言改为实时待确认数，家庭确认后不失效）；npm run build ✓；verify-field.mjs 三视口 overflow clean、JS errors none；guide-real.png 目视：第 1 步活跃、「还有 8 段等待文字」、收件箱排版无压线。
- 红线核查：未向真板 code 19c364f0 发写请求（协议测试用独立模拟队列；真板仅 GET status 只读）；授权 app-only 烧录；未删录音、未擦 LittleFS、未绕过孩子确认；重启服务前备份 queues.json.bak-m7-*。
- 诚实边界：8 段原话仍需大人听补文字＋孩子板子逐段中键确认（B4 门）；确认完网页引导自动进第 3 步装地图。模拟通过≠真机通过。

## M8 浏览器墨水屏＝板子同款博物馆线路（2026-11-18，手机可操作）
- 用户诉求：板子仍停在旧界面（B4 门未过），要一版浏览器界面在手机上同步操作。交付：头部第 0 个控件「墨水屏/共读屏」一键切换的 EinkView 升级为板子同款线路——18 旗标竖版地图（实心＝已逛、虚线圈＝延伸旗标、上下键/点按选旗）＋博物馆四屏（1/4 先看 motif+guide → 2/4 事实 fact → 3/4 猜想 stepper/选项＋说给回音石听/写下来＋六线索 chips → 4/4 揭示 reveal+手账+下一旗标＋「把这句猜想收进手账」）＋中键回地图。一屏一事、步骤标可见、无连续动画（仅 .18s 刷新淡入，reduced-motion 关闭）。
- 同步语义（诚实）：手机逛过的旗标写入 state.chain.opened；「板子」弹窗第 3 步装地图时 storyPack(...,opened) 把进度带进板子 pack（BoardGuide.jsx:30 既有逻辑，未改）。录音确认流实时（useDeviceSync）。**板子 outbox 门不变**：8 段未确认前不 repack，板子本机界面仍待家庭确认后才翻地图——浏览器镜像不绕过该门。
- 新增/改动：src/visual/motifs.jsx（六母题单色线图标，与固件 motifIcon 同语义）；EinkView.jsx（EinkMap 18 旗 opened 版、四屏 body、VoiceInput 接入、confirmEntry 收手账、opened effect、atlas 键盘循环选旗、bezel 步骤名）；field.css 追加 .eink-steps/.eink-motif/.eink-guide/.eink-voice/.eink-clues/.eink-journal/.eink-next＋刷新淡入；scripts/verify-field.mjs eink 段改四屏断言；scripts/verify-museum-web.mjs 新建（390×844 触屏全闭环）。
- 实证（fresh）：npm run build ✓；npm test **61/61**；verify-museum-web.mjs **PASS**——18 旗标、四屏步骤 1/4→4/4、stepper 猜 2、写下来填「我猜20天。」、线索 chips 6 自动选中「其他发现」、揭示「25 天。样本平均约 24.6 天」、收手账后按钮消失、回地图实心、重访不重复收、overflow 390=390、JS errors none；verify-field.mjs 三视口全链路 PASS（web 故事/共读/运动会/声音/手账/导出/静音/资料/板子弹窗/重置取消＋eink 四屏/运动会/声音/导出＋mobile overflow clean、JS none）；截图 museum-map/1/3/4、12-eink-atlas、13-eink-story-guess 目视：步骤标/母题/猜想 chips/揭示块/实心点均正确，无压线。
- 修复记录：opened effect 草稿多一个 `]` 致 esbuild 报错 → 修正后 build ✓（先红后绿）。
- 红线核查：未向真板发写请求；未 repack、未删录音、未绕过孩子确认；手机猜想文字为测试示范句非真实儿童原话；无 ASR 时 VoiceInput 优雅降级打字（不伪造转写）。
- 诚实边界：浏览器镜像为软件实证；板子真机四屏目视仍 gated B4（8 段确认→装地图）。手机与板子进度同步发生在「装地图」那一刻，不是逐秒实时。

## M9 内容严谨性＋地图/导航 UI 修正（2026-11-18）
- 用户两张标注截图：① n2「两个夏天」detail 尾部「季节由地轴倾斜…」与「沿途的人与船」（1915 坚忍号）无因果关联，要求去除或讲清；② atlas 图例 chips 压住「FIELD ATLAS / 001」、左下导航按钮框不住字、两处「跟着夏天飞行」pill 无导向性要求全删（地图点位即入口）。
- 内容修正：n2 detail 重写为因果链两段（繁殖→南半球高纬度→两夏但会停歇；第二段解释季节成因＝地轴倾斜＋公转、与日地距离无关），StoryPage detail 按 \n 分段渲染；n2/n3 的 human 块（坚忍号／哈里森航海钟，均自证「与燕鸥无已知相遇」）删除；endurance 来源从 content.js 与 theme sourceIds 全清（grep 核实 0 残留）。
- UI 修正：RouteMap map-topline 只留 micro 编号（pill 删）；AtlasEntry start-pill 删；.map-topline 由 absolute 改正常流＋.map-legends margin 对齐（styles.css 含 850/620 两档 media）；导航图标按钮改 .icon-only 类（根因：`:has(svg:only-child)` 对含文字按钮也成立，text node 不算 element child）；field.css 死 start-pill 规则删。
- 实证（fresh）：n2 detail 草稿在单引号串里留了真换行致 rollup parse 失败 → 转义 \n 后 build ✓（先红后绿）；npm test **61/61**；verify-field.mjs 三视口 exit 0（mobile 入口改点 .route-map .map-stop，原 pill 按钮已不存在）、overflow clean、JS none；verify-museum-web.mjs **PASS**；detail 展开断言：含「地轴」true、含「坚忍号／沙克尔顿」false、6 段；截图 02-atlas-full／15-mobile-atlas／21-story-n2-detail 目视：图例在编号下一行不压字、导航「地图」按钮框住字、全页无「跟着夏天飞行」、detail 因果链两段清楚。
- 诚实边界：季节成因表述为科普级因果链（倾斜＋公转→半球受热差异），未引入黄赤交角数值以免阅读负载；航线仍为研究启发示意非实时追踪。

## M10 窗边站：今天的光→今日观察任务→浏览器/墨水屏/板子同款（2026-11-18）
- 用户两个突破点指令：① 网页如何映射到墨水屏并发挥墨水屏优势＋板载传感器能力；② 让科普阅读与自然观察融进产品细节。交付「窗边站」：用今天日期＋家庭自选纬度算太阳赤纬→昼长→季节→四季观察任务（春窗谁回来了/夏窗早晚在忙什么/秋窗谁在告别/冬窗谁留下来了）＋昼长提示（长昼傍晚晚看/短昼中午看）；观察录入→六线索→下一问→带着下一问再看一次，接既有 outdoor 记录流（kind=outdoor_self_report，taskId=station-日期）。
- 新增：src/station.js（dayOfYear/solarDeclination/daylightHours/seasonName/stationBlock/sunNow，科普级近似±几分钟）；src/visual/SunArc.jsx（太阳弧 SVG：昼弧＋日出日落刻度＋太阳停在现在位置，web 彩色/墨水屏单色同构图）；src/field/StationPage.jsx（纬度 chips 23/30/40/45 家庭自选不定位、每分钟走一步不闪动画、说话/写下来→线索 chips→收进今天→回音卡＋下一问）；pages.js 末尾加 station（第 12 趴，保持既有邻接）；FieldReader/EinkView 接入（墨水屏两屏：1/2 今天的光＝弧＋数据＋昼长提示，2/2 今日任务＝标题＋body＋问题＋BOOT 提示；中键 0→1→回地图，上下翻屏）。
- 固件：main.cpp enum＋STATION、菜单第 4 项「窗边站·今天」（modulo 4）、STATION handler（上下翻两屏、中键继续/回菜单、BOOT 照旧录音→线索→下一任务，不改 pack 不 repack，outbox 门不变）；Display.cpp renderStation（kind=3）：NTP 对时后 UTC+8 家庭时区（不定位）＋C++ 同款赤纬/昼长公式＋太阳弧 polyline＋IMU readMotion() 静止态标签（RUNNING→「板子在动：先放下，再看窗」否则「板子静置：适合窗边常驻」）；未对时诚实屏「还没对时…先带一个问题出门」。墨水屏优势落点：静态帧一次推送常驻不刷新（xQueueOverwrite 单帧队列既有机制），窗边ambient glanceable。
- 测试先行：tests/station.test.js 10 例先红（ERR_MODULE_NOT_FOUND）→实现绿；中途红一次：至日昼长 30N=13.9/10.1h 落在 14/10 阈值外 → 带宽改 13.5/10.5 后绿（先红后绿）。断言含：至日/分点昼长区间、极圈极昼极夜、冬→夏单调、半球季节翻转、stationBlock 确定性、sunNow 正午 frac≈0.5/夜 up=false、四季任务完整。
- 实证（fresh）：npm run build ✓；npm test **71/71**；verify-station.mjs **PASS**——web：rail 进入→太阳弧→30N 10.4h/40N 9.7h 纬度生效→秋窗任务→写下来「窗外有一只鸟在叫，声音很亮。」→自动线索「听见了声音」→收进今天→回音卡＋下一问「第二次听到的声音，方向或节奏变了吗？」→carried 问题同步→带着再看一次；eink：bezel 屏 1/2 窗边站→弧＋10.4→中键 2/2 任务＋BOOT 提示→中键回地图→键盘 ArrowDown/Enter 同路径；desktop/mobile/eink 四段 overflow clean、JS errors none；verify-field.mjs 三视口 exit 0（8 段 overflow clean）；verify-museum-web.mjs **PASS**（18 旗四屏不回归）；截图 station-web/station-mobile/station-eink-0/1 目视：弧与太阳位置正确（15:21 下午偏西）、深色任务卡对比可读、墨水屏单色弧无压线。
- 固件实证：pio run **SUCCESS**（61.5s）；board-flash.sh app-only 0x10000 Wrote 1597680 bytes Hash verified（LittleFS 未擦）；烧录后 GET status 只读：audio=8 全 needs_transcript、records=0（录音无损、未写请求）；串口被动听 15s：READY imu=1 audio=1 storage=1＋SCREEN kind=0＋e-Paper busy/release 正常握手，无 crash loop（QMI8658 reset 重试行为既有，imu 终=1）。
- 红线核查：未 repack、未向真板发写请求、未删录音、未绕过孩子确认；窗边记录为测试示范句非真实儿童原话；纬度家庭自选不获取位置；无 ASR 时打字降级不伪造转写。
- 诚实边界：板子 STATION 两屏的真机目视需物理按键（长按中键→菜单第 4 项），仍 gated 家庭动作；浏览器墨水屏镜像与公式为软件实证。昼长/日出日落为科普近似非天文历表；板子纬度固定默认 30°N（网页可选），界面已标明。

## M11 手机离线镜像：不依赖局域网的单文件交付（2026-11-18）
- 用户诉求：手机打不开 http://192.168.1.29:5173。LAN 诊断（只读）：node 服务 listen 0.0.0.0:5173 正常、本机 curl LAN IP 200、macOS 防火墙 disabled；`networksetup -getairportnetwork en0`＝not associated → **Mac 走有线、手机走 WiFi**，最可能根因＝路由器 AP 隔离/访客网络把无线客户端与有线段隔开。红线：含儿童录音的服务不做公网 tunnel/发布。故交付不依赖任何网络的形态：单文件离线镜像。
- 新增 scripts/build-phone-offline.mjs：vite build → dist 单 JS/单 CSS 内联进 index.html；两段鸟鸣 mp3（blackbird/sparrow）转 base64 data URL 替换 bundle 内路径；nature.mp3（13.8MB）不内联，AmbientListen 既有 onError 诚实降级「环境音文件未加载；可以先听身边的声音。」；`</script` 转义防提前闭标签；注入离线提示 pill（role=status，6s 淡出）；断言无 '/assets/' 残留。产物 **自然原子-手机离线版.html（1.06MB）**，AirDrop/微信传手机后浏览器直接打开，file:// 下 inline module script 可用（bundle 无外部 import）。
- 修复记录（先红后绿）：① 脚本 root 用 `new URL('..').pathname` 对中文目录返回百分号编码 → execFileSync cwd 不存在报 spawnSync ENOENT → 改 `fileURLToPath` 后 build ✓；② replace 第二参为含 `$&` 等模式的 bundle 字符串会被当替换模板 → 改箭头函数返回字面量；③ 验收脚本在 station 页直接点「声音猜想」超时（mobile web 无驻留 rail）→ 先点「回到全局地图」再进；④ 「回到全局地图」匹配 brand＋icon-only 两按钮 strict violation → .first()。
- 新增 scripts/verify-phone-offline.mjs：file:// ＋ context.setOffline(true) 全断网。实证（fresh）**PHONE OFFLINE PASS**：启动 pill「离线镜像 · 无需网络 · 记录只保存在本机」；eink 18 旗→nth1 四屏（stepper＋写下来「我猜20天。」＋线索 chips＋揭示「25 天。样本平均约 24.6 天」＋收手账按钮消失）→回地图；窗边站写下来「窗外有麻雀跳过，叫了两声。」→收进今天→records article；声音猜想 .sound-play 点击 1.5s 后 audio.src 以 data: 开头且 currentTime=1.03>0（**断网真播**）；reload 后手账含「我猜20天」（localStorage 持久化）；mobile 三段＋desktop 一段 overflow 全 clean（390=390/1280=1280）；pageerror 0、console error 0（断网 fetch 噪声按 regex 忽略）。截图 phone-offline-map/station/desktop 目视：地图 18 旗与 70,900km 数据块、窗边站太阳弧 10.4h＋秋窗深卡＋回音卡、desktop 双栏均无压线（fullPage 截图中部横条为 sticky 头在滚动偏移处的截图伪影，sticky 在文档流内不遮内容，已核 field.css:3）。
- 红线核查：未向真板发写请求、未 repack、未删录音；镜像内不含任何真实儿童录音（板子录音只在 server/data 与板子 LittleFS，镜像仅含示范鸟鸣素材）；记录只存打开者本机 localStorage，不上传；无公网暴露。
- 诚实边界：离线镜像与局域网版功能同源但**不含板子同步腿**（/api/device 不可达时 useDeviceSync 既有 catch 静默降级，板子弹窗会显示连不上——诚实而非伪造）；环境音降级已标明；手机记录要回网页版需手账导出 JSON 再导入（既有导出/导入能力）。LAN 不可达根因未能在路由器侧实证（无路由管理权限），AP 隔离为最可能解释，已给自查清单。

## M12 窗边站全入口下线（2026-11-18，用户指令：不需要新增内容）
- 用户纠偏：窗边站是 M10 对「两条突破点」指令的落地，但超出极小核心闭环 scope → 全入口移除。网页：pages.js 回 11 趴、FieldReader/EinkView 删 station 分支与 import、AtlasEntry 删 station chip（Sunrise import 清）、field.css 删 .station-page/.station-task/.station-records/.eink-sunarc 整块（.station chip 类保留供 atlas 玩法站用）。固件：menu 回 3 项（燕鸥地图或户外走起／一起跑一场／确认我的原话，modulo 3）、删 STATION enum/view/handler/showStation、Display.cpp 删 renderStation＋hhmm＋kind==3 分支＋stationScreen、Board.h 删声明。
- 保留与停放：src/station.js＋tests/station.test.js（纯逻辑模块，10 例仍绿）与 StationPage.jsx/SunArc.jsx 保留未接线（不进 bundle），备用户日后恢复；scripts/verify-station.mjs 移入 scripts/parked/（不再属回归套件）。verify-phone-offline.mjs 删窗边站腿改声音猜想腿＋desktop atlas overflow；verify-field.mjs 过期注释修正。
- 实证（fresh）：npm test **71/71**；vite build ✓＋离线镜像重生成 **1.05MB**；verify-field.mjs 三视口 PASS（8 段 overflow clean、JS none）；verify-museum-web.mjs **PASS**；verify-phone-offline.mjs **PHONE OFFLINE PASS**（断网鸟鸣 data: 播放 time=0.79>0、reload 持久化、四段 overflow clean）；verify-board-guide.mjs **PASS**；pio run **SUCCESS**（61.75s）；board-flash.sh app-only 0x10000 Wrote 1591728 bytes Hash verified；串口被动 18s READY imu=1 audio=1 storage=1＋e-Paper 握手正常无 crash loop；GET status 只读 audio=8 全 needs_transcript、records=0、ack=true（录音无损）；截图 15-mobile-atlas 目视：station chip 消失、1/11 趴、图例不压字（fullPage 中部横条为 sticky 底导航截图伪影）。
- 红线核查：未 repack、未向真板发写请求、未删录音、未绕过孩子确认；app-only 烧录授权范围内。

## M13 板端交互「最后一公里」指引（2026-11-18，推进墨水屏硬件真实可用）
- 核查结论：确认管线软件上已完整（大人 DeviceInbox 听录音补文字→POST transcript→status review→板子 Network 轮询取回 quote→REVIEW 屏→孩子中键确认/BOOT 退回→observations 回写→全确认后网页第 3 步 repack 装地图）。repack 门**不能撤**：repack 换 pack.id 后待确认录音回写 taskId 不匹配被 400 拒，会丢录音——门保护的是孩子原话。真实卡点＝板子屏幕只说「打开网页」却不给地址与确切路径，家庭拿起板子不知道下一步在哪。
- 固件最小修复（main.cpp，只改指引字符串与分支，不动录音/确认/存储逻辑）：① record() 满 8 段屏给出 serverUrl＋「板子」入口＋孩子长按中键→确认我的原话；② review() 空分支区分**从未录音**（教 BOOT 录第一句）与**有录音等文字**（给 serverUrl＋逐段听补＋补好自动回板子）；③ BOOT 退回屏给 serverUrl＋改文字路径；④ confirmReview 末段区分「仍有待确认」与**全部确认完成**（后者明确指向网页第 3 步装地图、板子联网自动翻地图）。屏幕 body 限 12 行内（renderText 112→368），超出会替换 footer 为「手机看全文」，故文案控制在限内。
- 网页：BoardGuide 第 1 步面板加一行诚实提示——手机打不开网址时听录音补文字在电脑浏览器即可完成，孩子确认在板子上不需要手机（呼应 M11 LAN 隔离诊断）。
- 实证（fresh）：pio SUCCESS＋app-only flash Hash verified＋串口 18s READY 三传感器=1＋GET status 只读 8 段无损（同 M12 一次烧录覆盖两阶段改动）；verify-board-guide.mjs PASS（模拟 1→2→3→4＋真板只读）。新指引屏为确定性字符串分支，编译级实证；**真机目视与按键仍 gated 家庭物理动作**（B4/#13），不声称真机已验证。
- 红线核查：未 repack、未写请求、未伪造转写、未代孩子确认；serverUrl 仅显示于家庭本机墨水屏，不公开。

## M14 收尾：授权装地图＋WiFi 崩溃诊断链＋录音保留（2026-11-18）
- 用户授权原话：「我不需要验证录音。你可以直接进行第3点，把燕鸥地图装进板子。」据此执行 repack（**用户显式授权的写操作，透明记录**）：POST repack 后 taskId=a3636e3a-0af5-4918-8fbf-d05129bb18d4、ack=true、8 段录音全 needs_transcript 保留、expires 续 6h（1795019177611≈2026-11-19 00:26 本地）。重启服务前已备份 queues.json（server/data/queues.json.bak-m14-1794995978）。
- outbox 门放宽（保录音不丢、确认权仍留孩子）：固件 fetchTask `bool ok=same||saveJson("/task.json",d);if(ok&&!same)taskDoc=d;`——换 pack 绝不触碰 outbox；服务端 ownAudio 认本队列 eventId 接受旧 taskId 回写。孩子 REVIEW 确认/BOOT 退回链路未动。
- WiFi 崩溃诊断链（systematic-debugging，证据先行）：① 串口 backtrace 全在 ppTask→lmacProcessTxComplete→lmacProcessAckTimeout→rcReachRetryLimit（闭源 arduino-esp32 3.x MAC 库），非应用代码；② 第一假设 modem sleep：WiFi.setSleep(false) 后仍 1–3 分钟重启（bootId 6742→22f8→5191 三次采样两换）＝无效；③ 回证据发现原遥测 8 次/秒 TLS 握手（setReuse(false)）集中触发 TX 路径→第二假设**遥测降频**：active=RUNNING||CALIBRATING 时 motion 250ms、静止 3000ms、commands 1000ms、upload !active&&>5000ms；④ 降频后 boot=93ab2346bf7aa63 连续 5 采样（10:36:39→10:39:20）零重启、seq 2→53 按 3s 递增＝缓解有效。**诚实边界：稳定证据窗口约 3 分钟，非长时证明**（M15 晚间复发见下段）。
- 固件实证：pio SUCCESS；board-flash.sh app-only 0x10000 Hash verified（LittleFS 未擦）；串口 SCREEN kind=4（风字屏）boot 实证＋翻屏 busy/release 周期；GET status 只读 audio=8 无损、records=0。
- 软件实证：npm test 77/77；verify-stack/field/museum-web/board-guide/phone-offline 五套 PASS；build ✓。
- 红线核查：repack 为用户显式授权；未删录音、未绕过孩子确认、未向真板发其他写请求；测试脚本只读 GET status。

## M15 字堆游戏入口：去教育感＋去标题＋火六卡＋三表面（2026-11-18）
- 用户纠偏原话要点：「风」界面一来堆字＝教育工具感，违背「真实游戏」原则；第一视觉与交互不得读书/电子书感；常驻「自然原子/回音石」标题去掉；风火云水波光＝堆叠牌界面，按键随机跳一个字再进入该字世界（风/燕鸥→地图）；火内容参考帕奇Go嘉北手册六卡；可借鉴组合「芮宝的自然版图」（声音→图）Demo。
- 网页（src/field/StackPage.jsx＋IslandPage.jsx＋src/chars.js）：入口＝.stack-pile 一摞六张字牌（每字一色：火#c65a2e 云#5a6f8f 水#2e6f8f 波#3f7f7a 光#b98a2e），hint 只一句「按一下，抽一个字」；点击→洗牌袋随机→.stack-pop  giant 楷体大字＋拼音＋≤8 字 whisper＋「进去看看/再抽一次」。岛＝一次一卡（想象→事实→问句），左栏巨字/stance/已集点/换一张/回字堆；说话或写下来→收进手账→.island-bloom「你的声音，长成了一小块版图」。26 卡（风8火6云3水3波3光3），短句上限 imagine≤40/fact≤60/question≤30 字。品牌标题全删：header brand 改 icon-only（燕鸥图标，点击回字堆）。
- 火六卡改编自参考 URL（帕奇Go嘉北手册，只读抓取）：风的侦察员/空气建筑师/材料整理员/热量研究员/炉具观察员/火花想象家；燃烧三条件（氧气/可燃物/适当温度）分散进 fact 不堆砌；stance「不点火，也能玩」；每卡 act 带安全约束（不点火/不碰不试温/不折枝不采集/不触摸拆装/纸条吹气），tests/chars.test.js 以 regex 门守住。
- 芮宝借鉴（只读老资产，绝不改老仓库）：声音→版图 的「种子决定形状」思路落为 src/natureSeed.js（FNV hash＋wav 8 带平均能量→8 位 hex 种子＋mulberry32）＋src/naturePatch.jsx（9 点中点平滑闭合 blob＋2 脊线＋5–9 星点，SVG）；最小原创实现，不复制老代码。修复记录：blob 路径 i>0 误双 Q 控制点→JS console 非法 path→改中点平滑公式后 errors none（先红后绿）。
- 墨水屏镜像（EinkView.jsx）同款：字堆 2 屏（叠牌→弹出字）＋岛 1 屏；bezel 只「E-INK 480×800」无品牌；中键＝抽字/进去/换一张；收手账 category 'zi'（memory.js 兼容旧 wind）。
- 固件三同款：main.cpp 状态机 STACK/POP/ISLAND＋26 卡表＋洗牌袋（esp_random，排上次）＋菜单首项「字堆」＋boot 进字堆；Display.cpp 删 renderWord/品牌头，新增 blitGlyph（24×24 字形放大 blit）＋renderStack（六牌错位叠放）＋renderPop（192px 大字＋拼音＋whisper），kind5/6；Board.h 声明同步。录音/网络/存储/outbox/REVIEW/MAP/FLAG/MOVEMENT 全保留未动。
- 测试先行与实证（fresh）：tests/chars.test.js 9 例（六字/26 卡短句/火安全 regex/每岛 200 抽不邻重/字堆 60 抽/seen 持久/legacy wind/seed 确定性/wav 种子 hex）；npm test **81/81**；verify-stack **STACK PASS**（桌面字堆→抽火≤12→岛六角色集齐→写下来→版图→手账 zi→reload 持久→风进地图；移动 eink 抽字进岛换卡收手账风进 18 旗）；verify-field/museum-web/board-guide/phone-offline 四套复跑 **exit 0**；npm run build ✓；离线镜像重生成 **1.07MB**＋断网 PASS。
- 固件实证：pio SUCCESS（RAM 30.3%/Flash 30.5%）；app-only 0x10000 Hash verified（LittleFS 未擦）；串口 **SCREEN kind=5**（字堆首屏）＋READY imu=1 audio=1 storage=1＋e-Paper 全刷握手正常；EXPORT_TASK 只读：taskId a3636e3a…/18 flags/3 pages/6 localLoop 完好；GET status 只读 audio=8 全 needs_transcript、ack=true（录音无损）。
- 截图目视（/tmp/field-shots/stack-1…11）：字堆＝一摞牌只露顶字、弹出字＝巨字＋两按钮、火岛＝一次一卡、bloom＝小版图＋一句话、eink 叠牌/岛同款；**无品牌标题、无导航遮挡、无压字**；desktop/mobile overflow clean、JS errors none。
- WiFi 崩溃复发与诊断（诚实记录）：M15 烧录后晚间串口观察发现约每 45–60s 一次 Guru Meditation（Core 0 LoadProhibited），addr2line 回溯＝ppTask→lmacProcessTxComplete→lmacProcessAckTimeout→rcReachRetryLimit（与 M14 同一路径，闭源 MAC 库；**非 M15 显示代码**）。实验1 降 TX 功率 8.5dBm＋RSSI 日志：300s **5 崩＝无效**，但 RSSI 实测 **-83~-85dBm ch11＝弱信号**，根因链闭合：弱信号→ACK 失败→retry 耗尽→闭源库 bug。实验2＝回退 TX 功率＋静止请求降一个数量级（motion 10s/commands 3s/upload 20s；运动仍 250ms）：300s **1 崩（t=189s）＋3s 自动恢复**，对照实验1 同窗口 5 崩＝崩溃率降约 5 倍；服务器只读核对静止遥测间隔 10.16s 确认生效。残余崩溃与弱信号根因一致（闭源库 bug 无法从应用层根除），**代码缓解到此为合理边界**：再降频率会牺牲同步体验，属臃肿权衡不做。给家庭的物理建议：板子放近路由器（RSSI 从 -85 改善到 -70 以内可预期崩溃近消失）。崩溃自动重启恢复、录音/pack 持久不受影响（LittleFS 未擦、outbox 门不变）。
- 红线核查：未 repack、未向真板发写请求（烧录为用户授权 app-only）、未删录音、未绕过孩子确认；火参考只读抓取；老仓库只读；儿童话术均为示范句。
- 诚实边界：字堆→弹出字→岛的真机按键目视仍 gated 家庭物理动作（#13/#45）；kind6 弹出屏为编译级＋web/eink 镜像逻辑实证；弱信号为环境事实，固件只能降暴露面，**板子放近路由器可显著改善**（RSSI 证据已给）。

## M16＋M17 去门＋故事 spine＋投影修正（2026-11-18，代码早前落地，本轮验证收口）
- 用户指令要点：岛底可返回；录音不阻碍管线、无确认门、无补文字；字堆上下拨动切换风/火/云；MENU 整屏删除；燕鸥故事完整顺序讲述取代 18 关卡闯关；保留世界地图底图；赤道画在正确投影行；键帽行上方加分割线。
- 落地：web＋eink 镜像＋固件三表面（chars.js 三字堆/洗牌袋、EinkView 岛底返回分支、storyBook.js 18 页 spine＋封面＋结尾、boardMap.js 投影、固件 stackSel/islandDone/showMap/storyNext、footer 分割线）；录音/网络/存储/outbox 保留，本地 WAV 绝不 prune。
- 本轮 fresh 实证：npm test **97/97**（含新增 M19 11 例）；五套门全绿——verify-stack **STACK PASS**／verify-museum-web **MUSEUM WEB PASS**／verify-board-guide **PASS**（断言 scope 修正到 .board-guide，legacy 户外按钮不属于录音链路）／verify-phone-offline **PHONE OFFLINE PASS**（修复两处：eink→web 后需先回 atlas 才有声音猜想入口；手账断言需切到「字卡·版图」页签——取证证实数据持久化本身正常，activities reload 前后均在，是测试读错默认页签）／verify-field **FIELD PASS**（补显式 PASS 标记与 JS 错误硬门）。离线镜像重生成 1.07MB。
- 诚实边界：真板按键目视仍 gated 家庭物理动作（#13/#45）；本轮未烧录（M16/M17 固件代码为编译级＋镜像逻辑实证，待 #71 烧录）。

## M19 核心闭环：在线听＋后台智能体（2026-11-18，手机网页首发，代码落地＋mock 实证）
- 用户纠偏原话：「这个逻辑就是答题逻辑，没有启发和想象，也没有有意思的图像和轮廓……AI能在线听，不是录音，而是智能在后台有逻辑的智能体运作……先把这个核心能力和逻辑闭环弄清楚，不然一切细节的修改，都不是最高优先级！」用户决策：已有 MOSS Key；手机网页先。
- 诊断：旧闭环（题目→录音→对答案）里没有智能体。新闭环：孩子随时开口（无录音键无提交）→麦克风流式上行→MOSS-Live 前台（实时听＋语义轮次＋语音接话）⇄本地后台 executor（兴趣档案＋显影决策）→屏幕随话显影轮廓→手账留存→下一轮。
- 协议核读（官方 /en/docs/reference/moss-live，本地缓存逐段读过）：WSS wss://api.mosi.cn/v1/realtime?model=moss-live-1.0，Key 只在握手 Authorization header（浏览器不能设 header→必须 server 中转）；attach_session→session.update（persona/instructions/tools）→media.configure→mic_state；上行 PCM16 16k 持续含静音；下行选 PCM16 24k＋playback=server；工具调用链 response.function_call_arguments.done→conversation.item.create→conversation.item.created→response.create，call_id 去重。
- 落地（不臃肿，4 个新文件＋2 处接线）：server/liveState.js（executor 逻辑：8 主题轮廓策展集／关键词兴趣 tally／游戏规则 instructions≤2000字／两个 sync 工具 show_silhouette＋remember_interest，孩子文本只当数据）；server/live.js（/live WS 桥：Key 仅 server 持有、浏览器断开即断上游、LIVE_MAX_MINUTES 默认 10 硬顶、每轮转写落手账＋session.instructions.append 注入最新兴趣状态、会话结束记录分钟数）；public/live.html（单文件博物馆页：一屏一事、大轮廓舞台、一个「开始听」键、AudioWorklet 16k 上行＋24k 播放队列、打断即停、分钟用量可见）；server/index.js（loadEnvFile(server/.env)＋attachLive＋health 加 liveConfigured 布尔不泄露 Key）。依赖只加 ws。
- 计费诚实披露：免费期今天 12:00 已结束，¥0.15/分钟按连接时长（含沉默），握手预冻结 ¥0.45，3 路并发；控量＝断开即断＋10 分钟硬顶＋每轮汇报分钟数；不自动充值。
- fresh 实证：tests/liveState.test.js 8 例＋tests/liveBridge.test.js 3 例（mock 上游全链路：握手→工具→显影→回传→response.create→二进制双向→手账落盘→断开即断上游；**不连真实 MOSS、零计费**）；npm test 97/97；verify-live-smoke.mjs **PASS**（假麦克风真浏览器：页面→WS 桥→无 Key 明确提示「把 MOSS_API_KEY 写进 server/.env」；修复一处真实 bug：error 提示被随后 onclose 通用文案覆盖→lastErr 保持）；截图目视 live-idle.png 一屏一事无压字。
- 诚实边界：**真实通话未验收**——gated 用户把已有 Key 放入 server/.env（不贴聊天）；放好后重启 dev server，Mac 浏览器开 http://localhost:5173/live.html 即可真实对话 3 轮验收。手机 getUserMedia 需安全上下文＋历史 LAN 隔离事实：手机首发需热点同网或 HTTPS，届时另行处理；板子第二步接同一 server（本轮不动固件）。模拟≠真实通话；无 Key 不伪造。
- 红线核查：Key 不进聊天/git/前端（.env 不存在时页面明确提示）；儿童话语只落 server/data/live-journal.jsonl（已 gitignore）不发布；未注册/购买服务、未自动充值；测试零计费。

## M19b DashScope 替代 MOSS：阿里云百炼 Key 在线听闭环（2026-11-19 凌晨，真实握手已通）
- 决策原话：「最低20元，有阿里云的Key，你看能直接用吗？是之前ASR的」——不充 MOSS ¥20，改用已有阿里云百炼 Key（与 ASR qwen3-asr-flash 同一把）。
- 核读（官方 help.aliyun.com/zh/model-studio，2026-11-18 核读缓存）：Qwen-Omni-Realtime 全双工 WSS `wss://dashscope.aliyuncs.com/api-ws/v1/realtime?model=qwen3.5-omni-flash-realtime`（旧型号免 WorkspaceId）；鉴权与 MOSS 同款握手 `Authorization: Bearer` header → server 中转架构直接适用；事件 OpenAI-Realtime 风格 `{type,...}`；上行音频走 `input_audio_buffer.append` Base64 JSON（非二进制帧）、下行音频 `response.audio.delta` Base64；instructions 整体替换（每轮重发完整人设＋最新状态）；工具回传后立即裸 `response.create`；北京地域 Omni 系列有免费额度。
- 落地：server/live.js 双 provider（LIVE_PROVIDER 显式或按 Key 自动选，DashScope 优先；MOSS 路径逐字保留备胎）；DashScope 事件全映射（转写 delta 预览/completed、音频 Base64 双向、speech_started 打断、error 归一化）；tests/liveDashScope.test.js 新 5 例 mock 协议测试；health liveConfigured 含 DASHSCOPE_API_KEY；.env 填孔＋用户经隐藏输入弹窗填入（35 位，未回显）。
- 排障记录（systematic debugging）：全链路测试假挂起根因＝**测试侧一次性监听器在 await 换手空窗丢帧**（桥接按协议连发 item.create+response.create、audio.delta+audio_transcript.done），非产品 bug；修法＝常驻帧收集器 hub（一个监听＋队列），教训注在测试文件头。旧后台测试进程残留曾导致套件 40 分钟不退，已清理。
- fresh 实证：`node --test --test-timeout=30000 --test-force-exit tests/*.test.js` **101/101**（含 liveDashScope 5 例＋liveBridge MOSS 3 例回归）；dev server 重启后 `/api/health` liveConfigured:true＋asrConfigured:true（同一把 Key）；verify-live-auth.mjs 真实握手 **AUTH PASS 1.4s maxMinutes=10**（阿里云上游接受鉴权＋会话配置）；server 日志 `[live] session end provider=dashscope reason=client_closed minutes=0 turns=0`＋手账落盘。计费诚实：按 Token 计、握手即断仅秒级连接；北京地域 Omni 免费额度待真实 3 轮通话后核账单确认。
- 诚实边界：**真实 3 轮对话验收仍 gated**——Mac 浏览器开 http://localhost:5173/live.html 点「开始听」即可试（键已就位）；手机受 LAN 隔离＋getUserMedia 安全上下文约束（热点同网或 HTTPS，另行处理）；板子第二步接同一 server。
- 红线核查：Key 只进 server/.env（弹窗写入时不回显、测试全 mock 零真实连接零计费）；无 Key 时页面提示「把阿里云 DASHSCOPE_API_KEY 写进 server/.env」；儿童话语仅本机手账。

## M20 AI 原生语音网页改造（2026-11-19，T1–T8，102/102＋浏览器走查 PASS）
- 用户拍板原话（spec：docs/superpowers/specs/2026-11-19-ai-native-voice-web-design.md）：全网页删话筒＋输入框、改「回音石」实时语音入口；板子页简约删没用；顶栏图标与标题平行；三岛落名（风岛·每日观鸟／火岛·火的想象／云岛·每日一山）；「不是『阿风在听』就是『回音石』」。
- T1 摘除：VoiceInput 全部 9 处挂载＋组件＋voiceCapture.js 删除（grep 0 命中）；各页降级保存链路保功能不断——共读/听声/运动会/岛/户外改默认 quote 进手账，数字猜想改步进器（guess-only：`disabled={busy||guess==null}`）。
- T2 入口三件套：顶栏「回音石」pill（eink 隐藏）→ 覆盖层 iframe /live.html（Esc 关、iframe 内隐藏 back 链接）；live.html 命名从「阿风」全改「回音石」。
- T3 板子页：面板 4→2（连接码+收件箱／装地图），键盘说明 5 条→0；T4 顶栏标题「自然原子相机 · 每日观鸟」与 logo 平行（≤620px 隐藏）；T5 死代码 Journey.jsx/StationPage.jsx 删除；T6 新增 GET /api/live/journal 只读端点（末 50 行 JSONL、坏行跳过）＋我的手账页「回音石对话」区（末 8 条 child/moss）。
- 用户追加纠偏（本轮）：「还需要特意点击才能使用，这个不符合逻辑，是点击打开进入后（某项条件后），自动交互才对」→ live.html 加载即自动 start()（麦克风已授权时直接开聊；被拒保留按钮手动重试），走查断言 hint 不再是初始默认文案（T2b）。
- fresh 实证（2026-11-19）：`node --test --test-timeout=30000 --test-force-exit tests/*.test.js` **102/102**（含新增 tests/live-journal.test.js；speed-voice.test.js 重写为 validateWav 手工 WAV 契约，encodeWav 死代码删除）；`node tests/m20-browser.mjs` **PASS**（V1 grep 0／V2 mic 入口=1＋textarea=0／V2b 打开即自动连接／V4 面板=2＋.bg-keys=0＋步进器 0→2→reveal 70,900／V5 brand-name 同行／V6 atlas hero 保留／V8 三岛落名／回音石→手账 live 行；0 pageerror；截图 tmp/verification/m20-*.png）。
- 偏差披露：步进器为自适应步长（<100 步 1、<1000 步 10、<1万 步 100、以上步 1000），偏离 spec 字面「步长 1」——理由：70,900 公里量级按 1 步增不可用。
- T8 硬件同步诚实边界：GET /api/device/19c364f08b5f531133de96d55b2a052b/status 只读查询返回「领取凭证不存在或已过期」＝板子当前离线，未 repack 未伪造；步骤留用户：板子开机连同一 WiFi 后网页板子页「把燕鸥地图装入板子」一键（BOOT 精简面板已就位）。
- V3 真实 3 轮通话仍 gated 用户动作（现在打开即听，无需再点开始）；积分已到位后由用户在 Mac 浏览器实测核账单。

## M21 共享探索与回音石情境闭环（2026-11-19，软件通过；真实语音/真板完成门未通过）
- 用户验收纠偏：回音石必须有可感知的智能反应与页面落点；底部不能是并列 28 趴菜单；最终须软硬件协同真实可用。采用已批准的方案 A：共享「当前探索」状态，保留现有内容/固件，打通语音、情境路径、手账与真板协议。
- 情境与语音：`state.explore` 驱动当前发现的一条主路径＋最多两个备选；`contextPath` 使用当前字/页面/兴趣/真实运动状态，不伪造速度。回音石改成伴生栏，父页面发送当前页面与白名单 destinations；AI `highlight` 只给可见建议，孩子明确表达前往意图才允许 `go`。动作同时受 seq、revision、来源 iframe 与目的地白名单约束；切页保留 lastSeq，旧回合不能重复抢导航。
- 音频可信链：本地电平、浏览器 PCM 发送帧、服务端累计接收字节、真实 ASR 转写分层显示；音频回执不再冒充「AI 已听懂」。手账汇聚孩子原话、回音石回应、页面动作与下一步；没有 AI 回应时只保留原话，不编造理解。
- 真板同步软件：`explorationPack` 把当前探索组成「当前发现→身体任务→回来留下」三页任务包；`syncDevice` 先 repack，队列 404 时同 code resume；有效队列 resume 返回 409，避免覆盖。BoardGuide 只以 `data.acknowledged` 显示「已装入」，HTTP 200 只提示「已进入队列，等板子确认存储」。useDeviceSync 对 motion 做新鲜度检查，确认记录才并入手账。
- fresh 软件实证：`node --test --test-timeout=30000 --test-force-exit tests/*.test.js` **122/122 pass，0 fail**；`npm run build` exit 0（1803 modules，既有 >500kB chunk 警告）；四个 M21 浏览器脚本依次 **AUDIO/PATH/CONTEXT/LIVE PROTOCOL PASS**。这些脚本使用 fake mic／Mock WS／模拟动作，零真实上游，不等于真实通话或真板。
- 截图目视与回归：桌面 `server/data/m21-desktop.png` 主路径与伴生栏无遮挡。手机首版发现字牌底部 419px、导航顶部 308px，主按钮被语音栏覆盖且 fullPage 高 1133px（视口 844px）；先补失败回归，再将手机伴生模式改为主区独立滚动＋导航固定＋字牌紧凑。修复后 `server/data/m21-mobile.png` 为 390×844，字牌/主按钮/情境路径/语音栏完整无遮挡，无横向溢出或额外空白页。另先红后绿修复手动回字堆仍显示旧「已前往·风岛」的残留状态。截图中的 `mock live` 明确是布局测试替身，不是真实 AI 回应。
- 真板实际写入证据：用户已授权当前探索任务同步；同 code `19c364f08b5f531133de96d55b2a052b` resume 返回 HTTP 200，taskId=`3b5c457e-208d-4620-8827-44beabfd1886`。等待 45 秒无 ACK；2026-11-19 最终只读复查仍为 `acknowledged:false`、`motion:null`、`audio:[]`、`records:[]`。这证明任务进入本机服务端队列，**不证明板子收到或存储**。
- 真板阻塞根因：Mac 当前 en0=`172.20.10.5`，板子保存的历史 server=`http://192.168.1.29:5173`；USB `/dev/cu.usbmodem14401` 虽存在，但没有可靠获得当前 WiFi SSID/密码，固件配网又要求完整凭证，因此未盲目重写配置、未改固件、未擦 LittleFS、未触碰 outbox/WAV。需让 Mac 与板子回到原网络，或在家庭本机用当前完整 WiFi 凭证重新配网并把 server 改为 `http://172.20.10.5:5173`；之后以同 taskId 的真实 ACK 判定接收。
- **完成门仍未通过**：真实三轮语音未验收；真板 ACK／三页任务显示／真实摆臂／真实录音回手账均未验收。M21 当前只能记为「软件与协议落地」，不能记为软硬件闭环完成。未创建 git commit。

### M21 户外热点续联实证（2026-11-19 10:13，真实板子）
- 家庭 WiFi 中断后，用户授权加入 iPhone 热点。Mac en0 恢复为 `172.20.10.5`；通过 `/dev/cu.usbmodem14401` 按既有串口协议下发热点与 `server=http://172.20.10.5:5173`，**沿用同 code 与已入队 taskId**，未运行会创建新 code/默认任务的 provision 脚本。密码未回显、未写入项目文件；未改固件、未烧录、未擦 LittleFS、未触碰 outbox/WAV。
- 串口真实回应：`Configuration saved; restarting. Credentials not echoed.` → `READY imu=1 audio=1 storage=1`。随后服务端只读 status：taskId 仍为 `3b5c457e-208d-4620-8827-44beabfd1886`，`acknowledged:true`，新 bootId=`f3c88536ba2af149`，motion phase=`idle`、seq=1。**这证明真板经户外热点收到并确认存储同一探索任务，不再只是 HTTP 入队。**
- 连续约 22 秒三次只读采样：同一 bootId 不变，seq=5→6→7，receivedAt 与 serverNow 接近，ACK 持续 true＝热点遥测连续上报且该窗口无重启。被动串口看到 `SCREEN kind=0 … 这是我想留下的话吗？`，说明板子处于本地原话确认相关屏；**不把它冒充三页探索任务显示验收**。
- 当前边界：热点配网、真实任务 ACK、静止遥测已通过；真实摆臂、三页任务屏目视、真实录音回手账与真实三轮语音仍待家庭/用户物理操作，T5 总完成门保持未通过。
