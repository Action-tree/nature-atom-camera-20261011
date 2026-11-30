#pragma once
#include "JourneyLogic.h"
namespace JourneySyncLogic {
inline bool uploadAccepted(int status,bool archived){return status==200&&archived;}
inline bool cardFetchAllowed(JourneyLogic::Phase phase,bool hasPending){return phase!=JourneyLogic::Phase::Playing&&!hasPending;}
}
