import React from 'react';
import {Footprints,Headphones,ArrowRight} from 'lucide-react';
// 图4批注（2026-11-21）：一起跑一场＋声音猜想合并为「集体玩耍」入口；
// 与板子户外菜单同源（自然观察/集体玩耍/户外手账）。本轮不接 AI——AI 接口说明只标注位置。
const GAMES=[
 ['race','一起跑一场','握稳板子摆臂，大人在手机看见节奏。',Footprints],
 ['listen','声音猜想','一起听一段声音，各自猜，一起揭晓。',Headphones],
];
export default function PlayHub({onGo}){
 return <section className="journey-heading play-heading"><div>
  <div className="eyebrow"><span/>每日观鸟 · 集体玩耍</div>
  <h1>两个人，<br/><em>玩同一场游戏。</em></h1>
  <p>板子户外菜单里的「集体玩耍」由这两个游戏组成：先一起跑，再一起听。AI 陪玩接口预留在这里，本轮先玩确定性规则，不接模型。</p>
  <div className="atlas-stations" aria-label="集体玩耍的两个游戏">
   {GAMES.map(([id,label,desc,Icon])=><button key={id} className="station play-game" onClick={()=>onGo(id)}>
    <Icon size={14}/><span>{label}</span><small>{desc}</small><ArrowRight size={14}/>
   </button>)}
  </div>
 </div></section>;
}
