import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {BOARD_MAP,boardXY,BOARD_FLAG_IDS} from '../src/boardMap.js';
import {THEME,storyPack,nodeById} from '../src/storyEngine.js';
import {ARCTIC_TERN} from '../src/themes/arctic-tern.js';
test('board projection maps Atlantic crop corners and stays in bounds',()=>{assert.deepEqual(boardXY(BOARD_MAP.lon0,BOARD_MAP.lat0),[0,0]);assert.deepEqual(boardXY(BOARD_MAP.lon1,BOARD_MAP.lat1),[BOARD_MAP.w,BOARD_MAP.h]);for(const n of ARCTIC_TERN.nodes){if(!n.coord)continue;const [x,y]=boardXY(...n.coord);assert.ok(x>=0&&x<=BOARD_MAP.w&&y>=0&&y<=BOARD_MAP.h,n.id);}const [x,y]=boardXY(-30,71);assert.ok(x>0&&x<BOARD_MAP.w&&y>0&&y<BOARD_MAP.h);});
test('board flag ids are exactly the 12 geo nodes in manifest order (bird-view selection)',()=>{assert.deepEqual(BOARD_FLAG_IDS,ARCTIC_TERN.nodes.filter(n=>n.coord).map(n=>n.id));assert.equal(BOARD_FLAG_IDS.length,12);});
test('equator lands at its true projected row, not a guessed line',()=>{const [,y]=boardXY(0,0);assert.ok(Math.abs(y-BOARD_MAP.lat0*BOARD_MAP.h/(BOARD_MAP.lat0-BOARD_MAP.lat1))<1e-9);assert.ok(y>0&&y<BOARD_MAP.h);const [,south]=boardXY(0,-50);assert.ok(south>y);});
test('map band covers both polar regions completely',()=>{ // 用户红线：南北极不得被切掉
 for(const [lo,la,name] of [[-45,83,'格陵兰北端'],[-60,-78,'南极半岛'],['-30',71,'燕鸥北极繁殖地'],[18,-34,'好望角'],[-70,-70,'南极圈海岸']]){
  const [x,y]=boardXY(Number(lo),la);assert.ok(x>0&&x<BOARD_MAP.w&&y>0&&y<BOARD_MAP.h,name+' ('+lo+','+la+') 应落在图内');}});
test('storyPack carries board flags, route and opened marks',()=>{const p=storyPack(nodeById('n3'),{city:'上海'},['n2','n3']);assert.equal(p.flags.length,12);assert.ok(Array.isArray(p.route)&&p.route.length>=2);const f=p.flags.find(x=>x.id==='n3');assert.equal(f.title,'大海补给站');assert.deepEqual(f.coord,[-34,47]);assert.ok(f.guide&&f.fact&&f.motif&&f.stamp);assert.equal(f.guess.kind,'number');assert.match(f.guess.reveal,/25/);assert.equal(f.opened,true);assert.equal(p.flags.find(x=>x.id==='n5').opened,false);const c=p.flags.find(x=>x.id==='n5');assert.equal(c.guess.kind,'choice');assert.ok(c.guess.options.length>=2);assert.ok(p.flags.every(x=>!x.guess||typeof x.guess.reveal==='string'&&x.guess.reveal.length<=120));assert.ok(p.flags.every(x=>x.title.length<=40&&x.guide.length<=60&&x.fact.length<=80));});
test('generated BoardMap.h matches shared projection constants',()=>{const h=fs.readFileSync(new URL('../firmware/include/BoardMap.h',import.meta.url),'utf8');const num=k=>Number(h.match(new RegExp(k+'\\s+(-?[0-9]+)'))[1]);assert.equal(num('BOARD_MAP_W'),BOARD_MAP.w);assert.equal(num('BOARD_MAP_H'),BOARD_MAP.h);assert.equal(num('BOARD_MAP_LON0'),BOARD_MAP.lon0);assert.equal(num('BOARD_MAP_LON1'),BOARD_MAP.lon1);assert.equal(num('BOARD_MAP_LAT0'),BOARD_MAP.lat0);assert.equal(num('BOARD_MAP_LAT1'),BOARD_MAP.lat1);assert.match(h,/BOARD_COAST_BITS\[\d+\]\s*PROGMEM/);const bits=Number(h.match(/BOARD_COAST_BITS\[(\d+)\]/)[1]);assert.equal(bits,BOARD_MAP.w*BOARD_MAP.h/8);});
test('coast bitmap has no isolated full-width black line (扫线伪影守卫)',()=>{ // 用户批注"黑实粗线"：跨180°经线多边形误配对产生的整行假填充带不得回归
 const h=fs.readFileSync(new URL('../firmware/include/BoardMap.h',import.meta.url),'utf8');
 const hex=h.match(/0x[0-9a-fA-F]{2}(?:\s*,\s*0x[0-9a-fA-F]{2})+/)[0];
 const bytes=hex.split(',').map(s=>parseInt(s.trim(),16));
 const W=BOARD_MAP.w,H=BOARD_MAP.h;
 const rows=[];for(let y=0;y<H;y++){let d=0;for(let x=0;x<W;x++){const b=bytes[(y*W+x)>>3];if(b&(1<<(7-(x&7))))d++;}rows.push(d);}
 for(let y=0;y<H;y++)if(rows[y]>0.99*W){
  const a=y>0?rows[y-1]:0,b=y<H-1?rows[y+1]:0;
  assert.ok(a>=0.3*W||b>=0.3*W,'位图行 '+y+' 是孤立全宽黑线（上 '+a+' 下 '+b+' 暗像素）：扫线伪影回归');
 }
});