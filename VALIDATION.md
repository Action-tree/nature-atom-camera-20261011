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
