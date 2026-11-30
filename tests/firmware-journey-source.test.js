import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../firmware/src/Journey.cpp',import.meta.url),'utf8');

test('保存前拒绝ArduinoJson溢出，避免截断快照被当成成功',()=>{
 assert.match(source,/doc\.overflowed\(\)/);
 assert.ok(source.indexOf('doc.overflowed()')<source.indexOf('saveJson(PATH,doc)'));
});

test('恢复缓冲及清空操作不创建整数组栈临时量',()=>{
 assert.match(source,/static std::array<StoredJourneyEvent,64> loaded/);
 assert.doesNotMatch(source,/\bloaded\s*=\s*\{\s*\}/);
 assert.match(source,/for\(auto& item:loaded\)item=StoredJourneyEvent\{\}/);
});

test('上传确认只遍历有效事件且拒绝空ID',()=>{
 assert.match(source,/markUploaded[\s\S]*eventId\.empty\(\)/);
 assert.match(source,/for\(std::size_t i=0;i<size;i\+\+\)/);
});

test('事件容量耗尽也进入未保存态，不能伪报离线已保存',()=>{
 assert.match(source,/if\(size>=events\.size\(\)\)\{JourneyLogic::noteSave\(state,false\);return false;\}/);
});
