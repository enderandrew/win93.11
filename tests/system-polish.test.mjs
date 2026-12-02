// UI behavior tests; use the production modules with a small DOM fixture.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const base = fileURLToPath(new URL('../', import.meta.url))

class Element extends EventTarget {
  constructor(tag) { super(); this.localName = tag; this.children = []; this.parentNode = null; this._text = ''; this.value = ''; this.className = ''; this.attributes = {}; this.dataset = {}; this.hidden = false; this.disabled = false; this.style = {}; this.classList = { add: x => { this.className += ' ' + x }, toggle: (x, on) => { const set = new Set(this.className.split(/\s+/)); on ? set.add(x) : set.delete(x); this.className = [...set].join(' ') } } }
  get parentElement() { return this.parentNode }
  get isConnected() { return this.localName === 'body' || !!this.parentNode?.isConnected }
  setAttribute(k,v) { this.attributes[k] = String(v) }
  getAttribute(k) { return this.attributes[k] }
  get textContent() { return this._text + this.children.map(c=>c.textContent).join('') }
  set textContent(v) { this._text=String(v); this.replaceChildren() }
  append(...nodes) { for(const n of nodes) { n.remove(); n.parentNode=this; this.children.push(n) } }
  remove() { if(this.parentNode) { this.parentNode.children.splice(this.parentNode.children.indexOf(this),1); this.parentNode=null } }
  replaceChildren(...nodes) { for(const c of [...this.children]) c.remove(); this.append(...nodes) }
  querySelectorAll(tag) { return this.children.flatMap(c=>[...((tag==='[data-w93-settings]'?!!c.dataset.w93Settings:c.localName===tag)?[c]:[]),...c.querySelectorAll(tag)]) }
  click() { if(!this.disabled) this.dispatchEvent(new Event('click')) }
}
async function fixture() {
  const root = new Element('body'), launched = [], errors = [], kv = new Map(), iconCalls = [], os = {
    apps: { getManifest: c => ({ alpha:{description:'Alpha description'}, beta:{description:'Beta description'} }[c]), getAppIcon: (c,size) => { iconCalls.push([c,size]); return `/icons/${c}-${size}.png` } },
    shell: { screensaver: { settings: () => launched.push('__saver') } },
    exec: async c => launched.push(c), alert: e => errors.push(e),
  }
  const globals = { console, AbortController, Event, EventTarget, document: {createElement:t=>new Element(t)}, localStorage: {getItem:k=>kv.get(k),setItem:(k,v)=>kv.set(k,v)} }
  const context = vm.createContext(globals), modules = new Map()
  async function load(key) {
    if (!modules.has(key)) modules.set(key, readFile(path.join(base,key),'utf8').then(s=>new vm.SourceTextModule(s,{context,identifier:key})))
    return modules.get(key)
  }
  const mod = await load('42/ui/desktop/shell/controlPanelView.js')
  await mod.link((specifier, ref)=>load(path.posix.normalize(path.posix.join(path.posix.dirname(ref.identifier),specifier))))
  await mod.evaluate()
  const groups = [['Appearance',[['alpha','Alpha'],['__saver','Screen Savers']]], ['System',[['beta','Beta'],['missing','Not installed']]]]
  const find = (tag, text) => root.querySelectorAll(tag).find(n=>n.textContent===text)
  const el = cls => root.querySelectorAll('div').find(n=>n.className.split(' ').includes(cls))
  const settings = mod.namespace.controlPanelView(root,os,groups)
  return {root,os,launched,errors,kv,iconCalls,find,el,settings,view:mod.namespace.controlPanelView,groups}
}
test('Control Panel uses registered app icons, omits unavailable items, supports selection and launch', async()=>{
  const f=await fixture()
  assert.equal(f.el('w93cp-grid').children.length,3)
  assert.ok(!f.find('button','Not installed'))
  const a=f.find('button','Alpha'), open=f.find('button','Open')
  assert.equal(a.children[0].src,'/icons/alpha-32x32.png')
  assert.equal(open.disabled,true)
  a.click(); assert.equal(a.getAttribute('aria-pressed'),'true'); assert.equal(open.disabled,false)
  assert.ok(f.root.textContent.includes('Alpha description'))
  assert.equal(f.launched.length,0)
  open.click(); assert.deepEqual(f.launched,['alpha'])
  const b=f.find('button','Beta'); b.dispatchEvent(new Event('dblclick')); assert.deepEqual(f.launched,['alpha','beta'])
  const key = new Event('keydown',{cancelable:true}); Object.defineProperty(key,'key',{value:'Enter'})
  f.find('button','Screen Savers').dispatchEvent(key); assert.equal(key.defaultPrevented,true); assert.equal(f.launched.at(-1),'__saver')
  assert.equal(f.errors.length,0)
})
test('Control Panel filters, searches and persists icon size without remounting live settings', async()=>{
  const f=await fixture()
  f.find('button','Small icons').click(); assert.equal(f.find('button','Alpha').children[0].src,'/icons/alpha-16x16.png')
  assert.equal(f.kv.get('w93.controlPanel.view'),'small')
  const cat=f.root.querySelectorAll('select')[0]; cat.value='System'; cat.dispatchEvent(new Event('change'))
  assert.equal(f.el('w93cp-grid').children.length,1); assert.ok(f.find('button','Beta'))
  const search=f.root.querySelectorAll('input')[0]; search.value='nothing'; search.dispatchEvent(new Event('input'))
  assert.ok(f.root.textContent.includes('No matching Control Panel items.'))
  search.value='beta description'; search.dispatchEvent(new Event('input')); assert.ok(f.find('button','Beta'))
  f.find('button','Beta').click(); f.find('button','Settings').click(); assert.equal(f.settings.hidden,false); assert.equal(f.el('w93cp-area').hidden,true); assert.equal(f.find('button','Open').disabled,true)
  const preserved=new Element('input'); preserved.value='unchanged'; f.settings.append(preserved)
  f.find('button','Control Panel').click(); assert.equal(f.settings.hidden,true); assert.equal(f.el('w93cp-area').hidden,false); assert.equal(f.find('button','Open').disabled,false)
  f.find('button','Settings').click(); assert.equal(f.settings.children[0],preserved); assert.equal(preserved.value,'unchanged')
  const other=new Element('body'); f.view(other,f.os,f.groups); assert.ok(other.querySelectorAll('img').some(n=>n.src==='/icons/alpha-16x16.png'))
})
test('Control Panel local gadget applet opens settings without requiring a manifest', async()=>{
  const f=await fixture(), root=new Element('body'); let opened
  const settings=f.view(root,f.os,[['Appearance',[['__gadgets','Desktop Gadgets']]]],{__gadgets:{description:'Choose aquarium and clock',iconCommand:'alpha',open:el=>{opened=el}}})
  const tile=root.querySelectorAll('button').find(n=>n.textContent==='Desktop Gadgets')
  assert.ok(tile); assert.equal(settings.hidden,true)
  tile.dispatchEvent(new Event('dblclick'))
  assert.equal(settings.hidden,false); assert.equal(opened,settings); assert.deepEqual(f.launched,[])
})

test('direct settings route selects the existing settings section without relaunching',async()=>{const f=await fixture();const section=new Element('section');section.dataset.w93Settings='wallpaper';let scrolled=0;section.scrollIntoView=()=>scrolled++;f.settings.append(section);f.root.openSettingsPage('wallpaper');assert.equal(f.settings.hidden,false);assert.equal(scrolled,1);assert.equal(section.getAttribute('tabindex'),'-1');assert.equal(f.launched.length,0)})
