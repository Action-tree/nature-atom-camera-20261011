#include "Board.h"
#include <Adafruit_GFX.h>
#include <U8g2_for_Adafruit_GFX.h>
#include <Preferences.h>
#include "EPD_3in97.h"
#include "BoardMap.h"
#include "DetailArt.h"
#include "WindArt.h" // v15 摇一摇出图：8 幅今日风卡 1-bit 图（首次 include，随 v15 编译进 rodata）
struct Frame {char title[240],body[1600],footer[240];uint8_t kind;uint16_t index;uint8_t part;};
static QueueHandle_t frames;
static Frame lastFrame;static bool haveLast=false;
extern bool natureDisplayFault;
extern JsonDocument taskDoc;
extern Preferences prefs;
extern SemaphoreHandle_t stateLock;
class Paper:public Adafruit_GFX {
public:GFXcanvas1 canvas{480,800};Paper():Adafruit_GFX(240,400){}
 void drawPixel(int16_t x,int16_t y,uint16_t c) override {canvas.fillRect(x*2,y*2,2,2,c);}
};
static UBYTE panelBuf[100*480];
static Paper* gPaper=nullptr;
static const uint8_t* paperCanvasBuffer(){return gPaper->canvas.getBuffer();}
// Portrait logical 480x800 -> physical panel 800x480; rot flips which edge becomes the top.
static void transpose(bool flip){
 memset(panelBuf,0,sizeof(panelBuf));const uint8_t* src=paperCanvasBuffer();
 for(int y=0;y<800;y++)for(int x=0;x<480;x++){
  if(!(src[y*60+(x>>3)]&(0x80>>(x&7))))continue;
  int px=flip?799-y:y,py=flip?x:479-x;
  panelBuf[py*100+(px>>3)]|=0x80>>(px&7);
 }
}
static void proj(float lon,float lat,int&x,int&y){x=(int)((lon-BOARD_MAP_LON0)*BOARD_MAP_W/(float)(BOARD_MAP_LON1-BOARD_MAP_LON0));y=(int)((BOARD_MAP_LAT0-lat)*BOARD_MAP_H/(float)(BOARD_MAP_LAT0-BOARD_MAP_LAT1));}
static void cueIcon(Paper& p,const String& label,int x,int y){
 if(label.indexOf("声音")>=0){p.fillCircle(x-22,y,3,0);for(int r:{12,23,34})p.drawCircle(x-22,y,r,0);p.fillRect(x-59,y-36,36,73,1);}
 else if(label.indexOf("飞行")>=0||label.indexOf("落脚")>=0){
  p.drawLine(x-34,y-10,x-12,y-20,0);p.drawLine(x-12,y-20,x,y-8,0);p.drawLine(x,y-8,x+12,y-20,0);p.drawLine(x+12,y-20,x+34,y-10,0);
  p.drawLine(x,y-8,x-5,y+4,0);p.drawLine(x,y-8,x+5,y+4,0);
  if(label.indexOf("落脚")>=0){p.drawLine(x-36,y+24,x+36,y+24,0);p.drawLine(x,y+4,x,y+23,0);}
 }else if(label.indexOf("取食")>=0){p.drawCircle(x,y-10,15,0);p.fillCircle(x+6,y-13,2,0);p.drawTriangle(x+14,y-5,x+28,y+3,x+11,y+3,0);p.drawLine(x-25,y+31,x+34,y+31,0);p.fillCircle(x+26,y+24,3,0);p.fillCircle(x+13,y+26,2,0);}
 else if(label.indexOf("暂没")>=0){p.drawLine(x-25,y+26,x+23,y-25,0);p.drawLine(x-25,y+26,x-23,y-8,0);p.drawLine(x-23,y-8,x+23,y-25,0);p.drawLine(x+23,y-25,x+27,y+12,0);p.drawLine(x+27,y+12,x-25,y+26,0);}
 else{p.drawLine(x-32,y-15,x+25,y-15,0);p.fillTriangle(x+32,y-15,x+20,y-23,x+20,y-7,0);p.drawLine(x+32,y+18,x-25,y+18,0);p.fillTriangle(x-32,y+18,x-20,y+10,x-20,y+26,0);}
}
// 今日观鸟开屏（kind7 Invitation）：整版天空场景——远景太阳与小鸟、海面波浪、前景展翅大鸟。
static void blitGlyph(Paper& paper,const char* ch,int x,int y,int s);
static void drawTernLine(Paper& p,int x,int y,int s); // canvas 坐标（480x800 空间），定义在下方；状态卡图标复用（v10）
static void drawSky(Paper& p){
 p.drawCircle(192,44,15,0);
 p.drawLine(46,54,56,48,0);p.drawLine(56,48,66,54,0);
 p.drawLine(76,40,86,34,0);p.drawLine(86,34,96,40,0);
 for(int y=146;y<=166;y+=10)for(int x=(y/10%2)?28:18;x<224;x+=20)p.drawLine(x,y,x+10,y,0);
 for(int o=0;o<2;o++){
  p.drawLine(18,76+o,84,46+o,0);p.drawLine(84,46+o,120,98+o,0);p.drawLine(120,98+o,156,46+o,0);p.drawLine(156,46+o,222,76+o,0);
  p.drawLine(120,98+o,105,118+o,0);p.drawLine(120,98+o,135,118+o,0);
 }
 p.fillCircle(120,98,4,0);
}
static void renderText(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,const Frame& f){
 paper.drawRoundRect(2,2,236,396,8,0);
 auto wrap=[&](const char* text,int y,int end,int ls=0){int x=14;const char* p=text;while(*p&&y<=end){int n=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(n))break;char ch[5]={};for(int i=0;i<n&&p[i];i++)ch[i]=p[i];int w=font.getUTF8Width(ch);if(n==3){unsigned cp=((unsigned)(p[0]&0x0F)<<12)|((p[1]&0x3F)<<6)|(p[2]&0x3F);if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))w=16;}if(*p=='\n'||x+w+ls>226){x=14;y+=22;if(*p=='\n'){p++;continue;}}if(y>end)break;font.setCursor(x,y);font.print(ch);x+=w+ls;p+=n;}return *p!=0;};
 bool invite=f.kind==7&&f.index==1;
 if(invite){
  drawSky(paper);
  blitGlyph(paper,"今",24,178,2);blitGlyph(paper,"日",72,178,2);blitGlyph(paper,"观",120,178,2);blitGlyph(paper,"鸟",168,178,2);
  paper.drawFastHLine(14,236,212,0);
  wrap(f.title,254,276,2);wrap(f.body,280,368,2);
  paper.drawFastHLine(14,372,212,0);wrap(f.footer,392,392);
  // v9 版本标注：footer 右下角小字（与 docs/firmware-versions.md 登记表对应）
  font.setFont(u8g2_font_wqy12_t_gb2312);{String vw=FW_VERSION;font.setCursor(226-font.getUTF8Width(vw.c_str()),392);font.print(vw);}
  font.setFont(u8g2_font_wqy16_t_gb2312);return;
 }
 // v10 状态卡（kind=10）：简易燕鸥线稿图标＋标题＋分隔线＋供电/日期/版本/网络行；一屏一事、文字不压图
 if(f.kind==10){
  drawTernLine(paper,120,76,2);
  font.setFont(u8g2_font_wqy16_t_gb2312);
  {String t=f.title;int tw=font.getUTF8Width(t.c_str());font.setCursor(120-tw/2,150);font.print(t);}
  paper.drawFastHLine(14,164,212,0);
  font.setFont(u8g2_font_wqy12_t_gb2312);
  wrap(f.body,188,352,2); // v11：字距 ls=2（用户反馈状态卡字母间距太紧）
  paper.drawFastHLine(14,372,212,0);wrap(f.footer,392,392);
  font.setFont(u8g2_font_wqy16_t_gb2312);return;
 }
 paper.drawFastHLine(14,34,212,0);
 wrap(f.title,58,92,2);bool clipped=wrap(f.body,112,368,2);if(String(f.title)=="这次留下哪一种线索？")cueIcon(paper,String(f.body),120,250);paper.drawFastHLine(14,372,212,0);wrap(clipped?"内容较长，请在手机看全文":f.footer,392,392);
}
// M17：地图＝故事书。index 0＝封面（sel=-1），1..12＝12 页顺序叙事。
// v13（用户批注 2026-11-21）：fact 整条一屏（≤52 字预算），去 24 字翻段——拨杆＝切旗标，中键进详情。
static void renderMap(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int idx,JsonDocument& doc){
 JsonArray flags=doc["flags"].as<JsonArray>();int n=flags.size();if(!n)return;int sel=idx-1;if(sel>=n)sel=n-1;
 // 画布坐标统一：页眉带 0..44、地图 60..540（172°×172° 等比，南北极完整）、正文区 544..800。
 // v12（用户批注 2026-11-21）：地图整体下移 8 画布px，页眉与地图之间留出呼吸；地图底边只垫白、
 // 不画全宽分割线；正文首行基线 288（字形顶距地图底边 6 画布px）；赤道虚线 4画px画/10画px隔。
 const int mapTop=60;
 paper.canvas.fillRect(0,0,480,mapTop-8,1);
 font.setCursor(6,20);font.print("今日观鸟");
 font.setCursor(118,20);font.print("燕鸥的2个夏天");
 paper.canvas.drawBitmap(0,mapTop,BOARD_COAST_BITS,BOARD_MAP_W,BOARD_MAP_H,0);
 int ex,ey;proj(0,0,ex,ey);ey+=mapTop;for(int x=0;x<BOARD_MAP_W;x+=14)paper.canvas.drawFastHLine(x,ey,4,0);
 font.setCursor(4,ey/2-3);font.print("赤道 0°");
 JsonArray route=doc["route"].as<JsonArray>();int px=0,py=0;bool first=true;
 for(JsonVariant v:route){int x,y;proj(v[0].as<float>(),v[1].as<float>(),x,y);y+=mapTop;if(!first)paper.canvas.drawLine(px,py,x,y,0);px=x;py=y;first=false;}
 int i=0;for(JsonObject fl:flags){int x,y;proj(fl["coord"][0].as<float>(),fl["coord"][1].as<float>(),x,y);y+=mapTop;
  if(fl["offRoute"]|false)paper.canvas.drawRect(x-9,y-9,18,18,0);
  if(i==sel){paper.canvas.fillCircle(x,y,5,0);paper.canvas.drawCircle(x,y,9,0);}
  else if(fl["opened"]|false)paper.canvas.fillCircle(x,y,4,0);
  else paper.canvas.drawCircle(x,y,4,0);i++;}
 paper.canvas.fillRect(0,mapTop+BOARD_MAP_H,480,800-(mapTop+BOARD_MAP_H),1);
 auto wrap=[&](const char* text,int y,int end,int ls=0){int x=14;const char* p=text;while(*p&&y<=end){int nn=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(nn))break;char ch[5]={};for(int j=0;j<nn&&p[j];j++)ch[j]=p[j];int w=font.getUTF8Width(ch);if(nn==3){unsigned cp=((unsigned)(p[0]&0x0F)<<12)|((p[1]&0x3F)<<6)|(p[2]&0x3F);if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))w=16;}if(*p=='\n'||x+w+ls>226){x=14;y+=22;if(*p=='\n'){p++;continue;}}if(y>end)break;font.setCursor(x,y);font.print(ch);x+=w+ls;p+=nn;}return *p!=0;};
 if(sel<0){font.setFont(u8g2_font_wqy16_t_gb2312);font.setCursor(14,294);font.print("燕鸥的2个夏天 · 封面");
  font.setFont(u8g2_font_wqy12_t_gb2312);
  wrap("一只燕鸥，两个夏天，70,900 公里。",318,352);
  paper.drawFastHLine(14,374,212,0);wrap("上键字堆 中键开始",394,394);font.setFont(u8g2_font_wqy16_t_gb2312);return;}
 // v13 故事页排版：kicker/计数/标题/fact 全区 wqy12 统一字号、行距统一 16；fact 整条一屏（288 kicker / 304 标题 / 326.. fact）。
 auto wrapS=[&](const char* text,int y0,int end){int x=14;const char* p=text;while(*p&&y0<=end){int nn=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(nn))break;char ch[5]={};for(int j=0;j<nn&&p[j];j++)ch[j]=p[j];int w=font.getUTF8Width(ch);if(nn==3){unsigned cp=((unsigned)(p[0]&0x0F)<<12)|((p[1]&0x3F)<<6)|(p[2]&0x3F);if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))w=16;}if(*p=='\n'||x+w>226){x=14;y0+=16;if(*p=='\n'){p++;continue;}}if(y0>end)break;font.setCursor(x,y0);font.print(ch);x+=w;p+=nn;}return *p!=0;};
 JsonObject fl=flags[sel];
 font.setFont(u8g2_font_wqy12_t_gb2312);
 {String k=fl["kicker"].as<String>();k.replace("·","-");font.setCursor(14,288);font.print(k);}
 String cnt=String(sel+1)+" / "+String(n);font.setCursor(226-font.getUTF8Width(cnt.c_str()),288);font.print(cnt);
 wrap(fl["title"].as<String>().c_str(),304,320);
 wrapS(fl["fact"].as<String>().c_str(),326,368);
 paper.drawFastHLine(14,374,212,0);
 wrapS("拨杆翻页 中键详情",394,394);
 {String vw=FW_VERSION;font.setCursor(226-font.getUTF8Width(vw.c_str()),394);font.print(vw);} // v13 版本标注（故事页 footer 右下角）
 font.setFont(u8g2_font_wqy16_t_gb2312);
}
// M24b 详情页（用户批注 2026-11-21）：故事页中键＝进入当前航段详情——
// v13：12 航段主图各自成图（DetailArt.h 位图，与网站 NodeArt 同源 SVG→1-bit）；旧包无 art 字段回退燕鸥线稿。
// 鸟语 guide（燕鸥第一人称）＋全文阅读；BOOT 返回上一级。
static void drawTernLine(Paper& p,int x,int y,int s); // canvas 坐标（480x800 空间），定义在下方
static const char* const ART_IDS[]={"two-summers","wing-tail","plumage-cap","flock-vs-v","stopover-clock","plunge-dive","cape-verde-split","upwelling","sargasso-mat","ascension-turtle","krill-web","s-route"}; // 顺序＝ARCTIC_TERN coord 节点 art 顺序
static void renderDetail(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int sel,JsonDocument& doc){
 JsonArray flags=doc["flags"].as<JsonArray>();int n=flags.size();if(!n)return;if(sel<0||sel>=n)sel=0;
 paper.drawRoundRect(2,2,236,396,8,0);
 font.setFont(u8g2_font_wqy12_t_gb2312);
 font.setCursor(14,20);font.print("今日观鸟 · 详情");
 JsonObject fl=flags[sel];
 const char* art=fl["art"]|"";int ai=-1;for(int a=0;a<DETAIL_ART_COUNT;a++)if(ART_IDS[a]==art){ai=a;break;}
 if(ai>=0)paper.canvas.drawBitmap(0,40,DETAIL_ARTS[ai],DETAIL_ART_W,DETAIL_ART_H,0);
 else{paper.fillCircle(120,124,58,1);drawTernLine(paper,240,248,3);}
 auto wrap16=[&](const char* text,int y,int end,int ls=0){int x=14;const char* p=text;while(*p&&y<=end){int nn=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(nn))break;char ch[5]={};for(int j=0;j<nn&&p[j];j++)ch[j]=p[j];int w=font.getUTF8Width(ch);if(*p=='\n'||x+w+ls>226){x=14;y+=22;if(*p=='\n'){p++;continue;}}if(y>end)break;font.setCursor(x,y);font.print(ch);x+=w+ls;p+=nn;}return *p!=0;};
 auto wrapS=[&](const char* text,int y0,int end){int x=14;const char* p=text;while(*p&&y0<=end){int nn=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(nn))break;char ch[5]={};for(int j=0;j<nn&&p[j];j++)ch[j]=p[j];int w=font.getUTF8Width(ch);if(*p=='\n'||x+w>226){x=14;y0+=14;if(*p=='\n'){p++;continue;}}if(y0>end)break;font.setCursor(x,y0);font.print(ch);x+=w;p+=nn;}return *p!=0;};
 {String k=fl["kicker"].as<String>();k.replace("·","-");font.setCursor(14,222);font.print(k);}
 String cnt=String(sel+1)+" / "+String(n);font.setCursor(226-font.getUTF8Width(cnt.c_str()),222);font.print(cnt);
 font.setFont(u8g2_font_wqy16_t_gb2312);
 wrap16(fl["title"].as<String>().c_str(),240,262,2);
 font.setFont(u8g2_font_wqy12_t_gb2312);
 wrapS(fl["guide"].as<String>().c_str(),276,304);
 wrapS(fl["fact"].as<String>().c_str(),312,358);
 paper.drawFastHLine(14,374,212,0);
 wrapS("BOOT 返回旅程",394,394);
 font.setFont(u8g2_font_wqy16_t_gb2312);
}
// v15 摇一摇出图：整幅今日风卡 1-bit 图＋卡名与一句引导（480×800 画布，图 480×320 居中偏上 y60..380）。
// 注意：font 绑定 Paper（逻辑 240×400，drawPixel 2×放大到画布），故 setCursor 用逻辑坐标——
// 计划稿 setCursor(20,432/462) 是画布坐标，此处换算为逻辑 (20,216/231)，落笔在画布 y=432/462。
static void renderWindToday(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int idx){
 if(idx<0||idx>=WIND_ART_COUNT)idx=0;
 paper.canvas.drawBitmap(0,60,WIND_ARTS[idx],WIND_ART_W,WIND_ART_H,0);
 font.setFont(u8g2_font_wqy16_t_gb2312);
 static const char* const names[]={"顺风","顶风","海风","信风","西风","上升风","风停了","风的形状"}; // 顺序＝WIND_CARDS/char.js 同序
 font.setCursor(20,216);font.print(names[idx]);
 font.setCursor(20,231);font.print("摇一摇，换成今天的风");
}
// ---------- M24 感应飞行（六轴俯仰分档换屏；上下拨杆不受影响，恒定只切航段） ----------
// v12 姿态定版（用户批注 2026-11-21）：手持仰着看＝仰拍(tier0)、平放桌面静止＝俯拍(tier3)、
// 近水平＋平飞/转圈＝掠海(tier2)、竖直平握＝故事页(tier1)。场景区画布 52..532；信息区
// wqy12 小字号、统一行距 16（288 环境 / 304 航段 / 320 正文 / 352 问句）——
// 修复用户指出的字号不一、行距不均与"环境·北大西洋"重叠歧义。
static const char* const TIER_LABELS[]={"仰拍飞鸟","高空俯瞰","低空掠海","俯拍海面"};
static String flightEnv(float lat,float lon){
 if(lat>55)return"北方苔原海岸";if(lat<-55)return"南极海域";
 if(fabsf(lat)<23.5f)return(lon>-45&&lon<15)?String("热带海岛"):String("热带海洋");
 if(lat<0)return"南大西洋·开阔海洋";return lat>25?"北大西洋·开阔海洋":"欧洲海岸·比斯开湾";}
