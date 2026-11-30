// 风 8 卡配图——单一 SVG 源（detail-art-scene.js 同源画法：线条>灰面，四色，禁幻想元素）。
// 每图一个可指认的主体动作；node/生成器走 ESM import，网页 React 动态 import 打包（window 挂载保留给脚本直载场景）。
// 生成：node scripts/gen-wind-art.mjs → firmware/include/WindArt.h（备货不烧录）＋ docs/review/wind-art-preview/*.png
const W=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${c}</svg>`;
const bird=(x,y,s=1)=>`M${x} ${y}q${6*s} ${-7*s} ${13*s} ${-2*s}q${5*s} ${-6*s} ${12*s} ${-3*s}l${-9*s} ${7*s}l${4*s} ${6*s}l${-8*s} ${-3*s}l${-7*s} ${5*s}l${1*s} ${-7*s}z`;
const INK='#203e48',OR='#c96741',GR='#567b6f';
const P=(d,st,w=2,fill='none',cap='round')=>`<path d="${d}" fill="${fill}" stroke="${st}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
const L=(x1,y1,x2,y2,st,w=2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st}" stroke-width="${w}" stroke-linecap="round"/>`;

export const WIND_CARD_ART=[
{id:'tailwind',svg:W(
 `<path d="${bird(150,60,1.8)}" fill="${INK}"/>`+
 P('M30 70q25 -18 55 -8',GR,2)+P('M18 88q30 -20 66 -8',GR,2)+P('M8 106q35 -22 76 -8',GR,2)+
 P('M150 60q30 -12 55 2',OR,1.5)+
 `<circle cx="210" cy="28" r="10" fill="none" stroke="${OR}" stroke-width="2"/>`)},
{id:'headwind',svg:W(
 `<path d="${bird(52,112,1.6)}" fill="${INK}"/>`+
 P('M150 40q22 14 44 0',INK,3)+P('M146 64q26 14 52 0',INK,3)+P('M142 88q30 14 60 0',INK,3)+
 P('M150 40q22 14 44 0',OR,1)+
 P('M30 132q40 -10 80 0',GR,2))},
{id:'seabreeze',svg:W(
 L(0,104,240,104,GR,2)+
 P('M60 100q6 -18 2 -30',GR,2)+P('M110 100q6 -20 2 -34',GR,2)+P('M160 100q6 -18 2 -30',GR,2)+
 P('M20 128q10 -6 20 0',INK,2)+P('M190 128q14 -10 6 -22',INK,2)+
 `<circle cx="206" cy="30" r="11" fill="none" stroke="${OR}" stroke-width="2"/>`+
 P('M196 44l20 0',OR,1.5))},
{id:'trade',svg:W(
 L(10,52,230,52,GR,1.5)+L(10,108,230,108,GR,1.5)+
 P('M30 80h34m0 0l-10 -8m10 8l-10 8',INK,2.5)+
 P('M92 80h34m0 0l-10 -8m10 8l-10 8',INK,2.5)+
 P('M154 80h34m0 0l-10 -8m10 8l-10 8',OR,2.5)+
 `<path d="${bird(196,40,1.3)}" fill="${INK}"/>`)},
{id:'westerly',svg:W(
 P('M60 60q0 -16 16 -16q4 -12 18 -10q14 -10 26 2q16 -2 16 14q0 12 -14 12l-48 0q-14 0 -14 -12z',INK,2.5)+
 P('M24 92q20 -8 40 0',GR,2)+P('M20 108q24 -8 48 0',GR,2)+P('M26 124q18 -6 36 0',GR,2)+
 `<path d="${bird(180,72,1.6)}" fill="${OR}"/>`)},
{id:'updraft',svg:W(
 P('M16 138L150 70',INK,2.5)+
 P('M96 128q20 -34 8 -56',GR,2)+P('M112 118q26 -40 12 -68',GR,2)+
 P('M70 118q16 -10 0 -20q-14 -8 -2 -18',OR,1.5)+
 `<path d="${bird(120,44,1.5)}" fill="${INK}"/>`+
 L(16,138,60,138,INK,2.5))},
{id:'calm',svg:W(
 P('M70 132l0 -34 34 0 0 34z',INK,2)+
 P('M92 98l0 -14',INK,2)+
 P('M92 78q0 -10 0 -20q0 -10 0 -22',GR,2)+
 P('M30 134q6 -4 12 0',OR,1.5)+P('M150 134q6 -4 12 0',OR,1.5)+
 `<circle cx="206" cy="30" r="10" fill="none" stroke="${OR}" stroke-width="2"/>`)},
{id:'shape',svg:W(
 L(70,130,70,36,INK,2.5)+
 P('M70 38l44 12 -44 12z',OR,2)+
 P('M126 96q18 -14 36 0',GR,2)+P('M126 114q22 -16 44 0',GR,2)+
 P('M20 44q14 -8 28 0',INK,1.5)+
 `<path d="${bird(178,58,1.5)}" fill="${INK}"/>`)},
];
if(typeof window!=='undefined')window.WIND_CARD_ART=WIND_CARD_ART;
