// Session-only, opt-in history of explicit copies. No host clipboard polling.
const MAX_ITEMS = 20, MAX_TEXT = 16384, MAX_PATHS = 64
export function createClipboardHistory() {
  let enabled = false, entries = []
  return {
    get enabled(){return enabled},
    setEnabled(value){enabled=value===true;if(!enabled)entries=[]},
    clear(){entries=[]},
    list(){return entries.map(e=>({...e,value:Array.isArray(e.value)?[...e.value]:e.value}))},
    record(kind,value){
      if(!enabled)return false
      if(kind==='text'){if(typeof value!=='string'||!value||value.length>MAX_TEXT)return false}
      else if(kind==='files'){if(!Array.isArray(value)||!value.length||value.length>MAX_PATHS||value.some(p=>typeof p!=='string'||!p.startsWith('/')||p.length>1024))return false;value=[...value]}
      else return false
      const key=JSON.stringify([kind,value]);entries=[{kind,value,time:Date.now()},...entries.filter(e=>JSON.stringify([e.kind,e.value])!==key)].slice(0,MAX_ITEMS);return true
    }
  }
}
// These modules can also be loaded by same-origin application frames.
function realm(){let w=globalThis.window;if(!w)return globalThis;try{while(w!==w.top&&w.name!=='desktop'){const parent=w.parent;void parent.document;w=parent}}catch{}return w}
const key=Symbol.for('windows93.11.clipboardHistory.v1')
const owner=realm()
export const clipboardHistory=owner[key]??=createClipboardHistory()
