import {useStore} from 'zustand';
import {cardiacStore} from '../../game/systems/cardiacClock';

export function CardiacHud(){
 const label=useStore(cardiacStore,s=>s.label);
 const bpm=useStore(cardiacStore,s=>s.bpm);
 const slow=useStore(cardiacStore,s=>s.slow);
 if(!bpm) return null;
 return <button type="button" aria-label="Slow cardiac cycle" aria-pressed={slow}
 style={{position:'absolute',left:'50%',transform:'translateX(-50%)',top:'calc(env(safe-area-inset-top, 0px) + 3.6rem)',pointerEvents:'auto',background:'#102534eb',border:'1px solid #ec938b',borderRadius:16,color:'#fff7ed',fontSize:'clamp(11px, 1.5vw, 14px)',padding:'6px 12px',whiteSpace:'nowrap',lineHeight:1.45,cursor:'pointer'}}
 onClick={()=>cardiacStore.setState({slow:!slow})}>
 <span style={{color:'#ffaaa3'}}>♥ {bpm} BPM</span> · {slow?'¼×':'1×'}<br/>{label}
 </button>
}
