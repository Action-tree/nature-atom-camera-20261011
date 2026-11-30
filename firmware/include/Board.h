#pragma once
#include <Arduino.h>
#include <ArduinoJson.h>
#include <LittleFS.h>
#include "MotionEngine.h"
#include "Tilt.h"
#include "Shake.h" // v15：windCardForDay（main）与 ShakeTracker（Sensors）共用
constexpr int PIN_UP=4,PIN_OK=5,PIN_DOWN=6,PIN_BOOT=0;
// 固件版本标注（v9）：READY 串口行 + 开屏卡/故事页 footer 右下角都带此值；
// 每次烧录升级递增，docs/firmware-versions.md 登记表按版本记录 sha/日期/变更/回滚方法。
constexpr const char* FW_VERSION="v15"; // v15：摇一摇出图（ShakeTracker 接线＋WindArt.h 今日风卡屏 kind=12）
extern MotionEngine motion;
extern SemaphoreHandle_t motionLock;
extern bool storageReady,imuReady,audioReady;
extern String bootId,runId;
MotionEngine::Snapshot readMotion();
float readTilt(); // 六轴俯仰分档值 f∈[-1,1]（+1 屏幕朝天 / 0 平握 / -1 屏幕朝地）
float readSpin(); // v12 掠海动作判定：陀螺角速度低通（°/s），平飞/转圈持续抬升
bool readShake(); // v15 摇一摇出图：|a|>1.5g 连续≥3样本，读走即清除
void windScreen(int idx); // v15：今日风卡整幅图屏（Frame kind=12）
void screen(const String& title,const String& body,const String& footer="上下翻页  中键确认  BOOT返回");
void mapScreen(int sel); // v13：去 part（fact 整条一屏，拨杆＝切旗标）
void detailScreen(int sel); // M24b 故事详情页：中键进入（图文＋阅读全文），BOOT 返回上一级
void flightScreen(int sel,int tier); // M24 感应飞行（v12 定版）：0仰拍 2掠海 3俯拍（1＝平握回故事页）
void stackScreen(int sel);
void popScreen(int charIdx);
void outdoorScreen(int sel); // v12 户外模式菜单壳：字堆界面 BOOT 进入（自然观察/集体玩耍/户外手账）
const char* outdoorItem(int i); // v12 菜单项名（供 main 占位页标题复用，单一事实源在 Display.cpp）
void journeyScreen(const String& title,const String& body,const String& footer,uint8_t state);
void statusScreen(const String& title,const String& body,const String& footer); // v10 状态卡（kind=10）：BOOT 长按＝电源键语义
void redrawScreen();
void initDisplay();
bool initSensors();
void sensorTask(void*);
bool initAudio();
bool captureWav(const char* path,unsigned seconds=8);
bool saveJson(const char* path,const JsonDocument& doc);
bool loadJson(const char* path,JsonDocument& doc);
