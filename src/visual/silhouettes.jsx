import React from 'react';
// 自然原子 IP 轮廓系列：单色剪影，依据物种形态特征简化绘制，非照片描摹，不用于物种鉴定。
export const SILHOUETTE_SERIES=[
 {id:'tern-flight',name:'北极燕鸥 · 飞',latin:'Sterna paradisaea',group:'鸟',shape:'翼尖长而窄，尾深叉如燕尾',note:'繁殖期黑帽延伸到喙基、喙红；非繁殖期额变白。剪影保留叉尾与尖翼两个识别点。'},
 {id:'tern-perch',name:'北极燕鸥 · 停',latin:'Sterna paradisaea',group:'鸟',shape:'停栖时尾流苏垂过枝线',note:'停栖姿态尾羽合拢仍见深叉；腿短、身横置，与鹭的直立区分。'},
 {id:'heron',name:'大蓝鹭 · 立',latin:'Ardea herodias',group:'鸟',shape:'颈呈 S 形，喙匕首状，腿长于身',note:'站立时颈缩成 S、喙前指如匕首；飞行时颈缩回、腿后伸，与燕鸥伸直颈不同。'},
 {id:'blackbird',name:'欧乌鸫 · 雄',latin:'Turdus merula',group:'鸟',shape:'尾较长，喙细而尖',note:'成年雄鸟通体黑、喙橙黄；长乐句鸣声与细喙长尾轮廓一起作为竞猜线索。'},
 {id:'sparrow',name:'家麻雀 · 雄',latin:'Passer domesticus',group:'鸟',shape:'喙短粗圆锥状，身圆尾短',note:'食谷喙形短粗；与树麻雀不同种，剪影只表现喙形与体量，不做产地判断。'},
 {id:'ostrich',name:'鸵鸟',latin:'Struthio camelus',group:'鸟 · 对照',shape:'颈长腿长，两趾，羽松散',note:'现存最大鸟，不会飞；奔跑步幅大，作为运动会速度对照的上限参照。'},
 {id:'roadrunner',name:'走鹃',latin:'Geococcyx californianus',group:'鸟 · 对照',shape:'尾长下垂，有冠羽，善跑',note:'翅短圆、尾长而下垂，奔跑多于飞行；轮廓强调尾与冠，不与燕鸥混淆。'},
 {id:'coyote',name:'郊狼',latin:'Canis latrans',group:'哺乳 · 对照',shape:'吻尖耳立，尾下垂而蓬松',note:'犬科对照：耳立、吻尖、尾下垂；与家犬剪影区分在尾位与吻比例。'},
 {id:'runner',name:'人 · 摆臂',latin:'Homo sapiens',group:'哺乳 · 对照',shape:'躯干前倾，屈肘摆臂',note:' sprint 姿态前倾、屈肘约直角；运动会里「我」的标记，与动物同尺度比较。'}
];
const P={
 'tern-flight':<><path d="M115 82C88 66 55 39 14 21C46 24 87 35 121 60C144 33 176 15 214 10C184 32 161 56 141 83L207 118L145 100L169 143L127 104C119 99 107 100 98 96L76 98L91 88C99 82 107 83 115 82Z" fill="currentColor"/><path d="M93 90L76 96L97 94Z" fill="#c96741"/></>,
 'tern-perch':<><path d="M78 72C76 43 102 35 119 51C136 42 159 52 165 75C167 96 156 107 132 109L195 133L126 122L98 112C79 115 63 97 66 82L52 78L78 72Z" fill="currentColor"/><path d="M105 117L99 140M122 120L123 140M43 142H185" stroke="currentColor" strokeWidth="4" fill="none"/></>,
 'heron':<><path d="M92 104C98 92 128 88 150 96L196 92L176 116C150 124 112 124 96 114Z" fill="currentColor"/><path d="M112 100C100 92 98 84 104 76C110 68 122 66 122 56C122 46 112 42 110 34" stroke="currentColor" strokeWidth="9" strokeLinecap="round" fill="none"/><circle cx="109" cy="31" r="7" fill="currentColor"/><path d="M102 28L76 34L103 37Z" fill="currentColor"/><path d="M118 118L110 150M110 150l-8 4M110 150l9 3M136 118L146 150M146 150l-8 4M146 150l9 3" stroke="currentColor" strokeWidth="3" fill="none"/></>,
 'blackbird':<g transform="translate(14,-14) scale(.8)"><path d="M101 126C93 105 106 86 127 86C143 60 172 61 184 81L214 87L187 96C196 117 185 140 164 148L106 157L53 173L39 158L91 132Z" fill="currentColor"/><path d="M147 148L150 177L163 185M163 147L179 177L190 181M150 177L140 184M179 177L171 184" fill="none" stroke="currentColor" strokeWidth="3"/></g>,
 'sparrow':<g transform="translate(14,-14) scale(.8)"><path d="M87 133C81 106 105 91 130 91C134 69 158 61 178 74L194 93L212 97L192 105C196 124 181 148 160 155L108 161L64 174L53 160L90 140Z" fill="currentColor"/><path d="M143 155L141 177L128 185M158 154L163 179L178 185M140 178L153 184M163 179L155 187" fill="none" stroke="currentColor" strokeWidth="3"/></g>,
 'ostrich':<><path d="M60 96C60 74 92 62 118 66C140 69 150 84 148 98C146 112 128 120 104 120C80 120 60 112 60 96Z" fill="currentColor"/><path d="M142 84C150 60 148 40 156 28C160 22 168 22 170 28C172 34 166 38 164 44C160 58 162 74 156 90Z" fill="currentColor"/><circle cx="165" cy="27" r="7" fill="currentColor"/><path d="M171 25l15 3-15 4z" fill="currentColor"/><path d="M62 92C48 84 40 88 34 96C44 98 52 100 60 100Z" fill="currentColor"/><path d="M96 118L92 146M92 146l-8 6M92 146l10 4M124 118L128 146M128 146l-8 6M128 146l10 4" stroke="currentColor" strokeWidth="4" fill="none"/></>,
 'roadrunner':<><path d="M96 84C104 70 128 66 142 74C150 62 166 60 172 68L186 72L172 78C176 90 164 100 146 102L112 104Z" fill="currentColor"/><path d="M100 96L40 128L48 132L104 106Z" fill="currentColor"/><path d="M100 100L52 140L60 142L106 108Z" fill="currentColor"/><path d="M150 64l6 -10 4 10 6 -8 3 9z" fill="currentColor"/><path d="M124 102L120 132M120 132l-10 6M120 132l12 4M140 100L144 130M144 130l-8 6M144 130l12 4" stroke="currentColor" strokeWidth="3.5" fill="none"/></>,
 'coyote':<><path d="M70 92C74 76 96 68 122 70C140 71 152 78 156 88L170 84C176 74 186 70 192 74L204 80L192 86C190 96 182 100 172 100L150 104C140 112 120 114 100 110C84 107 70 102 70 92Z" fill="currentColor"/><path d="M176 74l4 -12 6 10zM186 72l6 -10 4 10z" fill="currentColor"/><path d="M72 92C56 96 46 108 44 120C56 116 66 108 74 102Z" fill="currentColor"/><path d="M92 108L88 138M116 112L114 138M140 106L144 136M156 100L162 134" stroke="currentColor" strokeWidth="4" fill="none"/></>,
 'runner':<><circle cx="152" cy="38" r="10" fill="currentColor"/><path d="M146 50C138 62 132 76 128 90L140 94C146 80 152 66 156 56Z" fill="currentColor"/><path d="M148 58L170 70L186 62M140 66L118 78L104 70M132 90L150 108L146 132M130 92L110 108L92 104" stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none"/></>
};
export function Silhouette({kind='tern-flight',className='',...props}){
 return <svg className={'silhouette '+className} viewBox="0 0 240 160" role="img" aria-label={SILHOUETTE_SERIES.find(s=>s.id===kind)?.name||'轮廓'} xmlns="http://www.w3.org/2000/svg" {...props}>{P[kind]||P['tern-flight']}</svg>;
}
export const RACE_MARK={ostrich:'ostrich',roadrunner:'roadrunner',coyote:'coyote',bolt:'runner',child:'runner'};