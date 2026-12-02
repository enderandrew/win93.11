import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'
class El extends EventTarget {
  constructor(tag){super();this.tag=tag;this.children=[];this.classList={toggle(){}};this.isConnected=true;this.attributes={};this.dataset={}}
  append(el){this.children.push(el)}
  setAttribute(k,v){this.attributes[k]=v}
  remove(){this.isConnected=false}
}
async function fixture(safeMode=false){
  const state={discovery:{notes:'preserve me',largeText:true}}, body=new El('body'), win=new EventTarget(), unlocked=[], clipboard=[], records=[]
  const doc={body,documentElement:new El('html'),hidden:false,querySelector:()=>null,querySelectorAll:()=>[],createElement:t=>new El(t)}
  const ctx=vm.createContext({console,window:win,document:doc,Event,Date,performance})
  const policy=new vm.SourceTextModule(await readFile(new URL('../42/ui/desktop/shell/discoveryPolicy.js',import.meta.url),'utf8'),{context:ctx})
  await policy.link(()=>{throw Error('unexpected import')});await policy.evaluate()
  const stubs={
    './settings.js':{getShellSettings:async()=>state},
    '../../../api/os/ensureURL.js':{ensureURL:async x=>x},
    './discoveryPolicy.js':policy.namespace,
    '../../../api/os/clipboardHistory.js':{clipboardHistory:{setEnabled:v=>clipboard.push(v)}},
    './diagnosticPanel.js':{node:(p,t,text)=>{const el=new El(t);el.textContent=text;p?.append(el);return el},button:(p,t,action)=>{const el=new El('button');el.textContent=t;el.onclick=action;p.append(el);return el},panel:()=>{}},
    './visibleInterval.js':{visibleInterval:()=>()=>{}},
    './snapshot.js':{snapshot:()=>{}},
    './windowPolicy.js':{visibleWindowList:()=>[]},
    './desktops.js':{desktops:{}},
    '../../../api/os/achievements.js':{achievements:{unlock:async id=>unlocked.push(id)}}
  }
  const mod=new vm.SourceTextModule(await readFile(new URL('../42/ui/desktop/shell/discoveryTools.js',import.meta.url),'utf8'),{context:ctx})
  await mod.link(spec=>{const vals=stubs[spec];assert.ok(vals,spec);return new vm.SyntheticModule(Object.keys(vals),function(){for(const [k,v] of Object.entries(vals))this.setExport(k,v)},{context:ctx})});await mod.evaluate()
  return {api:mod.namespace,state,body,win,unlocked,records,os:{safeMode,diagnostics:{record:x=>records.push(x)}}}
}
const inputs=el=>el.children.flatMap(c=>[...(c.tag==='input'?[c]:[]),...inputs(c)])
test('gadget menu and Control Panel share settings, checkbox state, hide all and achievements',async()=>{
  const f=await fixture(),root=new El('div'),controller=new AbortController(); await f.api.renderDiscoverySettings(root,f.os,controller.signal)
  let menu=await f.api.gadgetMenuItems(f.os);assert.equal(menu.filter(x=>x.tag==='checkbox').length,8)
  const aquarium=menu.find(x=>x.label==='Corporate aquarium');assert.equal(aquarium.checked,false);aquarium.action(null,{checked:true})
  assert.deepEqual(Array.from(f.state.discovery.gadgets),['aquarium']);assert.equal(inputs(root)[7].checked,true);assert.equal(f.state.discovery.notes,'preserve me');assert.equal(f.state.discovery.largeText,true);assert.equal(f.unlocked.length,1);assert.ok(f.body.children.at(-1).isConnected)
  inputs(root)[0].onchange(); // unchecked remains a no-op
  inputs(root)[0].checked=true;inputs(root)[0].onchange();menu=await f.api.gadgetMenuItems(f.os);assert.equal(menu.find(x=>x.label==='Clock').checked,true)
  menu.find(x=>x.label==='Hide all gadgets').action();assert.equal(f.state.discovery.gadgets.length,0);assert.equal(inputs(root)[7].checked,false);assert.equal(f.body.children.at(-1).isConnected,false);controller.abort()
})
test('Safe Mode disables gadget menu and settings without changing preferences',async()=>{
  const f=await fixture(true);f.state.discovery.gadgets=['aquarium'];const root=new El('div');await f.api.renderDiscoverySettings(root,f.os,new AbortController().signal)
  const menu=await f.api.gadgetMenuItems(f.os);assert.equal(menu.length,1);assert.equal(menu[0].disabled,true);assert.equal(inputs(root)[7].disabled,true);assert.equal(f.body.children.length,0);assert.deepEqual(f.state.discovery.gadgets,['aquarium'])
})
