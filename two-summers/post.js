const API = 'https://two-summers-post.flashyflair128.chatgpt.site/mail';
const enc = new TextEncoder(), dec = new TextDecoder();
const validDay = n => Number.isInteger(n) && n>18000 && n<40000;
export const today = () => Math.floor((Date.now()+8*3600000)/86400000);
export const dateOf = n => new Date(n*86400000).toISOString().slice(0,10);
const b64 = a => btoa(Array.from(new Uint8Array(a),v=>String.fromCharCode(v)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
const bytes = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const rand = n => crypto.getRandomValues(new Uint8Array(n));
const id = () => Array.from(rand(16),b=>b.toString(16).padStart(2,'0')).join('');
const roomPattern = /^[0-9]{5}\.[\w-]{43}$/;
const eventPattern = /^[a-f0-9]{32}$/;
function validEvent(e) {
 return e && eventPattern.test(e.id) && eventPattern.test(e.author) && validDay(e.day) && Number.isSafeInteger(e.time) && e.time>=0 &&
 ((e.type==='note' && typeof e.value==='string' && e.value.length>0 && e.value.length<=180) || (e.type==='pick' && Number.isInteger(e.value) && e.value>=0 && e.value<=2));
}
function get(key){try{return localStorage.getItem(key)}catch{return null}}
const memory=new Map();
function read(key){return memory.get(key)||get(key)}
let saved=true;
function write(key,val){memory.set(key,val);try{localStorage.setItem(key,val)}catch{saved=false}}
export async function openPost(onChange) {
 const incoming=new URLSearchParams(location.hash.slice(1));
 const validRoom = val => roomPattern.test(String(val||'')) && validDay(Number(val.split('.')[0]));
 const invited=validRoom(incoming.get('f'));
 let room=invited?incoming.get('f'):read('tern:last-room:v1');
 if(!validRoom(room)) room=today()+'.'+b64(rand(32));
 write('tern:last-room:v1',room);
 let author=read('tern:author:v1');
 if(!eventPattern.test(author||'')) {author=id();write('tern:author:v1',author)}
 const key='tern:v1:'+room;
 let cached={};try{cached=JSON.parse(read(key)||'{}')}catch{}
 let teamed=Boolean(cached.teamed||invited), reaching=false, lastReach=0, syncState='idle', synced=false, running=null;
 const events=new Map(), wires=new Map(), ack=new Set(cached.ack||[]);
 for (const e of cached.events||[]) if(validEvent(e)) events.set(e.id,e);
 for (const [k,v] of cached.wires||[]) if(eventPattern.test(k)&&typeof v==='string') wires.set(k,v);
 const derive=tag=>crypto.subtle.digest('SHA-256',enc.encode(tag+'|'+room));
 const aes=await crypto.subtle.importKey('raw',await derive('tern-aes-1'),'AES-GCM',false,['encrypt','decrypt']);
 const box=b64(await derive('tern-box-1'));
 const start=Number(room.split('.')[0]);
 const save=()=>write(key,JSON.stringify({teamed,events:[...events.values()],wires:[...wires],ack:[...ack]}));
 async function seal(value, purpose) {
   const iv=rand(12);const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(purpose)},aes,enc.encode(JSON.stringify(value)));
   const total=new Uint8Array(12+payload.byteLength);total.set(iv);total.set(new Uint8Array(payload),12);return b64(total);
 }
 async function unseal(str,purpose){
   const b=bytes(str);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:enc.encode(purpose)},aes,b.slice(12))));
 }
 const ordered=()=>[...events.values()].sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));
 async function mergeSnapshot(){
   const snap=incoming.get('p');
   if (!invited||!snap||snap.length>12000) return;
   try{const packed=await unseal(snap,'letter-link-v1');
     for(const e of packed.slice(0,10)) if(validEvent(e)&&!events.has(e.id))events.set(e.id,e);
   }catch{}
 }
 await mergeSnapshot();save();
 // Keep the capability when reloading an invitation, remove yesterday's date and carried copy.
 if(invited) history.replaceState(null,'',location.pathname+location.search+'#f='+room);
 async function api(msg) {
   const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6500);
   try {
     const res=await fetch(API,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({box,...msg}),signal:abort.signal,cache:'no-store'});
     if(!res.ok) throw Error('unavailable');return await res.json();
   } finally {clearTimeout(timer)}
 }
 async function sendPending(){
   for (const e of ordered()) {
     if(ack.has(e.id))continue;
     let body=wires.get(e.id);
     if(!body){body=await seal(e,e.id);wires.set(e.id,body);save()}
     const r=await api({op:'put',id:e.id,body});
     if(r.id!==e.id) throw Error('receipt');ack.add(e.id);save();
   }
 }
 async function exchange(){
   if(!teamed)return;
   reaching=true;onChange();
   try{
     let cursor;
     do{
       const page=await api({op:'read',cursor});
       if(!Array.isArray(page.items)) throw Error('invalid mail');
       for(const item of page.items) {
         if(!eventPattern.test(item.id) || typeof item.body!=='string')continue;
         if(ack.has(item.id)&&events.has(item.id))continue;
         try {const e=await unseal(item.body,item.id);
           if(validEvent(e)&&e.id===item.id){events.set(e.id,e);ack.add(e.id);wires.set(e.id,item.body)}
         } catch {}
       }
       cursor=page.cursor;
     }while(cursor);
     await sendPending();syncState='online';lastReach=Date.now();synced=true;
   }catch{syncState='offline'}finally{reaching=false;save();onChange()}
 }
 function sync(){if(!running)running=exchange().finally(()=>{running=null});return running}
 async function add(type,value,day) {
   if(type==='pick'&&ordered().some(e=>e.day===day&&e.author===author&&e.type==='pick'))return;
   const e={id:id(),author,day,time:Date.now(),type,value};
   if(!validEvent(e))throw Error('invalid input');
   events.set(e.id,e);save();onChange();
   if(teamed){await sync();if(!ack.has(e.id)&&syncState==='online')await sync()}
 }
 function join(){teamed=true;save();history.replaceState(null,'',location.pathname+location.search+'#f='+room);onChange();void sync()}
 async function link(day){
   join();
   const h=new URLSearchParams({f:room,d:String(day)});
   const all=ordered();
   // An invitation can cross a blocked network. Prioritize this day's and the newest letters.
   const sel=[...new Map([...all.filter(e=>e.day===day).slice(-3),...all.slice(-4)].map(e=>[e.id,e])).values()];
   const recent=sel.slice(-5);
   while(recent.length) {
     h.set('p',await seal(recent,'letter-link-v1'));
     if((location.origin+location.pathname+'#'+h).length<=1900 || recent.length===1)break;
     recent.shift();
   }
   return location.origin+location.pathname+'#'+h;
 }
 const current=incoming.get('d')?Number(incoming.get('d')):today();
 const initialDay=invited&&validDay(current)&&current>=start&&current<=today()?current:today();
 const publicApi={start,initialDay,author,ordered,add,join,link,sync,
 get status(){return {teamed,reaching,syncState,lastReach,synced,saved,ack}}};
 if(teamed) setTimeout(sync,0);
 setInterval(()=>{if(teamed&&!document.hidden)void sync()},18000);
 window.addEventListener('hashchange',()=>{
   const next=new URLSearchParams(location.hash.slice(1));
   if(validRoom(next.get('f')) && (next.get('f')!==room || next.has('p') || next.has('d'))) location.reload();
 });
 window.addEventListener('online',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&teamed)void sync()});
 return publicApi;
}
