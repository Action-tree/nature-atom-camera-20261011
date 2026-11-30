export const COMPARISONS={
 'heron-meal-ratio':{
  id:'heron-meal-ratio',kind:'ratio',nodeId:'n5',toNodeId:'n17',
  title:'一口能吃多大？',subject:'大蓝鹭',
  invitation:'另一种鸟，一口能吞下多大的鱼？',
  explanation:'家庭共读里，约 3 公斤的大蓝鹭能整条吞下约 0.5 公斤的鱼。我们只把这个 1/6 的身体比例拿来想象，不把它套成所有鸟或人的本领。',
  sourceIds:['book','freenote'],verification:'family_reading',inputAdapter:'browser_choice',
  safety:'只做纸上比例想象，不进行真实进食挑战，不吞食、不称重食物，也不评价孩子的身体。',
  base:{animalMassKg:3,foodMassKg:.5},
  buckets:[
   {id:'bucket-12',bodyMassKg:12,label:'按 12 公斤想象'},
   {id:'bucket-24',bodyMassKg:24,label:'按 24 公斤想象'},
   {id:'bucket-48',bodyMassKg:48,label:'按 48 公斤想象'}
  ]
 }
};
export function comparisonById(id){return Object.hasOwn(COMPARISONS,id)?COMPARISONS[id]:null;}
export function comparisonResult(gameId,bucketId){
 const g=comparisonById(gameId);if(!g||g.kind!=='ratio')return null;
 const bucket=g.buckets.find(b=>b.id===bucketId);if(!bucket)return null;
 const ratio=g.base.foodMassKg/g.base.animalMassKg;
 return {comparisonId:g.id,kind:g.kind,bucketId:bucket.id,bodyMassKg:bucket.bodyMassKg,
  foodEquivalentKg:Number((bucket.bodyMassKg*ratio).toFixed(2)),ratio,unit:'kg',
  truth:'fiction',sourceIds:[...g.sourceIds],verification:g.verification};
}
export function comparisonReply(result){
 if(!result||result.kind!=='ratio')return '';
 return `刚才选的是约 ${result.bodyMassKg} 公斤；按大蓝鹭这次的 1/6 比例，相当于约 ${result.foodEquivalentKg} 公斤食物。这是纸上比例想象，不是真实进食。`;
}