// 线稿燕鸥（双翼一笔＋叉尾），与开屏 drawSky 大鸟同形；e-ink 上不用填充剪影，避免大面积黑块残影
static void drawTernLine(Paper& p,int x,int y,int s){
 p.canvas.drawLine(x-34*s,y-10*s,x-12*s,y-20*s,0);p.canvas.drawLine(x-12*s,y-20*s,x,y-8*s,0);
 p.canvas.drawLine(x,y-8*s,x+12*s,y-20*s,0);p.canvas.drawLine(x+12*s,y-20*s,x+34*s,y-10*s,0);
 p.canvas.drawLine(x,y-8*s,x-5*s,y+4*s,0);p.canvas.drawLine(x,y-8*s,x+5*s,y+4*s,0);}
static void renderFlightSceneUp(Paper& p,int sel){ // 举过头顶抬头看：燕鸥从头顶掠过
 p.canvas.fillRect(0,52,480,480,1);
 p.canvas.drawCircle(400,138,32,0); // 太阳
 const int drift=(sel%5-2)*18; // 每个航段鸟群位置略不同
 drawTernLine(p,240+drift,292,5);
 drawTernLine(p,110+drift,148,2);
 drawTernLine(p,392+drift,452,2);
 for(int x=0;x<480;x+=28)p.canvas.drawLine(x,518,x+12,518,0);} // 底缘海浪
