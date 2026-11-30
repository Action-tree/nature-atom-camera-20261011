import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.goto('http://127.0.0.1:5173/board-preview.html');
await page.waitForTimeout(400);
const rows=await page.evaluate(()=>{
 const cv=document.getElementById('mapCover');
 const ctx=cv.getContext('2d');
 const out=[];
 for(let y=0;y<800;y++){let d=0;for(let x=0;x<480;x++){const a=ctx.getImageData(x,y,1,1).data;if(a[0]<128)d++;}if(d>200)out.push([y,d]);}
 return out;});
console.log(JSON.stringify(rows));
await browser.close();
