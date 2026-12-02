import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'

const base=new URL('../42/ui/desktop/shell/',import.meta.url)
async function fixture(){
  const state={}, events=[], calls=[]
  const os={apps:{ready:Promise.resolve(),getManifest:c=>c==='alpha'?{command:c,name:'Alpha'}:undefined,getAppIcon:()=>'',launch:async c=>calls.push(c)}}
  class CE extends Event{constructor(type,opts){super(type,opts);this.detail=opts?.detail}}
  const document=new EventTarget();document.body={dataset:{vdesk:'1'}};document.querySelectorAll=()=>[]
  const window=new EventTarget()
  const context=vm.createContext({console,Event,CustomEvent:CE,document,window, getComputedStyle:()=>({minWidth:'100px',minHeight:'80px'}), setTimeout,clearTimeout,requestAnimationFrame:fn=>setTimeout(fn,0),cancelAnimationFrame:clearTimeout})
  const modules=new Map()
  const mocks={'desktops.js':{desktops:{current:1,count:4}},'frameKeys.js':{shortcutTests:[]},'settings.js':{getShellSettings:async()=>state,getOs:async()=>os},'snapshot.js':{snapshot:()=>undefined},'dialog.js':{prompt:async()=>state.input,alert:async m=>events.push(m)}}
  async function load(name){if(modules.has(name))return modules.get(name);let m;if(mocks[name]){const vals=mocks[name];m=new vm.SyntheticModule(Object.keys(vals),function(){for(const [k,v] of Object.entries(vals))this.setExport(k,v)},{context})}else m=new vm.SourceTextModule(await readFile(new URL(name,base),'utf8'),{context,identifier:name,importModuleDynamically:async spec=>{const mod=await load(spec.split('/').pop());if(mod.status==='unlinked')await mod.link(link);if(mod.status==='linked')await mod.evaluate();return mod}});modules.set(name,m);return m}
  const link=spec=>load(spec.split('/').pop())
  async function api(name){const m=await load(name);if(m.status==='unlinked')await m.link(link);if(m.status==='linked')await m.evaluate();return m.namespace}
  function makeWindow(){
    const d=new EventTarget(),attrs=new Map(),parent={clientWidth:1001,clientHeight:601,getBoundingClientRect:()=>({left:0,top:0})}
    const style={width:'440px',height:'320px',maxWidth:'800px',maxHeight:'500px',removeProperty(k){delete this[k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]}}
    Object.assign(d,{isConnected:true,dockable:true,dataset:{vdesk:'1'},parentElement:parent,plan:{},style,offsetWidth:440,offsetHeight:320,x:43,y:51,maximizable:true,resizable:{enabled:true},maximized:false,shaded:false,minimized:false,hasAttribute:k=>attrs.has(k),getAttribute:k=>attrs.get(k)||null,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),maximize(){d.maximized=true},restore(){d.maximized=false}})
    return d
  }
  return {api,makeWindow,state,events,calls,CE,document}
}
const plain=v=>JSON.parse(JSON.stringify(v))
test('stacking tiers preserve pin order without letting ordinary activation overtake pinned windows; prompts cannot be pinned',async()=>{
  const f=await fixture(),p=await f.api('windowPolicy.js'),d=f.makeWindow()
  assert.ok(p.stackIndex(10000000)<p.stackIndex(1,{pinned:true}))
  assert.ok(p.stackIndex(1,{pinned:true})<p.stackIndex(2,{pinned:true}))
  assert.ok(p.stackIndex(99999,{pinned:true})<p.stackIndex(1,{transient:true}))
  assert.ok(p.stackIndex(-1)<p.stackIndex(0))
  assert.equal(p.canPinWindow(d),true);d.setAttribute('role','alertdialog');assert.equal(p.canPinWindow(d),false);d.removeAttribute('role');d.isLocked=true;assert.equal(p.canPinWindow(d),false)
  d.isLocked=false;d.headerEl={offsetHeight:24,classList:{contains:()=>false}};assert.equal(p.canShadeWindow(d),true);d.setAttribute('snapped','left');assert.equal(p.canShadeWindow(d),false)
})
test('thirds partition odd pixel widths, horizontal halves partition height, and custom percentages validate strictly',async()=>{
  const f=await fixture(),p=await f.api('windowPolicy.js'),a={width:1001,height:601}
  const thirds=['third-left','third-center','third-right'].map(z=>p.extraZoneRect(z,a))
  assert.equal(thirds.reduce((s,r)=>s+r.width,0),1001);assert.equal(thirds[1].x,thirds[0].width);assert.equal(thirds[2].x,thirds[0].width+thirds[1].width)
  assert.equal(p.extraZoneRect('horizontal-top',a).height+p.extraZoneRect('horizontal-bottom',a).height,601)
  assert.equal(p.customZone('25, 10, 60, 80'),'custom:25:10:60:80');assert.deepEqual(plain(p.extraZoneRect('custom:25:10:60:80',a)),{x:250,y:60,width:601,height:481})
  for(const bad of ['-1 0 10 10','0 0 0 20','90 0 20 10','0 0 100 101','1.5 0 50 50','1 2 3','x'])assert.equal(p.customZone(bad),undefined)
  assert.equal(p.extraZoneRect('custom:90:0:20:10',a),undefined)
})
test('snap restores original size and max constraints, validates zone and window minima, and refits',async()=>{
  const f=await fixture(),s=await f.api('snap.js'),d=f.makeWindow();let count=0;d.addEventListener('ui:dialog.snap',()=>count++)
  assert.equal(s.snap(d,'invalid'),false);assert.equal(s.snap(d,'custom:0:0:1:1'),false)
  assert.equal(s.snap(d,'third-center'),true);assert.equal(d.style.width,'333px');assert.equal(d.x,334);assert.equal(d.getAttribute('snapped'),'third-center')
  d.parentElement.clientWidth=1200;d.parentElement.clientHeight=800;f.document.querySelectorAll=()=>[d];s.refitSnapped();assert.equal(d.style.width,'400px');assert.equal(d.style.height,'800px')
  assert.equal(s.snap(d,'wide-right'),true);s.unsnap(d);assert.equal(d.style.width,'440px');assert.equal(d.style.height,'320px');assert.equal(d.style.maxWidth,'800px');assert.equal(d.style.maxHeight,'500px');assert.equal(d.x,43);assert.equal(d.y,51);assert.equal(count,2)
  d.plan.resizable=false;assert.equal(s.snap(d,'left'),false)
})
test('snap waits for maximized restoration and uses the latest chosen layout; maximized windows are not refitted',async()=>{
  const f=await fixture(),s=await f.api('snap.js'),d=f.makeWindow();d.maximized=true;d.style.width='100%';d.style.height='100%'
  assert.equal(s.snap(d,'third-left'),true);assert.equal(d.hasAttribute('snapped'),false);assert.equal(s.snap(d,'wide-right'),true)
  d.style.width='440px';d.style.height='320px';d.dispatchEvent(new f.CE('ui:dialog.restore'));assert.equal(d.getAttribute('snapped'),'wide-right')
  d.maximized=true;d.style.width='100%';f.document.querySelectorAll=()=>[d];s.refitSnapped();assert.equal(d.style.width,'100%')
})
test('custom snap stores only normalized valid percentages and preserves existing preference on cancellation or invalid input',async()=>{
  const f=await fixture(),s=await f.api('snap.js'),d=f.makeWindow();f.state.input='0, 0, 60, 100';assert.equal(await s.customSnap(d),true);assert.equal(f.state.customSnapZone,'0, 0, 60, 100');assert.equal(d.getAttribute('snapped'),'custom:0:0:60:100')
  f.state.input='95, 0, 60, 100';assert.equal(await s.customSnap(d),false);assert.equal(f.state.customSnapZone,'0, 0, 60, 100');assert.equal(f.events.length,1)
  f.state.input=undefined;assert.equal(await s.customSnap(d),false);assert.equal(f.events.length,1)
})
test('viewport clamping preserves size and ignores invalid/hidden desktop bounds',async()=>{
  const f=await fixture(),p=await f.api('windowPolicy.js');assert.deepEqual(plain(p.clampWindow(900,700,400,300,1000,800)),{x:600,y:500});assert.deepEqual(plain(p.clampWindow(-20,-20,1200,1000,1000,800)),{x:0,y:0});assert.equal(p.clampWindow(1,2,300,200,0,0),undefined)
  const t=await f.api('windowTools.js'),d=f.makeWindow(),other=f.makeWindow();other.dataset.vdesk='2';d.x=999;d.y=999;other.x=999;f.document.querySelectorAll=()=>[d,other];t.clampOpenWindows();assert.equal(d.x,561);assert.equal(d.y,281);assert.equal(other.x,999)
})
test('recently closed app history is bounded, deduplicated, rejects commands with arguments and retains no window references',async()=>{
  const f=await fixture(),t=await f.api('windowTools.js'),history=[];for(let i=0;i<30;i++)t.rememberClosed(history,`app${i}`);assert.equal(history.length,16);assert.equal(history[0],'app29');t.rememberClosed(history,'app20');assert.equal(history[0],'app20');assert.equal(history.length,16);assert.equal(t.rememberClosed(history,'js alert(1)'),false);assert.equal(t.rememberClosed(history,'../path'),false);assert.equal(t.rememberClosed(history,{command:'alpha'}),false);assert.ok(history.every(x=>typeof x==='string'))
})
