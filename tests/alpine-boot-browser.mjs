import {chromium} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const root=process.cwd();
const file=path.join(root,'demo/alpine-boot/dist/nature-atom-alpine-boot.html');
const artifacts=path.join(root,'demo/alpine-boot/artifacts');
fs.mkdirSync(artifacts,{recursive:true});

const browser=await chromium.launch({
  headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']
});
const context=await browser.newContext({viewport:{width:430,height:932},deviceScaleFactor:1});
const page=await context.newPage();
const cdp=await context.newCDPSession(page);
const pageErrors=[];
const consoleErrors=[];
const remoteRequests=[];
page.on('pageerror',error=>pageErrors.push(error.message));
page.on('console',message=>{
  if(message.type()==='error')consoleErrors.push(message.text());
});
page.on('request',request=>{
  if(/^https?:/.test(request.url()))remoteRequests.push(request.url());
});

const phases=[];
async function phase(){
  const value=await page.locator('#app').getAttribute('data-phase');
  if(phases.at(-1)!==value)phases.push(value);
  return value;
}
async function waitPhase(expected,timeout=20000){
  try{
    await page.waitForFunction(value=>document.querySelector('#app')?.dataset.phase===value,expected,{timeout});
  }catch(error){
    const current=await phase();
    throw new Error(`等待阶段 ${expected} 超时；当前 ${current}；已记录 ${phases.join(' → ')}`);
  }
  await phase();
}
async function screenshot(name){
  const capture=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  fs.writeFileSync(path.join(artifacts,name),Buffer.from(capture.data,'base64'));
}

try{
  await page.goto(pathToFileURL(file).href,{waitUntil:'load'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout:30000});
  await waitPhase('IDLE');
  if(await page.locator('#fallback').isVisible())throw new Error('WebGL fallback is visible');
  await screenshot('01-boot.png');

  const lock=page.locator('#carabiner');
  const box=await lock.boundingBox();
  if(!box)throw new Error('主锁没有可点击区域');
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.waitForTimeout(140);
  await waitPhase('PRESSED',5000);
  await page.mouse.up();
  await page.waitForFunction(()=>['STORY','COLD','ZIPPER'].includes(document.querySelector('#app').dataset.phase),null,{timeout:10000});

  const dragHandle=await page.waitForFunction(()=>{
    if(document.querySelector('#app')?.dataset.phase!=='ZIPPER')return false;
    const control=document.querySelector('#zipper');
    const rect=control.getBoundingClientRect();
    const startY=rect.top+rect.height/2;
    control.setPointerCapture=()=>{};
    control.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7,button:0,clientY:startY}));
    control.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:7,button:0,clientY:startY-110}));
    const result={
      travel:Number.parseFloat(control.style.getPropertyValue('--pull-travel')),
      dragging:control.dataset.dragging,
      open:control.dataset.open
    };
    control.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7,button:0,clientY:startY-110}));
    return result;
  },null,{timeout:20000});
  const dragResult=await dragHandle.jsonValue();
  if(!Number.isFinite(dragResult.travel)||dragResult.travel<80)throw new Error('拉链没有跟随手指上滑');
  if(dragResult.dragging!=='true'||dragResult.open!=='true')throw new Error('拉链上滑没有打开');
  await phase();
  await page.waitForTimeout(250);
  await screenshot('02-zipper.png');

  await waitPhase('HANDS',15000);
  await screenshot('03-hands.png');
  await page.waitForFunction(()=>['MOUNTAIN','REPLAY'].includes(document.querySelector('#app').dataset.phase),null,{timeout:20000});
  await phase();
  await screenshot('04-mountain.png');
  await waitPhase('REPLAY',12000);
  if(!(await page.locator('#replay').isVisible()))throw new Error('重播按钮未出现');
  if(!(await page.locator('#share').isVisible()))throw new Error('分享按钮未出现');
  if(!(await page.locator('#copy').textContent()).includes('尼泊尔'))throw new Error('山景字卡缺少营地信息');

  const soundBefore=await page.locator('#sound').getAttribute('aria-pressed');
  await page.locator('#sound').click();
  const soundAfter=await page.locator('#sound').getAttribute('aria-pressed');
  if(soundBefore===soundAfter)throw new Error('静音按钮没有切换');

  const [download]=await Promise.all([
    page.waitForEvent('download',{timeout:10000}),
    page.locator('#share').click()
  ]);
  const downloadStream=await download.createReadStream();
  if(!downloadStream)throw new Error('分享文件没有可读取内容');
  const chunks=[];
  for await(const chunk of downloadStream)chunks.push(chunk);
  const sharedHtml=Buffer.concat(chunks).toString('utf8');
  const shareName=download.suggestedFilename();
  const shareExternalRefs=[...sharedHtml.matchAll(/(?:src|href)=["'](?!data:|#)([^"']+)["']/g)].map(match=>match[1]);
  if(shareName!=='nature-atom-alpine-boot.html')throw new Error(`分享文件名不正确: ${shareName}`);
  if(!sharedHtml.includes('data-phase="boot"'))throw new Error('分享文件未重置到开机状态');
  if(shareExternalRefs.length)throw new Error(`分享文件仍含外部引用: ${shareExternalRefs.join(', ')}`);

  await page.locator('#replay').click();
  await waitPhase('IDLE');
  await lock.focus();
  await page.keyboard.down('Space');
  await page.waitForTimeout(100);
  await waitPhase('PRESSED',5000);
  await page.keyboard.up('Space');
  await page.waitForFunction(()=>['STORY','COLD','ZIPPER'].includes(document.querySelector('#app').dataset.phase),null,{timeout:10000});
  if((await page.locator('#sound').getAttribute('aria-pressed'))!=='false')throw new Error('重播后按压重新开启了声音');

  const overflow=await page.evaluate(()=>{
    const selectors=['#carabiner','#zipper','#replay','#share','#share-status','#sound','#copy','.brand'];
    const bad=[];
    for(const selector of selectors){
      for(const element of document.querySelectorAll(selector)){
        const rect=element.getBoundingClientRect();
        if(!rect.width||!rect.height)continue;
        if(rect.left<-1||rect.right>innerWidth+1||rect.top<-1||rect.bottom>innerHeight+1){
          bad.push({selector,left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom});
        }
      }
    }
    return {width:innerWidth,height:innerHeight,bad};
  });

  const report={
    file:path.relative(root,file),
    viewport:{width:430,height:932},
    phases,
    pageErrors,
    consoleErrors,
    remoteRequests,
    share:{name:shareName,bytes:Buffer.byteLength(sharedHtml),externalRefs:shareExternalRefs},
    overflow,
    screenshots:['01-boot.png','02-zipper.png','03-hands.png','04-mountain.png']
  };
  fs.writeFileSync(path.join(artifacts,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  if(pageErrors.length||consoleErrors.length||remoteRequests.length||overflow.bad.length){
    throw new Error('浏览器验收存在错误、外部请求或溢出');
  }
}finally{
  await browser.close();
}
