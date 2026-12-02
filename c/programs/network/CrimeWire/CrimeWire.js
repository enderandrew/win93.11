import { os } from '/42/api/os.js'
import { panel,node,button,table,row } from '/42/ui/desktop/shell/diagnosticPanel.js'
import { FILES,CATEGORIES,EVIDENCE,searchFiles,pick } from './catalog.js'
import { infection } from './infection.js'

const size=n=>n>=1048576?`${(n/1048576).toFixed(2)} MB`:`${Math.max(1,Math.round(n/1024))} KB`
const unlock=id=>{try{Promise.resolve(os.achievements?.unlock(id)).catch(()=>{})}catch{}}
const launch=id=>{if(os.apps.getManifest(id))Promise.resolve(os.apps.launch(id)).catch(console.warn)}
const CSS=`
.w93diag.crimewire{gap:5px;padding:5px;overflow:auto;}
.crimewire>.w93diag-header{background:linear-gradient(110deg,color-mix(in srgb,#65ab31 24%,var(--document-bg)),var(--document-bg) 75%);padding:8px;}
.crimewire .cw-toolbar,.crimewire .cw-search{display:flex;align-items:center;flex-wrap:wrap;gap:5px;border:1px solid var(--main-bdc);padding:5px;}
.crimewire .cw-toolbar button[aria-pressed=true]{outline:1px dotted currentColor;outline-offset:-4px;}
.crimewire .cw-search input{flex:1 1 150px;min-width:100px;}
.crimewire .cw-layout{display:flex;flex:1 1 180px;min-height:160px;gap:5px;min-width:0;}
.crimewire .cw-side{flex:0 0 145px;border:1px solid var(--main-bdc);padding:6px;overflow:auto;display:flex;flex-direction:column;gap:4px;background:var(--panel-bg);}
.crimewire .cw-side button{text-align:left;font-size:.95em;}
.crimewire .cw-side button[aria-pressed=true]{background:var(--highlight-bg,var(--main-accent-bg));color:var(--highlight-fg,var(--main-accent-fg));}
.crimewire .cw-content{display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0;flex:1;overflow:auto;}
.crimewire .cw-content .w93diag-scroll{flex:1 1 110px;min-height:100px;}
.crimewire .cw-content td,.crimewire .cw-content th{font-size:.95em;padding:3px 5px;}
.crimewire .cw-content tr[aria-selected=true]{background:var(--highlight-bg,var(--main-accent-bg));color:var(--highlight-fg,var(--main-accent-fg));}
.crimewire .cw-content tr[aria-selected=true] td{background:transparent;}
.crimewire .cw-file{font:inherit;text-align:left;white-space:normal;overflow-wrap:anywhere;border:0;background:transparent;color:inherit;box-shadow:none;padding:0;cursor:pointer;}
.crimewire .cw-file:focus-visible{outline:1px dotted currentColor;}
.crimewire .cw-detail{padding:6px;border:1px solid var(--main-bdc);background:var(--document-bg);color:var(--document-fg);overflow-wrap:anywhere;}
.crimewire .cw-detail p{margin:3px 0;}
.crimewire .cw-status{display:flex;flex-wrap:wrap;justify-content:space-between;gap:5px;padding:4px;border:1px solid var(--main-bdc);}
.crimewire .cw-status span{font-size:.93em;}
.crimewire .cw-led{display:inline-block;width:7px;height:11px;background:#8ca548;margin-right:2px;border:1px solid #52752f;}
.crimewire .cw-led.dim{opacity:.35;}
.crimewire .cw-caption{min-height:2.8em;}
.crimewire progress{max-width:110px;width:100%;}
.crimewire [hidden]{display:none!important;}
@container (max-width:480px){.crimewire .cw-layout{flex-direction:column}.crimewire .cw-side{flex:0 0 auto;flex-direction:row;flex-wrap:wrap;max-height:75px}.crimewire .cw-side strong{display:none}}
`
export function renderApp(app){
  return panel(app,'CrimeWire 0.93 PRO','The world’s most questionable file-sharing network. 100% fictional listings; zero real peers.',(root,{signal,interval})=>{
    root.classList.add('crimewire');root.style.containerType='inline-size';node(root,'style',CSS)
    let category='All files', view='Search', selected, transfers=[], serial=0, matches=[]
    const toolbar=node(root,'div');toolbar.className='cw-toolbar'
    const tabs={}
    for(const label of ['Search','Transfers','Recovered archive'])tabs[label]=button(toolbar,label,()=>{view=label;render()})
    const conn=button(toolbar,'Disconnect & disinfect',()=>{if(infection.active){infection.stop();status.textContent='Disconnected. Simulated infection cleared.'}else{infection.start();status.textContent=infection.active?'Connected to absolutely nothing.':'Safe Mode: simulated infection disabled.'}sync()})
    const speechLab=node(toolbar,'label',' Hacker voice '), speech=node(speechLab,'input');speech.type='checkbox';speech.checked=infection.speech;speech.onchange=()=>infection.setSpeech(speech.checked)
    const searchbar=node(root,'form');searchbar.className='cw-search';const q=node(searchbar,'input');q.type='search';q.placeholder='Search music, Doom, Gibson, Incident 0042…';q.setAttribute('aria-label','Search fake files');q.maxLength=150
    const find=node(searchbar,'button','Search');find.type='submit'
    button(searchbar,'Shuffle',()=>{q.value='';view='Search';selected=undefined;refreshSearch();render()})
    searchbar.onsubmit=e=>{e.preventDefault();view='Search';selected=undefined;refreshSearch();render();unlock('crimewire.search')}
    const layout=node(root,'div');layout.className='cw-layout'
    const side=node(layout,'aside');side.className='cw-side';node(side,'strong','Search type')
    const categoryButtons={}
    for(const name of CATEGORIES)categoryButtons[name]=button(side,name,()=>{category=name;view=name==='Recovered evidence'?'Recovered archive':'Search';selected=undefined;refreshSearch();render()})
    const content=node(layout,'section');content.className='cw-content'
    const info=node(root,'div');info.className='cw-detail cw-caption';node(info,'strong','Latest intercepted transmission');const caption=node(info,'p','No intrusion activity yet. Your imaginary modem is warming up.');caption.setAttribute('aria-live','polite')
    const footer=node(root,'div');footer.className='cw-status';const status=node(footer,'span','Initializing local simulation…');const count=node(footer,'span');const net=node(footer,'span');
    function refreshSearch(){matches=searchFiles(q.value,category,45);if(!q.value&&category==='All files'){
      // Always offer a few recovered entries in the first random result list.
      const normal=matches.filter(x=>!x.clue).slice(0,42);matches=[...EVIDENCE.slice(0,3),...normal]
    }}
    function sync(){conn.textContent=infection.active?'Disconnect & disinfect':'Connect (simulation)';speech.checked=infection.speech;conn.disabled=Boolean(os.safeMode||globalThis.sys42?.safeMode);net.textContent=infection.paused?'◉ Paused':infection.active?`◉ 93 imaginary peers · ${infection.count} intrusions`:'○ Offline · local catalog only';count.textContent=`${FILES.length} imaginary files · 0 real bytes`;caption.textContent=infection.lastMessage||'No intrusion activity yet. Your imaginary modem is warming up.'}
    function addTransfer(file){
      if(transfers.filter(t=>t.state==='Downloading…').length>=8){status.textContent='Transfer queue is full. Cancel or wait for a simulated transfer.';return}
      if(transfers.some(t=>t.file===file&&t.state==='Downloading…')){status.textContent='Already in the fake queue.';return}
      if(transfers.length>=24)transfers.splice(transfers.findIndex(t=>t.state!=='Downloading…'),1)
      transfers.push({id:++serial,file,percent:0,state:'Downloading…',speed:pick([2,4,7,9,13,28])});status.textContent=`Queued ${file.name}. No file will actually be downloaded.`;view='Transfers';render();unlock('crimewire.download')
    }
    function showDetail(file){
      selected=file
      for(const tr of content.querySelectorAll('tr[data-file]'))tr.setAttribute('aria-selected',String(tr.dataset.file===file.name))
      const detail=content.querySelector('.cw-selected');if(!detail)return
      detail.replaceChildren();node(detail,'strong',file.name);node(detail,'p',`${file.category} · ${size(file.size)} (fictional) · mirror: ${file.peer}`)
      if(file.clue){if(file.name==='CrimeWire_manifest_1993_signed_2001.txt')os.protocol42?.discover('manifest');if(file.name==='GIBSON_ACCESS_LOG_1993_1999_2026.txt')os.protocol42?.discover('gibson');node(detail,'p',`Recovered listing note: ${file.clue}`);unlock('crimewire.evidence');button(detail,'Consult Holmes',()=>launch('messenger'));button(detail,'Recovered mail',()=>launch('outlook'))}
      else if(file.category==='Definitely not viruses')node(detail,'p','Dr. Marburg verdict: probably safe, who knows?')
      else node(detail,'p','Integrity: allegedly verified. Sources: several extremely convincing usernames.')
      button(detail,'Download (simulation)',()=>addTransfer(file))
    }
    function renderResults(files){
      node(content,'strong',`${files.length} matching ${view==='Recovered archive'?'recovered listings':'files'} — no real remote sources`)
      const body=table(content,['Filename','Size','Type','Host'])
      for(const file of files){const tr=row(body,['',size(file.size),file.category,file.peer]);tr.dataset.file=file.name;tr.setAttribute('aria-selected','false');const b=button(tr.firstElementChild,`${file.clue?'▣ ':''}${file.name}`,()=>showDetail(file));b.className='cw-file';b.ondblclick=()=>addTransfer(file);tr.addEventListener('click',e=>{if(e.target!==b)showDetail(file)})}
      if(!files.length)node(content,'p','No results. Try “Doom”, “Gibson”, “Jurassic” or “coffee”.')
      const detail=node(content,'div');detail.className='cw-detail cw-selected';node(detail,'p','Select a file to inspect its listing. Double-click to simulate a download.')
      if(files.includes(selected))showDetail(selected)
    }
    function renderTransfers(){
      const tools=node(content,'div');tools.className='w93diag-tools';button(tools,'Clear finished',()=>{transfers=transfers.filter(t=>t.state==='Downloading…');render()});button(tools,'Return to search',()=>{view='Search';render()});const body=table(content,['File','Progress','Status','Action'])
      if(!transfers.length)row(body,['No imaginary transfers.','—','—','—'])
      for(const t of transfers){const tr=row(body,[t.file.name,'',t.state,'']);const meter=node(tr.children[1],'progress');meter.max=100;meter.value=t.percent;node(tr.children[1],'span',` ${t.percent}%`);meter.setAttribute('aria-label',`${t.file.name}: ${t.percent}%`);if(t.state==='Downloading…')button(tr.lastElementChild,'Cancel',()=>{t.state='Cancelled · 0 bytes';render()});else if(t.file.clue)button(tr.lastElementChild,'Read clue',()=>{view='Recovered archive';selected=t.file;render()})}
    }
    function render(){
      if(signal.aborted)return
      for(const [label,b] of Object.entries(tabs))b.setAttribute('aria-pressed',String(view===label))
      for(const [label,b] of Object.entries(categoryButtons))b.setAttribute('aria-pressed',String((view==='Recovered archive'?'Recovered evidence':category)===label))
      searchbar.hidden=view==='Transfers';content.replaceChildren()
      if(view==='Transfers')renderTransfers();else if(view==='Recovered archive')renderResults(EVIDENCE);else renderResults(matches)
      sync()
    }
    refreshSearch();const started=infection.start();status.textContent=infection.active?(started?'Connected to 93 fictional peers. Infection simulation active.':'Reconnected to the existing imaginary network.'):'Offline browsing (Safe Mode)';render()
    interval(()=>{let changed=false;for(const t of transfers){if(t.state!=='Downloading…')continue;t.percent=Math.min(100,t.percent+pick([3,7,9,11,15]));changed=true;if(t.percent===100){t.state='Complete · 0 bytes written';status.textContent='Transfer completed successfully. Absolutely nothing was downloaded.'}}if(changed&&view==='Transfers')renderTransfersRefresh();sync()},1000)
    function renderTransfersRefresh(){
      // Update progress in-place so focused cancellation buttons are not lost.
      const rows=content.querySelectorAll('tbody tr');let refresh=false
      for(let i=0;i<transfers.length;i++){const t=transfers[i],tr=rows[i],meter=tr?.querySelector('progress');if(!meter||tr.children[2].textContent!==t.state){refresh=true;break}meter.value=t.percent;meter.nextElementSibling.textContent=` ${t.percent}%`;meter.setAttribute('aria-label',`${t.file.name}: ${t.percent}%`)}
      if(refresh)render()
    }
    // Deliberately do not stop the simulation when the application closes.
    // Panel-owned transfer UI/timers are disposed by diagnosticPanel.
  })
}
