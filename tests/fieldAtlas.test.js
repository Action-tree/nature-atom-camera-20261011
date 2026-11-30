import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// 图4批注（2026-11-21）：网站结构文案改造，不接 AI——
// ① 展开18面旗标＝与板子同步·鸟语口吻发现视角 ② 窗边共读·捕猎→自然观察（AI 留接口）
// ③ 一起跑一场＋声音猜想→合并集体玩耍 ④ 底部导航：删两键、两边导航键、主标题无副标题、按键去黑
const pages=readFileSync(new URL('../src/field/pages.js',import.meta.url),'utf8');
const atlas=readFileSync(new URL('../src/field/AtlasEntry.jsx',import.meta.url),'utf8');
const reader=readFileSync(new URL('../src/field/FieldReader.jsx',import.meta.url),'utf8');
const playHub=readFileSync(new URL('../src/field/PlayHub.jsx',import.meta.url),'utf8');
const exploration=readFileSync(new URL('../src/field/exploration.js',import.meta.url),'utf8');
const styles=readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');

test('玩法站与板子户外菜单同源：自然观察/集体玩耍/户外手账',()=>{
 assert.match(pages,/id:'coread',kind:'play',label:'自然观察'/,'窗边共读·捕猎 改名 自然观察');
 assert.match(pages,/id:'badge',kind:'play',label:'户外手账'/,'我的手账 改名 户外手账');
 assert.match(pages,/id:'play',kind:'play',label:'集体玩耍/,'新增集体玩耍合并页');
 assert.doesNotMatch(pages,/窗边共读 · 捕猎/,'旧站名不残留');
 const stationsLine=atlas.match(/const STATIONS=\[[\s\S]*?\];/)[0];
 assert.ok(stationsLine.includes("['coread','自然观察',BookOpen]"),'站位单一事实源改名');
 assert.ok(stationsLine.includes("['play','集体玩耍'"),'集体玩耍站位');
 assert.ok(stationsLine.includes("['badge','户外手账',Flag]"),'户外手账站位');
 assert.doesNotMatch(stationsLine,/一起跑一场|声音猜想|我的手账/,'两个游戏卡合并，不再并列两张卡');
});

test('展开12面旗标＝与板子同步·鸟语口吻发现视角',()=>{
 assert.match(atlas,/与板子同步 · 鸟语发现视角/,'旗标展开键改名');
 assert.match(atlas,/展开 12 面旗标/,'原语义保留在 title 提示（12 航段）');
 assert.match(atlas,/鸟语口吻/,'说明行写明鸟语口吻发现视角');
});

test('集体玩耍合并页：一起跑一场＋声音猜想作为两个游戏入口',()=>{
 assert.match(playHub,/集体玩耍/);
 assert.match(playHub,/一起跑一场/);
 assert.match(playHub,/声音猜想/);
 assert.match(playHub,/onGo\(id\)/);
 assert.ok(playHub.includes("['race','一起跑一场'"),'跑步游戏入口');
 assert.ok(playHub.includes("['listen','声音猜想'"),'声音游戏入口');
 assert.match(reader,/page\.id==='play'\)content=<PlayHub/,'FieldReader 渲染合并页');
});

test('自然观察 AI 留接口：本轮不接 AI，只留明确接口说明',()=>{
 assert.match(playHub,/AI/,'集体玩耍页说明 AI 接口位置');
 assert.doesNotMatch(playHub,/ DashScope|fetch\('|api\/live/,'本轮不接 AI 实现');
});

test('底部导航：主标题无副标题、两边导航键、删次要导航键',()=>{
 assert.doesNotMatch(reader,/field-nav-label"><strong>\{page\.label\}<\/strong><span>/,'底部不再渲染副标题 span');
 assert.match(reader,/field-nav-label"><strong>\{page\.label\}<\/strong><\/div>/,'只留一个主标题');
 assert.doesNotMatch(reader,/context-secondary/,'两个次要导航键（封面/手账）从底部删除');
 assert.match(reader,/<span>地图<\/span>/,'左侧是带文字的地图导航键，不再是无字空盒');
 assert.doesNotMatch(reader,/icon-only/,'icon-only 空盒按钮删除');
 assert.match(reader,/context-primary/,'右侧主键保留');
});

test('探索目的地标签与玩法站同步：自然观察/集体玩耍/户外手账',()=>{
 assert.match(exploration,/coread:'自然观察'/);
 assert.match(exploration,/play:'集体玩耍'/);
 assert.match(exploration,/badge:'户外手账'/);
});

test('按键颜色换掉黑色：primary 用主题绿而非墨黑',()=>{
 assert.match(styles,/\.primary\{background:var\(--green\)/,'primary 底色改主题绿');
 assert.doesNotMatch(styles,/\.primary\{background:var\(--ink\)/,'primary 不再用墨黑');
});

test('全局文案跟随：App 提示与回退文案不再叫我的手账',()=>{
 assert.doesNotMatch(app,/我的手账/);
 assert.match(app,/户外手账/);
});
