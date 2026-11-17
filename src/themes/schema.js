export const GUESS_KINDS=['number','choice','path'];
export const FLAG_KINDS=['route','extension','ship','bio'];
export function validTheme(t,artIds){
 if(!t||typeof t.id!=='string'||typeof t.title!=='string'||!Array.isArray(t.nodes)||!t.nodes.length)return false;
 if(!t.route||!Array.isArray(t.route.polyline)||t.route.polyline.length<2)return false;
 if(!Array.isArray(t.sourceIds)||!t.sourceIds.length)return false;
 const ids=new Set(t.nodes.map(n=>n.id));const sources=new Set(t.sourceIds);const arts=new Set(artIds||[]);
 if(ids.size!==t.nodes.length||!ids.has(t.entry))return false;
 for(const n of t.nodes){
  if(typeof n.id!=='string'||typeof n.title!=='string'||typeof n.kicker!=='string')return false;
  if(typeof n.art!=='string'||!arts.has(n.art))return false;
  if(typeof n.guide!=='string'||n.guide.length>40)return false;
  if(typeof n.fact!=='string'||!n.fact||n.fact.length>60)return false;
  for(const k of ['detail','human','loop','anchor','safety'])if(n[k]!=null&&String(n[k]).length>500)return false;
  if(!Array.isArray(n.sources)||!n.sources.length||!n.sources.every(s=>sources.has(s)))return false;
  if(!Array.isArray(n.links)||!n.links.every(l=>l&&ids.has(l.to)&&typeof l.why==='string'))return false;
  if(n.variants!=null&&(!Array.isArray(n.variants)||!n.variants.every(v=>v&&typeof v==='object'&&v.when&&typeof v.when==='object'&&!Array.isArray(v.when))))return false;
  if(!n.journal||typeof n.journal.prompt!=='string'||typeof n.journal.stamp!=='string')return false;
  if(n.flag!=null){
   if(!FLAG_KINDS.includes(n.flag.kind))return false;
   if(!Array.isArray(n.coord)||n.coord.length!==2)return false;
   const [lon,lat]=n.coord;if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon<-180||lon>180||lat<-90||lat>90)return false;
   if(n.flag.parent!=null&&!ids.has(n.flag.parent))return false;
   if((n.flag.kind==='extension'||n.flag.offRoute)&&typeof n.flag.note!=='string')return false;
  }
  if(n.guess!=null){
   if(!GUESS_KINDS.includes(n.guess.kind)||typeof n.guess.prompt!=='string')return false;
   if(n.guess.kind==='number'){if(typeof n.guess.unit!=='string'||typeof n.guess.reveal?.value!=='number')return false;}
   else{if(typeof n.guess.reveal!=='string'||!n.guess.reveal)return false;
    if(n.guess.kind==='choice'&&(!Array.isArray(n.guess.options)||n.guess.options.length<2))return false;}
  }
 }
 return true;
}