import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
const root = new URL('../', import.meta.url)
const read = path => readFile(new URL(path,root),'utf8')
const shell = '42/ui/desktop/shell/'
// Import these pure content modules without relying on the repository's module-type setting.
const load = async path => import('data:text/javascript;base64,'+Buffer.from(await read(path)).toString('base64'))
test('Windows 12 has an edition and sixteen local Copilot messages',async()=>{
  const {THEME_MESSAGES,getThemeMessage}=await load(shell+'parodyCatalog.js')
  const {editionFor,EDITIONS}=await load(shell+'editions.js')
  assert.equal(THEME_MESSAGES.windows12.length,16)
  assert.equal(new Set(THEME_MESSAGES.windows12.map(x=>x.join(':'))).size,16)
  assert.ok(THEME_MESSAGES.windows12.every(([title])=>/Copilot|Microsoft-ish/.test(title)))
  assert.deepEqual(Object.keys(EDITIONS).sort(),Object.keys(THEME_MESSAGES).sort())
  assert.equal(editionFor('windows12').name,'Copilot Everywhere Edition')
  assert.equal(editionFor('windows12').action,'actioncenter')
  assert.equal(getThemeMessage('windows12',()=>0),THEME_MESSAGES.windows12[0])
  assert.equal(getThemeMessage('windows12',()=>.999),THEME_MESSAGES.windows12.at(-1))
})
test('all ten existing assistants have three theme-specific reactions',async()=>{
  const {CHARACTERS,COPILOT_LINES,copilotLine}=await load(shell+'assistantLines.js')
  assert.deepEqual(Object.keys(COPILOT_LINES).sort(),Object.keys(CHARACTERS).sort())
  for(const id of Object.keys(CHARACTERS)){
    assert.equal(COPILOT_LINES[id].length,3)
    assert.equal(copilotLine(id,()=>0),COPILOT_LINES[id][0])
    assert.equal(copilotLine(id,()=>.999),COPILOT_LINES[id][2])
  }
  assert.equal(copilotLine('__proto__',()=>0),COPILOT_LINES.clippy[0])
})
test('Windows 12 CSS declares theme, references real assets, and scopes icon substitution',async()=>{
  const css=await read('42/themes/tribute/windows12.theme.css')
  assert.match(css,/--theme:\s*"windows12"/)
  assert.match(css,/\.theme--windows12 \.ui-icon__image/)
  assert.match(css,/content:\s*var\(--w12-icon\)/)
  assert.doesNotMatch(css,/\@import/)
  for(const path of ['bg-dark.svg','copilot.png']){
    const b=await readFile(new URL('42/themes/tribute/windows12/'+path,root))
    assert.ok(b.length>100)
    assert.ok(css.includes('/42/themes/tribute/windows12/'+path))
  }
  for(const path of ['startMenu7.js','taskbarView.js','assistant.js']) assert.match(await read(shell+path),/theme--windows12/)
})
