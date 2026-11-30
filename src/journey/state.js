import {applyJourneyEvent,initialJourney} from './engine.js';

export function applyStateJourneyEvent(state,event){
 const before=state.journey||initialJourney(),journey=applyJourneyEvent(before,event);
 if(journey===before)return {state,accepted:false};
 const moved=journey.currentNodeId!==before.currentNodeId,eventId=journey.lastDecision?.basedOnEventIds?.[0];
 const chain=moved?{...state.chain,current:journey.currentNodeId,
  opened:[...new Set([...(state.chain?.opened||[]),journey.currentNodeId])],
  path:[...new Set([...(state.chain?.path||[]),journey.currentNodeId])],lastJourneyEventId:eventId}:state.chain;
 return {state:{...state,journey,chain},accepted:true};
}
