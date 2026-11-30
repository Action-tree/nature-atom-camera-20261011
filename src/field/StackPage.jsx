import React,{useEffect} from 'react';
import {ArrowRight,ArrowLeft,ChevronUp,ChevronDown} from 'lucide-react';
import {STACK_CHARS,charById,readStack,cycleStackState,popStackState,unpopStackState} from '../chars.js';
// 入口＝一摞三张字牌（风·火·云）：上下拨动主动选字，中键弹出大字再进去逛它的世界。
// 一次一个动作，不堆阅读负载；水波光待家庭测验后再上。
export default function StackPage({state,setState,onGo}){
 const stack=readStack(state);const sel=charById(stack.sel);
 const pile=[...STACK_CHARS.filter(c=>c.id!==stack.sel),sel];
 function cycle(dir){setState(s=>cycleStackState(s,dir));}
 function enter(){onGo(sel.world==='atlas'?'atlas':'island-'+sel.id);}
 useEffect(()=>{
  function key(e){
   if(e.target.closest('input,textarea,select,button,[role="dialog"]'))return;
   if(document.querySelector('.modal-backdrop'))return;
   if(e.key==='ArrowUp'){e.preventDefault();cycle(-1);}
   else if(e.key==='ArrowDown'){e.preventDefault();cycle(1);}
   else if(e.key==='Enter'){e.preventDefault();if(stack.pop)enter();else setState(popStackState);}
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 });
 return <div className="stack-page">
  {!stack.pop?<>
   <button type="button" className="stack-pile" onClick={()=>setState(popStackState)} aria-label={'牌顶是'+sel.char+'，按一下弹出大字'}>
    {pile.map(c=><span key={c.id} className={'stack-card card-'+c.id}><i>{c.char}</i></span>)}
   </button>
   <div className="stack-switch">
    <button type="button" className="secondary icon-only" aria-label="上一个字" onClick={()=>cycle(-1)}><ChevronUp size={18}/></button>
    <button type="button" className="primary" onClick={()=>setState(popStackState)}>弹出这个字<ArrowRight size={16}/></button>
    <button type="button" className="secondary icon-only" aria-label="下一个字" onClick={()=>cycle(1)}><ChevronDown size={18}/></button>
   </div>
   <p className="stack-hint">上下拨一拨，选一个字</p>
  </>:<div className="stack-stage">
   <div className="stack-pop" key={sel.id}>
    <span className="pop-char">{sel.char}</span>
    <span className="pop-pinyin">{sel.pinyin}</span>
    <span className="pop-whisper">{sel.whisper}</span>
   </div>
   <div className="stack-actions">
    <button type="button" className="primary" onClick={enter}>进去看看<ArrowRight size={16}/></button>
    <button type="button" className="secondary" onClick={()=>setState(unpopStackState)}><ArrowLeft size={15}/>回字堆</button>
   </div>
   <div className="stack-switch">
    <button type="button" className="secondary icon-only" aria-label="上一个字" onClick={()=>cycle(-1)}><ChevronUp size={18}/></button>
    <button type="button" className="secondary icon-only" aria-label="下一个字" onClick={()=>cycle(1)}><ChevronDown size={18}/></button>
   </div>
   <p className="stack-hint">上下换字，进去逛它的世界</p>
  </div>}
 </div>;
}