// tests/windShake.test.js — 摇一摇出图：纯函数原生测试＋固件接线断言（spec 2026-11-22 阶段 2）
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('shake: ShakeTracker/windCardForDay 原生行为（g++ 编译运行）',()=>{
 const src=read('../firmware/include/Shake.h');
 const dir=mkdtempSync(join(tmpdir(),'shake-'));
 const cpp=join(dir,'t.cpp');
 writeFileSync(cpp,src+'\n#include <cassert>\n#include <cstdio>\nint main(){\n'
  // |a|>1.5g 连续 ≥3 样本才触发；中间回落清零
  +'ShakeTracker st;\n'
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 1/3
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 2/3
  +'assert(st.feed(2.0f,0,0)==true);\n'       // 3/3 → 触发并自复位
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 触发后重新累计（防连响）
  +'assert(st.feed(0.9f,0,0)==false);\n'      // 回落清零
  +'assert(st.feed(2.0f,0,0)==false);\n'      // 清零后重数
  +'assert(st.feed(2.0f,0,0)==false);\n'
  +'assert(st.feed(2.0f,0,0)==true);\n'
  // 合成幅值：斜着甩也算
  +'ShakeTracker s2;\n'
  +'for(int i=0;i<2;i++)s2.feed(1.0f,1.0f,1.0f);\n' // |a|=√3≈1.73g>1.5
  +'assert(s2.feed(1.0f,1.0f,1.0f)==true);\n'
  // 每日卡：确定性 mod 8，负数不越界
  +'assert(windCardForDay(0)==0);\n'
  +'assert(windCardForDay(1)==1);\n'
  +'assert(windCardForDay(8)==0);\n'
  +'assert(windCardForDay(9)==1);\n'
  +'assert(windCardForDay(-1)==7);\n'
  +'printf("shake-ok");return 0;\n}\n','utf8');
 const out=execFileSync('g++',['-std=c++11','-o',join(dir,'t'),cpp]).toString()||
  execFileSync(join(dir,'t')).toString();
 assert.ok(out.includes('shake-ok'));
});

test('shake: 固件接线断言（Sensors/Display/main/WindArt）',()=>{
 // 惰性：接线未落时明确指出缺哪条
 const sensors=read('../firmware/src/Sensors.cpp');
 assert.ok(sensors.includes('shake.feed('),'Sensors.cpp sensorTask 未喂 shake');
 const board=read('../firmware/include/Board.h');
 assert.ok(board.includes('float readShake();')||board.includes('bool readShake();'),'Board.h 缺 readShake 声明');
 const display=read('../firmware/src/Display.cpp');
 assert.ok(display.includes('renderWindToday'),'Display.cpp 缺 kind=12 渲染');
 const main=read('../firmware/src/main.cpp');
 assert.ok(main.includes('#include "WindArt.h"'),'main.cpp 未 include WindArt.h');
 assert.ok(main.includes('WIND_EPOCH'),'main.cpp 缺每日卡 epoch');
 assert.ok(main.includes('readShake()'),'main.cpp loop 未接摇一摇');
 assert.ok(main.includes('fw=v15')||main.includes('"v15"'),'FW_VERSION 未升 v15');
 const wind=read('../firmware/include/WindArt.h');
 assert.ok(wind.includes('WIND_ART_COUNT=8'),'WindArt.h 未生成/不完整');
});
