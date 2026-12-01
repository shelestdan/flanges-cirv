import {schemes,findSchemes,schemeForPage,layoutNames} from './cirv-catalog.mjs'
import {sheets} from './cirv-text.mjs'
import {nodes,renderNode} from './cirv-node.mjs'

const PAGES=433
const MAX_SCALE=4
const img=n=>'pages/'+String(n).padStart(3,'0')+'.webp'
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

// ponytail: demo for the client — only sheets with a finished digital node are shown. Set false when the album is done.
const DEMO=true
const ready=s=>!DEMO||!!nodes[s.page]

export function mountCirv(root){
  root.innerHTML=`<div data-pick><h1>ЦИРВ 02А</h1><p class="c-lead" data-lead>Схемы узлов учёта воды · вводы Ду 50–300</p>
    <div data-full><p class="pick-label">Ввод, Ду</p><div class="chips chips-row" data-inlet></div>
    <p class="pick-label">Схема</p><div class="seg c-layout" data-layout></div>
    <p class="pick-label">Счётчик, Ду</p><div class="chips chips-row" data-meter></div>
    <div data-firewrap><p class="pick-label">Резервный счётчик, Ду</p><div class="chips chips-row" data-fire></div></div>
    </div><p class="pick-label" data-count></p><div class="c-results" data-results></div><div data-full>
    <div data-recentwrap><p class="pick-label">Недавние</p><div class="c-results" data-recent></div></div>
    <p class="pick-label">Альбом целиком</p>
    <div class="c-more"><button type="button" data-page="2">Содержание</button><button type="button" data-page="12">Пояснительная записка</button>
    <form data-goto><input type="number" inputmode="numeric" min="1" max="${PAGES}" placeholder="Стр. 1–${PAGES}" aria-label="Номер страницы альбома" required><button>Открыть</button></form></div>
    <div class="c-offline"><button type="button" data-download>Скачать альбом для работы без сети · ~85 МБ</button>
    <div data-dl hidden role="status"><progress max="${PAGES}" value="0"></progress><span></span></div></div>
  </div></div>
  <div data-view hidden>
    <div class="c-bar"><button type="button" data-back aria-label="К подбору схем">‹ К схемам</button><div><b data-title></b><small data-note></small></div><button type="button" data-view-toggle hidden></button></div>
    <div class="seg c-switch" data-switch></div>
    <details class="c-contents" data-contents hidden><summary>На этом листе</summary><div data-jumps></div></details>
    <div class="c-text" data-text hidden></div>
    <div class="c-load" data-load hidden role="status"><span></span></div>
    <div class="c-paper" data-paper><img data-img alt=""></div>
    <p class="c-hint c-gesture">Увеличение — двумя пальцами или двойным касанием.</p>
    <div class="c-pager"><button type="button" data-prev aria-label="Предыдущая страница">‹</button><span data-pos></span><button type="button" data-next aria-label="Следующая страница">›</button>
    <button type="button" data-rotate aria-label="Повернуть лист" aria-pressed="false">⟳</button><button type="button" data-zoomout aria-label="Уменьшить">−</button><button type="button" data-zoomin aria-label="Увеличить">+</button></div>
  </div>`
  const $=sel=>root.querySelector(sel)
  const pick={inlet:50,layout:'single',meter:0,fire:0,...read('cirv-pick',{})}
  let recent=read('cirv-recent',[]).filter(p=>schemeForPage(p))
  const nodeState=read('cirv-node',{})||{}
  let page=0,scale=1,rotated=localStorage.getItem('cirv-rotate')==='1',rotUrl='',mode=localStorage.getItem('cirv-mode')||'text'

  let scanVersion=0, digitalScroll=0

  function renderPick(){
    if(DEMO){
      for(const n of root.querySelectorAll('[data-full]'))n.hidden=true
      $('[data-lead]').textContent='Выберите узел, чтобы открыть чертёж, подобрать счётчик или посмотреть перечень деталей.'
      const done=schemes.filter(ready)
      $('[data-count]').textContent='Готовые схемы · '+done.length
      $('[data-results]').replaceChildren(...done.map(s=>card(s)))
      return
    }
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
    const b=el('button',{type:'button',className:'c-card',onclick:()=>{if(DEMO)mode='text';location.hash='#library/'+s.page}},
      el('b',{textContent:DEMO?layoutNames[s.layout]:schemeTitle(s)}),
      el('span',{textContent:DEMO?'Ввод Ду '+s.inlet+' · счётчик Ду '+range(s.meters)+' · Лист '+s.sheet+' и перечень '+s.specSheet:schemeNote(s,withLayout)||'Схема и перечень элементов'}),el('span',{className:'c-arrow',textContent:'›'}))
    return b
  }

  // Zoom keeps the point under the fingers (or the tap) in place.
  function setScale(next,cx,cy){
    const paper=$('[data-paper]'),r=paper.getBoundingClientRect()
    next=Math.min(MAX_SCALE,Math.max(1,next))
    const fx=(cx??r.left+r.width/2)-r.left,fy=(cy??r.top+r.height/2)-r.top
    const px=(paper.scrollLeft+fx)/scale,py=(paper.scrollTop+fy)/scale
    scale=next;$('[data-img]').style.width=scale*100+'%'
    paper.scrollLeft=px*scale-fx;paper.scrollTop=py*scale-fy
    $('[data-zoomout]').disabled=scale<=1;$('[data-zoomin]').disabled=scale>=MAX_SCALE
  }
  // Landscape sheets on an upright phone: lay the sheet along the screen, about twice the size.
  async function turn(src,version){
    const bmp=await createImageBitmap(await (await fetch(src)).blob())
    if(version!==scanVersion){bmp.close();return ''}
    const c=el('canvas',{width:bmp.height,height:bmp.width}),g=c.getContext('2d')
    g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(bmp,0,0);bmp.close()
    return URL.createObjectURL(await new Promise(ok=>c.toBlob(ok,'image/webp',.8)))
  }
  function gestures(paper){
    let pinch=null,lastTap=0
    const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)
    paper.addEventListener('touchstart',e=>{if(e.touches.length===2)pinch={d:dist(e.touches),s:scale}},{passive:true})
    paper.addEventListener('touchmove',e=>{
      if(!pinch||e.touches.length!==2)return
      e.preventDefault()
      const [a,b]=e.touches;setScale(pinch.s*dist(e.touches)/pinch.d,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)
    },{passive:false})
    paper.addEventListener('touchend',e=>{
      if(pinch){if(e.touches.length<2)pinch=null;return}
      const t=e.changedTouches[0],now=Date.now()
      if(now-lastTap<300){e.preventDefault();setScale(scale>1.2?1:2.5,t.clientX,t.clientY);lastTap=0}else lastTap=now
    })
    paper.addEventListener('dblclick',e=>setScale(scale>1.2?1:2.5,e.clientX,e.clientY))
  }
  function showPage(n){
    if(n!==page)digitalScroll=0
    const version=++scanVersion
    page=Math.min(PAGES,Math.max(1,n))
    const s=schemeForPage(page),spec=s?.specPage===page
    $('[data-title]').textContent=s?(spec?'Перечень · лист '+s.specSheet:'Схема · лист '+s.sheet):'Страница '+page
    $('[data-note]').textContent=s?'Ввод Ду '+s.inlet+' · счётчик Ду '+range(s.meters)+(s.variant?' · '+s.variant:''):''
    $('[data-switch]').hidden=!s
    if(s)$('[data-switch]').replaceChildren(chip('Схема',!spec,()=>go(s.page)),chip('Перечень',spec,()=>go(s.specPage)))
    $('[data-pos]').textContent=page+' / '+PAGES
    $('[data-prev]').disabled=page===1;$('[data-next]').disabled=page===PAGES
    if(s){recent=[s.page,...recent.filter(p=>p!==s.page)].slice(0,5);localStorage.setItem('cirv-recent',JSON.stringify(recent))}
    const node=nodes[page],t=sheets[page],asText=!!(t||node)&&mode==='text'
    const toggle=$('[data-view-toggle]')
    toggle.hidden=!(node||t)
    toggle.textContent=asText?'Оригинал':'Цифровой лист'
    toggle.onclick=()=>{
      if(asText)digitalScroll=window.scrollY
      mode=asText?'scan':'text'
      localStorage.setItem('cirv-mode',mode)
      showPage(page)
      window.scrollTo(0,asText?0:digitalScroll)
    }
    const contents=$('[data-contents]')
    contents.open=false;contents.hidden=!asText
    const jumpLabels=node?['Чертёж узла','Спецификация по ходу воды','Длины по оси']:['Перечень элементов',...(t?.tables||[]).map(table=>table.title),'Технические требования']
    $('[data-jumps]').replaceChildren(...jumpLabels.map((label,i)=>el('button',{type:'button',textContent:label,onclick:()=>{
      contents.open=false
      const target=node&&i===0?$('.n-drawbox'):[...$('[data-text]').querySelectorAll('h3')].find(h=>h.textContent===label)
      if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'})}
    }})))
    $('.c-pager').hidden=DEMO&&asText
    $('[data-pos]').hidden=DEMO
    $('[data-next]').hidden=$('[data-prev]').hidden=DEMO
    $('[data-rotate]').hidden=asText
    $('[data-load]').hidden=true
    if(rotUrl){URL.revokeObjectURL(rotUrl);rotUrl=''}
    $('[data-text]').hidden=!asText;$('[data-paper]').hidden=asText
    for(const k of ['zoomin','zoomout'])$('[data-'+k+']').hidden=asText
    $('.c-gesture').hidden=asText
    if(asText&&node){const draw=()=>$('[data-text]').replaceChildren(...renderNode(node,sheets[s.specPage],nodeState[page]??={},redraw=>{localStorage.setItem('cirv-node',JSON.stringify(nodeState));if(redraw)draw()}));draw();return}
    if(asText){$('[data-text]').replaceChildren(...sheetText(t));return}
    const im=$('[data-img]')
    $('[data-load]').hidden=true
    im.onerror=()=>{if(version!==scanVersion)return;$('[data-load]').hidden=false;$('[data-load] span').textContent='Лист не загрузился. Проверьте связь или скачайте альбом для работы без сети.'}
    im.alt=$('[data-title]').textContent
    $('[data-rotate]').setAttribute('aria-pressed',rotated)
    const src=img(page)
    im.removeAttribute('src')
    if(rotated)turn(src,version).then(url=>{
      if(!url)return
      if(version!==scanVersion){URL.revokeObjectURL(url);return}
      im.src=rotUrl=url
    }).catch(()=>{if(version===scanVersion){im.src=src;rotated=false;$('[data-rotate]').setAttribute('aria-pressed','false')}})
    else im.src=src
    setScale(1);$('[data-paper]').scrollTo(0,0)
    // Warm the neighbours so paging feels instant.
    if(!DEMO)for(const n of [page+1,page-1])if(n>=1&&n<=PAGES)new Image().src=img(n)
  }
  function sheetText(t){
    const table=(head,rows,cls)=>el('div',{className:'c-scroll'},el('table',{className:cls},
      el('thead',{},el('tr',{},...head.map(h=>el('th',{textContent:h,scope:'col'})))),
      el('tbody',{},...rows.map(r=>el('tr',{},...r.map(c=>el('td',{textContent:String(c)})))))))
    return [el('p',{className:'c-sheet-title',textContent:t.title}),
      el('h3',{textContent:'Перечень элементов'}),table(['Поз.','Наименование','Кол.'],t.items,'c-items'),
      t.itemsNote?el('p',{className:'c-hint',textContent:t.itemsNote}):null,
      ...t.tables.flatMap(x=>[el('h3',{textContent:x.title}),table(x.head,x.rows,'c-dims')]),
      el('h3',{textContent:'Технические требования'}),el('ul',{className:'c-notes'},...t.notes.map(n=>el('li',{textContent:n}))),
      el('p',{className:'c-hint',textContent:'Перепечатано со скана. Для сверки откройте «Оригинал».'})].filter(Boolean)
  }
  // Each page is its own history entry, so the phone's Back button walks back to the picker.
  const go=n=>{location.hash='#library/'+n}

  $('[data-back]').onclick=()=>{location.hash='#library'}
  $('[data-prev]').onclick=()=>go(page-1);$('[data-next]').onclick=()=>go(page+1)
  $('[data-rotate]').onclick=()=>{rotated=!rotated;localStorage.setItem('cirv-rotate',rotated?'1':'0');showPage(page)}
  $('[data-zoomin]').onclick=()=>setScale(scale*1.5)
  $('[data-zoomout]').onclick=()=>setScale(scale/1.5)
  gestures($('[data-paper]'))
  $('[data-download]').onclick=async()=>{
    const btn=$('[data-download]'),bar=$('[data-dl] progress'),label=$('[data-dl] span')
    btn.disabled=true;$('[data-dl]').hidden=false
    let done=0,failed=0,next=1
    const worker=async()=>{while(next<=PAGES){const n=next++;try{const r=await fetch(img(n));if(!r.ok)throw 0;await r.blob()}catch{failed++}
      bar.value=++done;label.textContent=' '+done+' из '+PAGES}}
    await Promise.all([1,2,3,4].map(worker))
    label.textContent=failed?' Не скачано листов: '+failed+'. Нажмите ещё раз при хорошей связи.':' Альбом сохранён на телефоне — работает без сети.'
    if(!failed)localStorage.setItem('cirv-offline','1')
    btn.disabled=false
  }
  if(localStorage.getItem('cirv-offline')==='1')$('[data-download]').textContent='Альбом сохранён · обновить'
  for(const b of root.querySelectorAll('[data-page]'))b.onclick=()=>go(Number(b.dataset.page))
  $('[data-goto]').onsubmit=e=>{e.preventDefault();go(Number(e.target.querySelector('input').value))}
  document.addEventListener('keydown',e=>{
    if(DEMO||$('[data-view]').hidden||root.hidden||e.target.matches('input'))return
    if(e.key==='ArrowLeft'&&page>1)go(page-1);if(e.key==='ArrowRight'&&page<PAGES)go(page+1)
  })
  renderPick()
  return {route(arg){
    const n=Number(arg)
    if(!arg){++scanVersion;digitalScroll=0;if(rotUrl){URL.revokeObjectURL(rotUrl);rotUrl=''}}
    const viewing=Number.isInteger(n)&&n>=1&&n<=PAGES&&(!DEMO||!!schemeForPage(n)&&ready(schemeForPage(n)))
    if(arg&&!viewing&&DEMO)history.replaceState(null,'','#library')
    $('[data-pick]').hidden=viewing;$('[data-view]').hidden=!viewing
    if(viewing){window.scrollTo(0,0);showPage(n)}else {renderPick();window.scrollTo(0,0)}
  }}
}
