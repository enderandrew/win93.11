// Recent files are matched to the current default file association. Pinned
// documents retain their path; missing files can still be removed from the list.
import {getShellSettings} from './settings.js'
import {validCommand} from './taskbarPreferences.js'
export function cleanDocuments(value) {
  return (Array.isArray(value)?value:[]).filter(x=>Array.isArray(x)&&validCommand(x[0])&&typeof x[1]==='string'&&x[1].startsWith('/')&&!x[1].startsWith('/trash/')&&!/\.(desktop|url)$/i.test(x[1])).slice(0,128)
}
export async function jumpListItems(os, command) {
  if(!validCommand(command)||os.apps.getManifest(command)?.command!==command)return []
  const state=await getShellSettings(), pins=cleanDocuments(state.jumpPins)
  const pinned=[...new Set(pins.filter(x=>x[0]===command).map(x=>x[1]))]
  const recent=[]
  for(const path of (Array.isArray(state.recent)?state.recent:[]).slice(0,15)) {
    if(typeof path!=='string'||pinned.includes(path)||!os.fileIndex.isFile(path))continue
    try {if((await os.apps.lookup(path))[0]?.command===command)recent.push(path)}catch{}
  }
  const row=(path,isPinned)=>({label:path.split('/').pop()||path,content:[{label:'Open',disabled:!os.fileIndex.isFile(path),action:()=>os.apps.open(path)},{label:isPinned?'Unpin document':'Pin document',disabled:!isPinned&&pins.length>=128,action:()=>{
    const current=cleanDocuments(state.jumpPins).filter(x=>x[0]!==command||x[1]!==path)
    state.jumpPins=isPinned?current:cleanDocuments([[command,path],...current])
  }}]})
  return [{label:'Open application',action:()=>os.apps.launch(command)},...(pinned.length?[{label:'Pinned documents',content:pinned.map(p=>row(p,true))}]:[]),...(recent.length?[{label:'Recent associated documents',content:[...new Set(recent)].map(p=>row(p,false))}]:[])]
}
