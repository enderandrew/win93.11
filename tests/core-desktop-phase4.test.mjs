import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
const policy = await import('data:text/javascript;base64,'+Buffer.from(await readFile(new URL('../42/ui/desktop/shell/sessionPolicy.js',import.meta.url))).toString('base64'))
const manifests = id=>({editor:{command:'editor',module:'editor.js'},game:{command:'game',document:'game.html'},js:{command:'js',module:'js.js'},tray:{command:'tray',module:'tray.js',tray:true}}[id])
test('session restore accepts only exact installed app IDs and data-only geometry',()=>{
  assert.deepEqual(policy.cleanSession([{command:'editor',desktop:2,x:12,y:14,width:800,height:500,args:['secret']},{command:'editor --evil'},{command:'js'},{command:'tray'},{command:'game',desktop:99,x:Infinity}],manifests),[{command:'editor',desktop:2,x:12,y:14,width:800,height:500},{command:'game',desktop:1}])
  assert.equal(policy.cleanSession(Array.from({length:50},()=>({command:'editor'})),manifests).length,16)
})
test('startup apps are deduplicated and reject commands that are unsafe for startup',()=>assert.deepEqual(policy.startupList(['editor','editor','js','tray','game','game;js'],manifests),['editor','game']))
test('desktop names and icon coordinates are bounded and reject malformed records',()=>{
  assert.deepEqual(policy.desktopNames(['Work','',5,'a'.repeat(100)]),['Work','Desktop 2','Desktop 3','a'.repeat(60)])
  assert.deepEqual({...policy.cleanIconPositions({'/c/a':{row:1,column:2},'__proto__':{row:1,column:1},'/c/b':{row:0,column:1},'/c/c':{row:1,column:Infinity}})},{'/c/a':{row:1,column:2}})
})
test('wallpaper inputs accept raster paths only and reject ambiguous filesystem paths',()=>{
  assert.ok(policy.validImagePath('/c/users/windows93/pictures/My Image.PNG'))
  for(const p of ['/c/a.svg','/c/a.html','/c/../a.jpg','/c/a%2F.jpg','/c/$HOME/a.jpg','https://example.com/a.jpg'])assert.equal(policy.validImagePath(p),false)
  assert.ok(policy.validFolder('/c/users/windows93/pictures/'));assert.equal(policy.validFolder('/c/../'),false)
})
test('theme packages only reference installed themes and allow literal hexadecimal values',()=>{
  assert.deepEqual({...policy.validateThemePackage({version:1,theme:'/c/a.theme.css',colors:{'--main-bg':'#abc','--x':'url(https://evil)','bad':'#fff'}},['/c/a.theme.css']).colors},{'--main-bg':'#abc'})
  assert.throws(()=>policy.validateThemePackage({version:1,theme:'https://evil/theme.css'},['/c/a.theme.css']))
})
