// Session-only monitor. No file contents or executable callbacks are retained.
const active = new Map(), history = []
let serial = 0
export function beginOperation({ title = 'Working…', total = 0, from, to } = {}) {
  const id = ++serial
  const row = { id, title: String(title), total, from, to, count: 0, percent: 0, name: '', state: 'active' }
  active.set(id, row)
  return {
    update(count, percent, name) { if (active.has(id)) Object.assign(row, { count, percent, name: String(name || '') }) },
    finish(state = 'finished') { if (!active.delete(id)) return; history.unshift({ ...row, state }); if (history.length > 30) history.length = 30 },
  }
}
export function listOperations() { return [...Array.from(active.values()).reverse(), ...history].map(row => ({ ...row })) }

let monitor
export async function showOperationsMonitor() {
  if(monitor?.isConnected){monitor.activate?.();return monitor}
  const {dialog}=await import('../../layout/dialog.js')
  const {visibleInterval}=await import('./visibleInterval.js')
  let root
  monitor=await dialog({label:'File operations',width:420,height:270,content:{tag:'div.pa',created(el){root=el}}})
  if(!root?.isConnected)return monitor
  const refresh=()=>{root.replaceChildren();const rows=listOperations();for(const row of rows){const line=document.createElement('p');line.textContent=`${row.title} — ${row.state} — ${Math.round(row.percent)}%${row.name?' — '+row.name:''}`;root.append(line)}if(!rows.length)root.textContent='No operations this session.'}
  const stop=visibleInterval(refresh,1000,{active:()=>root.isConnected});monitor.signal?.addEventListener('abort',stop,{once:true});return monitor
}
