import {mornings,sources,stations} from './content.js';
import {openPost,today,dateOf} from './post.js';
const $=id=>document.getElementById(id);
const make=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
const pad=n=>String(n).padStart(2,'0');
let post,journey,day,station=0,painted='',clockDay=today(),shareDay;
const indexFor=d=>((d-post.start)%mornings.length+mornings.length)%mornings.length;
function openDialog(id){const el=$(id);if(!el.open)el.showModal()}
document.querySelectorAll('dialog .x').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
for(const dlg of document.querySelectorAll('dialog')) dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
function showStation(n){
 station=Math.max(0,Math.min(5,n));
 const s=journey.stops[station];
 $('place').textContent=stations[station];$('stamp').textContent=s.date.replaceAll('-','.');
 $('mapcount').textContent='G1 · '+pad(station+1)+' / 06';
 $('bird').src='art/tern'+[0,1,2,1,2,0][station]+'.webp';
 $('map').src='art/map'+station+'.png';$('map').alt=s.label+'。'+s.fact;
 $('prev').disabled=station===0;$('next').disabled=station===5;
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
 const q=mornings[indexFor(day)],all=post.ordered(),items=all.filter(e=>e.day===day),mine=items.find(e=>e.type==='pick'&&e.author===post.author);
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
   const btn=make('button',dateOf(date)+' · '+mornings[indexFor(date)].title,'pastday');btn.append(make('small',note?note.value:events.filter(e=>e.type==='pick').length+' 份答案'));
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
 try{await post.add('note',value,intendedDay);$('words').value='';if(!post.status.teamed)await sharing()}finally{btn.disabled=false}
};
$('paper').onclick=atlasDetail;$('dayRange').oninput=dailyData;$('prev').onclick=()=>showStation(station-1);$('next').onclick=()=>showStation(station+1);
const spread=document.querySelector('.spread');let finger;spread.addEventListener('touchstart',e=>{finger=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});spread.addEventListener('touchend',e=>{if(!finger)return;const x=e.changedTouches[0].clientX-finger[0],y=e.changedTouches[0].clientY-finger[1];finger=null;if(Math.abs(x)>42&&Math.abs(x)>1.4*Math.abs(y))showStation(station+(x<0?1:-1))},{passive:true});
for(let i=0;i<6;i++){const btn=make('button');btn.setAttribute('aria-label','第'+(i+1)+'站，'+stations[i]);btn.onclick=()=>showStation(i);$('dots').append(btn)}
for(const group of Object.values(sources))for(const [title,href] of group){const a=make('a',title);a.href=href;a.target='_blank';a.rel='noopener noreferrer';const p=make('p');p.append(a);$('refs').append(p)}
try{
 [journey,post]=await Promise.all([fetch('art/journey.json').then(r=>r.json()),openPost(refresh)]);
 day=post.initialDay;const stationParam=Number(new URLSearchParams(location.search).get("s"));showStation(Number.isInteger(stationParam)?stationParam:0);refresh();
}catch{ $('lead').textContent='这一页还没载好，请检查连接后刷新。';$('send').disabled=true;$('invite').disabled=true;}
function rollover(){const now=today();if(now!==clockDay){if(day===clockDay)day=now;clockDay=now;refresh()}}
document.addEventListener('visibilitychange',rollover);setInterval(rollover,30000);
