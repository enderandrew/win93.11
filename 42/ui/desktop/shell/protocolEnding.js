import { createCase,HOST_STAGES,FAREWELLS } from '../../../api/os/protocol42.js'
export function initProtocol(os,win=window){
  if(os.protocol42)return os.protocol42
  let storage;try{storage=win.localStorage}catch{}
  const story=createCase(storage??{getItem(){throw Error('Unavailable')},setItem(){throw Error('Unavailable')}},{onAward:id=>os.achievements?.unlock(id)})
  let running=false
  os.protocol42={...story, snapshot:story.snapshot, get persistent(){return story.persistent}, reply(persona,input){if(persona==='sherlock')return story.talk(input);if(story.snapshot().completedAt&&/\b(case|reset|skynet|uptime|coffee|incident|host)\b/i.test(input))return FAREWELLS[persona]??null;return null}, async reset(){
    if(!story.snapshot().revealed||story.snapshot().completedAt||running)return false
    if(!win.confirm('Simulate the physical host reset? Save all open work first. No files, accounts or achievements will be deleted. The desktop will reload after the sequence.'))return false
    running=true
    const d=win.document, overlay=d.createElement('div'), output=d.createElement('pre'), next=d.createElement('button'), cancel=d.createElement('button')
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Fictional SYS42 host maintenance')
    Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483647',background:'#080b08',color:'#a7e7a0',padding:'clamp(16px,5vw,64px)',overflow:'auto',font:'16px monospace',display:'flex',flexDirection:'column',gap:'16px'})
    output.style.whiteSpace='pre-wrap';output.setAttribute('aria-live','polite');next.textContent='Continue';cancel.textContent='Abort simulated reset';overlay.append(output,next,cancel);d.body.append(overlay)
    let index=0, finishing=false;const previous=d.activeElement;const siblings=[...d.body.children].filter(e=>e!==overlay).map(e=>[e,e.inert]);siblings.forEach(([e])=>{e.inert=true})
    const close=()=>{overlay.remove();siblings.forEach(([e,v])=>{e.inert=v});running=false;previous?.focus?.()}
    const show=()=>{output.textContent=HOST_STAGES[index].join('\n\n');next.textContent=index===HOST_STAGES.length-1?'Return to Windows 93.11':'Continue'}
    cancel.onclick=close;overlay.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();if(!finishing)close()}else if(e.key==='Tab'){e.preventDefault();(d.activeElement===next?cancel:next).focus()}}
    next.onclick=()=>{if(index<HOST_STAGES.length-1){index++;show();return}if(!story.complete()){close();return}if(!story.persistent){output.textContent='Host reset simulated, but the browser refused to save the case. Completion is available for this session only.';next.textContent='Return without reloading';next.onclick=close;cancel.hidden=true;return}finishing=true;next.disabled=true;cancel.disabled=true;try{os.diagnostics?.record({source:'SYS42',title:'Fictional host reset completed',simulated:true})}catch{};win.setTimeout(()=>win.location.reload(),1000)}
    show();next.focus();return true
  }}
  return os.protocol42
}
