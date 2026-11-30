let muted=false;
export function soundAllowed(){return !muted;}
export function setSoundMuted(v){
 muted=!!v;
 if(muted)document.querySelectorAll('audio').forEach(a=>{try{a.pause();}catch{}});
 window.dispatchEvent(new Event('nature-sound'));
}
export function isSoundMuted(){return muted;}