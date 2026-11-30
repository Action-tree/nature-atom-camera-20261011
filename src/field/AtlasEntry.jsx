import React,{useState} from 'react';
import {BookOpen,Footprints,Flag,Palette,Map as MapIcon} from 'lucide-react';
import RouteMap from '../components/RouteMap.jsx';
import {THEME} from '../storyEngine.js';
import {CLEAN_STOPS} from './pages.js';
// 图4批注（2026-11-21）：站位与板子户外菜单同源——自然观察/集体玩耍/户外手账；
// 一起跑一场＋声音猜想合并进「集体玩耍」（PlayHub），不再并列两张卡。绘风图鉴保留为 IP 规范页。
const STATIONS=[['coread','自然观察',BookOpen],['play','集体玩耍',Footprints],['badge','户外手账',Flag],['gallery','绘风图鉴',Palette]];
export default function AtlasEntry({state,onGo}){
 const [full,setFull]=useState(false);
 return <section className="atlas-page">
  <header className="atlas-head"><div><span className="eyebrow"><span/>FIELD ATLAS / 001 · 北极燕鸥</span><h1>进入即一张地图。<br/><em>点一个停留点，故事就展开。</em></h1></div></header>
  <RouteMap theme={THEME} current={state.chain.current} opened={state.chain.opened} clean={!full} cleanStops={CLEAN_STOPS} onSelect={id=>onGo('stop-'+id)}/>
  <div className="atlas-rail">
   <div className="atlas-stations" aria-label="玩法站与图鉴">
    <button className={full?'station toggle on':'station toggle'} onClick={()=>setFull(!full)} title="展开 12 面旗标：与板子同源的发现视角"><MapIcon size={14}/>{full?'只看 4 个停留点':'与板子同步 · 鸟语发现视角'}</button>
    {STATIONS.map(([id,label,Icon])=><button key={id} className="station" onClick={()=>onGo(id)}><Icon size={14}/>{label}</button>)}
   </div>
   <p className="atlas-note">地图是这条故事线的入口，不是菜单：旗标以鸟语口吻展开发现视角，与板子看到的同一批内容同步；玩法站把阅读变成身体与耳朵的游戏。延伸旗标不是燕鸥着陆点。</p>
  </div>
 </section>;
}