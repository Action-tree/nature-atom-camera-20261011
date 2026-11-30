import React from 'react';
import {SILHOUETTE_SERIES,Silhouette} from '../visual/silhouettes.jsx';
import NodeArt from '../components/NodeArt.jsx';
const PALETTE=[
 ['#294d4b','松绿 · 标本卡底','暗房与标本卡的唯一深色底，承载「显影」仪式感'],
 ['#203e48','墨青 · 正文与标题','所有文字与线描主色'],
 ['#c96741','航迹橙 · 唯一强调','南迁航线、揭示、金句与焦点；一屏只出现一处主强调'],
 ['#567b6f','苔绿 · 事实与来源','科学家说、来源、确认态'],
 ['#e6eff0','冰蓝 · 海面与底纹','地图海色、卡片底、分隔'],
 ['#e6d9a4','极昼金 · 数据高光','暗底上的数字与北夏太阳'],
 ['#f8faf7','纸白 · 页面底','阅读底，墨水屏模式下唯一底色']
];
const MOTIFS=['wing-tail','two-summers','s-route','krill-web','trade-wind-sail','field-note'];
const RULES=[
 '一趴一屏：每个故事停留点与玩法各自成页，翻页靠按钮或方向键，不依赖连续滚动。',
 '墨水屏单色化：深色底翻转为纸白＋墨青线描；彩色填充改为线描或网点，橙只保留为灰阶中最深的一档强调。',
 '无连续动画：墨水屏模式关闭所有过渡与循环动画；显影用一次整屏刷新表达，不做渐变。',
 '触控与按键：所有可点目标 ≥44px；板子三键（上／下／中）与网页方向键／回车一一对应。',
 '轮廓即事实：剪影只保留物种识别点（燕鸥叉尾尖翼、鹭 S 颈匕首喙、麻雀短粗喙），不画照片细节，也不用于鉴定。',
 '数据用等宽：公里、纬度、速度一律 monospace，与故事正文的 sans 区分，读数是读数、故事是故事。'
];
export default function IpGallery(){
 return <section className="gallery-page">
  <header><span className="eyebrow"><span/>视觉规范 · 沉淀版 v1</span><h1>绘风图鉴。<br/><em>一套能被认出来的自然原子笔迹。</em></h1><p className="lead">简约但耐看：纸白底、墨青线、一点航迹橙。所有插图、轮廓与地图共用这套笔迹，换题材不换识别。</p></header>
  <h2 className="gallery-h">一 · 轮廓系列（IP 剪影）</h2>
  <div className="sil-grid">{SILHOUETTE_SERIES.map(s=><article key={s.id} className="sil-card"><Silhouette kind={s.id}/><strong>{s.name}</strong><i>{s.latin}</i><p>{s.shape}</p><span>{s.note}</span></article>)}</div>
  <h2 className="gallery-h">二 · 线描母题（故事插图共用笔迹）</h2>
  <div className="motif-grid">{MOTIFS.map(m=><figure key={m}><NodeArt id={m}/><figcaption>{m}</figcaption></figure>)}</div>
  <h2 className="gallery-h">三 · 色彩系统</h2>
  <div className="swatches">{PALETTE.map(([hex,name,role])=><div key={hex} className="swatch"><i style={{background:hex}}/><strong>{name}</strong><code>{hex}</code><p>{role}</p></div>)}</div>
  <h2 className="gallery-h">四 · 墨水屏规则</h2>
  <ol className="eink-rules">{RULES.map(r=><li key={r}>{r}</li>)}</ol>
  <div className="eink-compare"><div><span className="micro">共读屏 · 彩色</span><Silhouette kind="tern-flight" className="cmp-web"/></div><div className="eink-demo"><span className="micro">墨水屏 · 单色</span><Silhouette kind="tern-flight" className="cmp-eink"/></div></div>
  <p className="fine-print">轮廓与插图为形态简化的原创示意，非照片描摹；物种事实见各故事页「资料来源」。竞猜显影只核对已标注录音的目标声源，不做现场物种鉴定。</p>
 </section>;
}