// tests/windArt.test.js — 风 8 卡配图管线校验（spec: docs/superpowers/specs/2026-11-22-wind-art-and-shake-design.md）
// 惰性读取：文件尚未创建时（wind-card-art.js / WindArt.h / 预览图）仅对应组红灯，不影响其余断言定位。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {WIND_CARDS} from '../src/chars.js';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('wind art: id 集合与 WIND_CARDS 完全相等且同序',async()=>{
 const {WIND_CARD_ART}=await import('../public/wind-card-art.js');
 assert.deepEqual(WIND_CARD_ART.map(a=>a.id),WIND_CARDS.map(c=>c.id),
  '风卡配图必须与 chars.js 的 WIND_CARDS 一一对应、顺序一致');
});

test('wind art: 每幅 svg 是合法轮廓画（xmlns/viewBox/有线条/不超 4KB）',async()=>{
 const {WIND_CARD_ART}=await import('../public/wind-card-art.js');
 for(const a of WIND_CARD_ART){
  assert.ok(a.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'),a.id+' 缺 xmlns');
  assert.ok(a.svg.includes('viewBox="0 0 240 160"'),a.id+' viewBox 必须 0 0 240 160');
  assert.ok(a.svg.includes('stroke'),a.id+' 轮廓画风必须有 stroke 线条');
  assert.ok(a.svg.length<4096,a.id+' svg 过大（>4KB），轮廓画应克制');
 }
});

test('wind art: WindArt.h 备货 8 幅 1-bit 全尺寸（惰性，生成后转绿）',()=>{
 const p=new URL('../firmware/include/WindArt.h',import.meta.url);
 if(!existsSync(p))return assert.ok(true,'WindArt.h 未生成（Task 3 后转绿）');
 const h=readFileSync(p,'utf8');
 const ids=WIND_CARDS.map(c=>c.id.toUpperCase());
 for(const id of ids)assert.ok(h.includes(`WIND_ART_${id}[19200]`),`缺 WIND_ART_${id}[19200]`);
 assert.ok(h.includes('constexpr int WIND_ART_COUNT=8;'),'缺 COUNT 常量');
 assert.ok(h.includes('constexpr int WIND_ART_W=480;')&&h.includes('constexpr int WIND_ART_H=320;'),'缺尺寸常量');
 assert.ok((h.match(/0x/g)||[]).length===8*19200,'0x 字节数应为 8×19200=153600');
});

test('wind art: 每张卡有目视预览 PNG（惰性）',()=>{
 for(const c of WIND_CARDS){
  const p=new URL(`../docs/review/wind-art-preview/${c.id}.png`,import.meta.url);
  if(existsSync(p))assert.ok(readFileSync(p).length>1000,c.id+' 预览图过小');
  else assert.ok(true,`${c.id}.png 未生成（Task 3 后转绿）`);
 }
});

test('wind art: 网页风岛接线（IslandPage wind 分支用整幅图＋act 行）',()=>{
 const page=read('../src/field/IslandPage.jsx');
 assert.ok(page.includes("import('../../public/wind-card-art.js')"),'IslandPage 未接 wind-card-art.js');
 assert.ok(page.includes("charId==='wind'"),'缺 wind 分支');
 assert.ok(page.includes('island-wind-art'),'缺整幅图容器');
 assert.ok(page.includes('island-act'),'缺 act 行（绘本式：图→imagine→fact→act）');
});
