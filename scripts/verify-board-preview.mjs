import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5173/board-preview.html');
await page.waitForTimeout(400);
const out=await page.evaluate(()=>{
 const R={errors:0,gaps:{},lines:{},flight:{},nav:false,pages:[]};
 const px=(cv,x,y)=>{const d=cv.getContext('2d').getImageData(x,y,1,1).data;return d[0]<128;};
 // 地图故事页：地图带 52..532，正文首行字形顶 544（基线288*2-32）
 const ms=document.getElementById('mapStory');
 // 532..544 应全白（无粗线、无字压图）
 let dark=0;for(let x=0;x<480;x++)if(px(ms,x,538))dark++;
 R.lines.mapBottomBand538=dark;
 // 页眉带 44..52 全白
 dark=0;for(let x=0;x<480;x++)if(px(ms,x,48))dark++;
 R.lines.headerGap48=dark;
 // 南极完整：地图带底缘 530 行应仍有海岸线（南极大陆），且 60% 行（南半球）有内容
 dark=0;for(let x=0;x<480;x++)if(px(ms,x,530))dark++;
 R.lines.antarcticRow530=dark;
 // 飞行屏：文字区 544+ 不压图（地图带 52..532 内外分离）
 const fl=document.getElementById('flight');
 dark=0;for(let y=544;y<740;y+=4){if(px(fl,14,y)||px(fl,100,y))dark++;}
 R.flight.textRowsDark=dark; // 文字应在正文区而非图上：正文区有暗像素属正常，这里查 532..544 过渡
 dark=0;for(let x=0;x<480;x++)if(px(fl,x,538))dark++;
 R.flight.flightGap538=dark;
 // 仰拍/俯拍独立屏：剪影须在图带内出现且不越界到过渡带（用户批注：飞行不止地图界面，要有真轮廓剪影场景）
 const setTilt=v=>{const el=document.getElementById('tilt');el.value=v;el.dispatchEvent(new Event('input'));};
 const bandDark=(cv)=>{let d=0;for(let y=60;y<530;y+=6)for(let x=30;x<450;x+=6)if(px(cv,x,y))d++;return d;};
 setTilt(-40);R.flight.upScreen={bandDark:bandDark(fl)};
 setTilt(90);R.flight.diveScreen={bandDark:bandDark(fl)};
 setTilt(10); // 还原默认
 // 导航按钮
 R.nav=!!document.getElementById('prev')&&!!document.getElementById('next')&&document.getElementById('pageNo').textContent.length>0;
 return R;});
// 翻页回放：点 5 次 next、2 次 prev，零 JS 错误
for(let i=0;i<5;i++)await page.click('#next');
const pageNo=await page.textContent('#pageNo');
for(let i=0;i<2;i++)await page.click('#prev');
const pageNo2=await page.textContent('#pageNo');
console.log(JSON.stringify({...out,pages:{afterNext:pageNo,afterPrev:pageNo2},jsErrors:errors}));
if(out.flight.upScreen.bandDark<50)throw new Error('仰拍屏图带内剪影像素过少：'+out.flight.upScreen.bandDark);
if(out.flight.diveScreen.bandDark<50)throw new Error('俯拍屏图带内剪影/浪纹像素过少：'+out.flight.diveScreen.bandDark);
await browser.close();
