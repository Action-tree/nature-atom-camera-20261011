#pragma once
#include "JourneyLogic.h"
#include <string>

namespace JourneyScreen {
enum class FrameKind{Resting,Invitation,Playing,Resolved,Offline,StorageError};
enum class Button{Up,Ok,Down};
enum class Action{None,Start,Previous,Next,Finish,Stack};
struct Frame{int kind{7};FrameKind state{FrameKind::Invitation};std::string title,body,footer;};
inline Frame frame(const JourneyLogic::State& state,bool online,bool resting=false){
 Frame out;
 if(state.storageError||state.saveError){
  out.state=FrameKind::StorageError;out.title="结果还留在屏幕上";out.body="存储不足，本次只留在屏幕上。原有录音与旅程记录没有被清理。";out.footer="存储不足｜中键字堆";return out;
 }
 if(state.phase==JourneyLogic::Phase::Resolved){
  static constexpr int weight[]{12,24,48},food[]{2,4,8};int i=state.bucketIndex;
  out.state=online?FrameKind::Resolved:FrameKind::Offline;out.title="冰下的磷虾";
  out.body="约 "+std::to_string(weight[i])+" 公斤 → 约 "+std::to_string(food[i])+" 公斤食物；纸上比例想象，不是真实进食";
  out.footer=online?"中键字堆":"离线·结果已保存｜中键字堆";return out;
 }
 if(state.phase==JourneyLogic::Phase::Playing){
  static constexpr int weight[]{12,24,48};out.state=FrameKind::Playing;out.title="一家人的体重，换成食物";
  out.body="大蓝鹭约 3 公斤，能吞下约 0.5 公斤的鱼。假如你们约 "+std::to_string(weight[state.bucketIndex])+" 公斤，按同样的纸上比例想象，会是多少？不是真实进食。";
  out.footer="上下选择｜中键想象";return out;
 }
 out.state=resting?FrameKind::Resting:FrameKind::Invitation;out.title=resting?"燕鸥的旅途还在这里":"怎样抓到一条鱼";
 out.body=resting?"上次的想象还留着。中键加入这次自然比较，下键回字堆。":"大蓝鹭一口能吞下多大的鱼？选一个家庭体重档位，做纸上比例想象。";
 out.footer=resting?"中键回来｜下键字堆":"中键加入｜下键字堆";return out;
}
inline Action button(const JourneyLogic::State& state,Button key){
 if(state.phase==JourneyLogic::Phase::Resolved)return key==Button::Ok?Action::Stack:Action::None;
 if(state.phase==JourneyLogic::Phase::Playing){
  if(key==Button::Ok)return Action::Finish;
  if(key==Button::Up)return Action::Previous;
  if(key==Button::Down)return Action::Next;
  return Action::None;
 }
 if(key==Button::Ok)return Action::Start;
 if(key==Button::Down)return Action::Stack;
 return Action::None;
}
}
