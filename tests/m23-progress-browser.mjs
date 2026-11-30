import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.TEST_BASE||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const response=await fetch(`${base}/m23-progress.json`);
 assert.equal(response.status,200,'进度 JSON 应可读取');
 const progress=await response.json();
 assert.equal(progress.schema,'nature-atom.m23-progress.v1');
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${base}/m23-progress.html`);
 await page.getByTestId('m23-updated').waitFor();
 assert.equal(await page.locator('#current').textContent(),progress.current);
 const checkText=await page.locator('#checks').textContent();
 for(const check of progress.checks)assert.match(checkText,new RegExp(`${check.result} · ${check.command} · ${check.evidence}`.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 const labels={complete:'已完成',in_progress:'进行中',blocked:'等待人工门'};
 for(const stage of progress.stages){
  const row=page.getByTestId(`stage-${stage.id}`);await row.waitFor();
  assert.match(await row.textContent(),new RegExp(stage.title));
  assert.match(await row.getByTestId('stage-status').textContent(),new RegExp(labels[stage.status]));
  assert.match(await row.textContent(),new RegExp(stage.evidence.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 }
 await page.waitForTimeout(5500);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
 await context.close();
 const live=await browser.newContext();const livePage=await live.newPage();let calls=0;
 await livePage.route('**/m23-progress.json*',async route=>{
  calls++;
  if(calls>2)return route.fulfill({status:503,body:'offline'});
  const data=structuredClone(progress);if(calls===2)data.current='G2 协议验证已更新';
  return route.fulfill({json:data});
 });
 await livePage.goto(`${base}/m23-progress.html`);
 await livePage.locator('#current').filter({hasText:progress.current}).waitFor();
 await livePage.locator('#current').filter({hasText:'G2 协议验证已更新'}).waitFor();
 await livePage.locator('#notice').filter({hasText:'保留最后一次成功读取'}).waitFor();
 assert.equal(await livePage.locator('#current').textContent(),'G2 协议验证已更新');await live.close();
 const malformed=await browser.newContext();const badPage=await malformed.newPage();
 await badPage.route('**/m23-progress.json*',route=>route.fulfill({json:{schema:'nature-atom.m23-progress.v1',stages:[{id:'bad',status:'complete'}],checks:[]}}));
 await badPage.goto(`${base}/m23-progress.html`);
 await badPage.locator('#notice').filter({hasText:'进度数据暂时未更新'}).waitFor();
 assert.equal(await badPage.locator('#current').textContent(),'正在读取当前阶段…');
 assert.equal(await badPage.getByTestId('stage-bad').count(),0);await malformed.close();
 console.log(`M23 PROGRESS PASS：${progress.stages.length} 个阶段与真实 JSON 一致；390px 无横溢；轮询更新/失败保留/异常数据拒绝均通过。`);
}finally{await browser.close();}
