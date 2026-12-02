// Bounded, data-only session records. Never interpret saved values as shell commands.
export const SESSION_LIMIT = 16
export function eligibleApp(m) {
  return !!m && typeof m.command === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(m.command) && !['js','hydra','crimewire','shutdown','reboot','format','taskschd93','crashreport93','controlpanel93','restore93','regedit93','useraccounts93','explorer'].includes(m.command.toLowerCase()) && !m.tray && !m.hasAudioInput && (typeof m.module === 'string' || typeof m.document === 'string')
}
export function cleanSession(value, manifest) {
  if (!Array.isArray(value)) return []
  return value.slice(0,SESSION_LIMIT).flatMap(r => {
    if (!r || typeof r.command !== 'string' || !eligibleApp(manifest(r.command)) || manifest(r.command).command !== r.command) return []
    const out = {command:r.command, desktop:Number.isInteger(r.desktop)&&r.desktop>=1&&r.desktop<=4?r.desktop:1}
    if (['x','y','width','height'].every(k=>Number.isFinite(r[k])) && r.width>=1 && r.height>=1 && r.width<=16384 && r.height<=16384) for (const k of ['x','y','width','height']) out[k]=Math.max(0,Math.min(16384,Math.round(r[k])))
    return [out]
  })
}
export function startupList(value, manifest) {
  return [...new Set(cleanSession((Array.isArray(value)?value:[]).map(command=>({command})),manifest).map(r=>r.command))]
}
export function desktopNames(value) {
  return Array.from({length:4},(_,i)=>typeof value?.[i]==='string'&&value[i].trim()?value[i].trim().slice(0,60):`Desktop ${i+1}`)
}
export const AVATARS = ['👤','🤖','🔴','🟠','👻','💾','🐱','🦊','🖥️']
export function cleanIconPositions(value) {
  const out = Object.create(null)
  if (!value || typeof value !== 'object') return out
  for (const [path,p] of Object.entries(value).slice(0,128)) {
    if (!path.startsWith('/') || path.length>256 || /[\x00-\x1f]/.test(path) || !Number.isInteger(p?.row) || !Number.isInteger(p?.column) || p.row<1 || p.column<1 || p.row>512 || p.column>512) continue
    out[path]={row:p.row,column:p.column}
  }
  return out
}
export function validImagePath(p){return typeof p==='string'&&p.startsWith('/c/')&&p.length<=1024&&!/[\x00-\x1f\\%$]/.test(p)&&!p.split('/').some(x=>x==='.'||x==='..')&&/\.(png|jpe?g|webp|bmp|avif)$/i.test(p)}
export function validFolder(p){return typeof p==='string'&&p.startsWith('/c/')&&p.length<=1024&&!/[\x00-\x1f\\%$]/.test(p)&&!p.split('/').some(x=>x==='.'||x==='..')}
export function validateThemePackage(value, installed){
  if(value?.version!==1||typeof value.theme!=='string'||!installed.includes(value.theme))throw new Error('Package must reference an installed Appearance theme.')
  const colors=Object.create(null)
  for(const [k,v] of Object.entries(value.colors??{}).slice(0,128))if(/^--[a-z][a-z0-9-]{0,79}$/.test(k)&&typeof v==='string'&&/^#[0-9a-f]{3,8}$/i.test(v)&&[4,5,7,9].includes(v.length))colors[k]=v
  return {version:1,theme:value.theme,colors}
}
