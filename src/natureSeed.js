// 声音→版图的纯逻辑（可单测）：wav 八带能量→种子；文本兜底；确定性 rng。
export function hashSeed(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
export function seedFromWav(wav){
 if(!wav||wav.length<48)return null;
 const bands=new Array(8).fill(0);let n=0;
 for(let i=44;i+1<wav.length;i+=2){const s=Math.abs((wav[i]|(wav[i+1]<<8))<<16>>16);bands[Math.min(7,Math.floor((i-44)/Math.max(1,(wav.length-44)/8)))]+=s;n++;}
 if(!n)return null;
 return bands.map(b=>Math.min(15,Math.round(b/n/2048)).toString(16)).join('');
}
export function seedFromText(text,charId){return hashSeed(charId+':'+text).toString(16);}
export function patchRng(seed){let a=hashSeed(seed);return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}