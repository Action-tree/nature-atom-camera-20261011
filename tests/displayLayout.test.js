import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const screenSource=readFileSync(new URL('../firmware/include/JourneyScreen.h',import.meta.url),'utf8');
const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
const network=readFileSync(new URL('../firmware/src/Network.cpp',import.meta.url),'utf8');

// Same logical 240x400 text metrics as Display.cpp renderText: footer baseline 392,
// x=14, right edge 226, CJK 16px, ASCII 8px. Rectangles make overflow measurable.
export function hostFooterRects(text){
 const rects=[];let x=14,y=392;
 for(const ch of text){
  const cp=ch.codePointAt(0);const w=(cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF)||cp>255?16:8;
  if(ch==='\n'||x+w>226){x=14;y+=22;if(ch==='\n')continue;}
  rects.push({ch,x,y:y-16,width:w,height:16});x+=w;
 }
 return rects;
}

test('journey六种Frame共享kind=7，文案与保存状态真实',()=>{
 assert.match(screenSource,/Resting,Invitation,Playing,Resolved,Offline,StorageError/);
 for(const text of ['怎样抓到一条鱼','大蓝鹭一口能吞下多大的鱼？','纸上比例想象','离线·结果已保存','存储不足，本次只留在屏幕上'])assert.ok(screenSource.includes(text),text);
 const result=spawnSync('c++',['-std=c++17','-Ifirmware/include','tests/firmware-journey-screen.cpp','-o','/tmp/firmware-journey-screen-test'],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 const run=spawnSync('/tmp/firmware-journey-screen-test',{encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
});

test('六种Frame footer均在安全区且不跨行',()=>{
 const frames=['中键加入｜下键字堆','中键回来｜下键字堆','上下选择｜中键想象','中键字堆','离线·结果已保存｜中键字堆','存储不足｜中键字堆'];
 for(const footer of frames){
  const rects=hostFooterRects(footer);assert.ok(rects.length>0);
  assert.ok(rects.every(r=>r.x>=14&&r.x+r.width<=226&&r.y>=374&&r.y+r.height<=392),footer);
  assert.equal(new Set(rects.map(r=>r.y)).size,1,footer);
 }
});

test('墨水屏邀请屏是整版视觉开屏：今日观鸟＋鸟形场景；录音提示与固定跟读页已移除',()=>{
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 assert.match(display,/drawSky/,'邀请屏需要天空场景（前景大鸟＋远景小鸟＋波浪）');
 assert.match(display,/今日观鸟/,'开屏需要固定主题标题');
 assert.match(display,/blitGlyph\(paper,"今"/,'主题标题用放大字牌');
 assert.doesNotMatch(main,/声音采集即将开始/,'录音前提示页已移除，保留静默延时');
 assert.doesNotMatch(main,/同一位置，再听一次/,'固定跟读模板页已移除');
 assert.doesNotMatch(main,/nextTitles/,'模板跟读数组一并移除');
});

test('地图总图：南北极完整、页眉留距、无全宽粗线、段落与翻段同宽',()=>{
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const boardMap=readFileSync(new URL('../src/boardMap.js',import.meta.url),'utf8');
 assert.match(boardMap,/lat0:88,lat1:-84/,'地图纬度覆盖 88N..84S（格陵兰与南极大陆完整）');
 assert.match(boardMap,/lon0:-116,lon1:56/,'经度与纬度同尺度，海岸线不变形');
 assert.match(display,/const int mapTop=60/,'页眉带 0..44，地图 60 起（v12 用户批注：地图整体下移，上方留白）');
 assert.match(display,/font\.setCursor\(6,20\);font\.print\("今日观鸟"\)/,'地图页眉要有今日观鸟主题');
 assert.match(display,/drawBitmap\(0,mapTop/,'地图整体下移，不再顶到页眉');
 assert.match(display,/x\+=14\)paper\.canvas\.drawFastHLine\(x,ey,4,0\)/,'赤道虚线4画px画10隔，不再是近实线粗线');
 assert.doesNotMatch(display,/drawFastHLine\(0,mapTop\+BOARD_MAP_H/,'地图底边不再画全宽粗线（与南极海岸叠线）');
 assert.doesNotMatch(display,/fillRect\(0,mapTop\+BOARD_MAP_H,480,2/,'全宽粗线任何形式都不允许回来');
 assert.match(display,/setCursor\(14,294\);font\.print\("燕鸥的2个夏天 · 封面"\)/,'v12 封面标题下移至 294（地图下移后同步）');
 assert.match(display,/wrap\("一只燕鸥，两个夏天，70,900 公里。",318,352\)/,'封面正文 318 起（v12 排版统一）');
 assert.match(display,/setCursor\(14,288\);font\.print\(k\)/,'故事页 kicker 基线 288');
 assert.match(display,/wrap\(fl\["title"\]\.as<String>\(\)\.c_str\(\),304,320\)/,'故事页标题 304（wqy12 统一字号，行距 16）');
 assert.match(display,/wrapS\(fl\["fact"\]\.as<String>\(\)\.c_str\(\),326,368\)/,'fact 整条一屏 326..368（v13 用户批注：去24字翻段）');
 assert.doesNotMatch(display,/pieceOf\(fl\["fact"\]/,'pieceOf 翻段渲染已废除');
 assert.doesNotMatch(main,/storyPart/,'storyPart 变量整体移除（拨杆＝切旗标）');
 assert.match(display,/wrapS\("拨杆翻页 中键详情"/,'footer 与真实按键一致（M24c：中键进详情；BOOT 记录/实时互动为下一阶段能力，不在故事页提示）');
 assert.doesNotMatch(display,/拨杆翻页 中键详情 BOOT录音/,'故事页 footer 已去「BOOT录音」（用户批注 2026-11-21）');
 assert.doesNotMatch(display,/中键下一页/,'「中键下一页」已改为「中键进详情」（用户批注 2026-11-21）');
 assert.match(display,/void detailScreen\(int sel\)/,'详情页入口存在（中键进入当前航段详情）');
 assert.match(display,/renderDetail/,'详情页渲染：燕鸥线稿＋鸟语 guide＋全文阅读');
 assert.match(display,/BOOT 返回旅程/,'详情页 footer：BOOT 返回上一级');
 assert.doesNotMatch(display,/中键翻页 上键返回/,'旧footer与按键事实不符，已废除');
 assert.doesNotMatch(display,/setCursor\(176,254\)/,'页码固定x=176会与长kicker重叠');
 assert.match(display,/226-font\.getUTF8Width\(cnt/,'页码必须按实际宽度右对齐到226');
 assert.match(display,/String vw=FW_VERSION;[\s\S]*226-font\.getUTF8Width\(vw\.c_str\(\)\)/,'v9 版本号右下角标注（开屏卡＋故事页 footer）');
});

test('v12 飞行信息区排版统一：pitch16、全角计宽、档位标签按观看者视角定名',()=>{
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 const sensors=readFileSync(new URL('../firmware/src/Sensors.cpp',import.meta.url),'utf8');
 const tilt=readFileSync(new URL('../firmware/include/Tilt.h',import.meta.url),'utf8');
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 assert.match(display,/TIER_LABELS\[\]=\{"仰拍飞鸟","高空俯瞰","低空掠海","俯拍海面"\}/,'v12 四档标签（用户批注：仰拍/俯拍正好反了，已按观看者视角重定）');
 assert.match(display,/font\.setCursor\(14,288\);font\.print\(env\)/,'飞行屏 env 基线 288');
 assert.match(display,/font\.setCursor\(14,304\);font\.print\(seg\)/,'飞行屏 seg 基线 304（行距 16 统一）');
 assert.match(display,/wrapF\(copy,320,344\)/,'飞行屏 body 320 起、行距 16、上界 344');
 assert.match(display,/font\.setCursor\(14,356\);font\.print\(ask\)/,'飞行屏 ask 基线 356');
 assert.match(tilt,/f>0\.85f\?\(spin>60\?2:3\):f>0\.3f\?0:f<-0\.7f\?3:1/,'v12 四档映射：平放静止＝俯拍、平放＋转动＝掠海、仰着＝仰拍、朝地陡角＝俯拍档');
 assert.match(sensors,/spinAvg=0\.92f\*spinAvg\+0\.08f\*gm/,'陀螺角速度低通（°/s），平飞/原地转圈持续抬升');
 assert.match(sensors,/float readSpin\(\)/,'readSpin 走 motionLock 供主循环取用');
 assert.match(main,/flightTier\(f,readSpin\(\)\)/,'主循环姿态分档必须带动作判定（低空掠海不再靠压低角度出现）');
});

test('固件版本可回溯：FW_VERSION 常量＋READY 串口行带 fw=vN，登记表存在',()=>{
 const board=readFileSync(new URL('../firmware/include/Board.h',import.meta.url),'utf8');
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 assert.match(board,/constexpr const char\* FW_VERSION="v\d+"/,'版本常量在 Board.h，每次升级递增');
 assert.match(main,/READY fw=%s imu=%d audio=%d storage=%d/,'READY 行带 fw 版本（串口可回溯，observe 断言可据此判版本）');
 assert.match(display,/FW_VERSION/,'Display 引用版本常量，屏幕右下角可见');
 const registry=readFileSync(new URL('../docs/firmware-versions.md',import.meta.url),'utf8');
 assert.match(registry,/attempt8/,'登记表记录历史 attempt（sha/日期/变更/回滚方法）');
});

test('状态卡：BOOT 长按＝电源键语义，自然原子相机＋图标＋供电/日期/版本；电量走 PMU 真实读数',()=>{
 const board=readFileSync(new URL('../firmware/include/Board.h',import.meta.url),'utf8');
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 const network=readFileSync(new URL('../firmware/src/Network.cpp',import.meta.url),'utf8');
 assert.match(board,/void statusScreen\(const String& title,const String& body,const String& footer\)/,'状态卡独立入口（kind=10，串口 SCREEN kind=10 可取证）');
 assert.match(display,/f\.kind==10/,'状态卡渲染分支');
 assert.match(display,/drawTernLine\(paper,120,76,2\)/,'状态卡简易图标＝燕鸥线稿（与开屏/详情同形，不另画几何点）');
 assert.match(main,/自然原子相机/,'标题文字在固件侧（statusScreen 传入）');
 assert.match(main,/statusCard/,'状态卡入口函数');
 assert.match(main,/PIN_BOOT&&longPress\)\{statusCard/,'BOOT 长按＝电源键（板子无专门电源键，复用 BOOT 长按）');
 assert.match(main,/static int pmuRead\(/,'v11 电量＝AXP2101 PMU I2C 直读（TG28 兼容，0x34 与 QMI8658 同总线，官方 demo axpPower 组件为寄存器依据）');
 assert.match(main,/pmuRead\(0x00\)/,'STATUS1(0x00)：bit3 电池在位');
 assert.match(main,/pmuRead\(0xA4\)/,'电量百分比寄存器 0xA4（真实读数，非估算）');
 assert.match(main,/pmuRead\(0x34\)[\s\S]*pmuRead\(0x35\)/,'VBAT H5L8 读 0x34/0x35（毫伏真实值）');
 assert.match(main,/未接电池/,'无电池（仅 USB）如实显示，绝不伪造电量百分比（H07 红线）');
 assert.match(main,/充电中/,'充电状态来自 PMU 真实读数');
 assert.match(main,/时间未同步/,'未联网 NTP 未同步时日期诚实标注，不显示假日期');
 assert.match(main,/版本 "\+FW_VERSION/,'状态卡显示固件版本号（用户按一下即可确认烧录版本）');
 assert.match(main,/WL_CONNECTED/,'状态卡显示 WiFi 状态（内容没更新时可直接在屏上判断原因）');
 assert.match(main,/statusReturn/,'任意键退出状态卡后回到进入前界面，不丢故事页位置');
 assert.match(network,/setenv\("TZ","CST-8",1\)/,'NTP 同步后按北京时间显示日期（configTime 0 偏移需显式时区）');
 assert.match(display,/wrap\(f\.body,188,352,2\)/,'v11 状态卡正文字距 ls=2（用户反馈：字母间距太紧）');
 assert.match(main,/按住BOOT 6秒/,'状态卡内提示配网入口（手机热点可配）');
});

test('v11 单线聚焦：开机直达故事地图/阅读器，旅程卡只同步不抢屏，封面可上键回字堆',()=>{
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 assert.match(main,/if\(hasFlags\(\)\)\{storyIdx=-1;showMap\(\);\}else showReader\(\);/,'setup 尾：有任务包直达故事地图封面，否则进阅读器（用户反馈：尝试上下键没进入地图页）');
 assert.doesNotMatch(main,/xTaskCreatePinnedToCore\(networkTask[^;]*;showJourney\(\);/,'setup 不再以旅程卡收尾（户外观察旧入口不再占据第一屏）');
 assert.match(main,/action=="journey"\)\{\/\* v11 单线聚焦/,'远程旅程卡推送只同步数据，不再切屏抢焦点');
 assert.match(display,/上键字堆 中键开始/,'地图封面 footer 给出回字堆入口（单线聚焦不等于只能进不能出）');
 assert.match(main,/direction<0\)\{if\(storyIdx<0\)showStack\(\);else storyPrev\(\);\}/,'封面上键＝回字堆；故事页内上键仍＝上一页');
});

test('v12 旧流程下线：6关线索屏/旅程卡/BOOT录音入口全部删除，Journey 数据逻辑只留后台同步',()=>{
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 // 用户批注 2026-11-21 图1/图2：旅程卡与 6 关线索界面整体下线，户外模式单独设计后再上线
 assert.doesNotMatch(main,/showClue|chooseClue|journeyClick|showJourney/,'旧旅程/线索入口函数全部删除');
 assert.doesNotMatch(main,/这次留下哪一种线索/,'线索屏文案不再出现');
 assert.doesNotMatch(main,/clueIds|clueLabels/,'线索数组一并删除');
 assert.doesNotMatch(main,/view=CLUES/,'CLUES 视图已从 View 枚举移除');
 assert.doesNotMatch(main,/view=JOURNEY/,'JOURNEY 视图已从 View 枚举移除');
 assert.match(main,/enum View\{STACK,POP,ISLAND,OUTDOOR,READER,MOVEMENT,MAP,DETAIL,STORY_END,STATUS_CARD\}/,'v12 View 枚举：无 JOURNEY/CLUES，新增 OUTDOOR');
 assert.doesNotMatch(main,/BOOT 录下你的回答/,'鸟岛卡「BOOT 录下你的回答」提示删除（BOOT 现在是返回键）');
 assert.match(main,/action=="journey"\)\{\/\*/,'journey 数据同步 no-op 保留（休眠资产）');
 assert.match(main,/journey\.begin\(\);/,'Journey 数据逻辑保留：开机照常同步归档');
 // 中键显示旅程卡的历史 bug（图1）随 showJourney 删除而根治
 assert.doesNotMatch(display,/BOOT录音/,'显示层不再出现「BOOT录音」提示');
 assert.match(display,/BOOT户外/,'字堆 footer：BOOT录音 → BOOT户外（BOOT 进户外菜单；记录功能归未来户外手账）');
});

test('v12 BOOT 键位定版：短按＝返回上一级，长按＝状态卡，字堆 BOOT 进户外菜单壳',()=>{
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const display=readFileSync(new URL('../firmware/src/Display.cpp',import.meta.url),'utf8');
 assert.match(main,/if\(view==OUTDOOR\)\{if\(outdoorItemOpen\)\{outdoorItemOpen=false;showOutdoor\(\);\}else showStack\(\);return;\}/,'户外菜单 BOOT：占位页回菜单，菜单回字堆');
 assert.match(main,/if\(view==DETAIL\)\{showMap\(\);return;\}/,'详情页 BOOT → 故事页');
 assert.match(main,/if\(shownTier!=1\)\{shownTier=1;pendingTier=-2;pendingSince=0;showMap\(\);return;\}/,'飞行屏 BOOT → 故事页（复位姿态状态）');
 assert.match(main,/if\(storyIdx>=0\)\{storyIdx=-1;showMap\(\);return;\}/,'故事页 BOOT → 封面');
 assert.match(main,/view==STORY_END\|\|view==POP\|\|view==ISLAND\|\|view==READER\|\|view==MOVEMENT\)\{showStack\(\);return;\}/,'其余界面 BOOT → 字堆');
 assert.match(main,/PIN_OK&&longPress\)\{xSemaphoreTake\(motionLock,portMAX_DELAY\);motion\.stop\(\);xSemaphoreGive\(motionLock\);showStack\(\);return;\}/,'中键长按＝回字堆（旅程卡下线后不再回旅程屏）');
 assert.match(main,/static void showOutdoor\(\)\{view=OUTDOOR;outdoorItemOpen=false;outdoorScreen\(outdoorSel\);\}/,'户外菜单入口');
 assert.match(main,/outdoorItem\(outdoorSel\)/,'占位页标题复用菜单项名（单一事实源在 Display.cpp）');
 assert.match(display,/renderOutdoor/,'户外菜单渲染存在');
 assert.match(display,/OUTDOOR_ITEMS\[\]=\{"自然观察","集体玩耍","户外手账"\}/,'三个菜单项（用户拍板：自然观察/集体玩耍/户外手账）');
 assert.match(display,/筹备中/,'菜单壳占位：三项均标注筹备中，不伪装可用功能');
 assert.match(display,/上下选择 中键进入 BOOT返回/,'菜单 footer 与 v12 键位一致');
 assert.match(display,/f\.kind==11/,'户外菜单独立 Frame kind=11');
 assert.match(display,/const char\* outdoorItem\(int i\)/,'菜单项名导出函数');
});

test('v11 手机热点配网：BOOT 按住6秒进 SoftAP 门户，密码不回显、不落项目文件',()=>{
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const network=readFileSync(new URL('../firmware/src/Network.cpp',import.meta.url),'utf8');
 assert.match(main,/millis\(\)-b\.started>6000/,'BOOT 按住满 6 秒触发配网（二级长按阈值）');
 assert.match(main,/prefs\.putBool\("prov",true\)/,'配网用持久标记跨重启传递，不依赖运行时状态');
 assert.match(network,/WiFi\.softAP\(/,'板子自建热点');
 assert.match(network,/DNSServer/,'captive portal DNS 劫持（手机连上即弹配网页）');
 assert.match(network,/WebServer/,'门户 Web 服务');
 assert.match(network,/name='password'/,'表单含 WiFi 密码字段（手机热点可直接填）');
 assert.match(network,/name='code'/,'表单含 32 位设备码');
 assert.match(network,/code\.length\(\)==32/,'设备码长度校验（与串口 JSON 配网同一约束）');
 assert.match(network,/prefs\.putBool\("prov",false\)/,'保存成功后清除配网标记再重启');
 assert.doesNotMatch(network,/Serial\.[a-z]+\([^;\n]*arg\("password"\)/,'WiFi 密码表单值绝不回显串口');
 assert.doesNotMatch(network,/Serial\.[a-z]+\([^;\n]*getString\("password"\)/,'NVS 中的 WiFi 密码绝不回显串口');
 assert.match(network,/passwords are never echoed/,'门户启动日志显式声明不回显密码');
});

test('v12 后台旅程数据链保留：Journey 归档/上传照常，交互层不再渲染旅程屏',()=>{
 const main=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8');
 const network=readFileSync(new URL('../firmware/src/Network.cpp',import.meta.url),'utf8');
 assert.match(network,/\/journey\/events/,'旅程事件归档端点保留（休眠资产，户外手账上线后复用）');
 assert.match(network,/journey\.markUploaded/,'事件上传确认保留');
 assert.match(network,/remoteJourneyReady=true[\s\S]*xQueueSend\(actions/);
 assert.match(network,/xQueueSend\(actions,&a,0\)!=pdTRUE[\s\S]*remoteJourneyReady=false/);
 assert.match(network,/lastJourneyCard>10000/);
 assert.match(main,/action=="journey"\)\{\/\* v11 单线聚焦/,'旅程卡推送只同步数据不切屏（v12 起交互层完全下线，no-op 收口）');
 assert.doesNotMatch(main,/journey\.start|journey\.choose|journey\.finish/,'旅程交互动作已随 UI 下线；数据层归档/上传保留');
 assert.match(network,/fetchTask\(\)/);
 assert.match(network,/uploadOutbox\(\)/);
 assert.doesNotMatch(network,/ack\["stored"\][\s\S]{0,200}markUploaded/);
});

test('v14 字堆卡面任务包通道＋回退（H19）',()=>{
 assert.match(main,/taskDoc\["stackCards"\]/,'读包数据');
 assert.match(main,/void refreshCards\(\)/,'刷新函数');
 assert.match(main,/rcCount\[ci\]>0\?rcCount\[ci\]:CARD_COUNTS\[ci\]/,'回退是默认路径');
 assert.match(network,/if\(ok&&!same\)refreshCards\(\);/,'领新包后刷新（give 之后，避免锁内重入）');
});
test('v14 Display 字堆元数据同源化',()=>{
 assert.doesNotMatch(display,/static const char\* STACK_CHARS\[/,'第二份硬编码已删');
 assert.match(display,/void setStackMeta\(int i,const char\* ch,const char\* py,const char\* wh\)/);
 assert.match(main,/setStackMeta\(i,CHARS\[i\]\.ch,CHARS\[i\]\.pinyin,CHARS\[i\]\.whisper\)/,'main 注入单源');
});
