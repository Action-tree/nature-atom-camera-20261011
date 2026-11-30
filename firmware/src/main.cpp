#include "Runtime.h"
#include "Journey.h"
#include "WindArt.h" // v15 摇一摇出图：今日风卡 idx 由 todayWindCard 计算（FW_VERSION 升 "v15"，定义在 Board.h）
#include <Wire.h>
#include <WiFi.h>
#include <esp_system.h>
Preferences prefs;SemaphoreHandle_t stateLock,journeyLock;JsonDocument taskDoc,outbox;QueueHandle_t actions;
String remoteJourneyTitle,remoteJourneyBody;bool remoteJourneyReady=false;
String bootId,runId,serverUrl,deviceCode,wifiSsid,wifiPassword;
enum View{STACK,POP,ISLAND,OUTDOOR,READER,MOVEMENT,MAP,DETAIL,STORY_END,STATUS_CARD};static View view=STACK;static int selected=0,page=0,part=0,storyIdx=-1;static String localTitle,localBody,pendingId;static MotionEngine::Phase lastPhase=MotionEngine::IDLE;static View statusReturn=STACK;
// 字堆入口（与 web/墨水屏同款）：先上风/火/云三字，上下拨动主动选字，中键弹出再进去逛。
struct CharDef{const char* ch;const char* pinyin;const char* whisper;const char* stance;bool atlas;};
static const CharDef CHARS[]={{"风","feng","看不见的手","燕鸥靠它飞完两个夏天",true},{"火","huo","会跳舞的热","不点火，也能玩",false},{"云","yun","天上的行李","抬头就能看见",false},{"水","shui","会走路的镜子","低头就能看见",false},{"波","bo","水在传话","岸边的脚印",false},{"光","guang","跑得最快的信","八分钟前的信",false}};
struct Card{const char* name;const char* imagine;const char* fact;const char* question;};
static const Card windCards[]={{"顺风","风从背后推你一把，像有人轻轻托着你的书包。","顺风时燕鸥扇翅更少、滑翔更多，同样的力气能飞更远。","今天的风，愿意推谁一把？"},{"顶风","风顶着脸，像一堵看不见却软软的墙。","顶风太累时，燕鸥会等一等再出发，不硬飞。","等风变小，算不算聪明？"},{"海风","白天，海把凉凉的风送上岸，像海在呼气。","陆地升温比海快，热空气上升，海面凉空气流过来补位，就是海风。","晚上，海风会掉头吗？"},{"信风","有一支风队伍，常年朝同一个方向走，从不请假。","赤道两侧的信风方向稳定，几百年前的帆船就靠它渡洋。","风也会守时吗？"},{"西风","中纬度的风爱从西边来，把云往东边赶。","中纬度高空多吹西风，云和天气常常自西向东旅行。","云坐的是哪路风？"},{"上升风","山坡和浪头会把风抬起来，像给鸟一部电梯。","气流遇山坡或浪峰被抬升，滑翔的鸟借它升高，不扇翅。","电梯风藏在哪儿？"},{"风停了","风也有睡着的时候：叶子不动，烟直直向上。","无风时燕鸥更靠自己扇翅，歇脚和觅食的时间会变多。","风停的时候，鸟在忙什么？"},{"风的形状","风没有形状，却借树叶、旗子和头发画出自己。","旗子飘向是风去的方向；气象说的风向，是风来的方向。","你能给风画一张像吗？"}};
static const Card fireCards[]={{"风的侦察员","火还没出场，风先替它探路：叶子动的那边，空气正在走。","燃烧要空气不断补氧——风大时火旺，就是这个原因。","风替火探了什么路？"},{"空气建筑师","柴与柴之间留着缝，像给空气留的门。","柴堆留缝空气才进得去，贴太紧反而闷熄。燃烧三条件之一：空气（氧气）。","为什么柴堆不能贴太紧？"},{"材料整理员","细的容易醒，粗的睡得沉：材料脾气不一样。","细干的材料升温快、先到燃点；粗湿的慢。燃烧三条件之二：可燃物。","哪种材料先被点亮？"},{"热量研究员","火星闪一下就不见，像眨眼的星。","火星小、散热快，温度掉到燃点以下就熄。燃烧三条件之三：适当温度。","火星那么小，为什么也要远离？"},{"炉具观察员","炉子是把火关进规矩里的房子。","支架、盖子和阀门替人管着空气与燃料；标签写着燃料名字，不认识就问大人。","炉子怎么让火听话？"},{"火花想象家","生日蜡烛亮起的那一秒，屋里所有人都看向同一处。","光把注意力聚在一起：露营夜里人们围火讲故事，就是这个道理。","你记得和谁一起看过一道光？"}};
static const Card cloudCards[]={{"云的行李","云是水汽搭的便车，风一吹就搬家。","云由微小水滴或冰晶组成；中纬度的云常随西风向东旅行。","云里装的是谁的水？"},{"云的影子","云路过太阳，地上就凉一块。","云影扫过的地面升温变慢；海陆风正是冷热不均造出来的。","云影是大地的空调吗？"},{"云被子","夜里云像被子，盖住白天晒热的地。","多云的夜晚地面散热慢，比晴夜暖和；晴夜的热直接散向太空。","没有云的夜晚，热去哪儿了？"}};
static const Card waterCards[]={{"会走路的镜子","水把天空抄一份，带着走。","平静水面反射天空；燕鸥掠过水面时，靠倒影和波纹找鱼群。","水镜子里的天，是真的吗？"},{"水的变身","汽上天、云搬家、雨回家：水会变身。","蒸发—凝结—降水是水的循环；海面的水蒸气，最终变成陆地的雨。","你喝的水，去过海边吗？"},{"水往低处","水永远找下坡走，走着走着就成了河。","重力让水向低处汇流；河流把陆地的养分带进海，喂出鱼群。","河为什么弯弯曲曲？"}};
static const Card waveCards[]={{"水在传话","波过去，水没走：像排队的人传一句话。","波浪传递能量，而不是水体本身；水质点大致在原地打转。","波把什么送到了岸？"},{"风的脚印","浪是风在水面踩出的脚印。","多数浪由风造：风区越长、风越久，浪越大；燕鸥借浪峰的上升气流抬升。","没风的时候，浪从哪来？"},{"浪到岸边","浪到浅处站不稳，就向前扑倒。","近岸水变浅，波速变慢、波峰变陡，最终破碎成白花。","浪为什么在岸边摔碎？"}};
static const Card lightCards[]={{"跑得最快的信","光一秒绕地球七圈半，是宇宙最快的信使。","光速约每秒 30 万公里；太阳光到地球，要走约 8 分钟。","你看到的星，是现在的它吗？"},{"光会拐弯","光进水里慢一步，身子就歪了。","折射让水里的筷子看起来折断；燕鸥俯冲捕鱼，要算上这笔歪账。","鱼看岸上的你，在哪边？"},{"光的颜色","白光里藏着七种颜色，雨后才肯排队出来。","水滴把白光折射反射成虹；傍晚红光走得远，天就烧成橘色。","夕阳为什么是橘的？"}};
static const Card* const CARD_POOLS[]={windCards,fireCards,cloudCards,waterCards,waveCards,lightCards};
static const int CARD_COUNTS[]={8,6,3,3,3,3};
// v15 摇一摇出图：今日风卡＝本地日期自 2026-11-22（北京时间）天数 mod 8；NTP 未同步前固定第 0 张。
// epoch 1795276800＝2026-11-21 16:00 UTC＝2026-11-22 00:00 北京时间（计划稿 1795267200 为笔误，经 date 核实修正）。
static const uint32_t WIND_EPOCH=1795276800UL;
static int todayWindCard(){
 time_t now=time(nullptr);
 if(now<WIND_EPOCH)return 0;
 return windCardForDay((int)((now-WIND_EPOCH)/86400));
}
static bool hasFlags();static void showMap();void showReader();static void drawIsland(); // v14：showIsland 兜底互调前置声明
static int stackSel=0;
// M24 感应飞行（用户批注 2026-11-21）：故事页（MAP）内倾斜由 QMI8658 六轴驱动换屏，
// 不占按键、离线可用；上下拨杆恒定只切航段。tier 1（平握）＝故事页本身，0/2/3＝飞行视角。
// 保持姿态 1.2 秒才换屏（墨水屏稳态交互）；串口每 2 秒打 PITCH 行供只读观察取证。
static int shownTier=1,pendingTier=-2;static uint32_t pendingSince=0;
static uint8_t islandSeen[6]={0,0,0,0,0,0};static int islandBag[6][8],islandBagLen[6]={0,0,0,0,0,0},islandLast[6]={-1,-1,-1,-1,-1,-1},islandChar=0;static bool islandDone[6]={false,false,false,false,false,false};
// v14（H19）：任务包 stackCards 数据通道。taskDoc["stackCards"]=[{ch:"火",cards:[{name,imagine,fact,question}…]}…]
// 有包数据→动态卡池（≤8 张＝islandSeen 位图上限）；缺失/残缺→回退 CARD_POOLS 编译期常量（旧包永远可玩）。
// 板端不渲染 act（Card 四字段 name/imagine/fact/question），act 仅供网站。
// 换包时重置该字的逛卡进度，索引空间与新卡池对齐。
static String rcName[6][8],rcImagine[6][8],rcFact[6][8],rcQuestion[6][8];static int rcCount[6]={0,0,0,0,0,0};
void refreshCards(){
 xSemaphoreTake(stateLock,portMAX_DELAY);
 for(int ci=0;ci<6;ci++)rcCount[ci]=0;
 JsonArray sc=taskDoc["stackCards"].as<JsonArray>();
 for(JsonObject g:sc){
  const char* ch=g["ch"]|"";int ci=-1;for(int i=0;i<6;i++)if(!strcmp(CHARS[i].ch,ch)){ci=i;break;}
  if(ci<0)continue;
  int n=0;for(JsonObject c:g["cards"].as<JsonArray>()){
   if(n>=8)break;String nm=c["name"]|"";if(nm.isEmpty())continue;
   rcName[ci][n]=nm;rcImagine[ci][n]=c["imagine"]|"";rcFact[ci][n]=c["fact"]|"";rcQuestion[ci][n]=c["question"]|"";n++;}
  if(n>0){rcCount[ci]=n;islandSeen[ci]=0;islandBagLen[ci]=0;islandLast[ci]=-1;islandDone[ci]=false;}
 }
 xSemaphoreGive(stateLock);
}
static int cardCountUnsafe(int ci){return rcCount[ci]>0?rcCount[ci]:CARD_COUNTS[ci];} // 持锁/单线程上下文用
static String cardField(int ci,int i,int f){ // f: 0 name 1 imagine 2 fact 3 question
 xSemaphoreTake(stateLock,portMAX_DELAY);String out;
 if(ci<0||ci>5||i<0||i>=cardCountUnsafe(ci)){xSemaphoreGive(stateLock);return String();} // v14 复审防御：换包瞬间旧索引越界返回空
 if(rcCount[ci]>0){String* tab[4]={rcName[ci],rcImagine[ci],rcFact[ci],rcQuestion[ci]};out=tab[f][i];}
 else{const Card& c=CARD_POOLS[ci][i];const char* tab[4]={c.name,c.imagine,c.fact,c.question};out=tab[f];}
 xSemaphoreGive(stateLock);return out;
}
static void shuffleInto(int* bag,int& len,int n,int exclude){len=0;for(int i=0;i<n;i++)if(i!=exclude)bag[len++]=i;for(int i=len-1;i>0;i--){int j=esp_random()%(i+1);int t=bag[i];bag[i]=bag[j];bag[j]=t;}}
static void showStack(){view=STACK;stackScreen(stackSel);}
// v12 户外模式菜单壳（用户拍板 2026-11-21：本轮只做菜单壳，只在字堆界面 BOOT 进入；三项占位筹备中）
static int outdoorSel=0;static bool outdoorItemOpen=false;
static void showOutdoor(){view=OUTDOOR;outdoorItemOpen=false;outdoorScreen(outdoorSel);}
static void showPop(){view=POP;popScreen(stackSel);}
static void showIsland(){view=ISLAND;if(islandLast[islandChar]<0){drawIsland();return;} // v14：新包刷新重置进度后的兜底（原版常量池无此暴露）
 int n,seen,id;bool done;xSemaphoreTake(stateLock,portMAX_DELAY);n=cardCountUnsafe(islandChar);seen=0;for(int i=0;i<n;i++)if(islandSeen[islandChar]&(1<<i))seen++;done=islandDone[islandChar];id=islandLast[islandChar];xSemaphoreGive(stateLock);
 if(done){screen(String(CHARS[islandChar].ch)+"岛，逛到底了",String(n)+" 张卡都见过了。换个字逛，或再逛一遍——卡会重新洗。","中键回字堆 下键再逛一遍");return;}
 String body=String(CHARS[islandChar].stance)+"\n"+cardField(islandChar,id,1)+"\n"+cardField(islandChar,id,2)+"\n问："+cardField(islandChar,id,3);
 if(seen==n)body+="\n都见过了：中键看结尾";
 screen(String(CHARS[islandChar].ch)+"岛 "+String(seen)+"/"+String(n)+" · "+cardField(islandChar,id,0),body,"中键换卡 上键回字堆");}
