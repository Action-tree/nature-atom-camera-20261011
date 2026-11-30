// scripts/stack-cards-lib.mjs
// 「火」「云」卡面管线共享纯函数（P2，spec 2026-11-21-fire-cloud-content-pipeline-design.md §2/§6）。
// 校验预算为 promote 级（严于 chars.test.js 的站点级上限），超长即拒——错一句不上屏。
export const BUDGETS={name:6,imagine:30,fact:34,act:28,question:16};
export const COUNTS={fire:6,cloud:3}; // 与 CARD_COUNTS（固件）和 chars.test.js counts 同源，发布时必须维持

export function validateCard(c,char,seq,batchId){
 revalidateCard(c);
 return {...c,id:`${char}-${batchId}-${seq}`,char,status:'pending'};
}
// 二次校验：只验不改——保留候选原 id 与 status（promote 用于校对后可能被人工改过文案的卡）
export function revalidateCard(c){
 for(const k of ['name','imagine','fact','act','question'])
  if(typeof c[k]!=='string'||!c[k].trim())throw new Error(`缺字段 ${k}`);
 for(const [k,n] of Object.entries(BUDGETS))
  // 严格上界（>）：恰好等于预算值合规，超过才拒（spec：全角字符计数上界）。
  if(c[k].length>n)throw new Error(`${k} 超长（${c[k].length}>${n}）`);
 if(!Array.isArray(c.sources)||c.sources.length===0)throw new Error('sources 为空，不可溯源');
 return c;
}
export function approvedCards(all){return all.filter(c=>c&&c.status==='approved');}
export function toBoardChars(fireApproved,cloudApproved){
 const g=(ch,cs)=>({ch,cards:cs.map(c=>({name:c.name,imagine:c.imagine,fact:c.fact,question:c.question}))});
 return [g('火',fireApproved),g('云',cloudApproved)];
}
export function cardJsLine(constName,cards){
 // 输出单引号风格（与 src/chars.js 既有卡面一致；测试断言 id:'f1' 单引号）。
 // 换行先折叠为空格——跨行单引号串是语法错误。
 const q=s=>`'${String(s).replace(/\r?\n/g,' ').replace(/\\/g,'\\\\').replace(/'/g,"\\'")}'`;
 const body=cards.map(c=>`{id:${q(c.id)},name:${q(c.name)},imagine:${q(c.imagine)},fact:${q(c.fact)},act:${q(c.act)},question:${q(c.question)}}`).join(',\n ');
 return `export const ${constName}=[${body}\n];`;
}
export function rewriteCharsData(src,fireApproved,cloudApproved){
 const begin='// CARD-DATA-BEGIN',end='// CARD-DATA-END';
 const i=src.indexOf(begin),j=src.indexOf(end);
 if(i<0||j<0||j<i)throw new Error('src/chars.js 缺 CARD-DATA 标记对，拒绝重写');
 const inner=cardJsLine('FIRE_CARDS',fireApproved)+'\n'+cardJsLine('CLOUD_CARDS',cloudApproved)+'\n';
 return src.slice(0,i+begin.length)+'\n'+inner+src.slice(j);
}
// FreeNote 低敏批次三步门的最后一步（spec §4）：MCP 只读拉取→落 batch JSON→成人本机确认（confirmedByAdult）。
// 原始口述永不进批次文件；这里只收低敏标签与释义。
export function readCorpus(batch){
 if(!batch||batch.confirmedByAdult!==true)throw new Error('FreeNote 批次未经成人确认（confirmedByAdult!==true），拒读');
 if(!batch.id||!Array.isArray(batch.signals))throw new Error('批次缺 id/signals');
 const text=batch.signals.map(s=>`${s.tag}: ${s.note}`).join('\n').slice(0,800);
 return {id:batch.id,text};
}
