import test from 'node:test';import assert from 'node:assert/strict';
import {storyPack,nodeById,THEME} from '../src/storyEngine.js';
// Board e-ink layout fit contract. Replicates firmware Display.cpp wrap metrics:
// logical width bound x=14..226 (212 usable); CJK=16px, ASCII=8px, CJK punctuation
// (U+3000-303F, U+FF00-FFEF) forced fullwidth=16px, U+00B7 absent=0px; letter spacing ls.
// Any theme's flag content must fit these regions without truncation.
const W=ch=>{const cp=ch.codePointAt(0);if(cp===0xB7)return 0;if((cp>=0x3000&&cp<=0x303F)||(cp>=0xFF00&&cp<=0xFFEF))return 16;return cp>255?16:8;};
const lines=(t,ls)=>{let x=14,n=1;for(const ch of t){const w=W(ch);if(ch==='\n'||x+w+ls>226){x=14;n++;if(ch==='\n')continue;}x+=w+ls;}return n;};
// region: [letterSpacing, maxLines] mirroring renderMap/renderFlag wrap(y,end) baselines.
const REGION={mapTitle:[2,2],mapNote:[0,1],guide:[2,4],fact:[2,5],journal:[2,3],prompt:[2,3],option:[2,1],unit:[2,3],reveal:[2,6],journal3:[2,3],next:[2,2]};
const fit=(id,region,text)=>{const [ls,cap]=REGION[region];assert.ok(lines(text,ls)<=cap,`${id} ${region} truncates: ${lines(text,ls)} lines > ${cap} [${text}]`);};
test('every theme flag fits the e-ink map/flag text regions',()=>{
 const p=storyPack(nodeById(THEME.nodes[0].id),{city:'故事链'},[]);
 assert.ok(p.flags.length>0);
 for(const f of p.flags){
  let note=f.note||'';if(f.offRoute){const c=note.lastIndexOf('，');if(c>0)note=note.slice(c+1);}
  fit(f.id,'mapTitle',f.title);fit(f.id,'mapNote',note);
  fit(f.id,'guide',f.guide);fit(f.id,'fact',f.fact);fit(f.id,'journal',f.journal);
  if(f.guess){fit(f.id,'prompt',f.guess.prompt);
   if(f.guess.kind==='choice')for(const o of f.guess.options)fit(f.id,'option','- '+o);
   if(f.guess.kind==='number')fit(f.id,'unit','单位：'+f.guess.unit+'。BOOT 录下你猜的数字。');
   if(typeof f.guess.reveal==='string')fit(f.id,'reveal',f.guess.reveal);}
  fit(f.id,'journal3','手账：'+f.journal);
  if(f.next)fit(f.id,'next','下一旗标：'+f.next);
 }
});
test('single-line board footers stay within 212px at ls=0',()=>{
 const footers=['上下翻页 中键线索 长按菜单','上下选择 中键确认 不猜鸟名','中键确认 BOOT退回 上翻回看','中键返回 待转写不是文字','上下选旗 中键打开 BOOT录音','中键下一页 BOOT录猜想','中键下一页 看猜想','BOOT录猜想 中键看揭示','中键回地图','内容较长，请在手机看全文'];
 for(const f of footers)assert.ok(lines(f,0)===1,`footer wraps: ${f}`);
});