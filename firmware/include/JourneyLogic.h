#pragma once
#include <array>
#include <cstddef>
#include <string>

namespace JourneyLogic {
enum class Phase{Invitation,Playing,Resolved};
struct State{
 Phase phase{Phase::Invitation};
 std::string nodeId{"n5"},runId,startEventId,bucketId{"bucket-12"};
 int bucketIndex{0},eventCount{0};
 bool storageError{false},saveError{false};
 std::array<std::string,64> eventIds{};
};
struct Result{
 bool ok{false};
 int foodHundredthsKg{0};
 std::string toNodeId{};
};
struct Event{
 std::string eventId,runId,parentEventId,semantic,truth,occurredAt;
 const char* source{"board_choice"};
 const char* nodeId{"n5"};
 const char* gameId{"heron-meal-ratio"};
 std::string bucketId;
};
inline bool seen(const State& s,const std::string& eventId){
 for(int i=0;i<s.eventCount;i++)if(s.eventIds[i]==eventId)return true;
 return false;
}
inline bool record(State& s,const std::string& eventId){
 if(eventId.empty()||seen(s,eventId)||s.eventCount>=static_cast<int>(s.eventIds.size()))return false;
 s.eventIds[static_cast<std::size_t>(s.eventCount++)]=eventId;return true;
}
inline bool start(State& s,const std::string& runId,const std::string& eventId){
 if(s.phase!=Phase::Invitation||s.nodeId!="n5"||runId.empty()||seen(s,eventId))return false;
 if(!record(s,eventId))return false;
 s.phase=Phase::Playing;s.runId=runId;s.startEventId=eventId;s.bucketIndex=0;s.bucketId="bucket-12";return true;
}
inline bool choose(State& s,int index){
 static constexpr const char* buckets[]{"bucket-12","bucket-24","bucket-48"};
 if(s.phase!=Phase::Playing||index<0||index>2)return false;
 s.bucketIndex=index;s.bucketId=buckets[index];return true;
}
inline Result finish(State& s,const std::string& eventId){
 static constexpr int food[]{200,400,800};
 if(s.phase!=Phase::Playing||seen(s,eventId))return {};
 if(!record(s,eventId))return {};
 s.phase=Phase::Resolved;s.nodeId="n17";
 return {true,food[s.bucketIndex],"n17"};
}
inline bool rest(State& s){
 if(s.phase!=Phase::Resolved)return false;
 s.phase=Phase::Invitation;s.nodeId="n5";s.bucketIndex=0;s.bucketId="bucket-12";return true;
}
inline Result skip(State& s,const std::string& eventId){
 if(s.phase!=Phase::Playing||seen(s,eventId))return {};
 if(!record(s,eventId))return {};
 s.phase=Phase::Invitation;s.nodeId="n5";
 return {true,0,"n5"};
}
inline void noteSave(State& s,bool ok){s.saveError=!ok;}
inline Event event(const State& s,const std::string& eventId,const std::string& semantic){
 Event e;e.eventId=eventId;e.runId=s.runId;e.semantic=semantic;
 e.parentEventId=semantic=="started"?"":s.startEventId;
 e.truth=semantic=="finished"?"fiction":"self_report";
 if(semantic=="finished")e.bucketId=s.bucketId;
 return e;
}
inline bool replay(State& s,const Event& e){
 if(e.source!=std::string("board_choice")||e.gameId!=std::string("heron-meal-ratio")||e.nodeId!=std::string("n5"))return false;
 if(e.semantic=="started"){
  if(!e.parentEventId.empty()||e.truth!="self_report"||!e.bucketId.empty()||e.runId.empty()||e.eventId.empty()||seen(s,e.eventId)||s.eventCount>=static_cast<int>(s.eventIds.size()))return false;
  // Rest is not persisted; a valid next start reconstructs that screen transition.
  if(s.phase==Phase::Resolved)rest(s);
  return start(s,e.runId,e.eventId);
 }
 if(s.phase!=Phase::Playing||s.runId!=e.runId||s.startEventId!=e.parentEventId)return false;
 if(e.semantic=="skipped")return e.truth==std::string("self_report")&&e.bucketId.empty()&&skip(s,e.eventId).ok;
 if(e.semantic!="finished"||e.truth!=std::string("fiction"))return false;
 int index=e.bucketId=="bucket-12"?0:e.bucketId=="bucket-24"?1:e.bucketId=="bucket-48"?2:-1;
 return index>=0&&choose(s,index)&&finish(s,e.eventId).ok;
}
}
