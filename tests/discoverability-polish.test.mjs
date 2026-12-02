import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'
const shell='../42/ui/desktop/shell/'
async function load(file){const mod=new vm.SourceTextModule(await readFile(new URL(shell+file,import.meta.url),'utf8'),{context:vm.createContext({console})});await mod.link(()=>{throw Error('Unexpected dependency')});await mod.evaluate();return mod.namespace}
test('settings destinations are allowlisted and navigate an existing Control Panel instance',async()=>{
  const {openSettings,SETTINGS_LINKS,desktopFeatureItems}=await load('featureLinks.js');const calls=[]
  const root={openSettingsPage:k=>calls.push(['page',k])};const app={ready:Promise.resolve(),dialogEl:{activate:()=>calls.push(['activate']),querySelector:()=>root}}
  const os={apps:{launch:async(...args)=>{calls.push(args);return app},getAppIcon:k=>k},alert:e=>{throw e}}
  await openSettings(os,'gadgets');assert.equal(calls[0][0],'controlpanel93');assert.equal(calls[0][1].settingsPage,'gadgets');assert.deepEqual(calls.slice(1),[['activate'],['page','gadgets']]);await assert.rejects(()=>openSettings(os,'constructor'));await assert.rejects(()=>openSettings(os,'js'));assert.equal(calls.length,3);assert.equal(Object.keys(SETTINGS_LINKS).length,11);assert.ok(desktopFeatureItems(os).some(i=>i.label==='Desktop Profiles…'))
})
test('capture selection reuses already-running screenshot utility',async()=>{const {openCapture}=await load('featureLinks.js');let target,opts;const app={ready:Promise.resolve(),dialogEl:{querySelector:()=>({selectCaptureWindow:id=>target=id})}};await openCapture({apps:{launch:async(c,o)=>{assert.equal(c,'snapshot93');opts=o;return app}}},'game');assert.equal(target,'game');assert.equal(opts.captureWindowId,'game')})
test('shortcuts accept only supported combinations and do not hijack Ctrl+V',async()=>{const {discoveryShortcut}=await load('featureLinks.js');const event=(code,opts={})=>({type:'keydown',code,...opts});assert.equal(discoveryShortcut(event('PrintScreen')),'snapshot93');assert.equal(discoveryShortcut(event('KeyV',{metaKey:true})),'clipboard93');for(const e of [event('KeyV',{ctrlKey:true}),event('PrintScreen',{altKey:true}),event('PrintScreen',{repeat:true}),event('KeyV'),event('KeyV',{metaKey:true,shiftKey:true})])assert.equal(discoveryShortcut(e),undefined)})
test('every settings destination has a corresponding section and actionable assistant tip',async()=>{const {SETTINGS_LINKS}=await load('featureLinks.js');const sources=await Promise.all(['adminPanels.js','sessionTools.js','sessionPersonalization.js','discoveryTools.js'].map(f=>readFile(new URL(shell+f,import.meta.url),'utf8')));const text=sources.join('\n'),tips=await readFile(new URL(shell+'assistantLines.js',import.meta.url),'utf8');for(const key of Object.keys(SETTINGS_LINKS)){assert.ok(text.includes(`'${key}'`)||text.includes(`"${key}"`),key);assert.ok(tips.includes(`"settings-${key}"`),key)}})
