// 「火」「云」卡面发布器（P2 管线，spec §1/§6）——校对门的结构实现：只有 approved 进包。
// 用法: node scripts/promote-stack-cards.mjs [SERVER_BASE]
// 1) card-candidates/{fire,cloud}.json 取 status==='approved'，二次校验＋张数门（火 6/云 3，与固件 CARD_COUNTS、chars.test.js counts 同源）
// 2) 重写 src/chars.js CARD-DATA 标记段；写 server/data/stack-cards-approved.json
// 3) buildPack 注入 → postQueue 发队列（板子连网领取即换，免烧录）
// 4) 台账 docs/review/card-review-ledger.md 追加发布记录
import {readFileSync,writeFileSync,existsSync,appendFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {revalidateCard,approvedCards,toBoardChars,rewriteCharsData,COUNTS} from './stack-cards-lib.mjs';
import {buildPack,postQueue} from './make-board-pack.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base=(process.argv[2]||process.env.SERVER||'http://127.0.0.1:5173').replace(/\/+$/,'');
const load=slug=>existsSync(path.join(root,`server/data/card-candidates/${slug}.json`))?JSON.parse(readFileSync(path.join(root,`server/data/card-candidates/${slug}.json`),'utf8')):[];
const fireAll=load('fire'),cloudAll=load('cloud');
const fireApproved=approvedCards(fireAll),cloudApproved=approvedCards(cloudAll);
if(!fireApproved.length&&!cloudApproved.length){console.error('没有 approved 候选。先在校对台账流程里把卡的 status 改为 approved。');process.exit(1);}
// 二次校验（校对时可能改过文案）：只验不改——超长/缺字段即退出；rejected/pending 留在候选文件不动
const revalidate=approved=>approved.map(c=>revalidateCard(c));
let fire,cloud;
try{fire=revalidate(fireApproved);cloud=revalidate(cloudApproved);}catch(e){console.error('二次校验失败：',e.message);process.exit(1);}
// 张数门：两字必须齐备且与 COUNTS 同源（火 6/云 3）——chars.js 数据段整体重写，单字发布会清空另一字现役卡
for(const [slug,cs] of [['fire',fire],['cloud',cloud]])
 if(cs.length!==COUNTS[slug]){console.error(`${slug} approved ${cs.length} 张 ≠ 需要的 ${COUNTS[slug]} 张（固件 CARD_COUNTS/chars.test.js counts 同源）；不足请补生成或把现役卡标记 approved`);process.exit(1);}
// 发布
const chars=toBoardChars(fire,cloud);
writeFileSync(path.join(root,'src/chars.js'),rewriteCharsData(readFileSync(path.join(root,'src/chars.js'),'utf8'),fire,cloud));
const promotedAt=new Date().toISOString();
writeFileSync(path.join(root,'server/data/stack-cards-approved.json'),JSON.stringify({promotedAt,chars},null,1)+'\n');
const pack=buildPack({stackCards:chars});
const j=await postQueue(pack,base);
appendFileSync(path.join(root,'docs/review/card-review-ledger.md'),
 `\n## ${promotedAt} · 批次发布\n- 队列 code: ${j.code}；taskId: ${pack.id}\n- 火 ${fire.length} 张 / 云 ${cloud.length} 张（approved，候选见 server/data/card-candidates/）\n- 领取状态: 待板子连网（GET /api/device/:code/task）\n`);
console.log(`发布完成：code=${j.code} taskId=${pack.id} 火 ${fire.length}/云 ${cloud.length}；板子连网后自动领取`);
