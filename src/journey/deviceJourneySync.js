export function missingJourneyEvents(localEvents,remoteJourney){
 if(!Array.isArray(remoteJourney?.events))return [];
 const ids=new Set(remoteJourney.events.map(event=>event.eventId));
 return (localEvents||[]).filter(event=>!ids.has(event.eventId)).slice(0,2);
}

export async function postJourneyEvent(code,event){
 const response=await fetch(`/api/device/${code}/journey/events`,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(event),
  signal:AbortSignal.timeout(2500)
 });
 if(!response.ok)throw Error('旅程暂未同步');
 return response.json();
}
