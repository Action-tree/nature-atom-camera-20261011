// M19 冒烟：假麦克风＋无 Key 路径，验证页面→WS桥→明确报错，不连 MOSS 不计费。
import {chromium} from '@playwright/test';
const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:390,height:844}});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://localhost:5173/live.html');
await p.screenshot({path:'/tmp/field-shots/live-idle.png'});
await p.getByRole('button',{name:'开始听'}).click();
await p.waitForFunction(()=>document.getElementById('hint').textContent.includes('API_KEY'),{timeout:8000});
await p.screenshot({path:'/tmp/field-shots/live-nokey.png'});
console.log('hint:',await p.locator('#hint').textContent());
console.log('JS errors:',errors.length?errors:'none');
await b.close();
console.log(errors.length===0?'PASS: live 页面＋WS 桥＋无 Key 明确提示':'FAIL');