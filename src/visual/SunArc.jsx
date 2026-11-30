import React from 'react';
const hhmm=h=>{const m=Math.round(h*60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
// 今天的太阳弧：昼长决定弧的跨度语义，now 决定太阳停在哪。静态图，不逐帧动画。
export default function SunArc({block,now,ink=false,className=''}){
 const cx=160,cy=128,r=104;
 const a=Math.PI*(1-now.frac);
 const sx=cx+Math.cos(a)*r,sy=cy-Math.sin(a)*r;
 const line=ink?'currentColor':'#456a76';
 const arc=ink?'currentColor':'#c96741';
 const sun=ink?'currentColor':'#e8a13c';
 const text=ink?'currentColor':'#5a6355';
 const deep=ink?'currentColor':'#254751';
 return <svg className={'sun-arc '+className} viewBox="0 0 320 168" role="img" aria-label={`今天白昼约 ${block.daylight} 小时，日出约 ${hhmm(block.sunrise)}，日落约 ${hhmm(block.sunset)}，太阳位置表示现在`}>
  <path d={`M${cx-r} ${cy} A${r} ${r} 0 0 1 ${cx+r} ${cy}`} fill="none" stroke={arc} strokeWidth="2.4" strokeDasharray={now.up?undefined:'4 5'} opacity={now.up?1:.55}/>
  <line x1="16" y1={cy} x2="304" y2={cy} stroke={line} strokeWidth="1.4"/>
  {[0,.5,1].map(f=>{const t=Math.PI*(1-f);const x=cx+Math.cos(t)*r,y=cy-Math.sin(t)*r;return <line key={f} x1={x} y1={y} x2={x} y2={y+(f===.5?-8:8)} stroke={line} strokeWidth="1.2"/>;})}
  {now.up&&<line x1={sx} y1={sy} x2={sx} y2={cy} stroke={sun} strokeWidth="1" strokeDasharray="2 4" opacity=".7"/>}
  {now.up?<g><circle cx={sx} cy={sy} r="8" fill={sun} stroke={arc} strokeWidth="1.6"/>{[0,1,2,3,4,5,6,7].map(i=>{const b=i*Math.PI/4;return <line key={i} x1={sx+Math.cos(b)*11} y1={sy+Math.sin(b)*11} x2={sx+Math.cos(b)*15} y2={sy+Math.sin(b)*15} stroke={sun} strokeWidth="1.6"/>;})}</g>
   :<circle cx={sx} cy={sy} r="6" fill="none" stroke={text} strokeWidth="1.6"/>}
  <text x={cx} y="86" textAnchor="middle" fontSize="15" fontWeight="600" fill={deep} fontFamily="ui-monospace,monospace">{block.daylight} 小时白昼</text>
  <text x={cx-r} y={cy+18} textAnchor="middle" fontSize="10" fill={text} fontFamily="ui-monospace,monospace">日出 {hhmm(block.sunrise)}</text>
  <text x={cx} y={cy+18} textAnchor="middle" fontSize="10" fill={text}>正午</text>
  <text x={cx+r} y={cy+18} textAnchor="middle" fontSize="10" fill={text} fontFamily="ui-monospace,monospace">日落 {hhmm(block.sunset)}</text>
  <text x={cx} y={cy+34} textAnchor="middle" fontSize="10" fill={text}>{now.up?'太阳在弧上＝现在':'太阳在地平线下＝现在是夜'}</text>
 </svg>;
}