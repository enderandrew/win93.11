// Pure window-manager policy. Keep logical stacking order separate from
// presentation tiers so activating ordinary windows never overtakes pins.
export const STACK_STRIDE = 100000000
export function stackIndex(z, {pinned=false, transient=false}={}) {
  const rank = Math.max(-STACK_STRIDE/2, Math.min(STACK_STRIDE/2-1, Math.trunc(Number(z)||0)))
  return rank + (transient ? 2 : pinned ? 1 : 0)*STACK_STRIDE
}
export function canPinWindow(d) {
  return Boolean(d?.isConnected && d.dockable && !d.closed && !d.dataset?.willDisconnect && !d.backdropEl && d.getAttribute?.('aria-modal') !== 'true' && d.getAttribute?.('role') !== 'alertdialog' && !d.isLocked)
}
export function canShadeWindow(d) {
  return canPinWindow(d) && !d.maximized && !d.minimized && !d.hasAttribute('snapped') && Boolean(d.headerEl && !d.headerEl.classList.contains('hide') && d.headerEl.offsetHeight)
}
export const EXTRA_ZONES = [
  ['third-left','Left third',0,0,1/3,1], ['third-center','Center third',1/3,0,2/3,1], ['third-right','Right third',2/3,0,1,1],
  ['wide-left','Left two thirds',0,0,2/3,1], ['wide-right','Right two thirds',1/3,0,1,1],
  ['horizontal-top','Top half',0,0,1,1/2], ['horizontal-bottom','Bottom half',0,1/2,1,1],
]
export function extraZoneRect(zone, area) {
  const entry=EXTRA_ZONES.find(z=>z[0]===zone)
  let bounds
  if (entry) bounds=entry.slice(2)
  else if (typeof zone==='string' && zone.startsWith('custom:')) {
    const valid=customZone(zone.slice(7).replaceAll(':',' '))
    if(valid!==zone)return
    const [x,y,w,h]=zone.slice(7).split(':').map(Number)
    bounds=[x/100,y/100,(x+w)/100,(y+h)/100]
  }
  if(!bounds)return
  const [l,t,r,b]=bounds
  const x=Math.round(area.width*l),y=Math.round(area.height*t)
  return {x,y,width:Math.round(area.width*r)-x,height:Math.round(area.height*b)-y}
}
export function customZone(text) {
  if(typeof text!=='string'||!/^\s*\d{1,3}(?:[ ,]+\d{1,3}){3}\s*$/.test(text))return
  const [x,y,w,h]=text.trim().split(/[ ,]+/).map(Number)
  if(w<1||h<1||x+w>100||y+h>100)return
  return `custom:${x}:${y}:${w}:${h}`
}
export function clampWindow(x,y,width,height,areaWidth,areaHeight) {
  if (![x,y,width,height,areaWidth,areaHeight].every(Number.isFinite) || areaWidth<=0 || areaHeight<=0) return
  // Oversized fixed-size apps retain their size, but keep the title reachable.
  return {x:Math.max(0,Math.min(x,Math.max(0,areaWidth-Math.min(width,areaWidth)))), y:Math.max(0,Math.min(y,Math.max(0,areaHeight-Math.min(height,areaHeight))))}
}
export function visibleWindowList(dialogs) {
  return [...dialogs].filter(d=>d.isConnected && d.dockable && !d.closed && !d.dataset?.willDisconnect && d.getAttribute?.("role")!=="alertdialog" && !d.backdropEl)
}
