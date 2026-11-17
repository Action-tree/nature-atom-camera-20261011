#!/bin/bash
# 核验板子与服务端衔接：bash scripts/board-check.sh <code>
# 显示 ACK、已确认路牌、录音状态、最近运动遥测。
CODE="$1"
[ -z "$CODE" ] && { echo "用法: bash scripts/board-check.sh <32位code>"; exit 1; }
curl -s "http://127.0.0.1:5173/api/device/${CODE}/status" | node --input-type=module -e "
let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{
  try{const j=JSON.parse(s);
    console.log('ACK 落盘:', j.acknowledged);
    console.log('路牌条数:', j.records?.length||0);
    for(const r of j.records||[]) console.log('  -', r.clue, '|', r.quote, '| 下一问:', r.nextQuestion);
    console.log('录音:', JSON.stringify(j.audio||[]));
    console.log('运动遥测:', j.motion? j.motion.phase+' progress='+j.motion.progress : '无');
    console.log('凭证过期:', new Date(j.expiresAt).toLocaleString());
  }catch(e){console.log('原始响应:', s.slice(0,300));}
});"