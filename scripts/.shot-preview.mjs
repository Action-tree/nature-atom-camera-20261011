import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.goto('http://127.0.0.1:5173/board-preview.html');
await page.waitForTimeout(400);
for(const id of ['mapCover','mapStory']){
 const b64=await page.evaluate(id=>document.getElementById(id).toDataURL('image/png').split(',')[1],id);
 writeFileSync('/tmp/preview-'+id+'.png',Buffer.from(b64,'base64'));
}
// 飞行屏三态：仰拍(-40)/平握(10)/俯拍(90)
for(const [name,tilt] of [['flight-up',-40],['flight-high',10],['flight-dive',90]]){
 await page.evaluate(v=>{const el=document.getElementById('tilt');el.value=v;el.dispatchEvent(new Event('input'));},tilt);
 const b64=await page.evaluate(()=>document.getElementById('flight').toDataURL('image/png').split(',')[1]);
 writeFileSync('/tmp/preview-'+name+'.png',Buffer.from(b64,'base64'));
}
await browser.close();console.log('done');
