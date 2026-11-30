// 窗边站：用今天的日期与纬度算出光，再把光变成一次具体的窗外观察。
// 公式为科普级近似（太阳赤纬余弦模型＋昼长球面公式），误差在分钟级，足够指导「什么时候去看」。
const RAD=Math.PI/180;
export function dayOfYear(d){
 const y=d.getFullYear();
 return Math.round((new Date(y,d.getMonth(),d.getDate())-new Date(y,0,1))/86400000)+1;
}
export function solarDeclination(doy){return -23.44*Math.cos(2*Math.PI/365*(doy+10));}
export function daylightHours(lat,doy){
 const x=-Math.tan(lat*RAD)*Math.tan(solarDeclination(doy)*RAD);
 if(x<=-1)return 24;
 if(x>=1)return 0;
 return 24/Math.PI*Math.acos(x);
}
export function seasonName(lat,month){
 const n=month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
 if(lat>=0)return n;
 return {spring:'autumn',summer:'winter',autumn:'spring',winter:'summer'}[n];
}
export const SEASON_LABEL={spring:'春',summer:'夏',autumn:'秋',winter:'冬'};
export const STATION_TASKS={
 spring:{title:'春窗：谁回来了',body:'白昼一天比一天长。留意窗外新出现的身影和叫声：和冬天比，多了谁？它们在忙什么？',question:'新来的鸟，在忙什么？'},
 summer:{title:'夏窗：早晚在忙什么',body:'白昼长、正午热。比较清晨和傍晚的窗外：鸟的活动有什么不同？中午它们躲在哪里？',question:'一天里，鸟什么时候最忙？'},
 autumn:{title:'秋窗：谁在告别',body:'白昼一天比一天短。看有没有成群移动、反复练飞的身影？它们走之前会做什么？',question:'离开的鸟，走之前做了什么？'},
 winter:{title:'冬窗：谁留下来了',body:'天冷、食物少。看窗外或小区树丛：还有鸟吗？它们吃什么、怎样抱团过冬？',question:'留下的鸟，靠什么过冬？'}
};
export function stationBlock(date=new Date(),lat=30){
 const doy=dayOfYear(date);
 const month=date.getMonth()+1;
 const daylight=Math.round(daylightHours(lat,doy)*10)/10;
 const season=seasonName(lat,month);
 const lightNote=daylight>=13.5
  ?`今天白昼约 ${daylight} 小时：傍晚那一轮观察，可以晚一点再开始。`
  :daylight<=10.5
   ?`今天白昼约 ${daylight} 小时：把观察放在中午前后，光最好。`
   :`今天白昼约 ${daylight} 小时：清晨和傍晚各看一轮，正好。`;
 return {doy,month,lat,daylight,season,seasonLabel:SEASON_LABEL[season],task:STATION_TASKS[season],lightNote,
  sunrise:12-daylight/2,sunset:12+daylight/2,dateLabel:`${month} 月 ${date.getDate()} 日`};
}
export function sunNow(date,block){
 const hour=date.getHours()+date.getMinutes()/60;
 const span=block.sunset-block.sunrise;
 const frac=span>0?Math.min(1,Math.max(0,(hour-block.sunrise)/span)):0;
 return {hour,frac,up:span>0&&hour>=block.sunrise&&hour<=block.sunset};
}