static void renderFlightSceneDive(Paper& p,int sel){ // 快速翻到胸前低头看：海面＋影子＋小鱼
 p.canvas.fillRect(0,52,480,480,1);
 for(int y=82;y<522;y+=44){const int off=((y-52)/44)%2?22:0;
  for(int x=off+(sel%2)*6;x<480;x+=46)p.canvas.drawLine(x,y,x+18,y,0);}
 const int bx=240+(sel%5-2)*16,by=202;
 for(int dx=-86;dx<=86;dx++){ // 水面影子（描边椭圆）
  const int dy=(int)(26*sqrtf(std::max(0.f,1.f-(dx*dx)/(86.f*86.f))));
  p.canvas.drawPixel(bx+26+dx,by+210+dy,0);p.canvas.drawPixel(bx+26+dx,by+210-dy,0);}
 drawTernLine(p,bx,by,4);
 p.canvas.drawLine(bx+120,by+250,bx+158,by+250,0); // 小鱼，影子正追它
 p.canvas.drawLine(bx+140,by+238,bx+158,by+250,0);p.canvas.drawLine(bx+140,by+262,bx+158,by+250,0);
 p.canvas.drawLine(bx+158,by+250,bx+170,by+244,0);p.canvas.drawLine(bx+158,by+250,bx+170,by+256,0);}
