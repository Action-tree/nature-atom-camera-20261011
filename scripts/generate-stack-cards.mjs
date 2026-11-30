// 「火」「云」候选卡面生成器（P2 管线，spec §1/§3/§4）。
// 用法: node scripts/generate-stack-cards.mjs --corpus server/data/freenote-corpus/batch-YYYYMMDD.json [--fire 2] [--cloud 1]
// 读 server/.env AI_GATEWAY_*；候选写 server/data/card-candidates/{fire,cloud}.json（status=pending）。
// 校验全过才落盘——API 失败或超长不产半截候选（spec §8，管线不静默降级）。生成≠发布。
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {validateCard,readCorpus} from './stack-cards-lib.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
try{process.loadEnvFile(path.join(root,'server/.env'));}catch{}
const intArg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>=0?Math.max(0,parseInt(process.argv[i+1],10)||0):d;};

export function buildMessages(char,count,existingNames,corpusText){
 return [
  {role:'system',content:`你是"自然原子相机"亲子观鸟板字堆游戏的卡面写手。中文，面向6至9岁孩子与同行大人，主题字「${char}」，共写 ${count} 张全新卡面。
口吻规范：①imagine 用自然视角第一人称想象，去教育感、不说教；②fact 必须是可查证的自然事实或身边可观察现象，不伪造鸟种与数据；③act 是与大人一起安全完成的小动作，涉及火/热时保留"不点火、不触摸"类安全边界；④question 是观察/发现/对比式提问——基于卡面图像与主题引导孩子去发现、比较、思考，参照口吻如「等风变小，算不算聪明？」「哪种材料先被点亮？」；禁止幻想假设式提问（不写"如果……会怎样"类脱离现实的假设）；⑤可呼应语料信号里的季节/地点/兴趣，但不得虚构孩子的经历。
字段长度（全角计）：name≤6、imagine≤30、fact≤34、act≤28、question≤16。
红线：不逐字复制参考卡与语料原文；每张卡 sourceNote 写明依据（语料标签或常识事实类型）。
返回JSON {"cards":[{"name":"...","imagine":"...","fact":"...","act":"...","question":"...","sourceNote":"..."}]}。`},
  {role:'user',content:`主题字：${char}\n已有卡名（避免重复与换汤不换药）：${JSON.stringify(existingNames)}\nFreeNote 低敏语料信号（只吸收主题与兴趣，不复制原话）：\n${corpusText}\n请写 ${count} 张全新卡面。`}
 ];
}
export function parseAiCards(raw){
 const json=JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g,''));
 if(!Array.isArray(json.cards)||!json.cards.length)throw new Error('AI 返回 cards 非数组');
 return json.cards;
}
// base 以 /v1 或 /compatible-mode 结尾 → OpenAI 兼容端点（阿里云百炼 DashScope 等），直接拼 /chat/completions；
// 其余沿用 AI_GATEWAY 约定拼 /api/v1/chat/completions。
export function chatCompletionsUrl(base){
 const b=base.replace(/\/$/,'');
 return /\/(v1|compatible-mode)$/.test(b)?`${b}/chat/completions`:`${b}/api/v1/chat/completions`;
}
export function gatewayKey(){return process.env.AI_GATEWAY_API_KEY||process.env.DASHSCOPE_API_KEY;}
async function callAi(messages){
 const r=await fetch(chatCompletionsUrl(process.env.AI_GATEWAY_BASE_URL),{method:'POST',signal:AbortSignal.timeout(30000),
  headers:{'Content-Type':'application/json',Authorization:`Bearer ${gatewayKey()}`},
  body:JSON.stringify({model:process.env.NATURE_ATOM_MODEL||'openai/gpt-5.6-luna',max_tokens:1200,temperature:.6,response_format:{type:'json_object'},messages})});
 if(!r.ok)throw new Error(`AI_GATEWAY ${r.status}: ${await r.text()}`);
 const data=await r.json();
 return data.choices?.[0]?.message?.content||'';
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 if(!gatewayKey()||!process.env.AI_GATEWAY_BASE_URL){console.error('缺 AI_GATEWAY_BASE_URL 或 API Key（AI_GATEWAY_API_KEY/DASHSCOPE_API_KEY，server/.env）');process.exit(1);}
 const cp=process.argv[process.argv.indexOf('--corpus')+1];
 if(!cp){console.error('用法: node scripts/generate-stack-cards.mjs --corpus server/data/freenote-corpus/batch-X.json [--fire 2] [--cloud 1]');process.exit(1);}
 const corpus=readCorpus(JSON.parse(readFileSync(path.join(root,cp),'utf8')));
 const jobs=[['fire','火',intArg('fire',2)],['cloud','云',intArg('cloud',1)]].filter(j=>j[2]>0);
 const dir=path.join(root,'server/data/card-candidates');mkdirSync(dir,{recursive:true});
 for(const [slug,ch,count] of jobs){
  const fp=path.join(dir,`${slug}.json`);
  const existing=existsSync(fp)?JSON.parse(readFileSync(fp,'utf8')):[];
  const names=[...new Set(existing.map(c=>c.name))];
  const raw=await callAi(buildMessages(ch,count,names,corpus.text));
  const cards=parseAiCards(raw); // 全部校验通过才写（任一失败 throw，不产半截候选）
  const fresh=cards.map((c,i)=>validateCard({...c,sources:[corpus.id]},slug,i+1,corpus.id.replace(/^freenote-/,'')));
  const merged=[...existing,...fresh];
  writeFileSync(fp,JSON.stringify(merged,null,1)+'\n');
  console.log(`${ch}: +${fresh.length} 张候选（pending）→ ${path.relative(root,fp)}，共 ${merged.length} 张`);
 }
}
