// 板面预览页生成器：public/board-preview.html（烧录前评审用，纯静态自包含）
// 数据来源（不手抄）：
//   - firmware/include/BoardMap.h 的 BOARD_COAST_BITS（真实 1bpp 海岸位图，base64 注入）
//   - src/storyBook.js / src/storyEngine.js（12 页鸟语视角故事、路线、节点）
// 用法：node scripts/gen-board-preview.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {STORY_PAGES} from '../src/storyBook.js';
import {THEME} from '../src/storyEngine.js';
import {DETAIL_ART_SCENES} from '../public/detail-art-scene.js';

const headerSrc=readFileSync(new URL('../firmware/include/BoardMap.h',import.meta.url),'utf8');
const m=headerSrc.match(/BOARD_COAST_BITS\[\d*\][^=]*=\s*\{([\s\S]*?)\};/);
if(!m)throw new Error('BoardMap.h 中未找到 BOARD_COAST_BITS');
const bytes=Uint8Array.from(m[1].match(/0x[0-9a-fA-F]{2}/g).map(s=>parseInt(s,16)));
if(bytes.length!==28800)throw new Error('位图字节数异常：'+bytes.length);
const BITS=Buffer.from(bytes).toString('base64');

const DATA={
 route:THEME.route.polyline,
 pages:STORY_PAGES.map((p,i)=>{
  const n=THEME.nodes.filter(n=>n.coord).find(n=>n.id===p.id);
  return {kicker:p.kicker,title:p.title,art:p.art,guide:p.guide,fact:p.fact,coord:n?n.coord:null};}),
 artScenes:DETAIL_ART_SCENES,
};