static void renderFlightSceneLow(Paper& p,int sel,JsonDocument& doc){ // 低空掠海：当前航段 2.4× 放大
 p.canvas.fillRect(0,52,480,480,1);
 JsonArray flags=doc["flags"].as<JsonArray>();int n=flags.size();if(sel<0||sel>=n)return;
 JsonObject fl=flags[sel];float lon=fl["coord"][0]|0.f,lat=fl["coord"][1]|0.f;
 int cx,cy;proj(lon,lat,cx,cy);cy+=52;
 const float zoom=2.4f; // 最近邻放大：航点居中，直接采样 BOARD_COAST_BITS，避免画布自读写混叠
 for(int dy=0;dy<480;dy++){const int sy=(cy-52)+(int)((dy-240)/zoom);
  if(sy<0||sy>=BOARD_MAP_H)continue;const uint8_t* sr=BOARD_COAST_BITS+(size_t)sy*(BOARD_MAP_W/8);
  for(int dx=0;dx<480;dx++){const int sx=cx+(int)((dx-240)/zoom);
   if(sx<0||sx>=BOARD_MAP_W)continue;
   if(sr[sx>>3]&(0x80>>(sx&7))){uint8_t* dr=p.canvas.getBuffer()+(size_t)(52+dy)*60;dr[dx>>3]|=0x80>>(dx&7);}}}
 int px=0,py=0;bool first=true;
 for(JsonVariant v:doc["route"].as<JsonArray>()){int x,y;proj(v[0].as<float>(),v[1].as<float>(),x,y);y+=52;
  const int dx=240+(int)((x-cx)*zoom),dy=240+(int)((y-cy)*zoom);
  if(!first)p.canvas.drawLine(px,py,dx,dy,0);px=dx;py=dy;first=false;}
 p.canvas.fillCircle(240,240,5,0);p.canvas.drawCircle(240,240,9,0);}
