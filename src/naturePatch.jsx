import React from 'react';
import {hashSeed,seedFromWav,seedFromText,patchRng} from './natureSeed.js';
export {hashSeed,seedFromWav,seedFromText};
// 声音→版图：借鉴「芮宝的自然版图」（中士 grow.js，只读参考）的思路——
// 一段讲述的能量长成一块 contour 版图。这里是最小原创实现：wav 八带能量→种子→轮廓＋脊线＋星点。
const HUES={wind:'#3f6f5f',fire:'#c65a2e',cloud:'#5a6f8f',water:'#2e6f8f',wave:'#3f7f7a',light:'#b98a2e'};
export function NaturePatch({seed,charId='wind',size=132,className=''}){
 if(!seed)return null;
 const r=patchRng(seed+charId);const ink='#1d241a';const hue=HUES[charId]||ink;
 const cx=60,cy=60,pts=[];const k=9;
 for(let i=0;i<k;i++){const a=i/k*Math.PI*2;const rad=26+r()*20;pts.push([cx+Math.cos(a)*rad,cy+Math.sin(a)*rad*0.86]);}
 const blob=pts.map((p,i)=>{const q=pts[(i+1)%k];const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;return(i?'':'M'+((pts[k-1][0]+p[0])/2).toFixed(1)+' '+((pts[k-1][1]+p[1])/2).toFixed(1))+' Q'+p[0].toFixed(1)+' '+p[1].toFixed(1)+' '+mx.toFixed(1)+' '+my.toFixed(1);}).join(' ')+' Z';
 const ridges=[0,1].map(j=>{const y=44+j*18+r()*8;return 'M22 '+y.toFixed(1)+' Q45 '+(y-8-r()*8).toFixed(1)+' 62 '+y.toFixed(1)+' T98 '+(y+2).toFixed(1);});
 const dots=Array.from({length:5+Math.floor(r()*5)},()=>[18+r()*84,16+r()*88,0.9+r()*1.5]);
 const lit=1+Math.floor(r()*8);
 return <svg className={'nature-patch '+className} viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="你的声音长出的小版图">
  <path d={blob} fill={hue} opacity=".14"/>
  <path d={blob} fill="none" stroke={ink} strokeWidth="1.6"/>
  {ridges.map((d,i)=><path key={i} d={d} fill="none" stroke={hue} strokeWidth="1.2" opacity=".8"/>)}
  {dots.map(([x,y,rad],i)=><circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={rad.toFixed(1)} fill={i<lit?hue:ink} opacity={i<lit?0.9:0.35}/>)}
 </svg>;
}