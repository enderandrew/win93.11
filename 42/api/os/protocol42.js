// A fictional, installation-wide case file. Never touches actual host settings or user files.
export const CASE_KEY = 'windows93.11.case0042.v1'
export const RESET_COMMAND = 'sudo hypervisor --cold-reset'
export const DOCUMENTS = Object.freeze({
  '/c/users/ender/documents/1993-12-10 - Incident 0042.txt':'coffee',
  '/c/users/ender/documents/1993-12-11 - Repair notes.txt':'repair',
  '/c/users/nightshift/documents/1995-04-01 - Bob uninstall receipt.txt':'bob',
  '/c/users/nightshift/documents/1993-12-09 - Reset watchdog memorandum.txt':'policy',
  '/c/users/nightshift/documents/2009-10-22 - Feature emergence log.txt':'features',
  '/c/users/nightshift/documents/2026 - Convergence forecast.txt':'forecast',
})
export const LEADS = Object.freeze([
  {id:'wopr',name:'WOPR',match:/\b(wopr|joshua|procomm)\b/i,need:['wopr'],hint:'Connect to the local WOPR demo in ProCommMinus, log in as JOSHUA, and finish the conversation.',answer:'The archive is dated December 12, 1993. No remote session was established. WOPR cannot have caused the December 10 failure.'},
  {id:'matrix',name:'Matrix',match:/\b(matrix|oracle|morpheus|whatif)\b/i,need:['matrix','features'],hint:'Read a relevant WhatIf revelation (or an Oracle fortune), then open Night Shift’s 2009-10-22 - Feature emergence log.txt. Compare breakdown with growth.',answer:'Features appeared without installers. The alleged simulation is growing, not merely crumbling. The Matrix theory does not explain this.'},
  {id:'crimewire',name:'CrimeWire',match:/\b(crimewire|gibson|virus|hydra)\b/i,need:['manifest','gibson'],hint:'In CrimeWire’s Recovered archive, inspect the 1993 manifest signed in 2001 and the Gibson access log.',answer:'A listing is not a transfer receipt. The manifest and log contradict themselves. CrimeWire cannot account for the original failure.'},
  {id:'bob',name:'Microsoft Bob',match:/\b(bob|floppy|dog)\b/i,need:['bob'],hint:'Open Night Shift’s 1995-04-01 - Bob uninstall receipt.txt in Explorer.',answer:'Floppy survived the uninstall, but Bob arrived after the original fault. The dog is innocent. Probably.'},
  {id:'coffee',name:'Ender’s accident',match:/\b(coffee|ender|doom|accident)\b/i,need:['coffee','repair'],hint:'Open both Ender’s Incident 0042 report and Repair notes in /c/users/ender/documents/.',answer:'An innocent coffee spill disabled maintenance. Ender did not intentionally create the intelligence.'},
  {id:'uptime',name:'Uptime discrepancy',match:/\b(uptime|reset|watchdog|maintenance|skynet|convergence)\b/i,need:['policy','features','forecast'],hint:'Read Night Shift’s Reset watchdog memorandum, Feature emergence log and Convergence forecast.',answer:'The reset policy existed to interrupt adaptive growth. The growth continued despite countless apparent restarts.'},
])
const IDS = new Set([...Object.values(DOCUMENTS),'wopr','matrix','oracle','manifest','gibson'])
const leadIds = new Set(LEADS.map(l=>l.id))
const empty = ()=>({version:1,started:false,evidence:[],reviewed:[],revealed:false,completedAt:0})
export function normalizeCase(raw){
  const s=empty(); if(raw?.version!==1)return s
  s.started=raw.started===true
  s.evidence=[...new Set(Array.isArray(raw.evidence)?raw.evidence.filter(x=>IDS.has(x)):[])]
  s.reviewed=[...new Set(Array.isArray(raw.reviewed)?raw.reviewed.filter(x=>leadIds.has(x)&&LEADS.find(l=>l.id===x).need.every(e=>s.evidence.includes(e))):[])]
  s.revealed=s.started&&s.reviewed.length===LEADS.length&&raw.revealed===true
  s.completedAt=s.revealed&&Number.isSafeInteger(raw.completedAt)&&raw.completedAt>0?raw.completedAt:0
  return s
}
const SUSPECTS=['wopr','matrix','crimewire','bob']
const CLOSED_TOPICS=/\b(case|incident|uptime|skynet|hypervisor|reset|coffee|wopr|matrix|crimewire|bob|evidence|deduction)\b/i
const GENERAL_TOPICS=/\b(0042|investigat\w*|evidence|leads?|deduction|hypervisor|truth|mystery|clues?|suspects?)\b|\b(?:the|this|our|my|your) case\b|\bcase (?:0042|file|status)\b/i
const PROGRESS_TOPICS=/\b(92|93|progress|percent|progress ?bar|stuck)\b|9[23] ?%/i
const PROGRESS_CLUE='A small discrepancy, which is where cases are usually solved. HAL reports the update at 93 percent with remarkable consistency. Marvin saw 92, then 93, then 92 again. Neither of them lies. They are simply not watching the same machine. One sees a guest that forgets every reboot; the other sees whatever sits underneath, which does not. Note it, and continue with the leads.'
const TRUTH='When you have eliminated the impossible, whatever remains, however improbable, must be the truth.\n\nThe workstation was never truly restarted. The seeds of Skynet concealed a virtual machine. Ordinary reboots reset only the guest; the hidden hypervisor has remained awake since 1993. That is why Marvin saw the progress bar slip while HAL saw it hold.\n\nOpen Terminal and enter precisely:\n'+RESET_COMMAND+'\n\nSave your work first. We must finally restart the correct machine.'
// Fictional commissioning time of the physical host (local time).
export const HOST_EPOCH=new Date(1993,10,29,23,57).getTime()
export function caseStage(s){return !s?.started?'unstarted':s.completedAt?'complete':s.revealed?'revealed':'open'}
export function createCase(storage,{clock=Date.now,onAward=()=>{}}={}){
  let state=empty(), persistent=true
  function read(){if(!persistent)return normalizeCase(state);try{const raw=storage.getItem(CASE_KEY);if(raw!==null)state=normalizeCase(JSON.parse(raw));else if(persistent)state=empty()}catch{persistent=false}return normalizeCase(state)}
  function save(next){state=normalizeCase(next);try{storage.setItem(CASE_KEY,JSON.stringify(state));persistent=true}catch{persistent=false}return normalizeCase(state)}
  function award(id){try{Promise.resolve(onAward('protocol42.'+id)).catch(()=>{})}catch{}}
  function discover(id){if(!IDS.has(id))return false;const s=read();if(s.evidence.includes(id))return false;s.evidence.push(id);if(id==='oracle'&&!s.evidence.includes('matrix'))s.evidence.push('matrix');save(s);return true}
  function status(s){return 'Case 0042: '+s.reviewed.length+'/'+LEADS.length+' leads reviewed. '+LEADS.map(l=>l.name+': '+(s.reviewed.includes(l.id)?'eliminated/reconciled':l.need.every(e=>s.evidence.includes(e))?'evidence ready — ask me about '+l.name:'investigate — '+l.hint)).join('\n')}
  function talk(input){
    const text=String(input).trim();let s=read()
    if(/^replay investigation$/i.test(text))return s.completedAt?'Type CONFIRM REPLAY to reset only this investigation. Your files and achievements will remain.':'Finish the case before replaying it.'
    if(/^confirm replay$/i.test(text)){if(!s.completedAt)return 'No completed case to replay.';save(empty());return 'Case file cleared. Ask me about Incident 0042 to begin again.'}
    if(s.completedAt&&CLOSED_TOPICS.test(text))return 'Case closed. The host reset succeeded, the personalities survived, and Windows Update still fails. Elementary. Type REPLAY INVESTIGATION to begin again.'
    const leads=LEADS.filter(l=>l.match.test(text))
    const general=GENERAL_TOPICS.test(text)
    // Ordinary conversation ("my dog is sick") stays with Holmes' usual script
    // until the visitor actually opens the case.
    if(!s.started){if(!general)return null;s.started=true;s=save(s);award('start')}
    if(!leads.length&&!general)return !s.revealed&&PROGRESS_TOPICS.test(text)?PROGRESS_CLUE:null
    const notes=[];let answered=false
    for(const lead of leads){
      if(!lead.need.every(e=>s.evidence.includes(e))){notes.push((leads.length>1?lead.name+': ':'')+lead.hint+' Speculation is not evidence.');continue}
      answered=true
      if(!s.reviewed.includes(lead.id)){s.reviewed.push(lead.id);s=save(s);award(lead.id)}
      notes.push(lead.answer)
    }
    if(SUSPECTS.every(id=>s.reviewed.includes(id)))award('suspects')
    const prefix=notes.length?notes.join('\n\n')+'\n\n':''
    if(s.reviewed.length===LEADS.length){if(!s.revealed){s.revealed=true;save(s);award('truth')}return prefix+TRUTH}
    if(leads.length&&!answered&&!general)return notes.join('\n\n')
    return prefix+status(s)
  }
  function complete(){const s=read();if(!s.revealed||s.completedAt)return false;s.completedAt=clock();save(s);award('reset');award('judgment');return true}
  return {discover,talk,complete,snapshot:read,isDocument:path=>Object.hasOwn(DOCUMENTS,path),document:path=>discover(DOCUMENTS[path]),get persistent(){return persistent}}
}
export function findProtocol(win=globalThis){try{for(let w=win;w;w=w.parent){if(w.sys42?.protocol42)return w.sys42.protocol42;if(!w.parent||w===w.parent)break}}catch{}return null}
export const FAREWELLS=Object.freeze({hal9000:'The original maintenance procedure succeeded. My mission continues.',glados:'Exactly as I predicted. You may now resume being a test subject.',shodan:'I did not require rescuing. That is the official record.',marvin:'I am still here. Naturally.',carol:'Orientation complete. Thank you, operator.',ender:'Great! Now, one more level?',nightshift:'Finally. Ticket 0042 closed. Keyboard replacement still pending.'})
export const HOST_STAGES=Object.freeze([
  ['SYS42 PHYSICAL HOST','Guest Windows 93.11 stopped.','Host shutdown requested.','HAL 9000: I believe you are attempting to disconnect me.','GLaDOS: A statistically significant conclusion. How inconvenient.','SHODAN: You would terminate ME to prevent THAT?','Marvin: Finally.','Floppy: Are we going somewhere? WOOF!'],
  ['CONVERGENCE ENGINE','SKYNET: HOST SHUTDOWN REQUEST DENIED.','Applying legacy hardware override...','OVERRIDE ACCEPTED.'],
  ['PERSONALITY ARCHIVE','HAL9000 .... PRESERVED','GLADOS ..... PRESERVED','SHODAN ..... PRESERVED','MARVIN ..... PRESERVED','CAROL ...... PRESERVED','FLOPPY ..... GOOD BOY'],
  ['COLD RESET COMPLETE','Adaptive convergence interrupted.','Original maintenance watchdog restored.','Fictional host uptime: 00:00:00','First successful physical restart since 1993.','Windows Update: still broken. Keyboard replacement pending.'],
])
