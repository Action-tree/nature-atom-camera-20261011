#include "Journey.h"

namespace {
constexpr const char* PATH="/journey-board.json";
constexpr const char* SCHEMA="nature-atom.board-journey.v1";
std::string text(JsonVariantConst value){return value.is<const char*>()?value.as<std::string>():"";}
void timestamp(JourneyLogic::Event& event){event.occurredAt="board-ms:"+std::to_string(millis());}
bool readEvent(JsonObjectConst in,StoredJourneyEvent& stored){
 if(in["schema"]!="nature-atom.activity-event.v1"||in["journeyId"]!="arctic-tern-home"||in["source"]!="board_choice"||in["nodeId"]!="n5"||in["gameId"]!="heron-meal-ratio")return false;
 auto& e=stored.event;e.eventId=text(in["eventId"]);e.runId=text(in["runId"]);e.parentEventId=text(in["parentEventId"]);e.semantic=text(in["semantic"]);e.truth=text(in["truth"]);e.bucketId=text(in["payload"]["bucketId"]);e.occurredAt=text(in["occurredAt"]);
 stored.uploaded=in["uploaded"]|false;
 return !e.eventId.empty()&&!e.runId.empty()&&e.occurredAt.rfind("board-ms:",0)==0;
}
}

Journey journey;
void journeyEventJson(const StoredJourneyEvent& stored,JsonObject out){
 const auto& e=stored.event;out["schema"]="nature-atom.activity-event.v1";out["eventId"]=e.eventId;out["journeyId"]="arctic-tern-home";out["nodeId"]=e.nodeId;out["gameId"]=e.gameId;out["runId"]=e.runId;
 if(e.parentEventId.empty())out["parentEventId"]=nullptr;else out["parentEventId"]=e.parentEventId;
 out["source"]=e.source;out["semantic"]=e.semantic;out["truth"]=e.truth;out["occurredAt"]=e.occurredAt;
 auto payload=out["payload"].to<JsonObject>();if(e.semantic=="finished"){payload["comparisonId"]=e.gameId;payload["bucketId"]=e.bucketId;}
}
bool Journey::save(){
 JsonDocument doc;doc["schema"]=SCHEMA;auto items=doc["events"].to<JsonArray>();
 for(std::size_t i=0;i<size;i++){auto item=items.add<JsonObject>();journeyEventJson(events[i],item);item["uploaded"]=events[i].uploaded;}
 if(doc.overflowed()){JourneyLogic::noteSave(state,false);return false;}
 bool ok=saveJson(PATH,doc);JourneyLogic::noteSave(state,ok);return ok;
}
bool Journey::append(const JourneyLogic::Event& event){
 if(size>=events.size()){JourneyLogic::noteSave(state,false);return false;}events[size++]={event,false};save();return true;
}
void Journey::begin(){
 state={};size=0;
 if(!storageReady){state.storageError=true;return;}
 if(!LittleFS.exists(PATH))return;
 JsonDocument doc;if(!loadJson(PATH,doc)||doc["schema"]!=SCHEMA||!doc["events"].is<JsonArray>()||doc["events"].size()>events.size()){state.storageError=true;return;}
 JourneyLogic::State restored{};static std::array<StoredJourneyEvent,64> loaded{};
 // Reset one event at a time to avoid a whole-array temporary on the task stack.
 for(auto& item:loaded)item=StoredJourneyEvent{};
 std::size_t count=0;
 for(JsonObjectConst item:doc["events"].as<JsonArray>()){
  StoredJourneyEvent stored;if(!readEvent(item,stored)||!JourneyLogic::replay(restored,stored.event)){state={};state.storageError=true;size=0;return;}
  loaded[count++]=stored;
 }
 events=loaded;size=count;state=restored;
}
bool Journey::start(const std::string& runId,const std::string& eventId){
 if(!JourneyLogic::start(state,runId,eventId))return false;auto event=JourneyLogic::event(state,eventId,"started");timestamp(event);return append(event);
}
bool Journey::choose(int index){return JourneyLogic::choose(state,index);}
JourneyLogic::Result Journey::finish(const std::string& eventId){
 auto result=JourneyLogic::finish(state,eventId);if(result.ok){auto event=JourneyLogic::event(state,eventId,"finished");timestamp(event);append(event);}return result;
}
JourneyLogic::Result Journey::skip(const std::string& eventId){
 auto result=JourneyLogic::skip(state,eventId);if(result.ok){auto event=JourneyLogic::event(state,eventId,"skipped");timestamp(event);append(event);}return result;
}
bool Journey::rest(){return JourneyLogic::rest(state);}
bool Journey::markUploaded(const std::string& eventId){
 if(eventId.empty())return false;
 for(std::size_t i=0;i<size;i++){auto& stored=events[i];if(stored.event.eventId==eventId){if(stored.uploaded)return true;stored.uploaded=true;if(save())return true;stored.uploaded=false;return false;}}
 return false;
}
