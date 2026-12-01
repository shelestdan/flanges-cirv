import {attachCirvPanel} from './cirv-panel.mjs'
const $ = id=>document.getElementById(id)
let boot
export function initAlbum(){return boot ||= start().catch(error=>{boot=null;throw error})}
async function start(){
  const pdf=await import('./vendor/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs'
  const db=await new Promise((ok,fail)=>{
    const req=indexedDB.open('cirv-album',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('files')
    req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)
  })
  const access=(op,mode)=>new Promise((ok,fail)=>{
    const tx=db.transaction('files',mode), req=op(tx.objectStore('files'))
    tx.oncomplete=()=>ok(req.result);tx.onabort=()=>fail(tx.error)
  })
  let doc,active=1,large=false,draw=0,key='',marks={},index=[],loading=false
  let builtIn=false
  const updatePanel=attachCirvPanel(n=>show(n).catch(report))
  const report=e=>{ $('status').textContent='Не удалось открыть документ. '+e.message }
  async function show(n){
    if (!doc||!Number.isInteger(n)||n<1||n>doc.numPages)return
    active=n;updatePanel(n,builtIn)
    const seq=++draw
    $('page').value=n;$('prev').disabled=n===1;$('next').disabled=n===doc.numPages
    const p=await doc.getPage(n)
    const w=Math.min(900,$('canvas').parentElement.clientWidth||600)*(large?2:1)
    const view=p.getViewport({scale:w/p.getViewport({scale:1}).width*1.5})
    const c=document.createElement('canvas');c.width=view.width;c.height=view.height;c.style.width=w+'px'
    await p.render({canvasContext:c.getContext('2d'),viewport:view}).promise
    if(seq===draw){c.id='canvas';$('canvas').replaceWith(c)}
  }
  function button(label,page){
    const b=document.createElement('button');b.textContent=label;b.onclick=()=>show(page).catch(report);return b
  }
  function bookmarks(){
    $('marks').replaceChildren(...Object.entries(marks).map(([k,v])=>button(k+' · стр. '+v,v)))
  }
  async function open(file,persist=false){
    if(loading)return
    loading=true;$('file').disabled=true
    try{
      // One full GET instead of range requests: a 206 reply cannot be stored by the service worker.
      const data=file?{data:await file.arrayBuffer()}:{url:'cirv-02a.pdf',disableRange:true,disableStream:true}
      const task=pdf.getDocument({...data,isEvalSupported:false})
      const mb=n=>(n/1048576).toLocaleString('ru-RU',{maximumFractionDigits:1})
      task.onProgress=({loaded,total})=>{
        if(file)return
        $('albumLoad').hidden=false;$('albumBar').max=total||1;$('albumBar').value=total?loaded:0
        $('albumPct').textContent='Загрузка альбома · '+mb(loaded)+(total?' из '+mb(total):'')+' МБ. Один раз — потом откроется без сети.'
      }
      const fresh=await task.promise.finally(()=>{$('albumLoad').hidden=true})
      if(persist)await access(s=>file?s.put(file,'selected'):s.delete('selected'),'readwrite')
      draw++;const old=doc;doc=fresh;old?.destroy().catch(()=>{})
      key='marks-'+doc.fingerprints[0];marks=JSON.parse(localStorage.getItem(key)||'{}')
      $('albumTitle').textContent=file?file.name:'ЦИРВ 02А.00.00.00 · Схемы типовых узлов учёта расхода воды'
      $('reader').hidden=false;$('total').textContent='из '+doc.numPages;$('page').max=doc.numPages
      $('restore').hidden=!file;$('findLabel').hidden=!!file;$('results').replaceChildren()
      $('findText').value='';index=file?[]:await fetch('index-02a.json').then(r=>r.json())
      builtIn=!file;bookmarks();await show(1)
    }finally{loading=false;$('file').disabled=false}
  }
  $('findText').oninput=()=>{
    const q=$('findText').value.trim().toLowerCase()
    const hits=q?index.flatMap((s,i)=>s.toLowerCase().includes(q)?[i+1]:[]):[]
    $('results').replaceChildren(...hits.slice(0,40).map(n=>button('Стр. '+n,n)))
    if(q&&!hits.length)$('results').textContent='Совпадений в распознанном тексте нет.'
  }
  $('restore').onclick=()=>open(null,true).catch(report)
  $('file').onchange=()=>{const f=$('file').files[0];if(f)open(f,true).catch(report);$('file').value=''}
  $('go').onsubmit=e=>{e.preventDefault();show(Number($('page').value)).catch(report)}
  $('prev').onclick=()=>show(active-1).catch(report);$('next').onclick=()=>show(active+1).catch(report)
  $('zoom').onclick=()=>{large=!large;$('zoom').textContent=large?'По ширине':'Увеличить';show(active).catch(report)}
  $('mark').onsubmit=e=>{e.preventDefault();const label=$('sheet').value.trim();if(!label)return;marks={...marks,[label]:active};localStorage.setItem(key,JSON.stringify(marks));$('sheet').value='';bookmarks()}
  await open(await access(s=>s.get('selected'),'readonly'))
}
