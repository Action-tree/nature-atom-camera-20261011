export const SOURCES = [
 {id:'motion',label:'摆臂速度换算',note:'每次交替摆臂假设对应一步，步长固定为0.8米。估算速度(km/h)=摆臂次数/分钟 × 0.8 × 60 ÷ 1000。原地摆臂也会产生数字，不是实测跑速或距离；100米时间按当前估算匀速外推。进度为游戏完成度。'},
 {id:'tracking',label:'迁徙研究 · Egevang 等，PNAS 2010',url:'https://www.pnas.org/doi/10.1073/pnas.0909493107',note:'11 只格陵兰／冰岛繁殖鸟的追踪；路线和距离不代表所有北极燕鸥。'},
 {id:'author',label:'研究作者的追踪解读',url:'https://www.carstenegevang.com/single-post/the-arctic-tern-extreme-migration-from-pole-to-pole',note:'样本年均往返 70,900 km；北大西洋平均停留约 25 天；北返 S 形路线与盛行风相应。'},
 {id:'cornell',label:'康奈尔鸟类实验室 · 北极燕鸥',url:'https://www.allaboutbirds.org/guide/Arctic_Tern/lifehistory',note:'食物包括小鱼和其他水生动物；不能用本游戏识别现场鸟种。'},
 {id:'greenland',label:'UNESCO · 格陵兰 Kujataa',url:'https://whc.unesco.org/en/list/1536/',note:'格陵兰南部诺斯人与因纽特农业文化景观；地理延伸，不是追踪样本的着陆点。'},
 {id:'clock',label:'英国皇家格林尼治博物馆 · 航海钟',url:'https://www.rmg.co.uk/royal-observatory/attractions/john-harrisons-marine-timekeepers',note:'海上准确计时帮助航海者确定经度；这是人类航海史，不能当作鸟类导航的解释。'},
 {id:'ocean',label:'NASA Earthdata · 本格拉上升流',url:'https://www.earthdata.nasa.gov/data/instruments/czcs/classic-scenes/benguela-upwelling-zone',note:'风驱动沿岸上升流，深层海水带来营养物质，支持海洋食物网。'},
 {id:'cape',label:'Cape Point · 灯塔历史',url:'https://capepoint.co.za/about/',note:'灯塔帮助海上航行；海雾影响旧灯塔的可见度。地区故事，不宣称燕鸥在灯塔停留。'},
 {id:'endurance',label:'剑桥极地博物馆 · 坚忍号远征',url:'https://www.spri.cam.ac.uk/museum/shackleton/expeditions/endurance/',note:'坚忍号 1915 年在威德尔海被浮冰困住并沉没，28 名队员最终生还。'},
 {id:'bolt',label:'世界田联 · 博尔特 9.58 秒',url:'https://worldathletics.org/news/news/bolt-again-958-world-record-in-berlin-updat',note:'2009 年柏林男子 100 米 9.58 秒；平均速度，不是瞬时峰值。'},
 {id:'shanghai',label:'Shanghai Birding · 上海城市观鸟',url:'https://www.shanghaibirding.com/sites/urban-shanghai/',note:'区域鸟类参考；具体公园、季节与当天是否出现仍需实地观察。'},
 {id:'book',label:'《何以为鸟：西布利的鸟类世界》· 家庭阅读',url:null,note:'David Allen Sibley 著，中国国家地理出版。科学事实来自家庭共读口述；故事文字为原创儿童化转述，不逐字复制书页。竞速页给出走鹃约 32、郊狼约 64、鸵鸟最高约 97 km/h。'},
 {id:'freenote',label:'FreeNote · 阅读口述逐字稿与总结',url:null,note:'2026-11-16 家庭阅读《何以为鸟》的语音口述记录（逐字稿＋总结稿）。共读片段的事实与观察游戏点子取自这份真实记录；原话仅家庭保管，不公开分享。'},
 {id:'usgs',label:'USGS · 斑尾塍鹬 B6 不间断飞行纪录',url:'https://www.usgs.gov/centers/alaska-science-center/news/juvenile-bar-tailed-godwit-b6-sets-world-record',note:'2022 年 10 月，五个月大的 B6 从阿拉斯加到塔斯马尼亚，11 天不间断约 13,560 公里。与燕鸥年度往返是两种纪录。'},
 {id:'bow-behavior',label:'Birds of the World · 北极燕鸥行为',url:'https://birdsoftheworld.org/bow/species/arcter/cur/behavior',note:'繁殖期海岸松散成群（clubs）；V-flying 伴随求偶叫声，是展示飞行。'},
 {id:'bow-plumage',label:'Birds of the World · 羽色与换羽',url:'https://birdsoftheworld.org/bow/species/arcter/cur/appearance',note:'非繁殖羽与换羽范围仍存在不确定性；本游戏只说可见羽色变化。'},
 {id:'nzbirds',label:'NZ Birds Online · 北极燕鸥',url:'https://www.nzbirdsonline.org.nz/species/arctic-tern',note:'繁殖羽黑帽延伸到红嘴基；非繁殖成鸟额头变白。'},
 {id:'npolar',label:'挪威极地研究所 · 北极燕鸥',url:'https://npolar.no/en/species/arctic-tern/',note:'红嘴红脚、浅灰背白腹、黑帽、深叉尾。'},
 {id:'awa',label:'Alaska Wildlife Alliance · 北极燕鸥',url:'https://www.akwildlife.org/speciesspotlights/arctictern',note:'深色额、尖嘴、长尖翼、红脚。'},
 {id:'usfws',label:'USFWS Circular 16 · 鸟类迁徙',url:'https://www.gutenberg.org/files/65173/65173-h/65173-h.htm',note:'许多群飞鸟类保持松散队形；人字编队并非所有鸟共有。'},
 {id:'noaa-sargasso',label:'NOAA · 什么是马尾藻海',url:'https://oceanservice.noaa.gov/facts/sargassosea.html',note:'马尾藻是褐藻，形成开放大洋表面漂浮生态系统；马尾藻海由洋流围成、无海岸边界，是鳗鲡产卵场。'},
 {id:'ascension',label:'阿森松岛政府 · 绿海龟',url:'https://www.ascension.gov.ac/spotlight-on-ascensions-green-turtles',note:'南大西洋最大绿海龟产卵地之一；海龟从巴西洄游来产卵。'},
 {id:'aad-krill',label:'澳大利亚南极局 · 南极食物网',url:'https://www.antarctica.gov.au/about-antarctica/animals/food-web/',note:'南极磷虾是企鹅、海豹、鲸等的食物基础。'},
 {id:'napoleon',label:'Napoleon.org · 圣赫勒拿岛',url:'https://www.napoleon.org/en/magazine/places/island-of-st-helena/',note:'南大西洋偏远火山岛，1815 年被选作拿破仑流放地。'},
 {id:'britannica-crusoe',label:'Britannica · 胡安·费尔南德斯群岛',url:'https://www.britannica.com/place/Juan-Fernandez-Islands',note:'智利太平洋群岛；Selkirk 被放逐的经历与鲁滨逊故事相关。不在本局大西洋航迹。'},
 {id:'noaa-trade',label:'NOAA · 什么是贸易风',url:'https://oceanservice.noaa.gov/facts/tradewinds.html',note:'赤道附近稳定东风；早期通往美洲的贸易依赖它。'},
 {id:'imo-ballast',label:'IMO · 压舱水管理',url:'https://www.imo.org/en/mediacentre/hottopics/pages/bwm-default.aspx',note:'未经处理的压舱水在目的地排放可能引入入侵海洋物种。'}
];

export const HABITATS = {
 park:{label:'城市公园',task:'和同行大人站在步道上，先不说话，听一会儿。找一只鸟，记录它停、跳、飞或取食的动作。没有遇见也可以记录。',clue:'留意树冠、灌木和草地之间的活动。上海可参考麻雀、白头鹎、乌鸫；这里只是候选，不代表现场一定出现。'},
 water:{label:'水边 / 湿地',task:'和同行大人留在安全步道，远离水边。远看鸟在水上、岸边还是空中；说说它与水的关系，不追赶也不投喂。',clue:'先分清游水、涉水、飞行等行为，不凭远处轮廓确定物种。'},
 balcony:{label:'阳台 / 窗边',task:'在安全的窗内或阳台内侧，听一会儿。声音从哪个方向来？看不到鸟时，只记录你听到的，不猜成已经认出的鸟。',clue:'不翻越、不探身、不用鸟叫吸引野鸟。城市里的鸟也与树、屋檐和人类活动有关。'}
};
