// A desktop-local theatrical virus. No executable downloads, network peers,
// persistence, credential access, arbitrary commands, or filesystem writes.
import { os } from '/42/api/os.js'
import { notifications } from '/42/api/os/notifications.js'
import { effectsQuality } from '/42/ui/desktop/shell/juice.js'
import { displayAllowed } from '/42/ui/desktop/shell/displayEffects.js'
import { desktops } from '/42/ui/desktop/shell/desktops.js'
import { visibleWindowList } from '/42/ui/desktop/shell/windowPolicy.js'
import { mixer } from '/42/lib/audio/mixer.js'
import { MESSAGES, pick } from './catalog.js'
import { createSession } from './session.js'

const THEMES = [
  ['bob','/42/themes/bob.theme.css'],
  ['neumorphism','/42/themes/neumorphism.theme.css'],
  ['routine','/42/themes/routine.theme.css'],
  ['amiga','/42/themes/tribute/amiga.theme.css'],
  ['gnome2','/42/themes/tribute/gnome2.theme.css'],
  ['kde3','/42/themes/tribute/kde3.theme.css'],
  ['windowsXP','/42/themes/tribute/windowsXP.theme.css'],
]
// Only static filters from the existing FX app. No strobes, animated filters,
// rotations, heavy SVG displacement, or fullscreen flashes.
const FX = ['sepia','grayscale','invert','invert-light','blur']
const FX_CSS = '/c/programs/misc/FX/fx.css'
const root = document.documentElement
let listeners, themeCleanup, fxCleanup, saver=false, lastMessage='', lastTheme='', lastFX='', recentMessage
const modeBlocked = () => Boolean(os.safeMode || globalThis.sys42?.safeMode || document.hidden || saver || os.shell?.screensaver?.active || document.querySelector('.w93-session-lock[open]'))
const visualAllowed = () => !modeBlocked() && displayAllowed() && effectsQuality() !== 'off' && !root.classList.contains('w93-high-contrast')
const appearanceOpen = () => [...os.apps.launched.values()].some(a => (a.command ?? a.manifest?.command) === 'appearance' && !a.signal?.aborted)
function record(title,message='',level='info') {
  try { os.diagnostics?.record({source:'CrimeWire',title,message,level,simulated:true}) } catch {}
}
function notify(title,message) {
  try { Promise.resolve(os.notify?.({source:'CrimeWire',title,message,simulated:true,silent:true,action:'crimewire'})).catch(()=>{}) } catch {}
}
function unlock(id) { try { Promise.resolve(os.achievements?.unlock(id)).catch(()=>{}) } catch {} }

// Load only shipped, same-origin CSS. Until load succeeds the link is inactive.
// Cleanup also resolves a pending load so an interrupted effect never hangs.
function localCSS(path) {
  const link = document.createElement('link')
  link.rel='stylesheet';link.href=path;link.media='not all';link.dataset.crimewire='true'
  let finish, timeout, closed=false
  const ready=new Promise(resolve=>{finish=resolve})
  const complete=ok=>{clearTimeout(timeout);link.onload=link.onerror=null;finish(ok)}
  const remove=()=>{if(closed)return;closed=true;complete(false);link.remove()}
  link.onload=()=>complete(true);link.onerror=()=>{complete(false);remove()}
  timeout=setTimeout(remove,4000)
  document.head.append(link)
  return {link,ready,remove,get closed(){return closed}}
}
function clearTheme() { const cleanup=themeCleanup;themeCleanup=undefined;cleanup?.();lastTheme='' }
function clearFX() { const cleanup=fxCleanup;fxCleanup=undefined;cleanup?.();lastFX='' }
function clearVisuals() { clearFX();clearTheme() }

