#include "Tilt.h"
#include <cassert>
#include <cmath>
#include <iostream>
// 用户批注（2026-11-21 v12 定版）：手持面对屏幕仰着看＝仰拍（跟老鸟一样），平放桌面＝俯拍，
// 正好反了——已按观看者视角重定四档。低空掠海不再靠压低角度，改为板面近水平＋持续转动
// （平飞/原地转圈，陀螺低通 spin>60°/s）。本测试锁定：开机标定、v12 四档映射、动作判定、甩动免疫、低通稳态。
int main(){
 // 开机标定：平放、屏幕朝天＝重力沿屏幕法线 → f≈+1；静止（spin=0）＝俯拍档
 TiltTracker t;t.reset();
 for(uint32_t ms=0;ms<1000;ms+=20)t.sample(0,0,1);
 assert(t.calibrated());
 assert(t.value()>0.9f&&flightTier(t.value(),0)==3);
 // 手持面对屏幕仰着看（未放平，屏幕法线与重力夹角约 37°）→ 仰拍档
 for(uint32_t ms=1000;ms<5000;ms+=20)t.sample(0.6f,0,0.8f);
 assert(t.value()>0.3f&&t.value()<=0.85f&&flightTier(t.value(),0)==0);
 // 平握阅读（屏幕竖直）→ f≈0（故事页）
 for(uint32_t ms=5000;ms<9000;ms+=20)t.sample(1,0,0);
 assert(std::fabs(t.value())<0.1f&&flightTier(t.value(),0)==1);
 // 快速翻到胸前低头（屏幕朝地）→ 俯拍档（沿用原俯冲内容）
 for(uint32_t ms=9000;ms<13000;ms+=20)t.sample(0.5f,0,-0.866f);
 assert(t.value()<-0.7f&&flightTier(t.value(),0)==3);
 // 掠海：板子放平（f≈+1）＋持续转动（spin>60°/s）→ 掠海档；同样姿态静止则仍是俯拍档
 for(uint32_t ms=13000;ms<17000;ms+=20)t.sample(0,0,1);
 assert(t.value()>0.85f);
 assert(flightTier(t.value(),0)==3);
 assert(flightTier(t.value(),80)==2);
 // 摆臂/甩动（幅值远离 1g）与 NaN 不污染姿态
 const float before=t.value();
 for(uint32_t ms=17000;ms<17200;ms+=20)t.sample(500,0,0);
 for(uint32_t ms=17200;ms<17400;ms+=20)t.sample(NAN,0,0);
 assert(std::fabs(t.value()-before)<0.01f);
 // 低通：换屏需要保持姿态 1–2 秒，单帧不跳档
 TiltTracker u;u.reset();
 for(uint32_t ms=0;ms<1000;ms+=20)u.sample(0,0,1);
 u.sample(0.6f,0,0.8f);
 assert(u.value()>0.6f);
 // v12 四档阈值边界（观看者视角；spin 严格大于 60 才算掠海动作）
 assert(flightTier(0.86f,0)==3&&flightTier(0.84f,0)==0);      // 平放静止＝俯拍，稍微仰起＝仰拍
 assert(flightTier(0.31f,0)==0&&flightTier(0.29f,0)==1);      // 仰拍下界
 assert(flightTier(-0.69f,0)==1&&flightTier(-0.71f,0)==3);    // 朝地陡角＝俯拍档
 assert(flightTier(1.0f,61)==2&&flightTier(1.0f,60)==3);      // 掠海动作门 spin>60°/s
 std::cout<<"Tilt: boot calibration, v12 tiers, spin gating, shake immunity, low-pass passed\n";
}
