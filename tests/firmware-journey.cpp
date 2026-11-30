#include "JourneyLogic.h"
#include <cassert>
#include <string>

int main(){
 JourneyLogic::State s{};
 assert(s.phase==JourneyLogic::Phase::Invitation);
 assert(s.nodeId=="n5" && s.eventCount==0);
 assert(JourneyLogic::start(s,"run-1","start-1"));
 assert(s.phase==JourneyLogic::Phase::Playing && s.eventCount==1);
 auto started=JourneyLogic::event(s,"start-1","started");
 assert(started.eventId=="start-1" && started.runId=="run-1");
 assert(started.parentEventId.empty() && started.source==std::string("board_choice"));
 assert(started.truth=="self_report" && started.bucketId.empty() && started.occurredAt.empty());
 assert(JourneyLogic::choose(s,1));
 auto r=JourneyLogic::finish(s,"finish-1");
 assert(r.ok && r.foodHundredthsKg==400 && r.toNodeId=="n17");
 assert(s.phase==JourneyLogic::Phase::Resolved && s.eventCount==2);
 auto finished=JourneyLogic::event(s,"finish-1","finished");
 assert(finished.parentEventId=="start-1" && finished.truth=="fiction");
 assert(finished.bucketId=="bucket-24" && finished.gameId==std::string("heron-meal-ratio"));
 auto before=s.eventCount;
 assert(!JourneyLogic::finish(s,"finish-1-late").ok);
 assert(s.eventCount==before);
 assert(!JourneyLogic::start(s,"run-late","start-late"));

 JourneyLogic::State skipped{};
 assert(JourneyLogic::start(skipped,"run-2","start-2"));
 auto skippedResult=JourneyLogic::skip(skipped,"skip-2");
 assert(skippedResult.ok && skipped.nodeId=="n5" && skipped.phase==JourneyLogic::Phase::Invitation);
 assert(skipped.eventCount==2 && !JourneyLogic::finish(skipped,"late-finish").ok);
 auto skippedEvent=JourneyLogic::event(skipped,"skip-2","skipped");
 assert(skippedEvent.runId=="run-2" && skippedEvent.parentEventId=="start-2");

 JourneyLogic::State unsaved{};
 JourneyLogic::start(unsaved,"run-unsaved","start-unsaved");JourneyLogic::choose(unsaved,1);
 auto unsavedResult=JourneyLogic::finish(unsaved,"finish-unsaved");JourneyLogic::noteSave(unsaved,false);
 assert(unsavedResult.ok && unsaved.phase==JourneyLogic::Phase::Resolved && unsaved.nodeId=="n17");
 assert(unsaved.saveError && unsaved.eventCount==2);

 JourneyLogic::State replayed{};
 auto replayStart=JourneyLogic::event(s,"start-1","started");
 replayStart.runId="run-replay";
 assert(JourneyLogic::replay(replayed,replayStart));
 assert(replayed.phase==JourneyLogic::Phase::Playing && replayed.runId=="run-replay");
 assert(replayed.startEventId=="start-1" && replayed.eventCount==1);
 assert(!JourneyLogic::replay(replayed,replayStart));
 assert(replayed.eventCount==1);
 auto falseStart=replayStart;falseStart.truth="sensor";
 JourneyLogic::State rejectedTruth{};assert(!JourneyLogic::replay(rejectedTruth,falseStart));
 auto prematureChoice=replayStart;prematureChoice.bucketId="bucket-48";
 JourneyLogic::State rejectedChoice{};assert(!JourneyLogic::replay(rejectedChoice,prematureChoice));

 JourneyLogic::State light{},heavy{};
 JourneyLogic::start(light,"run-light","start-light");JourneyLogic::choose(light,0);
 JourneyLogic::start(heavy,"run-heavy","start-heavy");JourneyLogic::choose(heavy,2);
 assert(JourneyLogic::finish(light,"finish-light").foodHundredthsKg==200);
 assert(JourneyLogic::finish(heavy,"finish-heavy").foodHundredthsKg==800);
 assert(!JourneyLogic::choose(heavy,3));

 // Rest is a screen transition, not a stored event. Reboot must replay consecutive runs.
 JourneyLogic::State secondRun=s;
 assert(JourneyLogic::rest(secondRun));
 assert(JourneyLogic::start(secondRun,"run-next","start-next"));
 auto nextStarted=JourneyLogic::event(secondRun,"start-next","started");
 assert(JourneyLogic::choose(secondRun,2));
 assert(JourneyLogic::finish(secondRun,"finish-next").ok);
 auto nextFinished=JourneyLogic::event(secondRun,"finish-next","finished");
 // Rejected next starts must preserve the complete previous result.
 auto rejectUnchanged=[](JourneyLogic::State state,const JourneyLogic::Event& e){
  const auto original=state;
  assert(!JourneyLogic::replay(state,e));
  assert(state.phase==original.phase && state.nodeId==original.nodeId);
  assert(state.runId==original.runId && state.startEventId==original.startEventId);
  assert(state.bucketId==original.bucketId && state.bucketIndex==original.bucketIndex);
  assert(state.eventCount==original.eventCount && state.eventIds==original.eventIds);
  assert(state.storageError==original.storageError && state.saveError==original.saveError);
 };
 for(int invalid=0;invalid<7;invalid++){
  auto bad=nextStarted;
  if(invalid==0)bad.eventId="start-1";
  if(invalid==1)bad.eventId="";
  if(invalid==2)bad.runId="";
  if(invalid==3)bad.parentEventId="start-1";
  if(invalid==4)bad.truth="sensor";
  if(invalid==5)bad.bucketId="bucket-48";
  if(invalid==6)bad.source="browser_game";
  rejectUnchanged(s,bad);
 }
 JourneyLogic::State full=s;
 while(full.eventCount<64)assert(JourneyLogic::record(full,"fill-"+std::to_string(full.eventCount)));
 rejectUnchanged(full,nextStarted);
 JourneyLogic::State alreadyPlaying{};
 assert(JourneyLogic::replay(alreadyPlaying,started));
 rejectUnchanged(alreadyPlaying,nextStarted);
 assert(!JourneyLogic::start(s,"run-next","start-next"));
 JourneyLogic::State restoredRuns{};
 for(const auto& e:{started,finished,nextStarted,nextFinished})assert(JourneyLogic::replay(restoredRuns,e));
 assert(restoredRuns.eventCount==4 && restoredRuns.runId=="run-next" && restoredRuns.bucketId=="bucket-48");
 assert(restoredRuns.phase==JourneyLogic::Phase::Resolved);
 return 0;
}
