import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

// 烧录前评审页：板面 1:1 预览（邀请屏/地图总图）＋感应飞行原型，数据必须取自真实源码而非手抄。
test('board-preview 生成器产出评审页且数据来自真实位图与故事书',()=>{
 const result=spawnSync('node',['scripts/gen-board-preview.mjs'],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 const path=new URL('../public/board-preview.html',import.meta.url);
 assert.ok(existsSync(path),'public/board-preview.html 应生成');
 const html=readFileSync(path,'utf8');
 // 真实海岸位图注入（BoardMap.h BOARD_COAST_BITS 28800 字节＝480×480 等比全纬度 → base64）
 const bits=html.match(/BITS="([A-Za-z0-9+/=]+)"/);
 assert.ok(bits,'预览页需内嵌真实海岸位图 base64');
 assert.ok(bits[1].length>38000,'位图 base64 应接近 28800 字节原始数据的长度');
 // 板面三大屏
 assert.match(html,/邀请屏/, '邀请屏预览');
 assert.match(html,/怎样抓到一条鱼/,'邀请屏现状文案（大蓝鹭比较卡）如实复刻供评审');
 assert.match(html,/燕鸥的2个夏天/,'建议版邀请屏／地图封面主题');
 assert.match(html,/今日观鸟/,'页眉主题');
 // attempt6 地图版式守卫同步进预览（与 displayLayout.test.js 同源事实）
 assert.match(html,/南北极完整/,'地图重投影说明在评审页明示');
 assert.match(html,/一只燕鸥，两个夏天/,'封面进入语精简版');
 assert.doesNotMatch(html,/一只鸟，两个夏天，一年/,'旧封面冗长文案不出现');
 assert.doesNotMatch(html,/↑↓ 调倾斜/,'键盘不再调倾斜：倾斜属于六轴传感器，不占按键');
 assert.match(html,/拨杆翻页 中键详情(?! BOOT录音)/,'故事页 footer 与真实按键一致（M24c：去 BOOT录音提示）');
 assert.match(html,/fwPrintS\(ctx,'v13',226-fwWidthS\(ctx,'v13'\)/,'预览同源渲染 v13 版本标注（故事页 footer 右下角）');
 assert.match(html,/fwPrintS\(ctx,'上键字堆 中键开始',14,394\)/,'预览封面 footer 与固件同源：上键字堆 中键开始');
 assert.doesNotMatch(html,/拨杆翻页 中键详情 BOOT录音/,'故事页 footer 已去「BOOT录音」（用户批注 2026-11-21）');
 assert.doesNotMatch(html,/pageChips/,'18 环节不再列成 chip 墙：当前点直接高亮在地图上');
 assert.doesNotMatch(html,/长按 2 秒|BOOT 长按退出/,'旧户外模式提议已按用户决定下线');
 assert.match(html,/户外模式待你单独设计/,'v12 户外模式＝菜单壳占位，完整设计待用户单独出');
 // 感应飞行原型：四档姿态＋倾斜/转动滑杆模拟；飞行屏 footer 与固件同源
 for(const text of ['感应飞行','高空俯瞰','低空掠海','俯拍海面','航程','倾斜','转动'])assert.ok(html.includes(text),text);
 assert.match(html,/拨杆切航段 平握回故事页/,'飞行屏 footer 与固件同源');
 assert.doesNotMatch(html,/滑杆模拟倾斜|示意非实时/,'预览专用滑杆说明不上屏');
 // v12 姿态定版（用户批注：仰拍/俯拍正好反了）——观看者视角＋动作判定，与固件 Tilt.h 同源
 assert.match(html,/仰拍飞鸟（手持仰着看/,'仰拍＝手持面对屏幕仰着看（观看者视角）');
 assert.match(html,/俯拍海面（平放桌面静止/,'俯拍＝平放桌面静止（用户批注：正好反了）');
 assert.match(html,/spin&gt;60|spin>60/,'掠海动作判定阈值与固件同源（spin>60°/s）');
 assert.match(html,/匀速纯平移陀螺仪无输出/,'平飞检测的原理限制要如实写明');
 assert.match(html,/const f=-F\.tilt\/50/,'预览四档映射与固件 flightTier 同源（tilt=-50·f）');
 // 用户批注：飞行不能只有地图一个界面——独立飞鸟屏要用真燕鸥轮廓剪影，不是几何点
 for(const text of ['仰拍','俯拍','仰着看','轮廓剪影'])assert.ok(html.includes(text),text);
 assert.match(html,/Path2D/,'燕鸥剪影必须复用 IP 轮廓系列 tern-flight path（Path2D 移植），不得退回几何圆点');
 // 用户批注(2026-11-21)：预览页底部翻页器区块不需要（翻页/详情已有文字展示），删除
 assert.doesNotMatch(html,/‹ 上一页/,'预览页不再渲染底部翻页器区块');
 // 用户批注(2026-11-21)：故事页整体排版再优化、字体更小；「中键下一页」改为「中键进详情」，
 // 详情页＝图文＋阅读全文，BOOT 返回上一级；12 页按鸟语视角重写（人文 detour 已删）
 assert.match(html,/中键进详情/,'故事页 footer 改为中键进详情');
 assert.match(html,/BOOT 返回旅程/,'详情页 BOOT 返回上一级');
 assert.match(html,/它是这样说的|燕鸥第一人称|鸟语视角/,'详情页保留燕鸥第一人称 guide');
 assert.match(html,/12 个航程点位/,'↑↓ 恒定用于切换 12 个航程点位');
 assert.doesNotMatch(html,/18 个航程点位/,'旧 18 页计数不残留');
 assert.doesNotMatch(html,/灯塔|拿破仑|鲁滨逊|帆船时代|货轮|冰缘上的人/,'人文 detour 页不进预览数据');
 // 用户批注(2026-11-21)：状态行字体重叠→小字号＋按语义分行；控制区解耦——倾斜靠板上六轴传感器，
// ↑↓ 拨杆恒定切换 12 个航程点位，功能不能错乱
 assert.match(html,/fwPrintS/,'飞行信息区改用小字号（相对大标题更小），按语义分行防重叠');
 assert.doesNotMatch(html,/slice\(0,7\)/,'环境名不再截断（此前截断造成阅读歧义）');
 assert.match(html,/六轴俯仰|六轴陀螺仪/,'倾斜在真板上由 QMI8658 六轴直接驱动（离线可用）');
 // v12 键位与户外菜单壳（用户批注 2026-11-21）
 assert.match(html,/BOOT 短按.*返回上一级|BOOT＝返回键/,'BOOT 键位定版进评审页');
 assert.match(html,/自然观察.*集体玩耍.*户外手账/,'户外菜单三项进评审页');
 assert.match(html,/筹备中/,'菜单壳占位如实标注，不伪装可用');
 assert.match(html,/双网自动切换为后续小迭代|双网自动切换/,'WiFi 多网切换如实标注为后续迭代');
 assert.match(html,/14 条家庭录音/,'警告区录音条数与板上实际基线一致（此前写 10 条已过期）');
 // 姿态交互约束：e-ink 稳态换屏，不是连续动画
 assert.match(html,/保持.*1.*2.*秒换一屏|稳态交互/,'需说明 e-ink 稳态交互约束');
 // 安全与边界声明
 assert.match(html,/未在真板验证|尚未烧录/,'预览页需注明未烧录、非真板验证');
});