static void drawIsland(){
 xSemaphoreTake(stateLock,portMAX_DELAY);
 int n=cardCountUnsafe(islandChar);int seen=0;for(int i=0;i<n;i++)if(islandSeen[islandChar]&(1<<i))seen++;
 if(seen==n){islandDone[islandChar]=true;xSemaphoreGive(stateLock);showIsland();return;}
 if(islandBagLen[islandChar]==0)shuffleInto(islandBag[islandChar],islandBagLen[islandChar],n,islandLast[islandChar]);
 int id=islandBag[islandChar][--islandBagLen[islandChar]];islandLast[islandChar]=id;islandSeen[islandChar]|=1<<id;
 xSemaphoreGive(stateLock);showIsland();}
static void resetIsland(){xSemaphoreTake(stateLock,portMAX_DELAY);islandSeen[islandChar]=0;islandBagLen[islandChar]=0;islandLast[islandChar]=-1;islandDone[islandChar]=false;xSemaphoreGive(stateLock);drawIsland();}
static void enterChar(){if(CHARS[stackSel].atlas){if(hasFlags()){storyIdx=-1;showMap();}else{localBody="";part=page=0;showReader();}return;}islandChar=stackSel;bool need;xSemaphoreTake(stateLock,portMAX_DELAY);need=islandLast[islandChar]<0&&!islandDone[islandChar];xSemaphoreGive(stateLock);if(need)drawIsland();else showIsland();}
static bool hasFlags(){xSemaphoreTake(stateLock,portMAX_DELAY);bool r=taskDoc["flags"].size()>0;xSemaphoreGive(stateLock);return r;}
static void showMap(){view=MAP;shownTier=1;pendingTier=-2;pendingSince=0;mapScreen(storyIdx);}
// M17：地图＝故事书。storyIdx -1＝封面，0..11＝12 页顺序讲述，拨杆切旗标，中键进详情，无闯关门。
static void markOpened(){if(storyIdx<0)return;xSemaphoreTake(stateLock,portMAX_DELAY);JsonObject fl=taskDoc["flags"][storyIdx];if(fl["opened"]!=true){fl["opened"]=true;saveJson("/task.json",taskDoc);}xSemaphoreGive(stateLock);}
// M24b 详情页：进入当前航段详情（燕鸥线稿＋鸟语 guide＋全文）；拨杆在详情页内切航段，BOOT 返回故事页
static void showDetail(){markOpened();view=DETAIL;detailScreen(storyIdx);}
static String pieceN(const String& text,int index,int per){int at=0,count=0,start=-1,end=text.length();while(at<(int)text.length()){if(count==index*per)start=at;if(count==(index+1)*per){end=at;break;}uint8_t c=text[at];at+=(c<128?1:(c&0xe0)==0xc0?2:(c&0xf0)==0xe0?3:4);count++;}return start<0?String():text.substring(start,end);}
static String piece(const String& text,int index){return pieceN(text,index,80);}
static void storyNext(){int n;{xSemaphoreTake(stateLock,portMAX_DELAY);n=taskDoc["flags"].size();xSemaphoreGive(stateLock);}
 if(n<=0){showReader();return;}
 if(storyIdx<0){storyIdx=0;showMap();return;}
 markOpened();
 if(storyIdx+1<n){storyIdx++;showMap();return;}
 view=STORY_END;screen("两个夏天，讲完了","从北方繁殖地到南方海洋，再飞回来：一年 70,900 公里，两个夏天接成一条线。故事讲完了，燕鸥还在飞。","中键回字堆 下键再读一遍");}
