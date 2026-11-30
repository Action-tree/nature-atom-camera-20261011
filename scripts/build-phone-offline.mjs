// 生成单文件手机离线镜像：dist 的 JS/CSS 内联＋鸟鸣 mp3 转 data URL。
// 环境音 nature.mp3（13.8MB）不内联：播放器自带 onError 诚实降级。
// 用法：node scripts/build-phone-offline.mjs → 自然原子-手机离线版.html（AirDrop/微信传到手机直接打开）
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
execFileSync(process.execPath,[path.join(root,'node_modules','vite','bin','vite.js'),'build'],{cwd:root,stdio:'inherit'});
const dist=path.join(root,'dist');
let html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const jsFile=html.match(/src="\/assets\/([^"]+\.js)"/)[1];
const cssFile=html.match(/href="\/assets\/([^"]+\.css)"/)[1];
let js=fs.readFileSync(path.join(dist,'assets',jsFile),'utf8');
const css=fs.readFileSync(path.join(dist,'assets',cssFile),'utf8');
for(const bird of ['blackbird','sparrow']){
 const b64=fs.readFileSync(path.join(root,'public','birds',bird+'.mp3')).toString('base64');
 const needle='/birds/'+bird+'.mp3';
 if(!js.includes(needle))throw new Error('clip path not found in bundle: '+needle);
 js=js.split(needle).join('data:audio/mpeg;base64,'+b64);
}
js=js.replace(/<\/script/gi,'<\\/script');
html=html.replace(/<script type="module" crossorigin src="\/assets\/[^"]+\.js"><\/script>/,()=>'<script type="module">'+js+'</script>');
html=html.replace(/<link rel="stylesheet" crossorigin href="\/assets\/[^"]+\.css">/,()=>'<style>'+css+'</style>');
const notice=`<script>
window.__NATURE_OFFLINE__=true;
document.addEventListener('DOMContentLoaded',function(){
 var d=document.createElement('div');
 d.textContent='离线镜像 · 无需网络 · 记录只保存在本机';
 d.setAttribute('role','status');
 d.style.cssText='position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:60;background:#254751;color:#f2f6ef;font:12px/1 system-ui,sans-serif;padding:8px 14px;border-radius:999px;box-shadow:0 4px 14px rgba(29,36,26,.25);pointer-events:none;white-space:nowrap';
 document.body.appendChild(d);
 setTimeout(function(){d.style.transition='opacity .6s';d.style.opacity='0';setTimeout(function(){d.remove()},700)},6000);
});
</script>`;
html=html.replace('</head>',notice+'</head>');
if(html.includes('/assets/'))throw new Error('external asset reference remains');
const out=path.join(root,'自然原子-手机离线版.html');
fs.writeFileSync(out,html);
console.log('offline mirror written:',out,(fs.statSync(out).size/1048576).toFixed(2)+'MB');