import React,{useRef} from 'react';
import {geoEquirectangular,geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/land-110m.json';
const proj=geoEquirectangular().center([-25,0]).scale(217).translate([360,330]);
const path=geoPath(proj);const land=feature(world,world.objects.land);
const pt=(lon,lat)=>proj([lon,lat]).map(v=>v.toFixed(1)).join(',');
const south=`M${pt(-30,71)} C${pt(-47,62)} ${pt(-43,52)} ${pt(-34,47)} S${pt(-22,25)} ${pt(-17,15)} C${pt(-10,-5)} ${pt(8,-6)} ${pt(11,-25)} S${pt(-4,-52)} ${pt(-35,-65)}`;
const north=`M${pt(-35,-65)} C${pt(-1,-54)} ${pt(23,-33)} ${pt(10,-23)} C${pt(-12,3)} ${pt(-56,9)} ${pt(-55,25)} S${pt(-32,51)} ${pt(-30,71)}`;
const CLEAN_POS={n9:{dy:26}};
const FULL_POS={n6:{dy:-40},n8:{dy:22},n7:{left:true},n10:{left:true},n5:{left:true},n9:{dy:26},n16:{dy:20,dx:34},n15:{dy:20},n4:{dy:14},n11:{dy:16},n19:{dy:10}};
export default function RouteMap({theme,current,opened,onSelect,clean=false,cleanStops=[]}){
 const nodes=theme?.nodes||[];
 const cleanIds=cleanStops.map(c=>c.node);
 const flags=clean?nodes.filter(n=>cleanIds.includes(n.id)):nodes.filter(n=>n.coord);
 const legends=clean?[]:nodes.filter(n=>!n.coord);
 const listRef=useRef(flags.map(n=>n.id));
 function key(e){
  const ids=listRef.current;if(!ids.length)return;const i=ids.indexOf(current);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const d=e.key==='ArrowDown'?1:-1;const next=ids[(Math.max(i,0)+d+ids.length)%ids.length];onSelect(next);}
  if(e.key==='Enter'&&current)onSelect(current);
 }
 return <div className="map-wrap" tabIndex={0} onKeyDown={key} aria-label="全局航迹旗标地图，上下键选择旗标，回车进入故事">
 <div className="map-topline"><span className="micro">FIELD ATLAS / 001</span></div>
 {legends.length>0&&<div className="map-legends">{legends.map(n=><button key={n.id} className={current===n.id?'selected':''} onClick={()=>onSelect(n.id)}>{n.title}<span>{opened.includes(n.id)?'已打开':'图例'}</span></button>)}</div>}
 <svg className="route-map" viewBox="0 0 720 660" role="img" aria-label="北极燕鸥从格陵兰经大西洋向南极迁徙再北返的示意航迹，沿途旗标可点击">
 <defs><pattern id="ocean-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".65" fill="#9dbac0" opacity=".27"/></pattern><filter id="land-shadow"><feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#456a76" floodOpacity=".06"/></filter></defs>
 <rect width="720" height="660" fill="url(#ocean-dots)"/>
 {[-60,-30,0,30,60].map(lat=><g key={lat}><line x1="0" y1={proj([0,lat])[1]} x2="720" y2={proj([0,lat])[1]} stroke="#bed1d2" strokeWidth=".7" strokeDasharray="3 7"/><text x="16" y={proj([0,lat])[1]-6} className="map-degree">{Math.abs(lat)}°{lat>0?'N':lat<0?'S':''}</text></g>)}
 <path d={path(land)} fill="#f5f8ee" stroke="#cbd9cf" strokeWidth="1" filter="url(#land-shadow)"/>
 <text x="84" y="155" className="land-label">北美洲</text><text x="149" y="428" className="land-label">南美洲</text><text x="567" y="152" className="land-label">欧洲</text><text x="542" y="314" className="land-label">非洲</text><text x="319" y="631" className="land-label">南极洲</text><text x="235" y="304" className="ocean-label">大 西 洋</text>
 <path d={north} fill="none" stroke="#4f8075" strokeWidth="2" strokeDasharray="6 6" opacity=".5"/><path d={south} fill="none" stroke="#c96741" strokeWidth="2.5"/>
 <text x="281" y="392" fill="#527969" fontSize="11" transform="rotate(-48 281 392)">借风北返</text>
 {flags.map(n=>{const [x,y]=proj(n.coord);const cs=cleanStops.find(c=>c.node===n.id);const p=(clean?CLEAN_POS:FULL_POS)[n.id]||{};const lx=(p.left?x-14:x+14)+(p.dx||0);const anchor=p.left?'end':'start';const dy=p.dy||0;
  return <g key={'label-'+n.id} onClick={()=>onSelect(n.id)}>
   <text x={lx} y={y-6+dy} textAnchor={anchor} className="stop-label">{clean?cs.name:n.title.slice(0,8)}</text>
   {clean?<text x={lx} y={y+9+dy} textAnchor={anchor} className="stop-sub">{(cs.num?cs.num+' / ':'')+cs.place}</text>
    :n.flag?.note&&!n.flag.offRoute&&<text x={lx} y={y+9+dy} textAnchor={anchor} className="stop-sub">{n.flag.note.slice(0,12)}</text>}
  </g>;})}
 {flags.map(n=>{const [x,y]=proj(n.coord);const cs=cleanStops.find(c=>c.node===n.id);const isOpen=opened.includes(n.id);const isCur=current===n.id;const kind=n.flag?.kind||'route';
  const color=kind==='bio'?'#567b6f':kind==='ship'?'#345868':kind==='extension'?'#8a6d4b':'#c96741';
  return <g key={n.id} className="map-stop" role="button" tabIndex={0} aria-label={`${n.title}${isOpen?'，已打开':'，未打开'}${n.flag?.note?'，'+n.flag.note:''}`} onClick={()=>onSelect(n.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(n.id);}}}>
   <circle cx={x} cy={y} r="20" fill="transparent"/>
   {isCur&&<circle cx={x} cy={y} r="16" fill={color} opacity=".14"/>}
   {clean&&cs.num==='01'&&<circle cx={x} cy={y} r="14" fill={color} opacity=".18"/>}
   {kind==='extension'&&<circle cx={x} cy={y} r="9" fill="none" stroke={color} strokeWidth="1.6" strokeDasharray="3 3"/>}
   {clean&&cs.num==='01'?<circle cx={x} cy={y} r="8" fill={color} stroke={color} strokeWidth="2"/>
    :kind==='ship'?<path d={`M${x-8} ${y+2}h16l-3 6h-10z M${x} ${y+2}v-10l7 7z`} fill={isOpen?color:'#e6eff0'} stroke={color} strokeWidth="1.4"/>
    :kind==='bio'?<circle cx={x} cy={y} r="5" fill={isOpen?color:'#e6eff0'} stroke={color} strokeWidth="1.6"/>
    :<circle cx={x} cy={y} r={isCur?8:6} fill={isOpen?color:'#e6eff0'} stroke={color} strokeWidth="2"/>}
   {!isOpen&&kind!=='ship'&&<text x={x} y={y+3.5} textAnchor="middle" fontSize="9" fill={color}>?</text>}
   {n.flag?.offRoute&&<><rect x={x-26} y={y-26} width="52" height="52" fill="none" stroke={color} strokeWidth="1" strokeDasharray="4 4"/><text x={x} y={y+40} textAnchor="middle" fontSize="9" fill={color}>另一片海·太平洋</text></>}
  </g>;})}
 <g transform="translate(611 502)"><circle r="29" fill="none" stroke="#8ca9ac" strokeWidth=".7"/><path d="M0 -22L6 13L0 7L-6 13Z" fill="#254751"/><text y="-36" textAnchor="middle" className="map-degree">N</text></g>
 </svg>
 <div className="map-bottom"><div><span className="line-key south"/>南迁 <span className="line-key north"/>北返</div><span>研究启发的航线示意 · 非实时追踪</span></div>
 <div className="map-stat"><strong>70,900 <small>km</small></strong><span>2010 年研究样本的平均年度往返<br/>每只鸟，都有不同的路。</span></div>
 <p className="map-hint">{clean?'点一个停留点，进入那一趴的故事与猜想；上下键选择，回车打开。':'点击旗标进入故事与猜想；上下键选择，回车打开。延伸旗标不是燕鸥着陆点。'}</p>
 </div>;
}