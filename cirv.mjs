import {schemes,findSchemes,schemeForPage,layoutNames} from './cirv-catalog.mjs'
import {sheets} from './cirv-text.mjs'

const PAGES=433
const ZOOMS=[1,1.75,2.5,3.5]
const shortLayout={single:'Одна линия',dual:'Питьевая + пожарная',split:'Раздельные'}
const range=v=>v.length===1?String(v[0]):v[0]+'–'+v.at(-1)
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}

function el(tag,props={},...children){
  const node=Object.assign(document.createElement(tag),props)
  node.append(...children.filter(c=>c!==null&&c!==undefined));return node
}
function chip(label,active,onclick){
  const b=el('button',{type:'button',textContent:label,onclick});b.setAttribute('aria-pressed',active);return b
}
export function schemeTitle(s){return 'Лист '+s.sheet+' · счётчик Ду '+range(s.meters)}
export function schemeNote(s,withLayout=true){
  return [withLayout?layoutNames[s.layout]:'',s.fireMeters.length?'резервный Ду '+range(s.fireMeters):'',s.variant].filter(Boolean).join(' · ')
}

export function mountCirv(root){
  root.innerHTML=`<div data-pick><h1>ЦИРВ 02А</h1><p class="c-lead">Схемы узлов учёта воды · вводы Ду 50–300</p>
    <p class="pick-label">Ввод, Ду</p><div class="chips chips-row" data-inlet></div>
    <p class="pick-label">Схема</p><div class="seg c-layout" data-layout></div>
    <p class="pick-label">Счётчик, Ду</p><div class="chips chips-row" data-meter></div>
    <div data-firewrap><p class="pick-label">Резервный счётчик, Ду</p><div class="chips chips-row" data-fire></div></div>
    <p class="pick-label" data-count></p><div class="c-results" data-results></div>
    <div data-recentwrap><p class="pick-label">Недавние</p><div class="c-results" data-recent></div></div>
    <p class="pick-label">Альбом целиком</p>
    <div class="c-more"><button type="button" data-page="2">Содержание</button><button type="button" data-page="12">Пояснительная записка</button>
    <form data-goto><input type="number" inputmode="numeric" min="1" max="${PAGES}" placeholder="Стр. 1–${PAGES}" aria-label="Номер страницы PDF" required><button>Открыть</button></form></div>
  </div>
  <div data-view hidden>
    <div class="c-bar"><button type="button" data-back aria-label="К подбору схем">‹ Подбор</button><div><b data-title></b><small data-note></small></div></div>
    <div class="seg c-switch" data-switch></div>
    <div class="seg seg-small c-mode" data-mode></div>
    <div class="c-text" data-text hidden></div>
    <div class="c-load" data-load hidden role="status"><progress max="1"></progress><span></span></div>
    <div class="c-paper" data-paper><canvas></canvas></div>
    <div class="c-pager"><button type="button" data-prev aria-label="Предыдущая страница">‹</button><span data-pos></span><button type="button" data-next aria-label="Следующая страница">›</button>
    <button type="button" data-zoomout aria-label="Уменьшить">−</button><button type="button" data-zoomin aria-label="Увеличить">+</button></div>
  </div>`
  const $=sel=>root.querySelector(sel)
  const pick={inlet:50,layout:'single',meter:0,fire:0,...read('cirv-pick',{})}
  let recent=read('cirv-recent',[]).filter(p=>schemeForPage(p))
  let pdf,doc,loading,page=0,zoom=0,drawSeq=0,mode=localStorage.getItem('cirv-mode')||'text'

  function renderPick(){
    const inlets=[...new Set(schemes.map(s=>s.inlet))].sort((a,b)=>a-b)
    if(!inlets.includes(pick.inlet))pick.inlet=inlets[0]
    const layouts=Object.keys(layoutNames).filter(l=>findSchemes({inlet:pick.inlet,layout:l}).length)
    if(!layouts.includes(pick.layout))pick.layout=layouts[0]
    const byLayout=findSchemes({inlet:pick.inlet,layout:pick.layout})
    const meters=[...new Set(byLayout.flatMap(s=>s.meters))].sort((a,b)=>a-b)
    if(!meters.includes(pick.meter))pick.meter=0
    const byMeter=findSchemes({inlet:pick.inlet,layout:pick.layout,meter:pick.meter})
    const fires=[...new Set(byMeter.flatMap(s=>s.fireMeters))].sort((a,b)=>a-b)
    if(pick.layout!=='dual'||!fires.includes(pick.fire))pick.fire=0
    localStorage.setItem('cirv-pick',JSON.stringify(pick))
    const set=(key,v)=>()=>{pick[key]=v;renderPick()}
    $('[data-inlet]').replaceChildren(...inlets.map(v=>chip(String(v),v===pick.inlet,set('inlet',v))))
    $('[data-layout]').replaceChildren(...layouts.map(v=>chip(shortLayout[v],v===pick.layout,set('layout',v))))
    $('[data-meter]').replaceChildren(chip('Любой',!pick.meter,set('meter',0)),...meters.map(v=>chip(String(v),v===pick.meter,set('meter',v))))
    $('[data-firewrap]').hidden=pick.layout!=='dual'
    $('[data-fire]').replaceChildren(chip('Любой',!pick.fire,set('fire',0)),...fires.map(v=>chip(String(v),v===pick.fire,set('fire',v))))
    const found=findSchemes(pick)
    $('[data-count]').textContent='Подходящие схемы · '+found.length
    $('[data-results]').replaceChildren(...found.map(s=>card(s,false)))
    $('[data-recentwrap]').hidden=!recent.length
    $('[data-recent]').replaceChildren(...recent.map(p=>card(schemeForPage(p))))
  }
  function card(s,withLayout=true){
    const b=el('button',{type:'button',className:'c-card',onclick:()=>{location.hash='#library/'+s.page}},
      el('b',{textContent:schemeTitle(s)}),el('span',{textContent:schemeNote(s,withLayout)||'Схема и перечень элементов'}),el('span',{className:'c-arrow',textContent:'›'}))
    return b
  }

  async function load(){
    if(doc)return doc
    if(loading)return loading
    loading=(async()=>{
      pdf??=await import('./vendor/pdf.min.mjs')
      pdf.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs'
      // One full GET instead of range requests: a 206 reply cannot be stored by the service worker.
      const task=pdf.getDocument({url:'cirv-02a.pdf',disableRange:true,disableStream:true,isEvalSupported:false})
      const mb=n=>(n/1048576).toLocaleString('ru-RU',{maximumFractionDigits:1})
      task.onProgress=({loaded,total})=>{
        $('[data-load]').hidden=false
        $('[data-load] progress').max=total||1;$('[data-load] progress').value=total?loaded:0
        $('[data-load] span').textContent='Загрузка альбома · '+mb(loaded)+(total?' из '+mb(total):'')+' МБ. Один раз — потом без сети.'
      }
      try{doc=await task.promise;return doc}finally{$('[data-load]').hidden=true;loading=null}
    })()
    return loading
  }
  async function draw(){
    const seq=++drawSeq
    await load()
    const p=await doc.getPage(page)
    if(seq!==drawSeq)return
    const paper=$('[data-paper]'),width=Math.min(paper.clientWidth||360,1000)*ZOOMS[zoom]
    const base=p.getViewport({scale:1}),ratio=Math.min(devicePixelRatio||1,2)
    const view=p.getViewport({scale:width/base.width*ratio})
    const canvas=el('canvas',{width:Math.floor(view.width),height:Math.floor(view.height)})
    canvas.style.width=width+'px'
    await p.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise
    if(seq===drawSeq)paper.querySelector('canvas').replaceWith(canvas)
  }
  function showPage(n){
    page=Math.min(PAGES,Math.max(1,n))
    const s=schemeForPage(page),spec=s?.specPage===page
    $('[data-title]').textContent=s?(spec?'Перечень · лист '+s.specSheet:'Схема · лист '+s.sheet):'Страница '+page
    $('[data-note]').textContent=s?'Ввод Ду '+s.inlet+' · счётчик Ду '+range(s.meters)+(s.variant?' · '+s.variant:''):''
    $('[data-switch]').hidden=!s
    if(s)$('[data-switch]').replaceChildren(chip('Схема',!spec,()=>go(s.page)),chip('Перечень',spec,()=>go(s.specPage)))
    $('[data-pos]').textContent='стр. '+page+' из '+PAGES
    $('[data-prev]').disabled=page===1;$('[data-next]').disabled=page===PAGES
    $('[data-zoomout]').disabled=zoom===0;$('[data-zoomin]').disabled=zoom===ZOOMS.length-1
    if(s){recent=[s.page,...recent.filter(p=>p!==s.page)].slice(0,5);localStorage.setItem('cirv-recent',JSON.stringify(recent))}
    const t=sheets[page],asText=!!t&&mode==='text'
    $('[data-mode]').hidden=!t
    if(t)$('[data-mode]').replaceChildren(...[['text','Текст'],['scan','Скан']].map(([m,l])=>chip(l,m===mode,()=>{mode=m;localStorage.setItem('cirv-mode',m);showPage(page)})))
    $('[data-text]').hidden=!asText;$('[data-paper]').hidden=asText
    for(const k of ['zoomin','zoomout'])$('[data-'+k+']').hidden=asText
    if(asText){$('[data-text]').replaceChildren(...sheetText(t));drawSeq++;return}
    $('[data-paper]').scrollTo(0,0)
    draw().catch(e=>{$('[data-load]').hidden=false;$('[data-load] span').textContent='Альбом не открылся: '+e.message+'. Проверьте связь и откройте снова.'})
  }
  function sheetText(t){
    const table=(head,rows,cls)=>el('div',{className:'c-scroll'},el('table',{className:cls},
      el('thead',{},el('tr',{},...head.map(h=>el('th',{textContent:h})))),
      el('tbody',{},...rows.map(r=>el('tr',{},...r.map(c=>el('td',{textContent:String(c)})))))))
    return [el('p',{className:'c-sheet-title',textContent:t.title}),
      el('h3',{textContent:'Перечень элементов'}),table(['Поз.','Наименование','Кол.'],t.items,'c-items'),
      t.itemsNote?el('p',{className:'c-hint',textContent:t.itemsNote}):null,
      ...t.tables.flatMap(x=>[el('h3',{textContent:x.title}),table(x.head,x.rows,'c-dims')]),
      el('h3',{textContent:'Технические требования'}),el('ul',{className:'c-notes'},...t.notes.map(n=>el('li',{textContent:n}))),
      el('p',{className:'c-hint',textContent:'Перепечатано со скана. При сомнении сверьте с вкладкой «Скан».'})].filter(Boolean)
  }
  // Each page is its own history entry, so the phone's Back button walks back to the picker.
  const go=n=>{location.hash='#library/'+n}

  $('[data-back]').onclick=()=>{location.hash='#library'}
  $('[data-prev]').onclick=()=>go(page-1);$('[data-next]').onclick=()=>go(page+1)
  $('[data-zoomin]').onclick=()=>{zoom=Math.min(zoom+1,ZOOMS.length-1);showPage(page)}
  $('[data-zoomout]').onclick=()=>{zoom=Math.max(zoom-1,0);showPage(page)}
  for(const b of root.querySelectorAll('[data-page]'))b.onclick=()=>go(Number(b.dataset.page))
  $('[data-goto]').onsubmit=e=>{e.preventDefault();go(Number(e.target.querySelector('input').value))}
  document.addEventListener('keydown',e=>{
    if($('[data-view]').hidden||root.hidden||e.target.matches('input'))return
    if(e.key==='ArrowLeft'&&page>1)go(page-1);if(e.key==='ArrowRight'&&page<PAGES)go(page+1)
  })
  renderPick()
  return {route(arg){
    const n=Number(arg)
    const viewing=Number.isInteger(n)&&n>=1&&n<=PAGES
    $('[data-pick]').hidden=viewing;$('[data-view]').hidden=!viewing
    if(viewing){window.scrollTo(0,0);showPage(n)}else renderPick()
  }}
}
