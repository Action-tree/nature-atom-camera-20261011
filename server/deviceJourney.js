import {initialJourney,applyJourneyEvent,currentJourneyCard,validJourney} from '../src/journey/engine.js';
import {saveQueues} from './queueStore.js';

export function queueJourney(queue){
 if(queue.journey===undefined)queue.journey=initialJourney();
 return validJourney(queue.journey)?queue.journey:null;
}

export function acceptQueueJourneyEvent(queue,input){
 const before=queueJourney(queue);
 if(!before)return {accepted:false,duplicate:false,persisted:false,error:'invalid_journey',journey:null,card:null};
 const duplicate=before.events.some(event=>event.eventId===input?.eventId);
 const event=duplicate?input:{...input,receivedAt:new Date().toISOString()};
 const journey=applyJourneyEvent(before,event);
 const accepted=journey!==before;
 if(accepted){
  queue.journey=journey;
  if(!saveQueues()){
   queue.journey=before;
   return {accepted:false,duplicate:false,persisted:false,error:'persistence_failed',journey:before,card:currentJourneyCard(before)};
  }
 }
 return {accepted,duplicate,persisted:true,journey,card:currentJourneyCard(journey)};
}