const html=`<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>板面预览 · 烧录前评审（未烧录）</title>
<style>
:root{--ink:#1d241a;--paper:#f7f8f4;--mid:#5a6355;--line:#b9c0b0;--bg:#e9ebe3}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,'PingFang SC',sans-serif;line-height:1.55}
main{max-width:1240px;margin:0 auto;padding:28px 20px 80px}
h1{font-size:26px;margin:8px 0 4px}
.sub{color:var(--mid);font-size:14px;margin:0 0 24px}
.warn{background:#fdf3d8;border:1px solid #d9c26a;padding:10px 14px;border-radius:8px;font-size:14px;margin-bottom:28px}
.grid{display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start}
section{margin-top:40px}
h2{font-size:20px;margin:0 0 6px;border-left:4px solid var(--ink);padding-left:10px}
.note{color:var(--mid);font-size:14px;margin:0 0 14px;max-width:900px}
.board{background:#fff;border:2px solid var(--ink);border-radius:14px;padding:10px;width:510px;flex:0 0 auto}
.bezel{display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:11px;color:var(--mid);padding:2px 6px 8px}
canvas{display:block;image-rendering:pixelated}
.ctrl{padding:10px 8px 4px;font-size:13px;color:var(--mid)}
.ctrl label{display:flex;align-items:center;gap:8px;margin:6px 0}
.ctrl input[type=range]{flex:1;accent-color:var(--ink)}
.tag{display:inline-block;border:1px solid var(--ink);border-radius:4px;font-size:12px;padding:1px 8px;margin-right:6px;background:#fff}
.now{background:#e6e9df}
.sug{background:#dcead2}
table{border-collapse:collapse;font-size:14px;margin-top:10px}
td,th{border:1px solid var(--line);padding:6px 12px;text-align:left;vertical-align:top}
th{background:#e6e9df}
dl{font-size:14px;max-width:900px}
dt{font-weight:700;margin-top:14px}
dd{margin:2px 0 0;color:var(--mid)}
</style>
</head>
<body>
<main>
 <h1>板面预览 · 烧录前评审</h1>
 <p class="sub">1:1 复刻 480×800 墨水屏画面 · 单色 · 数据取自真实固件位图与故事书，非手抄示意</p>
 <div class="warn"><strong>状态：attempt8 感应飞行（QMI8658 六轴俯仰分档换屏）已进固件，本页飞行区为网页模拟。</strong>真板上倾斜由六轴传感器直接驱动、离线可用，不占任何按键；上下拨杆恒定只切航段。烧录走门链（只写 app 分区、不碰 LittleFS 与 14 条家庭录音）。本页画面<strong>未在真板验证</strong>，真板目视由家庭确认。户外模式已按你的决定下线，不做、不进固件。</div>

 <section>
  <h2>A · 邀请屏（开屏）</h2>
  <p class="note">左＝<span class="tag now">现状</span>固件 attempt4 真实文案：天空场景＋「今日观鸟」字牌，但下方接的是<strong>大蓝鹭「怎样抓到一条鱼」</strong>家庭比较卡——和燕鸥旅途主题不匹配（这正是你问"邀请屏出自哪里"的根源：它出自旅程引擎的开屏卡，不是观鸟故事）。右＝<span class="tag sug">建议</span>把开屏文案换成燕鸥故事第一幕的一句话＋一个提问，问题来自第一页故事。</p>
  <div class="grid">
   <div class="board"><div class="bezel"><span>现状 · attempt4 在板</span><span>E-INK 480×800</span></div><canvas id="invNow" width="480" height="800"></canvas></div>
   <div class="board"><div class="bezel"><span>建议 · 燕鸥开屏（待你确认）</span><span>E-INK 480×800</span></div><canvas id="invSug" width="480" height="800"></canvas><div class="ctrl">文案：主题「燕鸥的2个夏天」＋第一幕一句进入语＋「今天，你想从哪一页听起？」</div></div>
  </div>
 </section>

 <section>
  <h2>B · 地图总图（attempt8：南北极完整＋鸟语视角 12 航段）</h2>
  <p class="note">地图重投影南北极完整；故事页排版 v12 统一：kicker/计数/标题/fact 全区小字号、行距 16（288 kicker / 304 标题 / 326 fact），封面标题 294、正文 318；地图整体下移到 60（你的批注：上方稍微拥挤）。<strong>「中键下一页」已改为「中键进详情」</strong>：故事页中键＝进入当前航段详情——燕鸥线稿＋<strong>鸟语视角 guide（燕鸥第一人称）</strong>＋全文阅读；详情页 BOOT 返回上一级，拨杆在详情页内环切 12 航段。<strong>v12：6 关线索屏与旅程卡整体下线（你的批注），BOOT＝返回键</strong>——详情页→故事页→封面→字堆逐级返回；字堆 BOOT 进户外菜单壳（自然观察/集体玩耍/户外手账，筹备中占位，户外模式待你单独设计再上线）。12 页内容全部按鸟语视角重写，底部翻页器区块已按你的批注删除。本区所有说明文字（含本段、A 区文案批注）只存在于预览页，不上板。</p>
  <div class="grid">
   <div class="board"><div class="bezel"><span>封面 · attempt8</span><span>E-INK 480×800</span></div><canvas id="mapCover" width="480" height="800"></canvas></div>
   <div style="flex:1;min-width:280px">
    <div class="board"><div class="bezel"><span>故事页 · attempt8（中键进详情 · 键盘 ↑↓ 切航段）</span><span>E-INK 480×800</span></div><canvas id="mapStory" width="480" height="800"></canvas></div>
    <div class="board" style="margin-top:32px"><div class="bezel"><span>详情页 · attempt8（中键进入 · BOOT 返回旅程）</span><span>E-INK 480×800</span></div><canvas id="mapDetail" width="480" height="800"></canvas></div>
   </div>
  </div>
 </section>

 <section>
  <h2>C · 感应飞行（QMI8658 六轴俯仰 · 最高优先级 · attempt8 已进固件）</h2>
  <p class="note">v12 姿态定版（你的批注：仰拍/俯拍正好反了，已按<strong>观看者视角</strong>重定）：<strong>手持面对屏幕仰着看＝仰拍飞鸟屏</strong>（燕鸥从头顶掠过，看双翼与叉尾剪影）；<strong>平握＝高空俯瞰</strong>（全程地图＋队形）；<strong>板子放平＋持续平飞或原地转圈＝低空掠海</strong>（陀螺仪判定 spin&gt;60°/s，不再靠压低角度——压低角度不好出现）；<strong>平放桌面静止＝俯拍海面屏</strong>（低头看海面，燕鸥影子贴浪走）；屏幕朝地压到很陡也归俯拍档。开机以第一段稳定重力方向标定屏幕法线，算法解耦、离线可用、不占按键，保持姿态 1–2 秒换一屏；上下拨杆恒定只切航段。<strong>已知限制：匀速纯平移陀螺仪无输出，掠海动作主要覆盖「原地转圈」和带转动的平飞。</strong>本页滑杆只是网页模拟（新增「转动」滑杆模拟掠海判定）；键盘 ↑↓ 始终切换 12 个航程点位，←→ 微调航程。</p>
  <div class="grid">
   <div class="board"><div class="bezel"><span>飞行视角 · 原型（未在真板验证）</span><span>E-INK 480×800</span></div><canvas id="flight" width="480" height="800"></canvas>
    <div class="ctrl">
     <label>倾斜 · 真板＝六轴俯仰（此处滑杆模拟）<input id="tilt" type="range" min="-50" max="100" value="10"></label>
     <label>转动 · 真板＝陀螺低通 °/s（此处滑杆模拟，&gt;60 触发掠海）<input id="spin" type="range" min="0" max="200" value="0"></label>
     <label>航程 · ↑↓ 切换 12 个航程点位 · ←→ 微调<input id="prog" type="range" min="0" max="100" value="8"></label>
    </div>
   </div>
   <div style="flex:1;min-width:280px">
    <dl>
     <dt>四档姿态 → 四种画面（每档一张静态屏）</dt>
     <dd>仰拍飞鸟（手持仰着看，未放平）：天空＋太阳＋燕鸥剪影从头顶掠过，大小三只看翼展与叉尾；讲"双翼比身子长，尾像剪刀"。</dd>
     <dd>高空俯瞰（竖直平握）：整图＋队形（小燕鸥轮廓，随航段方向转向）；讲"滑翔省力、靠风走"。</dd>
     <dd>低空掠海（放平＋平飞/原地转圈，spin&gt;60°/s）：放大当前航段 2.4×，队形散开，标出环境（开阔海洋/热带海岛/苔原…）。</dd>
     <dd>俯拍海面（平放桌面静止，或屏幕朝地压到很陡）：低头看海面，大浪纹＋燕鸥剪影＋水面的影子＋一条小鱼；配燕鸥捕鱼的想象提问。</dd>
     <dt>嵌入旅途的方式（不新开菜单）</dt>
     <dd>故事页翻到新落脚点时，画面自动切到该航段的飞行视角；保持姿态换档，不增加任何按键负担。字堆、翻页、中键确认完全不动。</dd>
     <dt>实施进度（attempt8）</dt>
     <dd>① 静态三档画面（本页所见）→ ② <strong>QMI8658 六轴俯仰分档换屏已进固件</strong>（TiltTracker 开机标定＋四档阈值，串口 PITCH 行取证）→ ③ 队形方向与环境标签随航段联动（待做）。</dd>
    </dl>
   </div>
  </div>
 </section>

 <section>
  <h2>D · 按键定版（v12：BOOT＝返回键，6 关线索/旅程卡已下线）</h2>
  <p class="note">按你的批注（2026-11-21）：6 关线索屏与旅程卡整体下线，户外模式待你单独设计后再上线。<strong>BOOT 短按＝返回上一级</strong>（详情页→故事页→封面→字堆；占位页回菜单）；<strong>BOOT 长按＝状态卡</strong>（电源键语义：供电/日期/版本/WiFi）；<strong>BOOT 按住 6 秒＝配网</strong>（手机热点可配）；<strong>中键长按＝回字堆</strong>。字堆 BOOT 进<strong>户外菜单壳</strong>：自然观察（实时语音＋画面生成）/集体玩耍（一起跑一场＋声音猜想）/户外手账（玩过的游戏与记录回看）——三项筹备中占位，本轮不做功能。已配过的网开机自动重连；家庭 WiFi 与手机热点双网自动切换为后续小迭代（NVS 现只存一套凭据，后配覆盖先配）。</p>
  <table>
   <tr><th>按键</th><th>作用</th></tr>
   <tr><td>上下拨杆</td><td>翻航段（故事页）；详情页内环切 12 航段；字堆/菜单选字选行</td></tr>
   <tr><td>中键按压</td><td>确认与进入：故事页进详情、封面开始读、字堆进卡；中键长按回字堆</td></tr>
   <tr><td>BOOT 短按</td><td>返回上一级（飞行屏→故事页→封面→字堆；菜单占位页回菜单）</td></tr>
   <tr><td>BOOT 长按 / 6 秒</td><td>状态卡（供电/日期/版本/WiFi）/ 进手机热点配网门户</td></tr>
  </table>
 </section>

 <section>
  <h2>E · 烧录决策清单（你逐项确认后我才动板）</h2>
  <table>
   <tr><th>#</th><th>项</th><th>说明</th></tr>
   <tr><td>1</td><td>attempt6 地图完整＋版式修复</td><td>B 区所见：南北极完整重投影、页眉/正文留距、去全宽粗线、24字/段＋翻段错位修复。编译后等你点头</td></tr>
   <tr><td>2</td><td>邀请屏文案换燕鸥开屏</td><td>A 区右侧所见；改固件文案，天空场景不变</td></tr>
   <tr><td>3</td><td>感应飞行阶段①（静态三档画面进固件）</td><td>C 区所见；随后阶段②接 QMI8658 俯仰角真换屏</td></tr>
   <tr><td>4</td><td>12 航段鸟语视角重写（故事页＋详情页）</td><td>跟着燕鸥的旅程视角重选内容：中键进详情（燕鸥线稿＋第一人称 guide＋全文阅读），BOOT 返回；每页先本页评审再进固件</td></tr>
  </table>
 </section>
</main>
<script>
const BITS="__BITS__";
const DATA=__DATA__;

// ---------- 真实海岸位图 → 离屏画布 ----------
const raw=Uint8Array.from(atob(BITS),c=>c.charCodeAt(0));
const mapCanvas=document.createElement('canvas');mapCanvas.width=480;mapCanvas.height=480;
{const c=mapCanvas.getContext('2d');const img=c.createImageData(480,480);
 for(let i=0;i<28800;i++){const byte=raw[i];for(let b=0;b<8;b++){const px=i*8+b;const on=(byte>>(7-b))&1;const o=px*4;img.data[o]=img.data[o+1]=img.data[o+2]=on?17:247;img.data[o+3]=255;}}
 c.putImageData(img,0,0);}

// ---------- 投影（与固件 BoardMap 同源线性等距：172°×172°，南北极完整） ----------
const MAP={w:480,h:480,lon0:-116,lon1:56,lat0:88,lat1:-84};
const proj=p=>[(p[0]-MAP.lon0)/(MAP.lon1-MAP.lon0)*MAP.w,(MAP.lat0-p[1])/(MAP.lat0-MAP.lat1)*MAP.h];
const INK='#111411',PAPER='#f7f8f4';

// ---------- 固件同款文字：逻辑 240×400、baseline 语义、×2 到画布；CJK 16 / ASCII 8 逻辑px；ls=字距 ----------
const cw=ch=>{const cp=ch.codePointAt(0);return ((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF)||cp>255)?16:8;};
function fwPrint(ctx,str,lx,lyBase,ls=0){
 ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.font='32px sans-serif';
 let x=lx*2;
 for(const ch of str){ctx.fillText(ch,x,lyBase*2);x+=cw(ch)*2+ls*2;}
 return x/2;}
function fwWidth(str,ls=0){let w=0;for(const ch of str)w+=cw(ch);return w+ls*str.length;}
function fwWidthS(ctx,str){ctx.font='24px sans-serif';let w=0;for(const ch of str)w+=ctx.measureText(ch).width;return w/2;}
function fwWrap(ctx,str,y0,end,ls=0){
 let x=14,y=y0;
 for(const ch of str){
  if(ch==='\\n'){x=14;y+=22;continue;}
  const w=cw(ch);
  if(x+w+ls>226){x=14;y+=22;}
  if(y>end)break;
  fwPrint(ctx,ch,x,y);x+=w+ls;}
 return y;}
// 小字号（12 逻辑px，相对大标题更小）：飞行信息区专用，按语义分行，杜绝"环境·北大西洋·开航程88%"重叠
const cwS=ch=>{const cp=ch.codePointAt(0);return ((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF)||cp>255)?12:6;};
function fwPrintS(ctx,str,lx,lyBase){
 ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.font='24px sans-serif';
 let x=lx*2;
 for(const ch of str){ctx.fillText(ch,x,lyBase*2);x+=ctx.measureText(ch).width;}
 return x/2;}
function fwWrapS(ctx,str,y0,end){
 let x=14,y=y0;
 for(const ch of str){
  if(ch==='\\n'){x=14;y+=16;continue;}
  const w=ctx.measureText(ch).width/2;
  if(x+w>226){x=14;y+=16;}
  if(y>end)break;
  fwPrintS(ctx,ch,x,y);x+=w;}
 return y;}
// blitGlyph 复刻：24×24 字形格放大 s 倍，字符基线在格内 (4,19)
function blitGlyph(ctx,ch,x,y,s){
 ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.font=(32*s)+'px sans-serif';
 ctx.fillText(ch,x*2+8*s,(y+19*s)*2);}

// ---------- drawSky 逐笔复刻（逻辑坐标：太阳/远景鸟/波浪/双线大鸟＋叉尾） ----------
function drawSky(ctx){
 ctx.strokeStyle=INK;ctx.fillStyle=INK;ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(384,88,30,0,7);ctx.stroke(); // 太阳 (192,44,15)
 ctx.beginPath();ctx.moveTo(92,108);ctx.lineTo(112,96);ctx.lineTo(132,108);ctx.stroke();
 ctx.beginPath();ctx.moveTo(152,80);ctx.lineTo(172,68);ctx.lineTo(192,80);ctx.stroke();
 for(let y=146;y<=166;y+=10)for(let x=(Math.floor(y/10)%2)?28:18;x<224;x+=20){ctx.beginPath();ctx.moveTo(x*2,y*2);ctx.lineTo((x+10)*2,y*2);ctx.stroke();}
 for(let o=0;o<2;o++){
  ctx.beginPath();ctx.moveTo(36,(76+o)*2);ctx.lineTo(168,(46+o)*2);ctx.lineTo(240,(98+o)*2);ctx.lineTo(312,(46+o)*2);ctx.lineTo(444,(76+o)*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(240,(98+o)*2);ctx.lineTo(210,(118+o)*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(240,(98+o)*2);ctx.lineTo(270,(118+o)*2);ctx.stroke();}
 ctx.beginPath();ctx.arc(240,196,8,0,7);ctx.fill();}
function drawInv(ctx,title,body,footer){
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,480,800);
 drawSky(ctx);
 blitGlyph(ctx,'今',24,178,2);blitGlyph(ctx,'日',72,178,2);blitGlyph(ctx,'观',120,178,2);blitGlyph(ctx,'鸟',168,178,2);
 ctx.fillStyle=INK;ctx.fillRect(28,472,424,2);
 fwWrap(ctx,title,254,276,2);
 fwWrap(ctx,body,280,368,2);
 ctx.fillRect(28,744,424,2);
 fwPrint(ctx,footer,14,392);
 fwPrintS(ctx,'v11',226-fwWidthS(ctx,'v11'),392);} // 镜像固件版本标注（footer 右下角小字）
{const c=document.getElementById('invNow').getContext('2d');
 drawInv(c,'怎样抓到一条鱼','大蓝鹭一口能吞下多大的鱼？选一个家庭体重档位，做纸上比例想象。','中键加入｜下键字堆');}
{const c=document.getElementById('invSug').getContext('2d');
 drawInv(c,'燕鸥的2个夏天','一只燕鸥，两个夏天，70,900 公里。今天，你想从哪一页听起？','中键加入｜下键字堆');}

// ---------- 地图层（位图＋赤道虚线＋航线＋旗标） ----------
function drawMapLayer(ctx,y0,routeOn,flagsOn,sel=-1){
 ctx.drawImage(mapCanvas,0,y0);
 ctx.fillStyle=INK;ctx.strokeStyle=INK;
 const ey=y0+proj([0,0])[1];
 for(let x=0;x<480;x+=14){ctx.fillRect(x,ey,4,1.2);}
 fwPrint(ctx,'赤道 0°',4,ey/2-3);
 if(routeOn){ctx.lineWidth=2;ctx.beginPath();DATA.route.forEach((p,i)=>{const [x,y]=proj(p);i?ctx.lineTo(x,y0+y):ctx.moveTo(x,y0+y);});ctx.stroke();}
 if(flagsOn){DATA.pages.forEach((p,i)=>{const node=p.coord||DATA.route[i];if(!node)return;const [x,y]=proj(node);
  ctx.beginPath();ctx.arc(x,y0+y,4,0,7);
  if(i===sel){ctx.fill();ctx.beginPath();ctx.arc(x,y0+y,9,0,7);ctx.stroke();}
  else{ctx.fill();}});}}

// ---------- A1 邀请屏（见上方 drawInv） ----------

// ---------- B 地图总图（attempt6 版式：页眉带 canvas0..44、地图52..532 等比完整南北极、正文逻辑坐标） ----------
function HEADER(ctx){
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,480,44);
 fwPrint(ctx,'今日观鸟',6,20);
 fwPrint(ctx,'燕鸥的2个夏天',118,20);}
function boardMap(ctx,sel){ // sel=-1 封面；镜像固件 renderMap attempt8 小字号排版（baseline 语义与 u8g2 setCursor 一致）
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,480,800);
 HEADER(ctx);
 const mapTop=60; // v12 与固件 renderMap 同源：地图整体下移（用户批注：上方稍微拥挤）
 drawMapLayer(ctx,mapTop,true,true,sel);
 // 地图底只垫白，不画全宽线（此前与南极海岸叠成"黑实粗线"）
 ctx.fillStyle=PAPER;ctx.fillRect(0,mapTop+480,480,800-(mapTop+480));
 ctx.fillStyle=INK;
 if(sel<0){
  fwPrint(ctx,'燕鸥的2个夏天 · 封面',14,294);
  fwWrapS(ctx,'一只燕鸥，两个夏天，70,900 公里。',318,352);
  ctx.fillRect(28,748,424,2);
  fwPrintS(ctx,'上键字堆 中键开始',14,394);
  return;}
 const p=DATA.pages[sel];
 fwPrintS(ctx,p.kicker.replace('·','-'),14,288);
 const cnt=(sel+1)+' / '+DATA.pages.length;
 fwPrintS(ctx,cnt,226-fwWidthS(ctx,cnt),288);
 fwWrap(ctx,p.title,304,320,2);
 fwWrapS(ctx,p.fact,326,368);
 ctx.fillRect(28,748,424,2);
 fwPrintS(ctx,'拨杆翻页 中键详情',14,394);
 fwPrintS(ctx,'v13',226-fwWidthS(ctx,'v13'),394);} // 镜像固件版本标注（故事页 footer 右下角）
// M24b 详情页（镜像固件 renderDetail）：v13 各航段主图（DATA.artScenes 按 art 取）＋鸟语 guide＋全文；BOOT 返回旅程
function drawDetail(ctx,sel){
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,480,800);
 ctx.fillStyle=INK;ctx.strokeStyle=INK;ctx.lineWidth=2;
 ctx.strokeRect(4,4,472,792);
 fwPrintS(ctx,'今日观鸟 · 详情',14,20);
 const p=DATA.pages[sel];
 const sc=(DATA.artScenes||[]).find(s=>s.art===p.art);
 if(sc){ // v13：航段主图 480×320（与固件 DetailArt.h 同源 SVG 栅格）
  const img=new Image();
  img.onload=()=>ctx.drawImage(img,0,40,480,320);
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sc.svg);
 }else{ // 旧数据无 art → 回退燕鸥线稿（与固件回退分支同款）
  ctx.fillStyle=PAPER;ctx.beginPath();ctx.arc(240,248,116,0,7);ctx.fill();
  ctx.fillStyle=INK;ctx.lineWidth=3;
  const T=[[240-34*3,248-10*3],[240-12*3,248-20*3],[240,248-8*3],[240+12*3,248-20*3],[240+34*3,248-10*3],[240-5*3,248+4*3],[240+5*3,248+4*3]];
  ctx.beginPath();ctx.moveTo(...T[0]);ctx.lineTo(...T[1]);ctx.lineTo(...T[2]);ctx.lineTo(...T[3]);ctx.lineTo(...T[4]);ctx.moveTo(...T[2]);ctx.lineTo(...T[5]);ctx.moveTo(...T[2]);ctx.lineTo(...T[6]);ctx.stroke();
  ctx.lineWidth=2;}
 ctx.fillStyle=INK;
 fwPrintS(ctx,p.kicker.replace('·','-'),14,222);
 const cnt=(sel+1)+' / '+DATA.pages.length;
 fwPrintS(ctx,cnt,226-fwWidthS(ctx,cnt),222);
 fwWrap(ctx,p.title,240,262,2);
 fwWrapS(ctx,p.guide,276,304);
 fwWrapS(ctx,p.fact,312,358);
 ctx.fillRect(28,748,424,2);
 fwPrintS(ctx,'BOOT 返回旅程',14,394);}
boardMap(document.getElementById('mapCover').getContext('2d'),-1);
let storySel=0;
function renderStory(){
 boardMap(document.getElementById('mapStory').getContext('2d'),storySel);
 drawDetail(document.getElementById('mapDetail').getContext('2d'),storySel);}
renderStory();

// ---------- C 感应飞行原型 ----------
const F={tilt:10,spin:0,prog:8};
const fctx=document.getElementById('flight').getContext('2d');
function posAt(t){ // t 0..100 → 沿 route 折线
 const R=DATA.route;let segs=0;for(let i=1;i<R.length;i++)segs+=dist(R[i-1],R[i]);
 let target=segs*t/100;
 for(let i=1;i<R.length;i++){const d=dist(R[i-1],R[i]);if(target<=d){const k=target/d;return[lerp(R[i-1][0],R[i][0],k),lerp(R[i-1][1],R[i][1],k),heading(R[i-1],R[i])];}target-=d;}
 const [x,y]=R[R.length-1];return[x,y,heading(R[R.length-2],R[R.length-1])];}
function dist(a,b){const [x1,y1]=proj(a),[x2,y2]=proj(b);return Math.hypot(x2-x1,y2-y1);}
function lerp(a,b,k){return a+(b-a)*k;}
function heading(a,b){const [x1,y1]=proj(a),[x2,y2]=proj(b);return Math.atan2(y2-y1,x2-x1);}
function envAt(lat,lon){
 if(lat>55)return'北方苔原海岸';
 if(lat<-55)return'南极海域';
 if(Math.abs(lat)<23.5)return(lon>-45&&lon<15)?'热带海岛':'热带海洋';
 if(lat<0)return'南大西洋 · 开阔海洋';
 return lat>25?'北大西洋 · 开阔海洋':'欧洲海岸 · 比斯开湾';}
// ---------- 燕鸥轮廓剪影（IP 轮廓系列 tern-flight 原样移植：src/visual/silhouettes.jsx） ----------
const TERN=new Path2D('M115 82C88 66 55 39 14 21C46 24 87 35 121 60C144 33 176 15 214 10C184 32 161 56 141 83L207 118L145 100L169 143L127 104C119 99 107 100 98 96L76 98L91 88C99 82 107 83 115 82Z');
function drawTern(ctx,x,y,s,rot){ // 240×160 剪影格，中心(120,80)
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(s,s);ctx.translate(-120,-80);
 ctx.fillStyle=INK;ctx.fill(TERN);ctx.restore();}
function miniBird(ctx,x,y,ang,s){ // 地图队形：小燕鸥轮廓（双翼一笔），替代几何圆点
 ctx.save();ctx.translate(x,y);ctx.rotate(ang);
 ctx.strokeStyle=INK;ctx.lineWidth=2*s;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-6*s,3*s);ctx.quadraticCurveTo(-2*s,-3*s,0,0);ctx.quadraticCurveTo(2*s,-3*s,6*s,3*s);ctx.stroke();
 ctx.restore();}
function formation(ctx,x,y,ang,mode){ // mode: high/low/dive
 const spread=mode==='high'?1:mode==='low'?1.7:0.45;
 const offs=mode==='low'
  ?[[0,0],[18,14],[-14,12],[34,26],[-30,24],[20,38],[-40,36],[46,52],[-24,50]]
  :[[0,0],[16,12],[-16,12],[32,24],[-32,24],[48,36],[-48,36],[64,48],[-64,48]];
 for(const [dx,dy] of offs){
  const rx=dx*Math.cos(ang)-dy*Math.sin(ang),ry=dx*Math.sin(ang)+dy*Math.cos(ang);
  miniBird(ctx,x+rx*spread,y+ry*spread,ang,mode==='dive'?0.8:1);}}
// ---------- 独立飞鸟屏（仰拍/俯拍）：燕鸥轮廓剪影场景，不用地图位图 ----------
function drawUpView(ctx,vy0,vh,prog){ // 板子举过头顶抬头看：燕鸥从头顶掠过
 ctx.fillStyle=PAPER;ctx.fillRect(0,vy0,480,vh);
 ctx.strokeStyle=INK;ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(400,vy0+86,32,0,7);ctx.stroke(); // 太阳
 const drift=(prog-50)*1.2; // 航程让鸟群缓缓横移
 drawTern(ctx,240+drift,vy0+240,1.65,-0.12); // 大燕鸥压顶（翼展≈400px）
 drawTern(ctx,110+drift,vy0+96,0.5,0.35);
 drawTern(ctx,392+drift,vy0+400,0.42,-0.5);
 ctx.lineWidth=2; // 底缘海浪，示意身在海上
 for(let x=(vy0+vh-24)%28;x<480;x+=28){ctx.beginPath();ctx.moveTo(x,vy0+vh-14);ctx.lineTo(x+12,vy0+vh-14);ctx.stroke();}}
function drawDownView(ctx,vy0,vh,prog){ // 快速翻到胸前低头看：海面＋燕鸥影子
 ctx.fillStyle=PAPER;ctx.fillRect(0,vy0,480,vh);
 ctx.strokeStyle=INK;ctx.lineWidth=2;
 for(let y=vy0+30;y<vy0+vh-10;y+=44){ // 大浪纹（俯视海面）
  const off=((y-vy0)/44)%2?22:0;
  for(let x=off+(prog%2)*6;x<480;x+=46){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+18,y);ctx.stroke();}}
 const bx=240+(prog-50)*1.4,by=vy0+150;
 ctx.beginPath();ctx.ellipse(bx+26,by+210,86,26,0,0,7);ctx.stroke(); // 水面影子（描边不填充）
 drawTern(ctx,bx,by,0.95,Math.PI*2-0.18); // 燕鸥剪影（俯视收翼预备）
 ctx.lineWidth=2; // 一条小鱼，影子正追它
 ctx.beginPath();ctx.moveTo(bx+120,by+250);ctx.quadraticCurveTo(bx+140,by+238,bx+158,by+250);ctx.quadraticCurveTo(bx+140,by+262,bx+120,by+250);ctx.moveTo(bx+158,by+250);ctx.lineTo(bx+170,by+244);ctx.lineTo(bx+170,by+256);ctx.closePath();ctx.stroke();}
function drawFlight(){
 const [lon,lat]=posAt(F.prog);const ang=posAt(F.prog)[2];
 // 四档阈值与固件 flightTier 同源（v12 Tilt.h 观看者视角：f>0.85 近水平（spin>60 掠海/静止俯拍）/
 // >0.3 仰拍 / >-0.7 俯瞰·故事页 / 其余俯拍档；滑杆 tilt=-50·f，spin 为陀螺低通 °/s 模拟）
 const f=-F.tilt/50;
 const mode=f>0.85?(F.spin>60?'low':'dive'):f>0.3?'up':f>-0.7?'high':'dive';
 const zoom=mode==='high'?1:mode==='low'?2.4:3.6;
 const label=mode==='up'?'仰拍飞鸟':mode==='high'?'高空俯瞰':mode==='low'?'低空掠海':'俯拍海面';
 fctx.fillStyle=PAPER;fctx.fillRect(0,0,480,800);
 fctx.fillStyle=PAPER;fctx.fillRect(0,0,480,44);
 fwPrint(fctx,'今日观鸟 · 飞行',6,20);
 fwPrint(fctx,label,226-fwWidth(label),20);
 const vy0=52,vh=480;
 fctx.save();fctx.beginPath();fctx.rect(0,vy0,480,vh);fctx.clip();
 if(mode==='up'){ // 举过头顶：独立飞鸟屏（燕鸥剪影，无地图）
  drawUpView(fctx,vy0,vh,F.prog);
 }else if(mode==='dive'){ // 翻到胸前：独立俯拍屏（海面＋影子＋小鱼）
  drawDownView(fctx,vy0,vh,F.prog);
 }else if(mode==='high'){ // 平握：整图居中（地图带 52..532 恰好放下 480 高位图）
  fctx.setTransform(1,0,0,1,0,0);
  drawMapLayer(fctx,vy0,true,true);
  const [px,py]=proj([lon,lat]);formation(fctx,px,py+vy0,ang,mode);
 }else{
  const [cx,cy]=proj([lon,lat]);
  fctx.translate(240,vy0+vh/2);fctx.scale(zoom,zoom);fctx.translate(-cx,-cy);
  fctx.drawImage(mapCanvas,0,0);
  fctx.lineWidth=1.6/zoom;
  fctx.strokeStyle=INK;fctx.beginPath();DATA.route.forEach((p,i)=>{const [x,y]=proj(p);i?fctx.lineTo(x,y):fctx.moveTo(x,y);});fctx.stroke();
  formation(fctx,cx,cy,ang,mode);}
 fctx.restore();
 fctx.fillStyle=PAPER;fctx.fillRect(0,vy0+vh,480,800-(vy0+vh)); // 地图带下垫白，文字绝不压图
 // 信息区：小字号、按语义分行——环境 288、航程 304、正文 320..344、问句 356（v12 行距 16 与固件同源）
 fwPrintS(fctx,'环境 · '+envAt(lat,lon).replace(/ · /g,'·'),14,288);
 fwPrintS(fctx,'航程 '+Math.round(F.prog)+'%',14,304);
 const copy=mode==='up'?'从头顶看：双翼比身子长，尾像剪刀。'
  :mode==='high'?'高空看得见整条路。燕鸥少扇翅，靠风滑翔。'
  :mode==='low'?'低空贴近海面，队形散开找鱼群。'
  :'向下看：收翼像一支箭，影子贴着浪走。';
 fwWrapS(fctx,copy,320,344);
 fwPrintS(fctx,mode==='up'?'问：它扇一下翅，能滑多久？':mode==='dive'?'问：影子追得上鱼吗？':'保持姿态 1–2 秒换一屏',14,356);
 fctx.fillStyle=INK;fctx.fillRect(28,748,424,2);
 fwPrint(fctx,'拨杆切航段 平握回故事页',14,396);}
// ↑↓ 恒定切换 12 个航程点位（故事页与飞行页一致，功能不错乱）；←→ 微调航程
function waypointProg(i){ // 航程点位 i 在路线上的进度 t(0..100)
 const p=DATA.pages[i];const node=p.coord||DATA.route[Math.min(i,DATA.route.length-1)];if(!node)return F.prog;
 const R=DATA.route;let total=0;const acc=[0];
 for(let k=1;k<R.length;k++){total+=dist(R[k-1],R[k]);acc.push(total);}
 let best=0,bd=1e18;
 for(let k=0;k<R.length;k++){const d=dist(node,R[k]);if(d<bd){bd=d;best=k;}}
 return total?acc[best]/total*100:0;}
function gotoWaypoint(i){
 storySel=Math.max(0,Math.min(DATA.pages.length-1,i));
 F.prog=waypointProg(storySel);
 renderStory();syncFlight();}
function bindFlight(){
 document.getElementById('tilt').oninput=e=>{F.tilt=+e.target.value;drawFlight();};
 document.getElementById('spin').oninput=e=>{F.spin=+e.target.value;drawFlight();};
 document.getElementById('prog').oninput=e=>{F.prog=+e.target.value;drawFlight();};}
window.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT')return;
 if(e.key==='ArrowUp'){gotoWaypoint(storySel-1);e.preventDefault();}
 else if(e.key==='ArrowDown'){gotoWaypoint(storySel+1);e.preventDefault();}
 else if(e.key==='ArrowLeft'){F.prog=Math.max(0,F.prog-4);syncFlight();}
 else if(e.key==='ArrowRight'){F.prog=Math.min(100,F.prog+4);syncFlight();}});
function syncFlight(){document.getElementById('tilt').value=F.tilt;document.getElementById('spin').value=F.spin;document.getElementById('prog').value=F.prog;drawFlight();}
bindFlight();drawFlight();
document.title='board-preview-ready';
</script>
</body>
</html>`;

writeFileSync(new URL('../public/board-preview.html',import.meta.url),
 html.replace('__BITS__',BITS).replace('__DATA__',JSON.stringify(DATA)));
console.log('written public/board-preview.html bytes='+BITS.length+'b bitmap, '+DATA.pages.length+' story pages');
