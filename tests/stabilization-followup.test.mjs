import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'
import path from 'node:path'
const source = await readFile(new URL('../42/ui/desktop/shell/properties.js',import.meta.url),'utf8')
test('shared properties preview reports shortcut size and target, without measuring remote files or folders',async()=>{
  const opened=[],context=vm.createContext({console,Intl,Date});const modules={
    'tabs.js':{},'dialog.js':{dialog:()=>{},alert:()=>{}},'fileIndex.js':{fileIndex:{get:p=>p.endsWith('.desktop')?[1,0x14,{b:1,m:2,a:3}]:0,isLink:()=>false,readDir:()=>{throw Error('unexpected folder scan')}}},
    'fs.js':{fs:{open:async p=>{opened.push(p);return {size:47}}}},'getIconFromPath.js':{getIconFromPath:async p=>({ext:path.extname(p),image:'/icon.png'})},'bytesize.js':{bytesize:n=>String(n)},'getBasename.js':{getBasename:path.basename},'getDirname.js':{getDirname:path.dirname},'decodeDesktopEntry.js':{decodeDesktopEntry:async()=>({Exec:'explorer'}),isShortcutPath:p=>/\.desktop$/i.test(p??'')}
  };const mod=new vm.SourceTextModule(source,{context});await mod.link(spec=>{const values=modules[spec.split('/').pop()];return new vm.SyntheticModule(Object.keys(values),function(){for(const [k,v] of Object.entries(values))this.setExport(k,v)},{context})});await mod.evaluate();const api=mod.namespace
  const shortcut=await api.getPropertiesPreview('/desktop/explorer.desktop');assert.equal(shortcut.name,'explorer.desktop');assert.equal(new Map(shortcut.rows).get('Target'),'explorer');assert.equal(new Map(shortcut.rows).get('Size'),'47 bytes');assert.equal(shortcut.image,'/icon.png')
  const media=await api.getPropertiesPreview('/movies/large.mp4');assert.equal(new Map(media.rows).get('Size'),'Open Properties to measure');const folder=await api.getPropertiesPreview('/movies/');assert.equal(new Map(folder.rows).get('Type'),'File Folder');assert.ok(!folder.verdict.includes('NaN'));assert.deepEqual(opened,['/desktop/explorer.desktop'])
})
