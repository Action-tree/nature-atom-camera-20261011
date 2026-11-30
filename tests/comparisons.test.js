import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPARISONS,comparisonById,comparisonResult,comparisonReply} from '../src/journey/comparisons.js';

test('首卡来自家庭阅读，桥接n5既有链接n17，不需要IMU',()=>{
 const g=comparisonById('heron-meal-ratio');
 assert.equal(g.nodeId,'n5');assert.equal(g.toNodeId,'n17');
 assert.equal(g.kind,'ratio');assert.equal(g.inputAdapter,'browser_choice');
 assert.deepEqual(g.sourceIds,['book','freenote']);
 assert.equal(g.verification,'family_reading');
 assert.match(g.safety,/不进行真实进食挑战/);
});

test('1/6比例由注册表计算，24公斤对应4公斤纸上想象',()=>{
 const r=comparisonResult('heron-meal-ratio','bucket-24');
 assert.equal(r.bodyMassKg,24);assert.equal(r.foodEquivalentKg,4);
 assert.equal(r.ratio,1/6);assert.equal(r.truth,'fiction');
 assert.equal(r.verification,'family_reading');
 assert.match(comparisonReply(r),/4 公斤/);
 assert.match(comparisonReply(r),/纸上比例想象/);
});

test('未知游戏、未知档位和非比例调用安全拒绝',()=>{
 assert.equal(comparisonById('made-up'),null);
 assert.equal(comparisonById('toString'),null);
 assert.equal(comparisonById('__proto__'),null);
 assert.equal(comparisonResult('heron-meal-ratio','bucket-999'),null);
 assert.equal(comparisonResult('made-up','bucket-24'),null);
});

test('首版只上线一张卡，避免未核验候选混入',()=>{
 assert.deepEqual(Object.keys(COMPARISONS),['heron-meal-ratio']);
});
