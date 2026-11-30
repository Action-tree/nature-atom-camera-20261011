import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const demo='demo/alpine-boot';
const output=path.join(root,demo,'dist','nature-atom-alpine-boot.html');
fs.mkdirSync(path.dirname(output),{recursive:true});

const result=await build({
  entryPoints:[path.join(root,demo,'main.js')],
  bundle:true,
  format:'iife',
  write:false,
  minify:true,
  legalComments:'none',
  target:['es2020']
});

let html=fs.readFileSync(path.join(root,demo,'index.html'),'utf8');
let css=fs.readFileSync(path.join(root,demo,'styles.css'),'utf8');
css=css.replace(/url\(["']?(\.\/assets\/[^"')]+)["']?\)/g,(match,relative)=>{
  const file=path.join(root,demo,relative);
  const mime=file.endsWith('.png')?'image/png':'image/jpeg';
  return `url("data:${mime};base64,${fs.readFileSync(file).toString('base64')}")`;
});

html=html.replace('<link rel="stylesheet" href="./styles.css">',()=>`<style>${css}</style>`);
html=html.replace('<script type="module" src="./main.js"></script>',()=>`<script>${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`);
fs.writeFileSync(output,html);

const external=[...html.matchAll(/(?:src|href)=["'](?!data:|#)([^"']+)["']/g)].map(match=>match[1]);
if(external.length)throw new Error(`单文件仍包含外部引用: ${external.join(', ')}`);
console.log(`${path.relative(root,output)} ${fs.statSync(output).size} bytes · self-contained`);
