// 生成新版今日观鸟任务包（12 航段鸟语内容）并创建新队列。
// 用法: node scripts/make-board-pack.mjs [SERVER_BASE]
// 若存在 server/data/stack-cards-approved.json（promote 产物），自动注入 pack.stackCards（v14 板端数据通道）。
// 输出: { code, taskId, flags, stackCards, expiresAt } —— code 用于 repack / 板子配网 JSON，只含连接码不含密码。
import {THEME,nodeById,storyPack} from '../src/storyEngine.js';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function buildPack({stackCards}={}){
 const pack=storyPack(nodeById(THEME.entry),{city:'家庭'},[]);
 if(stackCards)pack.stackCards=stackCards;
 return pack;
}
export async function postQueue(pack,base){
 const res=await fetch(base+'/api/device/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});
 if(!res.ok)throw new Error(`创建队列失败: ${res.status} ${await res.text()}`);
 return res.json();
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const base=(process.argv[2]||process.env.SERVER||'http://127.0.0.1:5173').replace(/\/+$/,'');
 const ap=path.join(root,'server/data/stack-cards-approved.json');
 const stackCards=existsSync(ap)?JSON.parse(readFileSync(ap,'utf8')).chars:undefined;
 const pack=buildPack({stackCards});
 const j=await postQueue(pack,base);
 console.log(JSON.stringify({code:j.code,taskId:pack.id,flags:pack.flags.length,
  stackCards:stackCards?stackCards.reduce((n,g)=>n+g.cards.length,0):0,expiresAt:j.expiresAt},null,1));
}
