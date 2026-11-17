import React from 'react';
// 原创鸟类轮廓插画（field-guide  pictogram，非照片、非现场鉴定）。
// revealed=false：奶油色线条轮廓，藏在故事里；revealed=true：显影上色。
const PLATES={
 falcon:{body:'#5b6b70',accent:'#c96741',
  outline:'M150 186C140 176 138 160 145 150L100 70C95 58 105 50 116 56L150 112L184 56C195 50 205 58 200 70L155 150C162 160 160 176 150 186Z',
  detail:'M150 112L150 150M116 56L138 96M184 56L162 96',
  eye:[150,168],beak:'M150 186L146 196L154 196Z'},
 blackbird:{body:'#303738',accent:'#d8a441',
  outline:'M95 130C90 100 115 85 140 88C160 70 185 72 195 90L216 95L196 103C200 126 185 146 160 151L110 158L60 176L48 160L92 140Z',
  detail:'M118 110Q155 108 168 130L118 143M150 151L152 182M166 149L171 182',
  eye:[178,90],beak:'M195 90L216 95L196 103Z'},
 weaver:{body:'#a08260',accent:'#e6d9a4',
  outline:'M150 82C112 86 96 120 101 151C106 186 194 186 199 151C204 120 188 86 150 82Z',
  detail:'M40 48L262 44M150 48L150 82M118 110Q150 100 182 110M112 140Q150 132 188 140',
  eye:[206,60],beak:'M226 58L240 62L227 67Z',
  extra:'M185 72C180 58 192 50 203 54C211 46 223 48 227 58L227 67C228 79 217 87 205 85L190 89Z',hole:[150,150]},
 tern:{body:'#e8e0cd',accent:'#303638',
  outline:'M62 110C100 95 150 95 185 105L236 100L252 108L236 113C200 121 150 123 110 118Z',
  detail:'M140 105Q120 58 95 44Q132 72 152 100M140 113Q125 152 100 166Q136 140 153 116M62 110L30 94L46 110L30 126Z',
  eye:[210,104],beak:'M236 100L252 108L236 113Z',cap:'M185 100Q210 92 236 100L236 106Q210 100 185 106Z'},
 heron:{body:'#5f7d86',accent:'#d8a441',
  outline:'M108 150C106 126 128 110 152 112C176 114 190 130 188 148C186 165 158 173 136 169C122 166 110 160 108 150Z',
  detail:'M186 138C202 128 198 104 208 88C214 78 226 76 232 84M148 170L146 202M166 169L171 202M118 150Q150 140 182 148',
  eye:[228,84],beak:'M232 84L260 90L232 93Z'},
 flock:{body:'#8aa2ac',accent:'#c96741',
  outline:'M66 132Q150 92 234 132Q150 156 66 132Z',
  detail:'M96 122q9 -9 18 0q9 -9 18 0M140 110q9 -9 18 0q9 -9 18 0M168 130q9 -9 18 0q9 -9 18 0M116 140q9 -9 18 0q9 -9 18 0',
  eye:[150,124],beak:'M150 124L158 126L150 128Z'},
 swan:{body:'#e8e0cd',accent:'#d8a441',
  outline:'M94 150C94 128 120 116 148 118C176 120 198 132 200 150C200 163 176 171 148 171C120 171 94 164 94 150Z',
  detail:'M198 142C212 130 206 104 214 88C219 78 231 78 236 86M108 150Q150 142 192 150',
  eye:[232,86],beak:'M236 86L254 90L236 94Z'},
 mallard:{body:'#5f7d6a',accent:'#d8a441',
  outline:'M90 148C90 126 116 114 146 116C176 118 198 130 200 148C200 162 176 171 146 171C118 171 90 162 90 148Z',
  detail:'M198 138C208 128 206 112 216 104C224 98 236 100 240 110M108 148Q150 140 192 148',
  eye:[234,108],beak:'M240 110L264 114L240 119Z'}
};
export default function BirdPlate({bird='blackbird',revealed=false}){
 const p=PLATES[bird]||PLATES.blackbird;const line=revealed?p.body:'#cfe0d2';
 return <svg viewBox="0 0 300 220" className={'plate-bird '+(revealed?'revealed':'')} role="img"
  aria-label={revealed?'显影后的鸟类参考插画':'藏在故事里的鸟类轮廓'}>
  <path d="M27 196Q153 190 273 196" fill="none" stroke="currentColor" strokeWidth="1" opacity=".25"/>
  {p.extra&&<path d={p.extra} fill={revealed?p.body:'none'} stroke={line} strokeWidth="2" strokeLinejoin="round"/>}
  <path d={p.outline} fill={revealed?p.body:'none'} stroke={line} strokeWidth="2.4" strokeLinejoin="round" opacity={revealed?1:.9}/>
  {p.cap&&revealed&&<path d={p.cap} fill={p.accent}/>}
  <path d={p.detail} fill="none" stroke={revealed?'#f8faf7':line} strokeWidth="1.6" opacity={revealed?.55:.7} strokeLinecap="round"/>
  {p.hole&&<circle cx={p.hole[0]} cy={p.hole[1]} r="13" fill={revealed?'#294d4b':'none'} stroke={line} strokeWidth="2"/>}
  <path d={p.beak} fill={revealed?p.accent:'none'} stroke={line} strokeWidth="2" strokeLinejoin="round"/>
  {revealed&&<><circle cx={p.eye[0]} cy={p.eye[1]} r="3.4" fill="#f8faf7"/><circle cx={p.eye[0]} cy={p.eye[1]} r="1.7" fill="#182624"/></>}
  {!revealed&&<text x="150" y="212" textAnchor="middle" fontSize="9" fill="currentColor" opacity=".5" fontFamily="monospace">READ TO DEVELOP / 阅读显影</text>}
 </svg>;
}