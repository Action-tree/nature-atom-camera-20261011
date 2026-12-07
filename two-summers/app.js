import {mornings,sources,stations} from './content.js?v=family2';
import {openPost,today,dateOf} from './post.js?v=family2';
const $=id=>document.getElementById(id);
const make=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
const pad=n=>String(n).padStart(2,'0');
let post,journey,day,station=0,painted='',clockDay=today(),shareDay;
const indexFor=d=>((d-post.start)%mornings.length+mornings.length)%mornings.length;
function activity(d){
 const elapsed=Math.max(0,d-post.start);
 if(elapsed<mornings.length)return mornings[elapsed];
 const record=journey.days[(elapsed-mornings.length)%journey.days.length];
 const lead='翻到 G1 的 '+record.date+'。'+(record.lon==null?'这天没有可用经度。':'这天的经度估计为 '+Math.abs(record.lon)+'°'+(record.lon>=0?'E。':'W。'));
 if(record.lat==null)return {kind:'line',title:'只收到半个坐标，你会怎样画这只鸟？',lead,options:['在经线上找一找','钉一个准确的点'],correct:0,fact:'研究数据保留了位置的不确定性。缺少纬度，不能给小鸟画一个确定的点。',invite:'今天你只给我半条线索，让我猜窗外的东西。',src:'航线'};
 const north=record.lat>=0;
 return {kind:'route',title:'翻开这天的记录，小鸟飞到了哪一半地球？',lead:lead+' 纬度估计为 '+Math.abs(record.lat)+'°'+(north?'N。':'S。'),options:['北半球','南半球'],correct:north?0:1,fact:'这是光照记录器估出来的位置。再拨开地图里的逐日记录，能看看前后几天发生了什么。',invite:'如果能给这一天飞行的小鸟寄一幅窗景，你会画什么？',src:'航线'};
}
function openDialog(id){const el=$(id);if(!el.open)el.showModal()}
document.querySelectorAll('dialog .x').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
for(const dlg of document.querySelectorAll('dialog')) dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
function showStation(n){
 station=((n%6)+6)%6;
 const s=journey.stops[station];
 $('place').textContent=stations[station];$('stamp').textContent=s.date.replaceAll('-','.');
 $('mapcount').textContent='G1 · '+pad(station+1)+' / 06';
 $('bird').src='art/tern'+[0,1,2,1,2,0][station]+'.webp';
 $('map').src='art/map'+station+'.png';$('map').alt=s.label+'。'+s.fact;
 
 for(const [i,dot] of [...$('dots').children].entries()) dot.setAttribute('aria-current',i===station?'true':'false');
}
function atlasDetail(){
 const s=journey.stops[station];$('atlasPlace').textContent=s.label;$('fullPaper').src='art/paper'+station+'.png';$('mapfact').textContent=s.fact;
 $('dayRange').max=journey.days.length-1;$('dayRange').value=Math.max(0,journey.days.findIndex(i=>i.date===s.date));dailyData();openDialog('atlasDialog');
}
function dailyData(){const d=journey.days[+$('dayRange').value];const lon=d.lon==null?'经度未定':Math.abs(d.lon)+'°'+(d.lon>=0?'E':'W');const lat=d.lat==null?'纬度未定':Math.abs(d.lat)+'°'+(d.lat>=0?'N':'S');$('dailyData').textContent=d.date+'　'+lat+' · '+lon}
function drawTracks(host,jump){
 const frame=make('div',undefined,'track'),canvas=make('canvas');
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',jump?'一圈水波上方，飞行弧线快速升起':'连续的水花沿水面延伸，然后飞行弧线渐渐升高');
 canvas.width=680;canvas.height=108;frame.append(canvas);host.append(frame);
 const ctx=canvas.getContext('2d');ctx.scale(2,2);
 ctx.strokeStyle='#608583';ctx.lineWidth=1.2;
 const marks=jump?[40]:[35,57,79,103,127,154,183];
 for(let i=0;i<marks.length;i++){
   const x=marks[i];ctx.beginPath();ctx.ellipse(x,38,7+i*.36,2.4,0,0,2*Math.PI);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x-3,31);ctx.lineTo(x-5,28);ctx.moveTo(x+2,30);ctx.lineTo(x+4,26);ctx.stroke();
 }
 ctx.setLineDash([3,5]);ctx.strokeStyle='#a03e2d';ctx.lineWidth=1.8;ctx.beginPath();
 if(jump){ctx.moveTo(40,34);ctx.bezierCurveTo(45,8,66,8,111,5)}else{ctx.moveTo(24,34);ctx.bezierCurveTo(108,43,201,37,278,7)}ctx.stroke();ctx.setLineDash([]);
}
function insertAudio(el){const a=make('audio');a.controls=true;a.preload='none';a.src='art/tern-call.mp3';a.setAttribute('aria-label','播放加拿大实录的北极燕鸥鸣声');el.append(a)}
function refresh(){
 if(!post||day===undefined)return;
 const q=activity(day),all=post.ordered(),items=all.filter(e=>e.day===day),mine=items.find(e=>e.type==='pick'&&e.author===post.author);
 const teammates=new Set(all.filter(e=>e.author!==post.author).map(e=>e.author));
 $('familyMark').textContent=teammates.size?'和家人同行':post.status.teamed?'两地共玩':'';
 $('dateline').textContent=(day===today()?'今日鸟谜':'那天的鸟谜')+' · '+dateOf(day).slice(5).replace('-',' / ');
 $('returnToday').hidden=day===today();
 const signature=[day,mine?.id,items.filter(e=>e.type==='pick').length].join(':');
 if(signature!==painted){
   painted=signature;$('qtitle').textContent=q.title;$('lead').textContent=q.lead;$('clue').replaceChildren();
   if(q.kind==='tracks')drawTracks($('clue'),indexFor(day)===7);
   else if(q.kind==='sound')insertAudio($('clue'));
   else if(q.kind==='wing'){const b=make('img');b.src='art/tern1.webp';b.alt='长尖翅，深叉尾的飞鸟绘本轮廓';b.className='cluebird';$('clue').append(b)}
   $('answers').replaceChildren();
   q.options.forEach((v,i)=>{const btn=make('button',v);btn.type='button';btn.disabled=!!mine;btn.setAttribute('aria-pressed',mine?.value===i?'true':'false');btn.onclick=()=>post.add('pick',i,day);$('answers').append(btn)});
   const reveal=$('reveal');reveal.hidden=!mine;reveal.replaceChildren();
   if(mine){const bold=make('strong',q.correct===undefined?'你们可以有不同的发现。':mine.value===q.correct?'猜中了。':'再看一眼这个线索。');reveal.append(bold,make('p',q.fact));
     const other=items.filter(e=>e.type==='pick'&&e.author!==post.author);
     for(const e of other) reveal.append(make('p','家人选了「'+(q.options[e.value]||'另一种')+'」。'));
   }
 }
 $('mailtitle').textContent=q.invite;
 const earlier=all.filter(e=>e.type==='note'&&e.day<day).at(-1);
 const trail=$('memory');trail?.replaceChildren();if(trail&&earlier){
   const b=make('button','上次捎来的线索 · '+earlier.value,'text');b.onclick=()=>{day=earlier.day;refresh();$('mailtitle').scrollIntoView()};trail.append(b);
 }
 const records=$('letters');records.replaceChildren();
 if(!mine&&items.some(e=>e.type==='pick'&&e.author!==post.author))records.append(make('p','家人已经猜了。选完就能对答案。','fine'));
 for(const e of items.filter(e=>e.type==='note')){
   const row=make('div',undefined,'mailblock');row.append(make('small',e.author===post.author?'我寄的':'家人寄来的'),make('span',e.value));records.append(row);
 }
 const s=post.status;
 $('state').textContent=!s.saved?'浏览器存储已满，请把此页寄出留存。':!s.teamed?'先留在这台手机。':s.syncState==='offline'?'暂未连上信箱，可用新链接捎信。':s.reaching&&!s.synced?'正在接收家信…':s.synced?'已和家庭信箱同步。':'已在这台手机保存。';
 if($('historyDialog').open)historyView();
}
function historyView(){
 const area=$('past');area.replaceChildren();const groups=new Map();
 for(const e of post.ordered()){if(!groups.has(e.day))groups.set(e.day,[]);groups.get(e.day).push(e)}
 if(groups.size===0)area.append(make('p','猜一道鸟谜或写一句话，这里就会留下第一页。'));
 for(const [date,events] of [...groups.entries()].sort((a,b)=>b[0]-a[0])){
   const note=events.filter(e=>e.type==='note').at(-1);
   const btn=make('button',dateOf(date)+' · '+activity(date).title,'pastday');btn.append(make('small',note?note.value:events.filter(e=>e.type==='pick').length+' 份答案'));
   btn.onclick=()=>{day=date;refresh();$('historyDialog').close();$('game').scrollIntoView()};area.append(btn);
 }
}
async function sharing(){
 shareDay=day;$('copyLabel').hidden=true;$('shareResult').textContent='';openDialog('shareDialog');
}
async function deliver(){
 const button=$('invite');button.disabled=true;
 try{
   const url=await post.link(shareDay??day);
   $('copyUrl').value=url;$('copyLabel').hidden=false;
   let shared=false;
   if(navigator.share){try{await navigator.share({title:'北极燕鸥的两个夏天',url});shared=true}catch(e){if(e.name==='AbortError'){$('shareResult').textContent='可以稍后再寄。';return}}}
   if(shared){$('shareResult').textContent='已交给系统分享。';return}
   try{await navigator.clipboard.writeText(url);$('shareResult').textContent='邀请已复制，粘贴到家庭聊天即可。'}
   catch{$('copyUrl').focus();$('copyUrl').select();$('shareResult').textContent='长按上面的链接复制，发给家人。'}
 }catch{$('shareResult').textContent='链接尚未生成，请再试一次。'}finally{button.disabled=false}
}
$('how').onclick=sharing;$('give').onclick=sharing;$('invite').onclick=deliver;
$('history').onclick=()=>{historyView();openDialog('historyDialog')};$('returnToday').firstElementChild.onclick=()=>{day=today();refresh()};
$('form').onsubmit=async e=>{e.preventDefault();const value=$('words').value.trim();if(!value){$('words').focus();return}
 const btn=$('send');btn.disabled=true;const intendedDay=day;
 try{await post.add('note',value,intendedDay);$('words').value='';if(!post.status.teamed||post.status.syncState==='offline')await sharing()}finally{btn.disabled=false}
};
$('paper').onclick=atlasDetail;$('dayRange').oninput=dailyData;$('prev').onclick=()=>showStation(station-1);$('next').onclick=()=>showStation(station+1);
const spread=document.querySelector('.spread');let finger;spread.addEventListener('touchstart',e=>{finger=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});spread.addEventListener('touchend',e=>{if(!finger)return;const x=e.changedTouches[0].clientX-finger[0],y=e.changedTouches[0].clientY-finger[1];finger=null;if(Math.abs(x)>42&&Math.abs(x)>1.4*Math.abs(y))showStation(station+(x<0?1:-1));else if(e.target.closest('.paper')&&Math.abs(y)>42&&Math.abs(y)>1.4*Math.abs(x))showStation(station+(y<0?1:-1))},{passive:true});
for(let i=0;i<6;i++){const btn=make('button');btn.setAttribute('aria-label','第'+(i+1)+'站，'+stations[i]);btn.onclick=()=>showStation(i);$('dots').append(btn)}
for(const group of Object.values(sources))for(const [title,href] of group){const a=make('a',title);a.href=href;a.target='_blank';a.rel='noopener noreferrer';const p=make('p');p.append(a);$('refs').append(p)}
try{
 [journey,post]=await Promise.all([fetch('art/journey.json').then(r=>r.json()),openPost(refresh)]);
 day=post.initialDay;const stationParam=Number(new URLSearchParams(location.search).get("s"));showStation(Number.isInteger(stationParam)&&stationParam>=0&&stationParam<=5?stationParam:0);refresh();
}catch{ $('lead').textContent='这一页还没载好，请检查连接后刷新。';$('send').disabled=true;$('invite').disabled=true;}
function rollover(){const now=today();if(now!==clockDay){if(day===clockDay)day=now;clockDay=now;refresh()}}
document.addEventListener('visibilitychange',rollover);setInterval(rollover,30000);
