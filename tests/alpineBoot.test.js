import test from 'node:test';
import assert from 'node:assert/strict';
import {createBootState,pressLock,releaseLock,openZipper,tickStory,restart,phaseForTime} from '../demo/alpine-boot/logic.js';
import {audioCue,HAPTICS,NatureAudio} from '../demo/alpine-boot/audio.js';
import {createCarabiner,createMountainLayer,createScene,createTent} from '../demo/alpine-boot/scene.js';
import * as sceneModule from '../demo/alpine-boot/scene.js';

test('主锁按住、回弹、打开后进入故事',()=>{
  let s=createBootState();
  assert.equal(s.phase,'IDLE');
  s=pressLock(s); assert.equal(s.phase,'PRESSED');
  s=releaseLock(s); assert.equal(s.phase,'REBOUND');
  s=tickStory(s,450); assert.equal(s.phase,'STORY');
});

test('回弹按每帧增量累计，不会卡在 REBOUND',()=>{
  let s=releaseLock(pressLock(createBootState()));
  for(let i=0;i<30;i++)s=tickStory(s,16);
  assert.equal(['STORY','COLD'].includes(s.phase),true);
  assert.equal(s.storyTime>=0,true);
});

test('拉链未达阈值不推进，点击兜底可打开',()=>{
  let s=createBootState(); s={...s,phase:'STORY',storyTime:1700};
  s=openZipper(s,20); assert.equal(s.zipperOpen,false);
  s=openZipper(s,0,true); assert.equal(s.zipperOpen,true);
});

test('ZIPPER 阶段点击可打开拉链',()=>{
  let s={...createBootState(),phase:'ZIPPER',storyTime:1700};
  s=openZipper(s,0,true);
  assert.equal(s.zipperOpen,true);
});

test('8 秒切片覆盖五个阶段并可重播',()=>{
  assert.equal(phaseForTime(800),'COLD');
  assert.equal(phaseForTime(2200),'ZIPPER');
  assert.equal(phaseForTime(4000),'HANDS');
  assert.equal(phaseForTime(6800),'MOUNTAIN');
  let s={...createBootState(),phase:'REBOUND'};
  s=tickStory(s,450);
  for(let t=0;t<8000;t+=100)s=tickStory(s,100);
  assert.equal(s.phase,'REPLAY');
  s=restart(s); assert.equal(s.phase,'IDLE'); assert.equal(s.storyTime,0);
});

test('声音计划不依赖外部音频文件',()=>{
  assert.deepEqual(audioCue('lock'),['metal','noise']);
  assert.equal(audioCue('zipper').includes('zipper'),true);
  assert.equal(audioCue('wind').includes('noise'),true);
  assert.equal(audioCue('mountain').includes('dry-rustle'),true);
});

test('触感反馈提供按压、回弹与拉链节奏',()=>{
  assert.deepEqual(HAPTICS.press,[12]);
  assert.deepEqual(HAPTICS.release,[18]);
  assert.equal(HAPTICS.zipper.length,3);
});

test('静音偏好在重播解锁后保留',async()=>{
  const audio=new NatureAudio();
  audio.setEnabled(false);
  audio.ctx={state:'running',currentTime:0};
  audio.master={gain:{setTargetAtTime(){}}};
  await audio.unlock();
  assert.equal(audio.muted,true);
  assert.equal(audio.on,false);
});

test('减少动态偏好关闭环境循环位移',()=>{
  assert.equal(typeof sceneModule.motionValue,'function');
  assert.equal(sceneModule.motionValue(true,3.8),0);
  assert.equal(sceneModule.motionValue(false,3.8),3.8);
});

test('三维场景暴露主锁、山体、帐篷与渲染入口',()=>{
  assert.equal(typeof createCarabiner,'function');
  assert.equal(typeof createMountainLayer,'function');
  assert.equal(typeof createTent,'function');
  assert.equal(typeof createScene,'function');
});
