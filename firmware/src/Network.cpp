#include "Runtime.h"
#include "Journey.h"
#include "JourneySyncLogic.h"
#include <WiFi.h>
#include <NetworkClientSecure.h>
#include <HTTPClient.h>
#include <DNSServer.h>
#include <WebServer.h>
#include "TrustRoots.h"
#include <time.h>
static uint32_t cursor=0,telemetrySeq=0;
// v11 手机热点配网（SoftAP captive portal）：BOOT 按住6秒写 prov 标记重启，或未配置时自动进入。
// 手机连板子热点（无密码）→ 弹出/手动打开 http://192.168.4.1 表单 → 填 WiFi（含手机热点）、
// 服务器地址、32位设备码 → 保存进 NVS prefs 后重启回 STA。WiFi 密码只在内存与 NVS 中处理，
// 绝不回显串口、不落任何项目文件。
static void provisioningPortal(){
 WiFi.mode(WIFI_AP);
 String ap="NatureAtom-"+String((uint32_t)(esp_random()&0xFFFF),HEX);
 WiFi.softAP(ap.c_str());
 DNSServer dns;dns.start(53,"*",WiFi.softAPIP());
 WebServer web(80);
 web.on("/",HTTP_GET,[&](){
  String html="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>自然原子相机配网</title></head><body style='font-family:sans-serif;max-width:420px;margin:24px auto'>"
   "<h2>自然原子相机 · 配网</h2><form method='POST' action='/save'>"
   "<p>WiFi 名称（手机热点也可以）<br><input name='ssid' required></p>"
   "<p>WiFi 密码<br><input name='password' type='password'></p>"
   "<p>服务器地址<br><input name='server' placeholder='http://192.168.x.x:5173' required></p>"
   "<p>设备码（32位）<br><input name='code' required></p>"
   "<p><button style='font-size:16px;padding:8px 24px'>保存并重启</button></p></form>"
   "<p style='color:#888'>保存后板子自动重启并连接该 WiFi；密码不会被显示或记录在别处。</p></body></html>";
  web.send(200,"text/html",html);
 });
 web.on("/save",HTTP_POST,[&](){
  String ssid=web.arg("ssid"),password=web.arg("password"),server=web.arg("server"),code=web.arg("code");
  while(server.endsWith("/"))server.remove(server.length()-1);
  bool ok=ssid.length()>0&&(server.startsWith("https://")||server.startsWith("http://"))&&code.length()==32;
  if(ok){prefs.putString("ssid",ssid);prefs.putString("password",password);prefs.putString("server",server);prefs.putString("code",code);prefs.putBool("prov",false);
   web.send(200,"text/html","<meta charset='utf-8'><body style='font-family:sans-serif'><p>已保存，板子正在重启。稍后即可关闭此页面。</p></body>");delay(800);ESP.restart();return;}
  web.send(200,"text/html","<meta charset='utf-8'><body style='font-family:sans-serif'><p>保存失败：服务器地址需以 http(s):// 开头，设备码需为 32 位。<a href='/'>返回重填</a></p></body>");
 });
 web.onNotFound([&](){web.sendHeader("Location","/",true);web.send(302,"","");});
 web.begin();
 Serial.printf("PROVISION ap=%s ip=%s; portal ready (passwords are never echoed)\n",ap.c_str(),WiFi.softAPIP().toString().c_str());
 while(true){dns.processNextRequest();web.handleClient();vTaskDelay(pdMS_TO_TICKS(10));}
}
static int request(const String& path,const char* method,const String& body,String& response,File* audio=nullptr){
 if(WiFi.status()!=WL_CONNECTED)return -1;
 HTTPClient http;NetworkClientSecure tls;NetworkClient plain;
 // HTTP is available for the family's local LAN demo; public servers use verified TLS.
 if(serverUrl.startsWith("https://")){if(time(nullptr)<1700000000)return -2;tls.setCACert(TRUST_ROOTS);tls.setHandshakeTimeout(4);if(!http.begin(tls,serverUrl+"/api/device/"+deviceCode+path))return -3;}
 else if(serverUrl.startsWith("http://")){if(!http.begin(plain,serverUrl+"/api/device/"+deviceCode+path))return -3;}else return -3;
 http.setConnectTimeout(2000);http.setTimeout(2500);http.setReuse(false);
 http.addHeader("Content-Type",audio?"audio/wav":"application/json");
 int code=audio?http.sendRequest(method,audio,audio->size()):http.sendRequest(method,(uint8_t*)body.c_str(),body.length());
 if(code>0){if(http.getSize()>20000){http.end();return -4;}response=http.getString();}
 http.end();return code;
}
static bool journeyArchiveConfirmed(int status,const String& response,const std::string& eventId){
 if(status!=200)return false;JsonDocument doc;if(deserializeJson(doc,response))return false;
 return doc["eventId"].is<const char*>()&&doc["eventId"].as<std::string>()==eventId;
}
static bool uploadNextJourneyEvent(){
 StoredJourneyEvent pending;bool found=false;
 xSemaphoreTake(journeyLock,portMAX_DELAY);
 for(std::size_t i=0;i<journey.size;i++)if(!journey.events[i].uploaded){pending=journey.events[i];found=true;break;}
 xSemaphoreGive(journeyLock);if(!found)return false;
 JsonDocument doc;journeyEventJson(pending,doc.to<JsonObject>());String body,answer;serializeJson(doc,body);
 int status=request("/journey/events","POST",body,answer);
 bool archived=JourneySyncLogic::uploadAccepted(status,journeyArchiveConfirmed(status,answer,pending.event.eventId));
 if(archived){xSemaphoreTake(journeyLock,portMAX_DELAY);journey.markUploaded(pending.event.eventId);xSemaphoreGive(journeyLock);}
 return archived;
}
static bool journeyPendingUnsafe(){for(std::size_t i=0;i<journey.size;i++)if(!journey.events[i].uploaded)return true;return false;}
static bool journeyNeedsUpload(){
 xSemaphoreTake(journeyLock,portMAX_DELAY);bool pending=journeyPendingUnsafe();xSemaphoreGive(journeyLock);return pending;
}
static void fetchJourneyCard(){
 xSemaphoreTake(journeyLock,portMAX_DELAY);bool allowed=JourneySyncLogic::cardFetchAllowed(journey.state.phase,journeyPendingUnsafe());xSemaphoreGive(journeyLock);
 // Re-check under the lock; a local button press during GET always wins below.
 if(!allowed)return;String answer;if(request("/journey","GET","",answer)!=200)return;JsonDocument doc;
 if(deserializeJson(doc,answer)||!doc["card"]["resolved"].is<bool>()||!doc["card"]["resolved"]||!doc["card"]["title"].is<const char*>()||!doc["card"]["body"].is<const char*>())return;
 String title=doc["card"]["title"].as<String>(),body=doc["card"]["body"].as<String>();if(title.length()>180||body.length()>1200)return;
 xSemaphoreTake(journeyLock,portMAX_DELAY);
 bool updated=false;
 if(JourneySyncLogic::cardFetchAllowed(journey.state.phase,journeyPendingUnsafe())){updated=!remoteJourneyReady||remoteJourneyTitle!=title||remoteJourneyBody!=body;remoteJourneyTitle=title;remoteJourneyBody=body;remoteJourneyReady=true;}
 xSemaphoreGive(journeyLock);if(updated){Action a{};strlcpy(a.action,"journey",sizeof(a.action));if(xQueueSend(actions,&a,0)!=pdTRUE){xSemaphoreTake(journeyLock,portMAX_DELAY);remoteJourneyReady=false;xSemaphoreGive(journeyLock);}}
}
static void fetchTask(){
 String answer;int status=request("/task","GET","",answer);if(status!=200)return;JsonDocument d;
 if(deserializeJson(d,answer)||d["schema"]!="nature-atom.task.v1"||d["pages"].size()!=3||!d["id"].is<String>())return;
 xSemaphoreTake(stateLock,portMAX_DELAY);
 bool same=taskDoc["id"].as<String>()==d["id"].as<String>();
 // 换 pack 绝不触碰 outbox；录音自动回传留存，无确认门（M16）。
 bool ok=same||saveJson("/task.json",d);if(ok&&!same)taskDoc=d;
 xSemaphoreGive(stateLock);
 if(ok&&!same)refreshCards(); // v14：新包带 stackCards 时刷新卡池（give 之后调用，避免锁内重入）
 if(ok){JsonDocument ack;ack["taskId"]=d["id"];ack["stored"]=true;String s;serializeJson(ack,s);request("/ack","POST",s,answer);if(!same){Action a{};strlcpy(a.action,"read",sizeof(a.action));xQueueSend(actions,&a,0);}}
}
static void uploadOutbox(){
 JsonDocument copy;xSemaphoreTake(stateLock,portMAX_DELAY);copy=outbox;xSemaphoreGive(stateLock);
 for(JsonObject item:copy.as<JsonArray>()){
  String id=item["eventId"].as<String>(),phase=item["status"].as<String>(),answer;int status;
  // M16：录音自动回传、自动留存，无确认门。recorded→POST wav→uploaded；
  // uploaded→GET meta：404（服务端过期清理）→回退 recorded 下轮重传；200 保持。
  // 本地 WAV 绝不 prune——家庭录音红线，服务端 TTL 清理不应连录音一起删。
  if(phase=="recorded"){
   File wav=LittleFS.open(item["path"].as<String>(),"r");if(!wav)continue;status=request("/audio/"+id,"POST","",answer,&wav);wav.close();
   if(status!=200&&status!=202)continue;
   xSemaphoreTake(stateLock,portMAX_DELAY);for(JsonObject entry:outbox.as<JsonArray>())if(entry["eventId"]==id){entry["status"]="uploaded";saveJson("/outbox.json",outbox);}xSemaphoreGive(stateLock);
   phase="uploaded";
  }
  if(phase=="uploaded"){
   status=request("/audio/"+id,"GET","",answer);
   if(status==404){xSemaphoreTake(stateLock,portMAX_DELAY);for(JsonObject entry:outbox.as<JsonArray>())if(entry["eventId"]==id){entry["status"]="recorded";saveJson("/outbox.json",outbox);}xSemaphoreGive(stateLock);}
  }
 }
}
void networkTask(void*){
 // v11 配网门：prov 标记（BOOT 按住6秒写入）或未配置 → SoftAP 门户；已配置 → 正常 STA 循环。
 if(prefs.getBool("prov",false)||wifiSsid.isEmpty()||deviceCode.length()!=32){
  Serial.println(prefs.getBool("prov",false)?"PROVISION flag set; starting portal":"Not configured; starting provisioning portal (phone hotspot supported)");
  provisioningPortal();return;
 }
 cursor=prefs.getString("cmdCode")==deviceCode?prefs.getUInt("cmdSeq",0):0;
 WiFi.mode(WIFI_STA);WiFi.begin(wifiSsid.c_str(),wifiPassword.c_str());WiFi.setSleep(false);
 // MAC 崩溃诊断：RSSI 实测 -83~-85dBm（弱信号）→ACK 失败→retry 耗尽触发闭源库 LoadProhibited。
 // 实验1 降 TX 功率无效（5min 5 崩）已回退；实验2＝静止降请求频率减少 retry 暴露面。
 configTime(0,0,"time.cloudflare.com","pool.ntp.org");
 // v10 状态卡：NTP 同步后日期按北京时间显示（configTime 偏移 0，需显式时区；只影响 localtime 显示）
 setenv("TZ","CST-8",1);tzset();
 bool receivedTask=false;uint32_t retry=0,lastTask=0,lastUpload=0,lastMotion=0,lastCmd=0,lastJourney=0,lastJourneyCard=0;
 while(true){
  if(WiFi.status()!=WL_CONNECTED){if(millis()-retry>15000){WiFi.reconnect();retry=millis();}vTaskDelay(pdMS_TO_TICKS(500));continue;}
  static bool rssiLogged=false;if(!rssiLogged){rssiLogged=true;Serial.printf("WIFI rssi=%d ch=%d\n",WiFi.RSSI(),WiFi.channel());}
  String answer;if(!receivedTask||millis()-lastTask>30000){fetchTask();receivedTask=true;lastTask=millis();}
  xSemaphoreTake(motionLock,portMAX_DELAY);auto m=motion.snapshot(millis());String currentRun=runId;xSemaphoreGive(motionLock);
  // MAC 层崩溃缓解：运动时保持 250ms 实时遥测；静止时降到 10s、指令轮询 3s、上传 20s。
  // 原 8 次/秒 TLS 握手集中触发 lmacProcessAckTimeout/rcReachRetryLimit（闭源 WiFi 库）；
  // 弱信号（RSSI≈-85dBm）下静止 2.8 req/s 仍约每分钟崩一次，故再降一个数量级。
  bool active=m.phase==MotionEngine::RUNNING||m.phase==MotionEngine::CALIBRATING;
  if(millis()-lastMotion>(active?250u:10000u)){
   JsonDocument d;d["bootId"]=bootId;d["seq"]=++telemetrySeq;d["runId"]=currentRun;d["phase"]=MotionEngine::phaseName(m.phase);d["strokes"]=m.strokes;d["cadence"]=m.cadence;d["gameSpeed"]=m.speed;d["progress"]=m.progress;d["peakKmh"]=m.peakKmh;String body;serializeJson(d,body);int st=request("/motion","POST",body,answer);
   if(st==404){Serial.println("PAIR expired or server restarted; offline records retained");vTaskDelay(pdMS_TO_TICKS(5000));continue;}
   lastMotion=millis();
  }
  if(millis()-lastCmd>3000){
   if(request("/commands?after="+String(cursor),"GET","",answer)==200){JsonDocument cmds;if(!deserializeJson(cmds,answer)){uint32_t before=cursor;
    bool delivered=true;for(JsonObject c:cmds["commands"].as<JsonArray>()){Action a{};strlcpy(a.action,c["action"]|"",sizeof(a.action));strlcpy(a.run,c["runId"]|"",sizeof(a.run));if(xQueueSend(actions,&a,0)==pdTRUE)cursor=c["seq"];else{delivered=false;break;}}
    if(delivered)cursor=std::max(cursor,cmds["cursor"].as<uint32_t>());if(cursor!=before){prefs.putString("cmdCode",deviceCode);prefs.putUInt("cmdSeq",cursor);}
   }}
   lastCmd=millis();
  }
  if(millis()-lastJourney>3000){
   // Preserve local order: started is confirmed before its terminal event. Two bounded posts
   // let a just-finished run drain without monopolizing task/audio/motion traffic.
   if(uploadNextJourneyEvent())uploadNextJourneyEvent();
   if(!journeyNeedsUpload()&&millis()-lastJourneyCard>10000){fetchJourneyCard();lastJourneyCard=millis();}
   lastJourney=millis();
  }
  // Upload audio only while not moving: slow uploads must not stall live telemetry.
  if(!active&&millis()-lastUpload>20000){uploadOutbox();lastUpload=millis();}
  vTaskDelay(pdMS_TO_TICKS(250));
 }
}
