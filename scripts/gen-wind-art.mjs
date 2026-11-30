// 风 8 卡 SVG → 1-bit C 数组（PROGMEM，备货不烧录）＋目视预览 PNG。运行：node scripts/gen-wind-art.mjs
// 依赖本机 Chrome（Playwright channel:'chrome'，脚本须在项目目录内运行）。
import {chromium} from '@playwright/test';
import {writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {WIND_CARD_ART} from '../public/wind-card-art.js';
const W=480,H=320,THRESH=150;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();
mkdirSync(new URL('../docs/review/wind-art-preview/',import.meta.url),{recursive:true});
const rows=[];
try{
for(const {id,svg} of WIND_CARD_ART){
 const hex=await page.evaluate(({svg,W,H,THRESH})=>new Promise((res,rej)=>{
  const img=new Image();
  img.onload=()=>{try{
   const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,W,H);
   const d=ctx.getImageData(0,0,W,H).data,out=[];
   for(let y=0;y<H;y++)for(let xb=0;xb<W/8;xb++){let b=0;
    for(let k=0;k<8;k++){const i=(y*W+xb*8+k)*4;
     const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
     if(lum<THRESH)b|=(0x80>>k);}
    out.push(b.toString(16).padStart(2,'0'));}
   res(out.join(''));}catch(e){rej(e);}};
  img.onerror=()=>rej(new Error(id+' svg load fail'));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }),{svg,W,H,THRESH});
 await page.setViewportSize({width:260,height:180});
 await page.setContent(`<body style="margin:0">${svg.replace('<svg ','<svg width="240" height="160" ')}</body>`);
 await page.screenshot({path:fileURLToPath(new URL(`../docs/review/wind-art-preview/${id}.png`,import.meta.url))});
 rows.push({id,hex});console.log(id,'ok',hex.length/2,'bytes');
}
const rowBytes=W/8*H;
const up=id=>id.toUpperCase();
let h='// 生成文件：node scripts/gen-wind-art.mjs（源自 public/wind-card-art.js）——勿手改\n// 备货转接线：v15 起 Display.cpp/main.cpp include 本头文件（8×19200B 随固件进 flash rodata）。\n#pragma once\n#include <pgmspace.h>\n';
h+=`constexpr int WIND_ART_W=${W};\nconstexpr int WIND_ART_H=${H};\nconstexpr int WIND_ART_COUNT=${rows.length};\n`;
rows.forEach(r=>{h+=`constexpr const uint8_t WIND_ART_${up(r.id)}[${rowBytes}] PROGMEM={${r.hex.match(/../g).map(x=>'0x'+x).join(',')}};\n`;});
h+=`constexpr const char* const WIND_ART_IDS[${rows.length}]={${rows.map(r=>`"${r.id}"`).join(',')}};\n`;
h+=`constexpr const uint8_t* const WIND_ARTS[${rows.length}]={${rows.map(r=>`WIND_ART_${up(r.id)}`).join(',')}};\n`;
writeFileSync(new URL('../firmware/include/WindArt.h',import.meta.url),h);
console.log('WindArt.h written:',rows.length,'arts,',rowBytes*rows.length,'bytes total');
}finally{await browser.close();}
