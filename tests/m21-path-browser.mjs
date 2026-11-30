// M21-T2：底部是随当前选择变化的单一情境路径，不是 28 页机械菜单。
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=process.env.M21_BASE||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--disable-audio-output']});
try{
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.locator('.field-header').waitFor();
 await page.getByRole('button',{name:'回到字堆'}).click();await page.locator('.stack-page').waitFor();
 await page.getByRole('button',{name:'下一个字'}).click();
 const primary=page.getByTestId('context-primary');
 await primary.waitFor({timeout:3000});
 assert.match(await primary.textContent(),/火岛/);
 assert.match(await primary.textContent(),/火/);
 assert.equal(await page.locator('.context-secondary').count()<=2,true);
 assert.equal(await page.locator('text=/第 .* \/ 28 趴/').count(),0);
 await primary.click();
 await page.locator('.island-page').waitFor();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-atom-tern-v2')));
 assert.equal(saved.explore.pageId,'island-fire');
 assert.equal(saved.explore.subject,'fire');
 assert.equal(saved.explore.charId,'火');
 assert.deepEqual(errors,[]);
 console.log('M21 PATH PASS：当前字→情境主路径→岛屿→共享 explore 状态。');
}finally{await browser.close();}
