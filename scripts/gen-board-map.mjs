import fs from 'node:fs';
import {feature} from 'topojson-client';
import land from 'world-atlas/land-110m.json' with {type:'json'};
import {BOARD_MAP} from '../src/boardMap.js';
const {w,h,lon0,lon1,lat0,lat1}=BOARD_MAP;
const geo=feature(land,land.objects.land);
const feats=geo.type==='FeatureCollection'?geo.features:[geo];
const polys=feats.flatMap(f=>f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]);
// 整环累积解卷：相邻点经度连续（跨 180° 经线的环如斐济不再断裂）；
// 再把整环平移到与经度窗口相交的分支，环完全不与窗口相交时整环跳过。
// 若按单点解卷，同一多边形的交点会被拆进不同 360° 分支，配对错位产生伪"黑实粗线"。
function unwrapRing(ring){
 const out=[[ring[0][0],ring[0][1]]];
 for(let i=1;i<ring.length;i++){
  let lo=ring[i][0];const la=ring[i][1];
  while(lo-out[i-1][0]>180)lo-=360;
  while(lo-out[i-1][0]<-180)lo+=360;
  out.push([lo,la]);
 }
 return out;
}
const rings=polys.flatMap(poly=>poly.map(unwrapRing).filter(r=>{
 let minLo=Infinity,maxLo=-Infinity;
 for(const [lo] of r){if(lo<minLo)minLo=lo;if(lo>maxLo)maxLo=lo;}
 while(maxLo<lon0){for(const p of r)p[0]+=360;minLo+=360;maxLo+=360;}
 while(minLo>lon0+360){for(const p of r)p[0]-=360;minLo-=360;maxLo-=360;}
 return minLo<=lon1&&maxLo>=lon0;
}));
const mask=new Uint8Array(w*h);
for(let y=0;y<h;y++){
 const lat=lat0-(y+0.5)*(lat0-lat1)/h;const xs=[];
 for(const ring of rings)for(let i=0;i<ring.length-1;i++){
  const lo1=ring[i][0],la1=ring[i][1],lo2=ring[i+1][0],la2=ring[i+1][1];
  if((la1>lat)!==(la2>lat))xs.push(lo1+(lat-la1)*(lo2-lo1)/(la2-la1));
 }
 xs.sort((a,b)=>a-b);
 for(let i=0;i+1<xs.length;i+=2){
  const a=Math.max(0,Math.ceil((xs[i]-lon0)*w/(lon1-lon0))),b=Math.min(w,Math.floor((xs[i+1]-lon0)*w/(lon1-lon0)));
  for(let x=a;x<b;x++)mask[y*w+x]=1;
 }
}
// 扫描线伪影兜底清理：孤立的全行填充带（纬线与多边形顶点偶发重合导致误配对）。
// 连续 >95% 段若上下邻行都 <60%，整段替换为上方正常行；真实海岸（邻行同为陆地）保留。
const fillCount=y=>{let s=0;for(let x=0;x<w;x++)s+=mask[y*w+x];return s;};
for(let y=0;y<h;y++){
 if(fillCount(y)<=0.95*w)continue;
 let a=y;while(a>0&&fillCount(a-1)>0.95*w)a--;
 let b=y;while(b<h-1&&fillCount(b+1)>0.95*w)b++;
 const above=a-1,below=b+1;
 const fAbove=above>=0?fillCount(above):0,fBelow=below<h?fillCount(below):0;
 if(fAbove<0.6*w&&fBelow<0.6*w){
  for(let yy=a;yy<=b;yy++)for(let x=0;x<w;x++)mask[yy*w+x]=above>=0?mask[above*w+x]:0;
 }
 y=b;
}
const bits=new Uint8Array(w*h/8);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 // 图界外的上下邻居视为同值：南极在 lat1 被裁掉时，底边不再产生整行闭合"黑线"（海岸自然画出图底）
 const m=mask[y*w+x];const edge=m!==(x>0?mask[y*w+x-1]:m)||m!==(x<w-1?mask[y*w+x+1]:m)||m!==(y>0?mask[(y-1)*w+x]:m)||m!==(y<h-1?mask[(y+1)*w+x]:m);
 if(edge)bits[(y*w+x)>>3]|=0x80>>((y*w+x)&7);
}
const rows=[];for(let i=0;i<bits.length;i+=16)rows.push(' '+Array.from(bits.slice(i,i+16)).map(b=>'0x'+b.toString(16).padStart(2,'0')).join(','));
const header=`#pragma once\n#include <Arduino.h>\n#define BOARD_MAP_W ${w}\n#define BOARD_MAP_H ${h}\n#define BOARD_MAP_LON0 ${lon0}\n#define BOARD_MAP_LON1 ${lon1}\n#define BOARD_MAP_LAT0 ${lat0}\n#define BOARD_MAP_LAT1 ${lat1}\n// Coastline outline (1=black) rasterized from world-atlas land-110m at the shared board projection.\n// 扫线交点解卷到 [lon0,lon0+360) 再配对（修复跨180°经线多边形导致的假黑带）；图界外上下邻居视为同值（去掉南极裁切底边线）。\nstatic const uint8_t BOARD_COAST_BITS[${bits.length}] PROGMEM = {\n${rows.join(',\n')}\n};\n`;
fs.writeFileSync(new URL('../firmware/include/BoardMap.h',import.meta.url),header);
console.log('BoardMap.h written:',bits.length,'bytes; coast pixels',bits.reduce((s,b)=>s+[...b.toString(2)].filter(c=>c==='1').length,0));
