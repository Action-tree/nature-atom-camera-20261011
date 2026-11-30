// 详情页 12 幅主图 → 1-bit C 数组（PROGMEM）。运行：node scripts/gen-detail-art.mjs
// 依赖本机 Chrome（Playwright channel:'chrome'，脚本须在项目目录内运行）。
import {chromium} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {DETAIL_ART_SCENES} from '../public/detail-art-scene.js';
const W=480,H=320,THRESH=150;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();
const rows=[];
for(const {art,svg} of DETAIL_ART_SCENES){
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
  img.onerror=()=>rej(new Error('svg load fail'));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }),{svg,W,H,THRESH});
 rows.push({art,hex});console.log(art,'ok',hex.length/2,'bytes');
}
await browser.close();
const rowBytes=W/8*H;
let h='// 生成文件：node scripts/gen-detail-art.mjs（源自 public/detail-art-scene.js）——勿手改\n#pragma once\n#include <pgmspace.h>\n';
h+=`constexpr int DETAIL_ART_W=${W};\nconstexpr int DETAIL_ART_H=${H};\nconstexpr int DETAIL_ART_COUNT=${rows.length};\n`;
rows.forEach((r,i)=>{h+=`constexpr const uint8_t DETAIL_ART_${i}[${rowBytes}] PROGMEM={${r.hex.match(/../g).map(x=>'0x'+x).join(',')}};\n`;});// 0x 前缀必须有：裸十六进制会被编译器当标识符（f8 等）
h+=`constexpr const uint8_t* const DETAIL_ARTS[${rows.length}]={${rows.map((_,i)=>`DETAIL_ART_${i}`).join(',')}};\n`;
writeFileSync(new URL('../firmware/include/DetailArt.h',import.meta.url),h);
console.log('DetailArt.h written:',rows.length,'arts,',rowBytes*rows.length,'bytes total');
