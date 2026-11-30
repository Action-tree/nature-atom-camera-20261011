export function journeyMemoryRecords(journey){
 if(!journey)return [];
 return (journey.decisions||[]).map(decision=>{
  const eventId=decision.basedOnEventIds[0],event=journey.events.find(e=>e.eventId===eventId),p=decision.replyParams;
  return {id:`journey:${decision.decisionId}`,decisionId:decision.decisionId,eventId,runId:event?.runId||'',nodeId:decision.fromNodeId,
   speaker:'游戏记录',label:'自然比较 · 纸上想象',kind:'comparison',truth:p.truth,confirmed:true,at:decision.createdAt,
   quote:`纸上比例想象：约 ${p.bodyMassKg} 公斤，按大蓝鹭这次的 1/6 比例，相当于约 ${p.foodEquivalentKg} 公斤食物。`,
   echo:'这是比例想象，不是真实进食，也不是人的能力评价。这一局让旅程从捕食处境来到了磷虾食物网。',
   nextQuestion:'一只很小的磷虾，为什么会养活许多大动物？',sourceIds:p.sourceIds};
 });
}
