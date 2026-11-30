import test from 'node:test';import assert from 'node:assert/strict';
import {STORY_PAGES,STORY_END,STORY_COVER,storyIndex} from '../src/storyBook.js';
import {BOARD_FLAG_IDS} from '../src/boardMap.js';
test('story spine is the tern-journey arc in route order (bird-view selection)',()=>{
 assert.equal(STORY_PAGES.length,12);
 assert.deepEqual(STORY_PAGES.map(p=>p.id),BOARD_FLAG_IDS);
 assert.equal(storyIndex(BOARD_FLAG_IDS[0]),0);assert.equal(storyIndex('nope'),-1);
 for(const p of STORY_PAGES){assert.ok(p.kicker&&p.title&&p.fact&&p.guide,p.id);assert.ok(p.fact.length<=80,p.id);}
 assert.deepEqual(new Set(STORY_PAGES.map(p=>p.id)).size,12);
});
test('bird-voice selection: only tern-view pages, human-topic detours removed',()=>{
 // 用户批注 2026-11-21：选题标准＝跟着燕鸥的旅程视角，鸟不是被人看的；灯塔/拿破仑/鲁滨逊/帆船/货轮/冰缘人文 detour 全部移除
 const all=STORY_PAGES.map(p=>(p.kicker||'')+(p.title||'')+(p.fact||'')+(p.guide||'')).join('');
 for(const w of ['灯塔','拿破仑','鲁滨逊','帆船','货轮','冰缘','皇帝','压舱'])assert.ok(!all.includes(w),'鸟视角页不应出现人文 detour：'+w);
 for(const p of STORY_PAGES)assert.ok(/我|我们/.test(p.guide),p.id+' guide 应是燕鸥第一人称（鸟语视角）');
 for(const p of STORY_PAGES)assert.match(p.kicker,/^\d\d · /,p.id+' kicker 统一为序号格式');
});
test('cover opens the story and end closes the two summers honestly',()=>{
 assert.match(STORY_COVER.title,/2个夏天|两个夏天/);assert.match(STORY_COVER.text,/70,900/);
 assert.match(STORY_END.title,/讲完/);assert.match(STORY_END.text,/70,900/);assert.match(STORY_END.text,/两个夏天/);
});