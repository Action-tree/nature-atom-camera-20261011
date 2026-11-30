#pragma once
#include <cmath>
#include <cstdint>
// M24 感应飞行（用户批注 2026-11-21）：倾斜与航向的核心交互耦合板上 QMI8658 六轴，
// 算法解耦、离线可用、不占按键；上下拨杆恒定只切航段。
// 便携 C++11。开机用第一段稳定重力方向标定"屏幕法线"，之后输出 f∈[-1,1]：
// f≈+1 屏幕朝天（平放/举过头顶）、f≈0 屏幕竖直（平握阅读）、f≈-1 屏幕朝地（翻到胸前）。
// 只取幅值接近 1g 的样本（重力方向），摆臂/甩动不污染姿态；低通使换屏需要 1–2 秒稳态。
class TiltTracker {
public:
 void reset(){n=0;fx=fy=fz=0;f=0;ready=false;}
 void sample(float ax,float ay,float az){
  if(!std::isfinite(ax)||!std::isfinite(ay)||!std::isfinite(az))return;
  const float mag=std::sqrt(ax*ax+ay*ay+az*az);
  if(mag<0.6f||mag>1.4f)return; // 只认重力：摆臂/甩动幅值远离 1g，直接丢弃
  const float x=ax/mag,y=ay/mag,z=az/mag;
  if(!ready){
   fx+=x;fy+=y;fz+=z;
   if(++n>=25){const float m=std::sqrt(fx*fx+fy*fy+fz*fz);
    if(m>0.01f){sx=fx/m;sy=fy/m;sz=fz/m;ready=true;}else{n=0;fx=fy=fz=0;}}
   return;}
  float raw=x*sx+y*sy+z*sz;
  if(raw>1)raw=1;if(raw<-1)raw=-1;
  f=.85f*f+.15f*raw;}
 float value()const{return f;}
 bool calibrated()const{return ready;}
private:
 float fx=0,fy=0,fz=0,sx=0,sy=0,sz=0,f=0;int n=0;bool ready=false;
};
// v12 四档姿态（用户批注 2026-11-21：手持面对屏幕仰着看＝仰拍，平放桌面＝俯拍，正好反了；低空掠海
// 不再靠压低角度触发，改为板面接近水平＋持续转动（平飞/原地转圈，陀螺低通 spin>60°/s）时出现）：
// 0 仰拍飞鸟（屏幕朝上仰着、未放平）  1 故事页（竖直平握与中间角，保持原阅读位）  2 低空掠海（近水平＋动作）
// 3 俯拍海面（接近水平静止＝相机朝下；屏幕朝地压到很陡也归此档，沿用原俯冲内容）
inline int flightTier(float f,float spin=0){return f>0.85f?(spin>60?2:3):f>0.3f?0:f<-0.7f?3:1;}
