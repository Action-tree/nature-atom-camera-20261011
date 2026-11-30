#pragma once
#include <cmath>
#include <cstdint>
// v15 摇一摇出图（spec 2026-11-22 阶段 2）：|a|>1.5g 连续 ≥3 样本（20ms 周期≈60ms 持续甩动）
// 才触发，触发即自复位防连响；普通摆臂幅值峰值约 2-3g 但非连续>1.5g 的稳态甩动也满足——
// 所以响应面收紧到 MAP/READER 两视图（main.cpp loop 内），ISLAND/飞行屏不抢交互。
// 便携 C++11，先例同 Tilt.h：算法与硬件解耦，g++ 可独立编译。
class ShakeTracker{
public:
 // 输入加速度三分量（单位 g，QMI8658 ACC_RANGE_4G）；返回 true＝本次样本凑满连续 3 个超阈样本。
 bool feed(float ax,float ay,float az){
  if(!std::isfinite(ax)||!std::isfinite(ay)||!std::isfinite(az)){run=0;return false;}
  const float m=std::sqrt(ax*ax+ay*ay+az*az);
  if(m>1.5f){if(++run>=3){run=0;return true;}}
  else run=0;
  return false;
 }
private:
 int run=0;
};
// 每日风卡：本地日期自 2026-11-22（北京时间）起的天数 mod 8，确定性可测试。
inline int windCardForDay(int days){return ((days%8)+8)%8;}
