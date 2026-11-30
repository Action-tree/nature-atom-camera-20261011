#include "Board.h"
#include <Wire.h>
#include <SensorQMI8658.hpp>
static SensorQMI8658 qmi;
MotionEngine motion;SemaphoreHandle_t motionLock;bool imuReady=false;
static TiltTracker tilt; // M24 感应飞行：开机标定屏幕法线，输出俯仰 f∈[-1,1]
static ShakeTracker shake; // v15 摇一摇出图：与 tilt 同一 20ms 采样流
// v15 摇一摇触发旗：sensorTask 锁内置位，readShake 读走即清（定义须在 sensorTask 之前）
static bool shakeFlag=false;
float readTilt(){xSemaphoreTake(motionLock,portMAX_DELAY);float v=tilt.value();xSemaphoreGive(motionLock);return v;}
MotionEngine::Snapshot readMotion(){xSemaphoreTake(motionLock,portMAX_DELAY);auto s=motion.snapshot(millis());xSemaphoreGive(motionLock);return s;}
// v12 掠海动作判定：陀螺角速度幅值低通（°/s），平飞/原地转圈时持续抬升，静止时回落。
static float spinAvg=0;
float readSpin(){xSemaphoreTake(motionLock,portMAX_DELAY);float v=spinAvg;xSemaphoreGive(motionLock);return v;}
bool initSensors(){
 motionLock=xSemaphoreCreateMutex();
 if(!qmi.begin(Wire,QMI8658_H_SLAVE_ADDRESS,41,42)&&!qmi.begin(Wire,QMI8658_L_SLAVE_ADDRESS,41,42))return false;
 qmi.configAccelerometer(SensorQMI8658::ACC_RANGE_4G,SensorQMI8658::ACC_ODR_125Hz,SensorQMI8658::LPF_MODE_3);
 qmi.configGyroscope(SensorQMI8658::GYR_RANGE_512DPS,SensorQMI8658::GYR_ODR_112_1Hz,SensorQMI8658::LPF_MODE_3);
 qmi.enableGyroscope();qmi.enableAccelerometer();imuReady=true;return true;
}
void sensorTask(void*){IMUdata a,g;TickType_t tick=xTaskGetTickCount();uint32_t last=millis();while(true){if(imuReady&&qmi.getDataReady()&&qmi.getAccelerometer(a.x,a.y,a.z)&&qmi.getGyroscope(g.x,g.y,g.z)){last=millis();xSemaphoreTake(motionLock,portMAX_DELAY);motion.sample(g.x,g.y,g.z,sqrtf(a.x*a.x+a.y*a.y+a.z*a.z),last);tilt.sample(a.x,a.y,a.z);if(shake.feed(a.x,a.y,a.z))shakeFlag=true;float gm=sqrtf(g.x*g.x+g.y*g.y+g.z*g.z);spinAvg=0.92f*spinAvg+0.08f*gm;xSemaphoreGive(motionLock);}else if(millis()-last>2000){xSemaphoreTake(motionLock,portMAX_DELAY);motion.fault();spinAvg=0;xSemaphoreGive(motionLock);}vTaskDelayUntil(&tick,pdMS_TO_TICKS(20));}}
// v15 摇一摇：读走一次触发即清除，避免同一次甩动重复出图
bool readShake(){xSemaphoreTake(motionLock,portMAX_DELAY);bool v=shakeFlag;shakeFlag=false;xSemaphoreGive(motionLock);return v;}