static void renderFlight(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int sel,uint8_t tier,JsonDocument& doc){
 if(tier==1||tier>3){renderMap(paper,font,sel+1,doc);return;}
 paper.canvas.fillRect(0,0,480,532,1);
 font.setFont(u8g2_font_wqy16_t_gb2312);
 font.setCursor(6,20);font.print("今日观鸟 · 飞行");
 font.setCursor(226-font.getUTF8Width(TIER_LABELS[tier]),20);font.print(TIER_LABELS[tier]);
 if(tier==0)renderFlightSceneUp(paper,sel);else if(tier==2)renderFlightSceneLow(paper,sel,doc);else renderFlightSceneDive(paper,sel);
 paper.canvas.fillRect(0,532,480,268,1); // 场景下垫白，文字绝不压图
 // 信息区：wqy12、统一行距 16（288 环境 / 304 航段 / 320.. 正文 / 352 问句）；全角标点按 16px 计宽防重叠
 font.setFont(u8g2_font_wqy12_t_gb2312);
 auto wrapF=[&](const char* text,int y0,int end){int x=14;const char* p=text;while(*p&&y0<=end){int nn=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(nn))break;char ch[5]={};for(int j=0;j<nn&&p[j];j++)ch[j]=p[j];int w=font.getUTF8Width(ch);if(nn==3){unsigned cp=((unsigned)(p[0]&0x0F)<<12)|((p[1]&0x3F)<<6)|(p[2]&0x3F);if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))w=16;}if(*p=='\n'||x+w>226){x=14;y0+=16;if(*p=='\n'){p++;continue;}}if(y0>end)break;font.setCursor(x,y0);font.print(ch);x+=w;p+=nn;}return *p!=0;};
 JsonArray flags=doc["flags"].as<JsonArray>();int n=flags.size();
 JsonObject fl=flags[sel<0?0:sel];float lon=fl["coord"][0]|0.f,lat=fl["coord"][1]|0.f;
 String env="环境 · "+flightEnv(lat,lon);
 font.setCursor(14,288);font.print(env);
 String seg="航段 "+String(sel+1)+" / "+String(n);
 font.setCursor(14,304);font.print(seg);
 const char* copy=tier==0?"从头顶看：双翼比身子长，尾像剪刀。":tier==2?"低空贴近海面，队形散开找鱼群。":"向下看：收翼像一支箭，影子贴着浪走。";
 wrapF(copy,320,344);
 const char* ask=tier==0?"问：它扇一下翅，能滑多久？":tier==2?"保持姿态 1–2 秒换一屏":"问：影子追得上鱼吗？";
 font.setCursor(14,356);font.print(ask);
 font.setFont(u8g2_font_wqy16_t_gb2312);
 paper.drawFastHLine(14,374,212,0);
 font.setCursor(14,396);font.print("拨杆切航段 平握回故事页");
}
// 字堆与弹出字（M15 三同款）：把 24x24 字形放大 blit，叠牌＝一摞字牌，弹出＝一个大字。
static void blitGlyph(Paper& paper,const char* ch,int x,int y,int s){
 GFXcanvas1 c(24,24);U8G2_FOR_ADAFRUIT_GFX f2;f2.begin(c);f2.setFont(u8g2_font_wqy16_t_gb2312);f2.setForegroundColor(1);f2.setBackgroundColor(0);f2.setCursor(4,19);f2.print(ch);
 const uint8_t* buf=c.getBuffer();
 for(int yy=0;yy<24;yy++)for(int xx=0;xx<24;xx++)if(buf[yy*3+(xx>>3)]&(0x80>>(xx&7)))paper.fillRect(x+xx*s,y+yy*s,s,s,0);
}
// M16：先上三字（风/火/云），上下拨动主动选字；其余待测验后再上。
// v14：字堆三表面元数据由 main 注入（CHARS 单源），删除第二份硬编码（H19 同源化）。
static char stackGlyph[3][8];static char stackPyBuf[3][16];static String stackWhBuf[3];
void setStackMeta(int i,const char* ch,const char* py,const char* wh){
 if(i<0||i>2)return;snprintf(stackGlyph[i],sizeof(stackGlyph[i]),"%s",ch);
 snprintf(stackPyBuf[i],sizeof(stackPyBuf[i]),"%s",py);stackWhBuf[i]=wh;
}
static void renderStack(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int sel){
 if(sel<0||sel>2)sel=0;
 paper.drawRoundRect(2,2,236,396,8,0);
 // 一摞三张字牌：错位叠放，选中的牌盖在最上
 static const int ox[]={-14,12,0},oy[]={8,-6,0};
 for(int pass=0;pass<2;pass++)for(int i=0;i<3;i++){if((i==sel)!=(pass==1))continue;int x=62+ox[i],y=84+oy[i];paper.fillRect(x,y,116,150,1);paper.drawRect(x,y,116,150,0);paper.drawRect(x+3,y+3,110,144,0);blitGlyph(paper,stackGlyph[i],x+34,y+51,2);}
 font.setCursor(40,282);font.print("上下拨动，选一个字");
 paper.drawFastHLine(14,372,212,0);font.setCursor(14,392);font.print("上下选字 中键进去 BOOT户外");
}
static void renderPop(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int idx){
 if(idx<0||idx>2)idx=0;
 paper.drawRoundRect(2,2,236,396,8,0);
 blitGlyph(paper,stackGlyph[idx],24,52,8); // 192px 大字
 font.setCursor(96,272);font.print(stackPyBuf[idx]);
 font.setCursor(72,302);font.print(stackWhBuf[idx]);
 paper.drawFastHLine(14,372,212,0);font.setCursor(14,392);font.print("中键进去逛 上键回字堆");
}
// v12 户外模式菜单壳（用户批注 2026-11-21）：字堆界面 BOOT 进入；自然观察（实时语音＋画面生成）、
// 集体玩耍（一起跑一场、声音猜想）、户外手账（玩过的游戏与记录回看）——三项均为占位，待单独设计上线。
static const char* const OUTDOOR_ITEMS[]={"自然观察","集体玩耍","户外手账"};
static const char* const OUTDOOR_DESC[]={"实时语音与画面生成，筹备中","一起跑一场、声音猜想，筹备中","玩过的游戏与记录回看，筹备中"};
static void renderOutdoor(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int sel){
 if(sel<0||sel>2)sel=0;
 paper.drawRoundRect(2,2,236,396,8,0);
 font.setFont(u8g2_font_wqy16_t_gb2312);
 {String t="户外模式";int tw=font.getUTF8Width(t.c_str());font.setCursor(120-tw/2,64);font.print(t);}
 paper.drawFastHLine(14,84,212,0);
 font.setFont(u8g2_font_wqy12_t_gb2312);
 for(int i=0;i<3;i++){int y=140+i*44;
  font.setCursor(24,y);font.print(String(i+1)+". "+OUTDOOR_ITEMS[i]);
  font.setCursor(24,y+16);font.print(OUTDOOR_DESC[i]);
  if(i==sel)paper.drawRect(14,y-18,212,42,0);} // 选中行描边框（墨水屏高亮靠版面变化，不靠闪烁）
 paper.drawFastHLine(14,372,212,0);font.setCursor(14,392);font.print("上下选择 中键进入 BOOT返回");
}
static void displayTask(void*){
 Paper paper;gPaper=&paper;U8G2_FOR_ADAFRUIT_GFX font;font.begin(paper);font.setFont(u8g2_font_wqy16_t_gb2312);font.setForegroundColor(0);font.setBackgroundColor(1);
 if(!paper.canvas.getBuffer()){Serial.println("DISPLAY framebuffer allocation failed");vTaskDelete(nullptr);return;}
 DEV_Module_Init();EPD_3IN97_Init();bool first=true;Frame f;
 while(true){
  if(xQueueReceive(frames,&f,portMAX_DELAY)!=pdTRUE)continue;
  if(natureDisplayFault){Serial.println("DISPLAY busy timeout; sensor/network still running");continue;}
  lastFrame=f;haveLast=true;
  paper.canvas.fillScreen(1);
  if(f.kind==1||f.kind==8||f.kind==9){JsonDocument snap;xSemaphoreTake(stateLock,portMAX_DELAY);snap=taskDoc;xSemaphoreGive(stateLock);
   if(f.kind==1)renderMap(paper,font,f.index,snap);else if(f.kind==8)renderFlight(paper,font,f.index,f.part,snap);else renderDetail(paper,font,f.index,snap);}
   else if(f.kind==12)renderWindToday(paper,font,f.index);else if(f.kind==5)renderStack(paper,font,f.index);else if(f.kind==6)renderPop(paper,font,f.index);else if(f.kind==11)renderOutdoor(paper,font,f.index);else renderText(paper,font,f);
  transpose(prefs.getUChar("rot",0)==1);
  if(first){EPD_3IN97_Display_Base(panelBuf);first=false;}
  else {EPD_3IN97_Init_Fast();EPD_3IN97_Display_Fast_Base(panelBuf);}
  vTaskDelay(pdMS_TO_TICKS(500));
 }
}
void initDisplay(){frames=xQueueCreate(1,sizeof(Frame));if(frames)xTaskCreatePinnedToCore(displayTask,"paper",8192,nullptr,1,nullptr,0);}
static void push(const Frame& f){Serial.println("SCREEN kind="+String(f.kind)+" idx="+String(f.index)+" "+f.title);if(!frames)return;xQueueOverwrite(frames,&f);}
void screen(const String& title,const String& body,const String& footer){Frame f{};strlcpy(f.title,title.c_str(),sizeof(f.title));strlcpy(f.body,body.c_str(),sizeof(f.body));strlcpy(f.footer,footer.c_str(),sizeof(f.footer));push(f);}
void mapScreen(int sel){Frame f{};f.kind=1;f.index=sel+1;push(f);}
void flightScreen(int sel,int tier){Frame f{};f.kind=8;f.index=sel;f.part=tier;if(tier<=3)strlcpy(f.title,TIER_LABELS[tier],sizeof(f.title));push(f);}
void windScreen(int idx){Frame f{};f.kind=12;f.index=idx;push(f);} // v15：今日风卡整幅图屏
void detailScreen(int sel){Frame f{};f.kind=9;f.index=sel;push(f);}
void stackScreen(int sel){Frame f{};f.kind=5;f.index=sel;push(f);}
void popScreen(int charIdx){Frame f{};f.kind=6;f.index=charIdx;push(f);}
void outdoorScreen(int sel){Frame f{};f.kind=11;f.index=sel;push(f);} // v12 户外模式菜单壳
const char* outdoorItem(int i){if(i<0||i>2)i=0;return OUTDOOR_ITEMS[i];}
void journeyScreen(const String& title,const String& body,const String& footer,uint8_t state){Frame f{};f.kind=7;f.index=state;strlcpy(f.title,title.c_str(),sizeof(f.title));strlcpy(f.body,body.c_str(),sizeof(f.body));strlcpy(f.footer,footer.c_str(),sizeof(f.footer));push(f);}
void statusScreen(const String& title,const String& body,const String& footer){Frame f{};f.kind=10;strlcpy(f.title,title.c_str(),sizeof(f.title));strlcpy(f.body,body.c_str(),sizeof(f.body));strlcpy(f.footer,footer.c_str(),sizeof(f.footer));push(f);}
void redrawScreen(){if(haveLast&&frames)xQueueOverwrite(frames,&lastFrame);}