async function changeTheme(valid) {
  if(!valid()||!visualAllowed()||appearanceOpen())return
  const old=[...root.classList].filter(c=>c.startsWith('theme--'))
  const list=THEMES.filter(([name,path])=>!old.includes(`theme--${name}`)&&os.fileIndex.has(path))
  if(!list.length)return
  const [name,path]=pick(list), cls=`theme--${name}`
  const css=localCSS(path)
  let applied=false, oldThemed=false, originals=[]
  const cleanup=()=>{
    css.remove()
    if(applied){
      const others=[...root.classList].filter(c=>c.startsWith('theme--')&&c!==cls)
      root.classList.remove(cls,'w93-crimewire-theme')
      // The manager emits will-change before a real Appearance action. If an
      // external caller has already replaced our class, never overwrite it.
      if(!others.length){root.classList.add(...originals);root.classList.toggle('themed',oldThemed)}
    }
  }
  themeCleanup=cleanup
  if(!await css.ready || css.closed || !valid() || !visualAllowed() || appearanceOpen()){
    if(themeCleanup===cleanup)clearTheme();else cleanup();return
  }
  originals=[...root.classList].filter(c=>c.startsWith('theme--'))
  if(originals.includes(cls)){clearTheme();return}
  oldThemed=root.classList.contains('themed')
  applied=true
  // CSS-only theme preview: neither themesManager.value nor its persisted
  // style.css is changed. Normal theme operations remove the overlay first.
  root.classList.remove(...originals)
  root.classList.add('themed','w93-crimewire-theme',cls)
  css.link.media='all'
  lastTheme=name
}
async function changeFX(valid) {
  if(!valid()||!visualAllowed()||!os.fileIndex.has(FX_CSS))return
  const candidates=()=>visibleWindowList(document.querySelectorAll('ui-dialog')).filter(d=>!d.minimized&&!d.shaded&&(Number(d.dataset.vdesk)||1)===desktops.current&&d.app?.command!=='appearance'&&d.app?.manifest?.command!=='appearance'&&d.getClientRects().length&&!Array.from(d.classList).some(c=>c.startsWith('fx-')))
  if(!candidates().length)return
  const css=localCSS(FX_CSS)
  let target,cls
  const cleanup=()=>{css.remove();if(target&&cls)target.classList.remove(cls)}
  fxCleanup=cleanup
  if(!await css.ready || css.closed || !valid() || !visualAllowed()){
    if(fxCleanup===cleanup)clearFX();else cleanup();return
  }
  const available=candidates();if(!available.length){clearFX();return}
  target=pick(available);const effect=pick(FX);cls=`fx-${effect}`
  css.link.media='all';target.classList.add(cls)
  lastFX=`${effect} — ${String(target.label||target.title||target.app?.command||'Window').slice(0,100)}`
}
function speak(text) {
  // Browser speech does not run through the WebAudio mixer. Respect its mute
  // flag and DND, and select only localService voices. Never queue or cancel
  // somebody else's utterance. A short utterance already speaking may finish.
  if(modeBlocked()||!notifications.shouldPresent('CrimeWire','info')||mixer.mainTrack?.muted)return false
  const synth=window.speechSynthesis
  if(!synth||!window.SpeechSynthesisUtterance||synth.speaking||synth.pending||synth.paused)return false
  const voices=synth.getVoices().filter(v=>v.localService===true)
  const voice=voices.find(v=>/^en(?:-|$)/i.test(v.lang))??voices[0]
  if(!voice)return false
  const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.91;u.pitch=.83;u.volume=.55
  synth.speak(u);return true
}
const session=createSession({
  blocked:modeBlocked,clearVisuals,
  onError:e=>record('Simulated effect skipped',String(e?.message??e),'warning'),
  async tick({count,speech,valid}){
    clearVisuals()
    const lines=MESSAGES.filter(m=>m!==recentMessage);lastMessage=recentMessage=pick(lines)
    // Voice and caption are independent of the optional visual effects.
    if(speech){try{speak(lastMessage)}catch{}}
    notify('Gibson intrusion report (simulation)',lastMessage)
    await Promise.allSettled([changeTheme(valid),changeFX(valid)])
    if(!valid())return
    record('Simulated intrusion pulse',`Pulse ${count}; theme: ${lastTheme||'unchanged'}; FX: ${lastFX||'none'}. ${lastMessage}`)
    unlock('crimewire.gibson')
  },
})
function stop(){
  const wasActive=session.active
  session.stop();listeners?.abort();listeners=undefined;saver=false
  root.classList.remove('w93-crimewire-infected');lastMessage='';recentMessage=undefined
  if(wasActive)record('Simulated infection cleared','No downloaded files or saved settings were changed.')
}
function start(){
  if(os.safeMode||globalThis.sys42?.safeMode||session.active)return false
  listeners=new AbortController();const {signal}=listeners
  const sync=()=>session.sync()
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal})
  listen(document,'visibilitychange',sync)
  listen(window,'ui:screensaver.start',()=>{saver=true;sync()})
  listen(window,'ui:screensaver.stop',()=>{saver=false;sync()})
  for(const type of ['ui:session.lock','ui:accessibility.change'])listen(window,type,sync)
  // Real theme and FX selections take precedence; never undo user changes.
  listen(window,'ui:theme.will-change',clearTheme)
  listen(window,'ui:fx.will-change',clearFX)
  listen(window,'ui:desktop.switch',clearFX)
  listen(window,'ui:desktop.move',clearFX)
  listen(window,'ui:desktop.reboot',stop)
  listen(window,'ui:desktop.shutdown',stop)
  listen(window,'pagehide',stop)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  listen(motion,'change',sync)
  // If a real theme operation interrupts a pending CSS load, its link is
  // removed and the awaiting task is resolved by localCSS.remove().
  root.classList.add('w93-crimewire-infected')
  session.start()
  record('Simulated infection activated','Session only. Effects every 50–70 seconds while visible.')
  unlock('crimewire.connected')
  return true
}
export const infection={
  start,stop,
  get active(){return session.active},get speech(){return session.speech},setSpeech:value=>session.setSpeech(value),
  get count(){return session.count},get lastMessage(){return lastMessage},get lastTheme(){return lastTheme},get lastFX(){return lastFX},
  get paused(){return session.active&&modeBlocked()},
}
