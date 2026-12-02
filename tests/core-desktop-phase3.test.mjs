import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
const load = async name => import('data:text/javascript;base64,' + Buffer.from(await readFile(new URL('../42/ui/desktop/shell/' + name, import.meta.url))).toString('base64'))
const tools = await load('explorerTools.js')
test('breadcrumbs preserve literal names and cumulative paths', () => {
  assert.deepEqual([...tools.breadcrumbs('/c/My Files/a%20b/')].map(x=>x.path), ['/', '/c/', '/c/My Files/', '/c/My Files/a%20b/'])
})
test('indexed search traverses descriptors only, matches case-insensitively, respects caps and yields', async () => {
  const root = { docs: { 'A.TXT': 0, 'b.txt': [1,2], 'c.png': 0 }, 'd.txt': '/link', empty: {} }; root.loop = root
  let yields = 0
  const result = await tools.searchIndex(root, '/c/', '.txt', { chunk: 1, limit: 2, yieldTask: async()=>{yields++} })
  assert.deepEqual(result.results, ['/c/docs/A.TXT','/c/docs/b.txt']); assert.equal(result.truncated,true); assert.ok(yields>0)
  const all = await tools.searchIndex(root, '/c/', '.txt'); assert.equal(all.results.length,3); assert.equal(all.truncated,false)
})
test('indexed search aborts between batches', async () => {
  const controller = new AbortController()
  await assert.rejects(tools.searchIndex({a:0,b:0}, '/', 'a', {chunk:1, signal:controller.signal,yieldTask:async()=>controller.abort()}), {name:'AbortError'})
})
test('bulk rename previews numbering, suffix, replacement and rejects collisions and unsafe names', () => {
  const paths=['/c/a.txt','/c/b.txt']; const exists=p=>paths.includes(p)||p==='/c/used.txt'
  assert.deepEqual(tools.planRename(paths,'number','pic-', '',exists).map(x=>x.to),['/c/pic-001.txt','/c/pic-002.txt'])
  assert.equal(tools.planRename([paths[0]],'suffix','-old','',exists)[0].to,'/c/a-old.txt')
  assert.equal(tools.planRename([paths[0]],'replace','a','z',exists)[0].to,'/c/z.txt')
  for (const name of ['../','%2f','$HOME','a/']) assert.throws(()=>tools.planRename(paths,'prefix',name,'',exists))
  assert.throws(()=>tools.planRename([paths[0]],'replace','a','used',exists))
  assert.throws(()=>tools.planRename(['/c/folder/'],'prefix','x','',exists))
})
test('rename stops on changed destinations or failure and reports only completed steps',async()=>{
  const existing=new Set(['/c/a','/c/b']); const rows=tools.planRename([...existing],'prefix','new-','',p=>existing.has(p)); const seen=[]
  const result=await tools.executeRename(rows,{exists:p=>existing.has(p),move:async(a,b)=>{existing.delete(a);existing.add(b);existing.add('/c/new-b')},onStep:r=>seen.push(r)})
  assert.equal(result.completed.length,1);assert.equal(seen.length,1);assert.match(result.error,/changed/);assert.ok(existing.has('/c/b'))
})
test('operation monitor reports active progress, bounds history and makes finish idempotent',async()=>{
  const {beginOperation,listOperations}=await load('fileOperations.js');const op=beginOperation({title:'Copy',total:4});op.update(2,50,'a');assert.equal(listOperations()[0].percent,50);op.finish('failed');op.finish();assert.equal(listOperations()[0].state,'failed');for(let i=0;i<50;i++)beginOperation({title:'test'}).finish();assert.equal(listOperations().length,30)
})
