#include "JourneyScreen.h"
#include "JourneySyncLogic.h"
#include <cassert>
#include <string>

int main(){
 using namespace JourneyScreen;
 JourneyLogic::State state{};
 auto invitation=frame(state,false);assert(invitation.kind==7&&invitation.state==FrameKind::Invitation);
 assert(invitation.title=="怎样抓到一条鱼"&&invitation.body.find("大蓝鹭一口能吞下多大的鱼？")!=std::string::npos);
 auto resting=frame(state,false,true);assert(resting.state==FrameKind::Resting);
 assert(button(state,Button::Ok)==Action::Start&&button(state,Button::Down)==Action::Stack);
 assert(JourneyLogic::start(state,"run-1","start-1"));
 assert(button(state,Button::Down)==Action::Next);assert(JourneyLogic::choose(state,1));
 auto playing=frame(state,true);assert(playing.state==FrameKind::Playing&&playing.body.find("24 公斤")!=std::string::npos);
 assert(button(state,Button::Ok)==Action::Finish);
 auto result=JourneyLogic::finish(state,"finish-1");assert(result.ok);
 auto offline=frame(state,false);assert(offline.state==FrameKind::Offline);
 assert(offline.title=="冰下的磷虾"&&offline.body.find("约 24 公斤 → 约 4 公斤食物")!=std::string::npos);
 assert(offline.body.find("纸上比例想象，不是真实进食")!=std::string::npos&&offline.footer.find("离线·结果已保存")!=std::string::npos);
 assert(frame(state,true).state==FrameKind::Resolved);
 assert(JourneyLogic::rest(state)&&state.phase==JourneyLogic::Phase::Invitation&&state.nodeId=="n5");
 assert(JourneyLogic::start(state,"run-2","start-2")&&state.eventCount==3);
 assert(JourneyLogic::finish(state,"finish-2").ok&&state.eventCount==4);
 JourneyLogic::noteSave(state,false);auto failed=frame(state,true);
 assert(failed.state==FrameKind::StorageError&&failed.body.find("存储不足，本次只留在屏幕上")!=std::string::npos);
 assert(failed.body.find("已保存")==std::string::npos&&failed.footer.find("已保存")==std::string::npos);
 assert(!JourneySyncLogic::uploadAccepted(500,true)&&!JourneySyncLogic::uploadAccepted(200,false));
 assert(JourneySyncLogic::uploadAccepted(200,true));
 assert(!JourneySyncLogic::cardFetchAllowed(JourneyLogic::Phase::Playing,false));
 assert(!JourneySyncLogic::cardFetchAllowed(JourneyLogic::Phase::Resolved,true));
 assert(JourneySyncLogic::cardFetchAllowed(JourneyLogic::Phase::Resolved,false));
 return 0;
}
