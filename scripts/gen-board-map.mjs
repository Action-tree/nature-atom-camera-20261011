import fs from 'node:fs';
import {feature} from 'topojson-client';
import land from 'world-atlas/land-110m.json' with {type:'json'};
import {BOARD_MAP} from '../src/boardMap.js';
const {w,h,lon0,lon1,lat0,lat1}=BOARD_MAP;
const geo=feature(land,land.objects.land);
const feats=geo.type==='FeatureCollection'?geo.features:[geo];
const polys=feats.flatMap(f=>f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]);
const mask=new Uint8Array(w*h);
for(let y=0;y<h;y++){
 const lat=lat0-(y+0.5)*(lat0-lat1)/h;const xs=[];
 for(const poly of polys)for(const ring of poly)for(let i=0;i<ring.length-1;i++){
  const [lo1,la1]=ring[i],[lo2,la2]=ring[i+1];
  if((la1>lat)!==(la2>lat))xs.push(lo1+(lat-la1)*(lo2-lo1)/(la2-la1));
 }
 xs.sort((a,b)=>a-b);
 for(let i=0;i+1<xs.length;i+=2){
  const a=Math.max(0,Math.ceil((xs[i]-lon0)*w/(lon1-lon0))),b=Math.min(w,Math.floor((xs[i+1]-lon0)*w/(lon1-lon0)));
  for(let x=a;x<b;x++)mask[y*w+x]=1;
 }
}
const bits=new Uint8Array(w*h/8);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const m=mask[y*w+x];const edge=m!==(x>0?mask[y*w+x-1]:0)||m!==(x<w-1?mask[y*w+x+1]:0)||m!==(y>0?mask[(y-1)*w+x]:0)||m!==(y<h-1?mask[(y+1)*w+x]:0);
 if(edge)bits[(y*w+x)>>3]|=0x80>>((y*w+x)&7);
}
const rows=[];for(let i=0;i<bits.length;i+=16)rows.push(' '+Array.from(bits.slice(i,i+16)).map(b=>'0x'+b.toString(16).padStart(2,'0')).join(','));
const header=`#pragma once\n#include <Arduino.h>\n#define BOARD_MAP_W ${w}\n#define BOARD_MAP_H ${h}\n#define BOARD_MAP_LON0 ${lon0}\n#define BOARD_MAP_LON1 ${lon1}\n#define BOARD_MAP_LAT0 ${lat0}\n#define BOARD_MAP_LAT1 ${lat1}\n// Coastline outline (1=black) rasterized from world-atlas land-110m at the shared board projection.\nstatic const uint8_t BOARD_COAST_BITS[${bits.length}] PROGMEM = {\n${rows.join(',\n')}\n};\n`;
fs.writeFileSync(new URL('../firmware/include/BoardMap.h',import.meta.url),header);
console.log('BoardMap.h written:',bits.length,'bytes; coast pixels',bits.reduce((s,b)=>s+[...b.toString(2)].filter(c=>c==='1').length,0));