#pragma once
#include "Board.h"
#include "JourneyLogic.h"
#include <array>

struct StoredJourneyEvent{
 JourneyLogic::Event event{};
 bool uploaded{false};
};
class Journey{
 public:
  JourneyLogic::State state{};
  std::array<StoredJourneyEvent,64> events{};
  std::size_t size{0};
  void begin();
  bool start(const std::string& runId,const std::string& eventId);
  bool choose(int index);
  JourneyLogic::Result finish(const std::string& eventId);
  JourneyLogic::Result skip(const std::string& eventId);
  bool rest();
  bool markUploaded(const std::string& eventId);
 private:
  bool append(const JourneyLogic::Event& event);
  bool save();
};
extern Journey journey;
extern SemaphoreHandle_t journeyLock;
extern String remoteJourneyTitle,remoteJourneyBody;
extern bool remoteJourneyReady;
void journeyEventJson(const StoredJourneyEvent& stored,JsonObject out);