static void storyPrev(){if(storyIdx<0)return;markOpened();if(storyIdx==0){storyIdx=-1;showMap();return;}storyIdx--;showMap();}
void showReader(){view=READER;String title,body;xSemaphoreTake(stateLock,portMAX_DELAY);if(!localBody.isEmpty()){title=localTitle;body=localBody;}else if(taskDoc["pages"].size()){title=taskDoc["pages"][page]["title"].as<String>();body=taskDoc["pages"][page]["body"].as<String>();}else{title="把屏幕放下，听一会儿";body="和同行人在安全位置站定。先用耳朵找一个方向，再抬头看看。没有遇见鸟也可以。";}xSemaphoreGive(stateLock);String segment=piece(body,part);if(segment.isEmpty()){part=0;segment=piece(body,0);}screen(title,segment,"上下翻页 长按回字堆");}
// v12 线索屏与 6 关流程整体下线（用户批注 2026-11-21 图2）。录音管线保留：
// 户外手账/自然观察菜单上线后由那里接入；outbox 归档与 uploadOutbox 不动。
__attribute__((unused))static void record(){
 if(readMotion().phase==MotionEngine::RUNNING){screen("先停下来，再说发现","请先停止摆臂游戏，站稳后再录音。","长按中键回字堆");return;}
 // M16：录音不挡管线——无任务门、无8段上限门、无确认门。只有硬件未就绪才提示。
 if(!storageReady||!audioReady){screen("暂时还不能录音",!storageReady?"存储尚未初始化。请同行大人在串口检查。":"麦克风初始化失败。请由 Qoder 检查音频驱动。","中键返回");return;}
 pendingId=bootId+"-"+String(millis());String path="/voice-"+pendingId+".wav";
 delay(2000);
 if(!captureWav(path.c_str(),8)){screen("这段声音没有存好","存储空间可能已满：原有录音仍保留在板子与服务器。请同行大人检查存储。","中键返回");pendingId="";return;}
 xSemaphoreTake(stateLock,portMAX_DELAY);JsonObject item=outbox.add<JsonObject>();item["eventId"]=pendingId;item["taskId"]=taskDoc["id"];item["status"]="recorded";item["path"]=path;item["clue"]="change";bool ok=saveJson("/outbox.json",outbox);if(!ok)outbox.remove(outbox.size()-1);xSemaphoreGive(stateLock);
 if(!ok){screen("声音已录下，索引未保存","请保留文件，由同行大人检查存储；暂不继续录音。","中键返回");return;}pendingId=""; // v12：录完回原界面，不再进线索屏
}
static void motionAction(const String& action,const String& id=""){
 xSemaphoreTake(motionLock,portMAX_DELAY);if(action=="calibrate")motion.calibrate();if(action=="start"){if(motion.start())runId=id.isEmpty()?bootId+"-"+String(millis()):id;}if(action=="stop")motion.stop();xSemaphoreGive(motionLock);view=MOVEMENT;
}
// v11 状态卡：BOOT 长按＝电源键语义（板子无专门电源键）。显示【自然原子相机】＋燕鸥线稿图标＋
// 电量（TG28＝AXP2101 兼容 PMU，I2C 0x34 与 QMI8658 同总线 Wire 41/42；官方 demo axpPower
// 组件为寄存器依据：STATUS1(0x00) bit3 电池在位、STATUS2(0x01)>>5 充/放电、ADC_CHANNEL_CTRL(0x30)
// bit0 使能电池电压、VBAT H5L8 读 0x34/0x35、百分比寄存器 0xA4）、日期（NTP 同步后北京时间，
// 未同步如实标注）、固件版本、WiFi 状态。无电池（仅 USB）如实显示，绝不伪造百分比（H07 红线）。
// 注意：PMU 与 QMI8658 共享总线，状态卡低频读取与 50Hz 采样偶发一次坏事务可自恢复，仅状态卡使用。
static int pmuRead(uint8_t reg){Wire.beginTransmission(0x34);Wire.write(reg);if(Wire.endTransmission(false)!=0)return -1;if(Wire.requestFrom(0x34,1)!=1)return -1;return Wire.read();}
static bool pmuWrite(uint8_t reg,uint8_t val){Wire.beginTransmission(0x34);Wire.write(reg);Wire.write(val);return Wire.endTransmission()==0;}
static String powerLine(){
 int ctrl=pmuRead(0x30);if(ctrl>=0)pmuWrite(0x30,ctrl|0x01); // 读改写使能电池电压 ADC 通道，不动其他通道位
 int s1=pmuRead(0x00);if(s1<0||!(s1&0x08))return "供电 USB·未接电池";
 String line="供电 电池";int pct=pmuRead(0xA4);
 if(pct>=0&&pct<=100)line+=" "+String(pct)+"%";else line+=" 电量未知";
 int h=pmuRead(0x34),l=pmuRead(0x35);if(h>=0&&l>=0)line+=" "+String(((h&0x1F)<<8)|l)+"mV";
 int s2=pmuRead(0x01);if(s2>=0){int st=(s2>>5)&0x03;if(st==1)line+=" 充电中";else if(st==2)line+=" 放电中";}
 return line;
}
static void statusCard(){
 statusReturn=view;view=STATUS_CARD;
 String date;time_t now=time(nullptr);
 if(now>=1700000000){struct tm tv;localtime_r(&now,&tv);char buf[24];strftime(buf,sizeof(buf),"%Y-%m-%d %H:%M",&tv);date=buf;}else date="时间未同步";
 String wifi=WiFi.status()==WL_CONNECTED?"已连接":"未连接";
 statusScreen("自然原子相机",powerLine()+"\n日期 "+date+"\n版本 "+FW_VERSION+"\nWiFi "+wifi+"\n配网：按住BOOT 6秒","任意键返回");
}
static void click(int pin,bool longPress){
 if(view==STATUS_CARD){ // 状态卡内任意键返回原界面（含故事页位置）
  View r=statusReturn;view=r;
  if(r==MAP)showMap();else if(r==DETAIL)showDetail();else if(r==STACK)showStack();else if(r==POP)showPop();else if(r==ISLAND)showIsland();else if(r==OUTDOOR)showOutdoor();else if(r==READER)showReader();else showStack();
  return;}
 if(pin==PIN_BOOT&&longPress){statusCard();return;}
 if(pin==PIN_OK&&longPress){xSemaphoreTake(motionLock,portMAX_DELAY);motion.stop();xSemaphoreGive(motionLock);showStack();return;} // v12 中键长按＝回字堆（旅程卡下线）
 if(pin==PIN_BOOT){ // v12 BOOT 键位定版（用户批注 2026-11-21）：短按＝返回上一级，长按＝状态卡，6 秒＝配网
  if(view==OUTDOOR){if(outdoorItemOpen){outdoorItemOpen=false;showOutdoor();}else showStack();return;} // 菜单项页回菜单，菜单回字堆
  if(view==DETAIL){showMap();return;} // 详情页→故事页
  if(view==MAP){ // 飞行屏→故事页→封面→字堆，逐级返回
   if(shownTier!=1){shownTier=1;pendingTier=-2;pendingSince=0;showMap();return;}
   if(storyIdx>=0){storyIdx=-1;showMap();return;}
   showStack();return;}
  if(view==STORY_END||view==POP||view==ISLAND||view==READER||view==MOVEMENT){showStack();return;}
  return;}
 int direction=pin==PIN_UP?-1:1;
 if(view==STACK){if(pin==PIN_OK)showPop();else{stackSel=(stackSel+direction+3)%3;showStack();}return;}
 if(view==OUTDOOR){ // v12 户外菜单壳：上下选，中键进筹备中占位页
  if(pin==PIN_OK){outdoorItemOpen=true;screen(String("户外 · ")+outdoorItem(outdoorSel)+"（筹备中）","这一项正在单独设计，上线后从这里进入。现在先回字堆继续逛。","BOOT 返回菜单");return;}
  outdoorSel=(outdoorSel+direction+3)%3;showOutdoor();return;}
 if(view==POP){if(pin==PIN_OK)enterChar();else if(direction<0)showStack();else enterChar();return;}
 if(view==ISLAND){bool done;xSemaphoreTake(stateLock,portMAX_DELAY);done=islandDone[islandChar];xSemaphoreGive(stateLock);if(pin==PIN_OK){if(done)showStack();else drawIsland();}else if(direction<0)showStack();else{if(done)resetIsland();else drawIsland();}return;}
 if(view==MAP){ // v11：故事页中键＝进入当前航段详情；拨杆仍翻页；封面上键＝回字堆（单线聚焦出入口）
  if(pin==PIN_OK){if(storyIdx<0)storyNext();else showDetail();}
  else if(direction<0){if(storyIdx<0)showStack();else storyPrev();}
  else storyNext();
  return;}
 if(view==DETAIL){ // M24b 详情页：中键返回故事页；拨杆环切 12 航段
  if(pin==PIN_OK){showMap();return;}
  int n;{xSemaphoreTake(stateLock,portMAX_DELAY);n=taskDoc["flags"].size();xSemaphoreGive(stateLock);}
  if(n>0)storyIdx=((storyIdx+direction)%n+n)%n;
  showDetail();return;}
 if(view==STORY_END){if(pin==PIN_OK)showStack();else if(direction>0){storyIdx=0;showMap();}else{int n;xSemaphoreTake(stateLock,portMAX_DELAY);n=taskDoc["flags"].size();xSemaphoreGive(stateLock);storyIdx=n>0?n-1:0;showMap();}return;}
 if(view==MOVEMENT){if(pin==PIN_OK){auto m=readMotion();motionAction(m.phase==MotionEngine::RUNNING?"stop":m.phase==MotionEngine::READY||m.phase==MotionEngine::FINISHED?"start":"calibrate");}return;}
 if(direction<0){if(part>0)part--;else if(page>0)page--;}else{
   String body;xSemaphoreTake(stateLock,portMAX_DELAY);body=localBody.isEmpty()?taskDoc["pages"][page]["body"].as<String>():localBody;xSemaphoreGive(stateLock);
   if(!piece(body,part+1).isEmpty())part++;else if(localBody.isEmpty()){page=(page+1)%3;part=0;}else part=0;
 }showReader();
}
static void buttons(){
 struct Button{int pin;bool raw=false,down=false,held=false,prov=false;uint32_t changed=0,started=0;};static Button bs[]={{PIN_UP},{PIN_OK},{PIN_DOWN},{PIN_BOOT}};
 for(auto& b:bs){bool down=digitalRead(b.pin)==LOW;if(down!=b.raw){b.raw=down;b.changed=millis();}if(millis()-b.changed<35)continue;if(b.down!=down){b.down=down;if(down){b.started=millis();b.held=false;b.prov=false;}else if(!b.held)click(b.pin,false);}if(b.down&&!b.held&&(b.pin==PIN_OK||b.pin==PIN_BOOT)&&millis()-b.started>(b.pin==PIN_OK?900:1200)){b.held=true;click(b.pin,true);}
  // v11 手机热点配网：BOOT 按住满 6 秒＝写持久标记后重启进 SoftAP 门户（不等松手）
  if(b.pin==PIN_BOOT&&b.down&&!b.prov&&millis()-b.started>6000){b.prov=true;prefs.putBool("prov",true);Serial.println("PROVISION requested; rebooting into portal");delay(100);ESP.restart();}}
}
static void serialConfig(){
 static String line;while(Serial.available()){char c=Serial.read();if(c=='\n'){
  if(line=="FORMAT_FIRST_USE"){if(storageReady){Serial.println("Storage already mounted; format refused to preserve data");}else{Serial.println(LittleFS.format()?"Formatted; reboot now":"Format failed");}line="";return;}
  JsonDocument d;if(!deserializeJson(d,line)&&d["ssid"].is<String>()&&d["server"].is<String>()&&d["code"].is<String>()&&d["code"].as<String>().length()==32){
   String url=d["server"].as<String>();while(url.endsWith("/"))url.remove(url.length()-1);if(url.startsWith("https://")||url.startsWith("http://")){prefs.putString("ssid",d["ssid"].as<String>());prefs.putString("password",d["password"]|"");prefs.putString("server",url);prefs.putString("code",d["code"].as<String>());Serial.println("Configuration saved; restarting. Credentials not echoed.");delay(200);ESP.restart();}
  }else if(line=="ROTATE"){prefs.putUChar("rot",1-prefs.getUChar("rot",0));redrawScreen();Serial.println("Rotation toggled; redraw queued");}else if(line=="EXPORT_TASK"){xSemaphoreTake(stateLock,portMAX_DELAY);serializeJson(taskDoc,Serial);Serial.println();xSemaphoreGive(stateLock);}else if(line=="EXPORT_JOURNAL"){xSemaphoreTake(stateLock,portMAX_DELAY);JsonDocument journal;loadJson("/journal.json",journal);serializeJson(journal,Serial);Serial.println();xSemaphoreGive(stateLock);}else Serial.println("Use JSON {ssid,password,server,code}; ROTATE; or EXPORT_JOURNAL");line="";
 }else if(c!='\r'){if(line.length()<1024)line+=c;else line="";}}
}
void setup(){
 Serial.begin(115200);delay(500);bootId=String(esp_random(),HEX)+String(esp_random(),HEX);runId="";prefs.begin("nature-atom",false);wifiSsid=prefs.getString("ssid");wifiPassword=prefs.getString("password");serverUrl=prefs.getString("server");deviceCode=prefs.getString("code");stateLock=xSemaphoreCreateMutex();journeyLock=xSemaphoreCreateMutex();actions=xQueueCreate(8,sizeof(Action));storageReady=LittleFS.begin(false);
 if(storageReady){loadJson("/task.json",taskDoc);loadJson("/outbox.json",outbox);JsonDocument local;if(loadJson("/local.json",local)){localTitle=local["title"].as<String>();localBody=local["body"].as<String>();}}if(!outbox.is<JsonArray>())outbox.to<JsonArray>();
 refreshCards(); // v14：/task.json 若带 stackCards 则装动态卡池（无则全回退内置）
 for(int i=0;i<3;i++)setStackMeta(i,CHARS[i].ch,CHARS[i].pinyin,CHARS[i].whisper); // v14：字堆元数据单源注入
 for(int pin:{PIN_UP,PIN_OK,PIN_DOWN,PIN_BOOT})pinMode(pin,INPUT_PULLUP);
 Wire.begin(41,42);Wire.setClock(400000);Wire.setTimeOut(50);initSensors();audioReady=initAudio();initDisplay();
 journey.begin();
 xTaskCreatePinnedToCore(sensorTask,"imu",4096,nullptr,3,nullptr,1);xTaskCreatePinnedToCore(networkTask,"network",14336,nullptr,1,nullptr,0);
 // v11 单线聚焦（用户反馈 2026-11-21）：开机直达故事地图封面（无任务包进阅读器），不再先落旅程卡
 if(hasFlags()){storyIdx=-1;showMap();}else showReader();
 Serial.printf("READY fw=%s imu=%d audio=%d storage=%d; no physical validation implied\n",FW_VERSION,imuReady,audioReady,storageReady);
}
void loop(){
 buttons();serialConfig();Action a;if(xQueueReceive(actions,&a,0)==pdTRUE){String action=a.action;if(action=="read"){xSemaphoreTake(motionLock,portMAX_DELAY);motion.stop();xSemaphoreGive(motionLock);localBody="";part=page=0;if(hasFlags()){storyIdx=-1;showMap();}else showReader();}else if(action=="journey"){/* v11 单线聚焦：旅程卡数据后台照常同步归档，不再切屏抢焦点 */}else motionAction(action,a.run);}
 auto m=readMotion();if(m.phase!=lastPhase){lastPhase=m.phase;if(view==MOVEMENT){switch(m.phase){case MotionEngine::CALIBRATING:screen("放稳两秒，准备出发","把板子放平，保持静止。移动时会重新计时。","校准好后中键开始");break;case MotionEngine::READY:screen("准备好，轻轻摆臂","站在空旷处，握稳板子。每一次摆动让虚拟小径向前。","中键开始 长按回字堆");break;case MotionEngine::RUNNING:screen("身体动，小径向前","握稳板子，轻轻摆臂。手机同步估算速度和书中动物对比。结束后在这里看结果。","中键停止 不是实际测速");break;case MotionEngine::FINISHED:screen("这一程，走到了！",String("摆臂 ")+m.strokes+" 次\n峰值估算 "+String(m.peakKmh,1)+" km/h\n假设步长0.8米，非实测跑速。","中键再来 长按回字堆");break;case MotionEngine::ERROR:screen("动作暂时没有读到","传感器连接异常，请检查 QMI8658。手机可以先用点按演示。","中键重新校准");break;default:break;}}}
 // M24 感应飞行：故事页内倾斜＝QMI8658 六轴俯仰分档换屏（保持姿态 1.2 秒），拨杆不受影响
 if(view==MAP&&storyIdx>=0){
  const float f=readTilt();const int t=flightTier(f,readSpin());
  if(t!=pendingTier){pendingTier=t;pendingSince=millis();}
  else if(millis()-pendingSince>1200&&t!=shownTier){shownTier=t;if(t==1)mapScreen(storyIdx);else flightScreen(storyIdx,t);}
  static uint32_t lastPitch=0;
  if(millis()-lastPitch>=2000){lastPitch=millis();Serial.printf("PITCH f=%.2f tier=%d\n",f,t);}
 }
 // v15 摇一摇出图：仅 MAP/READER 响应，不抢 ISLAND/飞行屏；触发即整幅今日风卡
 if(view==MAP||view==READER){if(readShake())windScreen(todayWindCard());}
 delay(10);
}
