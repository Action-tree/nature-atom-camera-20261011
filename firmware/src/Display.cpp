#include "Board.h"
#include <Adafruit_GFX.h>
#include <U8g2_for_Adafruit_GFX.h>
#include <Preferences.h>
#include "EPD_3in97.h"
#include "BoardMap.h"
struct Frame {char title[240],body[1600],footer[240];uint8_t kind;uint16_t index;};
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
static void motifIcon(Paper& p,const String& m,int cx,int cy){
 if(m=="sun"){p.drawCircle(cx,cy,13,0);for(int i=0;i<8;i++){float a=i*PI/4;p.drawLine(cx+cos(a)*17,cy+sin(a)*17,cx+cos(a)*24,cy+sin(a)*24,0);}}
 else if(m=="island"){p.drawCircle(cx,cy+14,20,0);p.fillRect(cx-26,cy+15,52,26,1);p.drawLine(cx-30,cy+14,cx+30,cy+14,0);p.fillCircle(cx+6,cy-2,2,0);}
 else if(m=="wind"){for(int i=0;i<3;i++){int y=cy-14+i*14;p.drawLine(cx-30,y,cx+16,y,0);p.drawCircle(cx+20,y+4,5,0);}}
 else if(m=="fish"){p.drawCircle(cx-4,cy,12,0);p.fillTriangle(cx+6,cy,cx+22,cy-9,cx+22,cy+9,0);p.fillCircle(cx-8,cy-3,2,0);}
 else if(m=="leaf"){p.drawCircle(cx-7,cy-2,12,0);p.drawCircle(cx+7,cy-2,12,0);p.drawLine(cx,cy-14,cx,cy+20,0);}
 else if(m=="trail"){for(int i=0;i<5;i++)p.drawLine(cx-30+i*13,cy+20-i*9,cx-23+i*13,cy+14-i*9,0);p.fillCircle(cx+30,cy-20,3,0);}
 else{p.drawLine(cx-32,cy-15,cx+25,cy-15,0);p.fillTriangle(cx+32,cy-15,cx+20,cy-23,cx+20,cy-7,0);p.drawLine(cx+32,cy+18,cx-25,cy+18,0);p.fillTriangle(cx-32,cy+18,cx-20,cy+10,cx-20,cy+26,0);}
}
static void renderText(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,const Frame& f){
 paper.drawRoundRect(2,2,236,396,8,0);font.setCursor(14,25);font.print("自然原子／回音石");paper.drawFastHLine(14,34,212,0);
 auto wrap=[&](const char* text,int y,int end,int ls=0){int x=14;const char* p=text;while(*p&&y<=end){int n=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(n))break;char ch[5]={};for(int i=0;i<n&&p[i];i++)ch[i]=p[i];int w=font.getUTF8Width(ch);if(n==3){unsigned cp=((unsigned)(p[0]&0x0F)<<12)|((p[1]&0x3F)<<6)|(p[2]&0x3F);if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))w=16;}if(*p=='\n'||x+w+ls>226){x=14;y+=22;if(*p=='\n'){p++;continue;}}if(y>end)break;font.setCursor(x,y);font.print(ch);x+=w+ls;p+=n;}return *p!=0;};
 wrap(f.title,58,92,2);bool clipped=wrap(f.body,112,368,2);if(String(f.title)=="这次留下哪一种线索？")cueIcon(paper,String(f.body),120,250);paper.drawFastHLine(14,372,212,0);wrap(clipped?"内容较长，请在手机看全文":f.footer,392,392);
}
static void renderMap(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int sel,JsonDocument& doc){
 JsonArray flags=doc["flags"].as<JsonArray>();int n=flags.size();if(!n)return;if(sel<0||sel>=n)sel=0;
 paper.canvas.drawBitmap(0,0,BOARD_COAST_BITS,BOARD_MAP_W,BOARD_MAP_H,0);
 JsonArray route=doc["route"].as<JsonArray>();int px=0,py=0;bool first=true;
 for(JsonVariant v:route){int x,y;proj(v[0].as<float>(),v[1].as<float>(),x,y);if(!first)paper.canvas.drawLine(px,py,x,y,0);px=x;py=y;first=false;}
 int i=0;for(JsonObject fl:flags){int x,y;proj(fl["coord"][0].as<float>(),fl["coord"][1].as<float>(),x,y);
  if(fl["offRoute"]|false)paper.canvas.drawRect(x-9,y-9,18,18,0);
  if(i==sel){paper.canvas.fillCircle(x,y,5,0);paper.canvas.drawCircle(x,y,9,0);}
  else if(fl["opened"]|false)paper.canvas.fillCircle(x,y,4,0);
  else paper.canvas.drawCircle(x,y,4,0);i++;}
 paper.canvas.fillRect(0,0,480,44,1);font.setCursor(6,20);font.print("燕鸥的2个夏天 · 70,900 km");
 paper.canvas.fillRect(0,560,480,240,1);paper.canvas.drawFastHLine(0,560,480,0);
 JsonObject fl=flags[sel];
 auto wrap=[&](const char* text,int y,int end,int ls=0){int x=14;const char* p=text;while(*p&&y<=end){int nn=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(nn))break;char ch[5]={};for(int j=0;j<nn&&p[j];j++)ch[j]=p[j];int w=font.getUTF8Width(ch);if(nn==3){unsigned cp=((unsigned)(p[0]&0x0F)<<12)|((p[1]&0x3F)<<6)|(p[2]&0x3F);if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))w=16;}if(*p=='\n'||x+w+ls>226){x=14;y+=22;if(*p=='\n'){p++;continue;}}if(y>end)break;font.setCursor(x,y);font.print(ch);x+=w+ls;p+=nn;}return *p!=0;};
 font.setCursor(14,292);{String k=fl["kicker"].as<String>();k.replace("·","-");font.print(k);}font.setCursor(176,292);font.print(String(sel+1)+" / "+String(n));
 wrap(fl["title"].as<String>().c_str(),316,338,2);
 if(fl["note"].is<String>()){String note=fl["note"].as<String>();if(fl["offRoute"]|false){int c=note.lastIndexOf("，");if(c>0)note=note.substring(c+3);}wrap(note.c_str(),352,372);}
 wrap("上下选旗 中键打开 BOOT录音",386,396);
}
static void renderFlag(Paper& paper,U8G2_FOR_ADAFRUIT_GFX& font,int idx,JsonDocument& doc){
 JsonArray flags=doc["flags"].as<JsonArray>();int n=flags.size();if(!n)return;int sel=idx/4,page=idx%4;if(sel<0||sel>=n)sel=0;
 JsonObject fl=flags[sel];JsonVariant g=fl["guess"];
 auto wrap=[&](const char* text,int y,int end,int ls=0){int x=14;const char* p=text;while(*p&&y<=end){int nn=(*p&0x80)==0?1:(*p&0xE0)==0xC0?2:(*p&0xF0)==0xE0?3:4;if(strlen(p)<size_t(nn))break;char ch[5]={};for(int j=0;j<nn&&p[j];j++)ch[j]=p[j];int w=font.getUTF8Width(ch);if(nn==3){unsigned cp=((unsigned)(p[0]&0x0F)<<12)|((p[1]&0x3F)<<6)|(p[2]&0x3F);if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))w=16;}if(*p=='\n'||x+w+ls>226){x=14;y+=22;if(*p=='\n'){p++;continue;}}if(y>end)break;font.setCursor(x,y);font.print(ch);x+=w+ls;p+=nn;}return *p!=0;};
 paper.drawRoundRect(2,2,236,396,8,0);font.setCursor(14,22);{String k=fl["kicker"].as<String>();k.replace("·","-");font.print(k);}font.setCursor(14,46);font.print(fl["title"].as<String>());paper.drawFastHLine(14,56,212,0);
 if(page==0){motifIcon(paper,fl["motif"].as<String>(),120,95);wrap(fl["guide"].as<String>().c_str(),150,220,2);wrap(fl["fact"].as<String>().c_str(),240,330,2);wrap("中键下一页 BOOT录猜想",386,396);}
 else if(page==1){wrap(fl["fact"].as<String>().c_str(),90,180,2);wrap(fl["journal"].as<String>().c_str(),200,260,2);wrap("中键下一页 看猜想",386,396);}
 else if(page==2){wrap(g.is<JsonObject>()?g["prompt"].as<String>().c_str():"这一站没有猜想：BOOT 录你想带出门的问题。",90,150,2);
  if(g.is<JsonObject>()){String kind=g["kind"].as<String>();
   if(kind=="choice"){int y=180;for(JsonVariant o:g["options"].as<JsonArray>()){wrap(String("- "+o.as<String>()).c_str(),y,y+22,2);y+=30;}}
   else if(kind=="number")wrap(String("单位："+g["unit"].as<String>()+"。BOOT 录下你猜的数字。").c_str(),180,240,2);
   else wrap("直线，还是 S 形弯线？BOOT 录下你的理由。",180,240,2);}
  wrap("BOOT录猜想 中键看揭示",386,396);}
 else{wrap(g.is<JsonObject>()?g["reveal"].as<String>().c_str():"把问题带出门，就是这一站的收获。",90,220,2);wrap(String("手账："+fl["journal"].as<String>()).c_str(),240,300,2);if(fl["next"].is<String>()&&fl["next"].as<String>().length())wrap(String("下一旗标："+fl["next"].as<String>()).c_str(),320,342,2);wrap("中键回地图",386,396);}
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
  if(f.kind==1||f.kind==2){JsonDocument snap;xSemaphoreTake(stateLock,portMAX_DELAY);snap=taskDoc;xSemaphoreGive(stateLock);if(f.kind==1)renderMap(paper,font,f.index,snap);else renderFlag(paper,font,f.index,snap);}else renderText(paper,font,f);
  transpose(prefs.getUChar("rot",0)==1);
  if(first){EPD_3IN97_Display_Base(panelBuf);first=false;}
  else {EPD_3IN97_Init_Fast();EPD_3IN97_Display_Fast_Base(panelBuf);}
  vTaskDelay(pdMS_TO_TICKS(500));
 }
}
void initDisplay(){frames=xQueueCreate(1,sizeof(Frame));if(frames)xTaskCreatePinnedToCore(displayTask,"paper",8192,nullptr,1,nullptr,0);}
static void push(const Frame& f){Serial.println("SCREEN kind="+String(f.kind)+" idx="+String(f.index)+" "+f.title);if(!frames)return;xQueueOverwrite(frames,&f);}
void screen(const String& title,const String& body,const String& footer){Frame f{};strlcpy(f.title,title.c_str(),sizeof(f.title));strlcpy(f.body,body.c_str(),sizeof(f.body));strlcpy(f.footer,footer.c_str(),sizeof(f.footer));push(f);}
void mapScreen(int sel){Frame f{};f.kind=1;f.index=sel;push(f);}
void flagScreen(int sel,int page){Frame f{};f.kind=2;f.index=sel*4+page;push(f);}
void redrawScreen(){if(haveLast&&frames)xQueueOverwrite(frames,&lastFrame);}