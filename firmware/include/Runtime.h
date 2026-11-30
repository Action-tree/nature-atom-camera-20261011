#pragma once
#include "Board.h"
#include <Preferences.h>
extern SemaphoreHandle_t stateLock;
extern JsonDocument taskDoc,outbox;
extern QueueHandle_t actions;
extern Preferences prefs;
extern String serverUrl,deviceCode,wifiSsid,wifiPassword;
struct Action {char action[16];char run[80];};
void networkTask(void*);
void showReader();
void setStackMeta(int i,const char* ch,const char* py,const char* wh); // v14：字堆元数据注入（Display 同源化，Task 7 实现于 Display.cpp；本任务先声明）
void refreshCards(); // v14：taskDoc stackCards → 动态卡池（缺失回退内置常量，H19）
