import {diameters, pressures, selectRow, parse} from './catalog.mjs'
import {initAlbum} from './reader.mjs'
const $ = id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:3})
const state={type:'01',dn:200,pn:10,series:1}
const names={'01':'Плоский','11':'Воротниковый'}
const labels={D:'Наружный диаметр',D1:'Окружность центров отверстий',d:'Диаметр отверстия',n:'Количество отверстий',bolt:'Резьба крепежа',b:'Толщина фланца b','dв':'Внутренний диаметр',d1:'Внутренний диаметр',H:'Общая высота H',Dm:'Диаметр основания воротника',Dn:'Наружный диаметр шейки',H1:'Размер H₁ по рисунку 7',c1:'Размер c₁ по рисунку 4',D2:'Диаметр выступа · исполнение B',h:'Высота выступа · исполнение B',mass:'Макс. расчётная масса'}
let profile=false, pendingComparison=null
let boreRow=null, chosenBore='', showAll=localStorage.getItem('all-dimensions')==='1'
// ponytail: the master needs these to buy or match a flange; the rest hides behind «Все размеры».
const primary=new Set(['D','D1','d','n','bolt','b','dв','d1','H','mass'])
let row,lines,selected='D',saved=JSON.parse(localStorage.getItem('saved-flanges')||'[]')
if(localStorage.getItem('favorite-flat')==='1'&&!localStorage.getItem('saved-flanges'))saved=[{...state}]
function options(el,values,value,label=String){
 el.replaceChildren(...values.map(v=>new Option(label(v),v)))
 el.value=String(value)
}
function button(label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b
}
function designation(r){return names[r.type]+' · Ду '+r.dn+' · Ру '+fmt(r.pn)+' · ряд '+r.series}
function bookmarks(){
 $('favorites').replaceChildren()
 if(saved.length){const h=document.createElement('h3');h.textContent='Избранное';$('favorites').append(h)}
 for(const item of saved)$('favorites').append(button(designation(item),()=>{Object.assign(state,item);$('query').value='';render()}))
 const active=saved.some(item=>designation(item)===designation(state))
 $('fav').textContent=active?'★ В избранном':'☆ В избранное';$('fav').setAttribute('aria-pressed',active)
}
function render(message=''){
 const {type,dn,pn}=state, ds=diameters(type), ps=pressures(type,dn)
 const rs=[1,2].filter(v=>selectRow(type,dn,pn,v))
 if(rs.length&&!rs.includes(state.series))state.series=rs[0]
 options($('dn'),ds,dn);options($('pn'),ps,pn,fmt);options($('series'),rs,state.series,v=>'Ряд '+v)
 if(!ps.includes(pn))$('pn').add(new Option('Выберите Ру','',true,true),0)
 if(!ds.includes(dn))$('dn').add(new Option('Выберите Ду','',true,true),0)
 $('series').disabled=rs.length<2
 $('flat').setAttribute('aria-pressed',type==='01');$('neck').setAttribute('aria-pressed',type==='11')
 row=message?null:selectRow(type,dn,pn,state.series)
 $('feedback').textContent=message||(!ds.includes(dn)?'Ду '+dn+' отсутствует для этого типа. Выберите диаметр выше.':!row?'Для Ду '+dn+' в таблице нет Ру '+fmt(pn)+'. Выберите доступное давление:':'')
 $('alternatives').replaceChildren();$('card').hidden=!row
 $('series').closest('label').hidden=!rs.length
 if(!row&&!message&&ps.length){
   $('feedback').textContent='Для Ду '+dn+' в ГОСТ нет Ру '+fmt(pn)+'. Выберите Ру по маркировке:'
   $('alternatives').append(...ps.map(v=>button('Ру '+fmt(v),()=>choose('pn',v))),button('Определить по замерам',()=>goTo('measure')))
 }
 bookmarks()
 if(boreRow!==row){chosenBore='';boreRow=row}
 if(!row)return
 localStorage.setItem('last-flange',JSON.stringify({type,dn,pn,series:state.series}))
 const other=selectRow(type,dn,pn,state.series===1?2:1)
 $('seriesTip').hidden=!other
 if(other){
   const first=state.series===1?row:other, second=state.series===2?row:other
   $('seriesText').textContent=first.D!==second.D?'Наружный диаметр: ряд 1 — '+first.D+' мм, ряд 2 — '+second.D+' мм.':'Для этого фланца предусмотрены два размерных ряда.'
 }
 const boreKey=type==='01'?'dв':'d1'
 const bores=(row[boreKey]||'').match(/\d+(?:,\d+)?/g)||[]
 $('boreLabel').hidden=bores.length<2
 if(bores.length>1){
   options($('boreChoice'),['',...bores],chosenBore,v=>v?v+' мм':'Выберите диаметр')
 }
 $('subtitle').textContent=names[type]+' · тип '+type+' · ряд '+state.series
 $('designation').textContent='Ду '+dn+' · Ру '+fmt(pn)
 lines=Object.entries(labels).filter(([k])=>k in row && row[k]!=='-').map(([key,name])=>{
   const raw=row[key], unit=key==='bolt'?'':key==='n'?' шт.':key==='mass'?' кг':' мм'
   let value=raw.replace(/ <(\*+)>/g,' $1')
   if(!raw)value='Нет значения в источнике'
   else if(raw==='<*>')value='Задаётся заказчиком'
   else value=value.replace(/(\d) (?=\d)/g,'$1 / ')+unit
   if(key===boreKey&&chosenBore)value=chosenBore+' мм'+(raw.endsWith(chosenBore+' <***>')?' ***':'')
   return {key,name,value}
 })
 if(!lines.some(l=>l.key===selected))selected='D'
 const extra=lines.filter(l=>!primary.has(l.key)).length
 $('more').hidden=!extra
 $('more').textContent=showAll?'Скрыть дополнительные размеры':'Все размеры · ещё '+extra
 $('more').setAttribute('aria-expanded',showAll)
 $('fields').replaceChildren(...lines.filter(l=>showAll||primary.has(l.key)).map(line=>{
   const b=button('',()=>{selected=line.key;profile=['b','H','H1','Dm','Dn','c1','h'].includes(selected);draw()})
   const name=document.createElement('span'),val=document.createElement('b');name.textContent=line.name;val.textContent=line.value;b.append(name,val);b.dataset.key=line.key;return b
 }))
 $('origin').textContent='ГОСТ 33259-2015, изм. № 1. Таблица '+(type==='01'?'3':'6')+', Ду '+dn+', Ру '+fmt(pn)+', ряд '+state.series+'. Выступ B — таблица 2. Масса круглого фланца — таблица В.1, уточняется в конструкторской документации. '+(type==='01'?'** — четыре отверстия возможны по согласованию. *** — ограничение для исполнений D и M.':'* — размер задаётся заказчиком.')
 draw();weight()
}
function draw(){
 const boreKey=row.type==='01'?'dв':'d1'
 const numeric=k=>{
   const text=String(k===boreKey&&chosenBore?chosenBore:row[k]).replace(/\s*<\*+>$/,'')
   return /^\d+(?:,\d+)?$/.test(text)?Number(text.replace(',','.')):NaN
 }
 const outer=numeric('D'),radius=84,scaled=k=>numeric(k)*radius/outer
 const holes=numeric('n'),pitch=scaled('D1'),bore=scaled(row.type==='01'?'dв':'d1')
 const stroke=k=>selected===k?'#bc4a23':'#275654'
 function ring(r,key,fill,dash=''){
  return Number.isFinite(r)?`<circle cx="120" cy="100" r="${r}" fill="${fill}" stroke="${stroke(key)}" stroke-width="${selected===key?3:1.4}" stroke-dasharray="${dash}"/>`:''
 }
 let svg=ring(radius,'D','#d9e5e0')+ring(scaled('D2'),'D2','none')+ring(bore,row.type==='01'?'dв':'d1','#f2f6f3')+ring(pitch,'D1','none','3 3')
 if(Number.isFinite(pitch)&&Number.isFinite(scaled('d')))for(let i=0;i<holes;i++){
   const a=(i+.5)*2*Math.PI/holes;svg+=`<circle cx="${120+pitch*Math.cos(a)}" cy="${100+pitch*Math.sin(a)}" r="${scaled('d')}" stroke="#275654" fill="${selected==='n'||selected==='d'&&i===0?'#bc4a23':'#f2f6f3'}"/>`
 }
 // Show axial dimensions in profile alongside the corresponding flange section.
 if(profile){
   const inner=bore
   svg=''
   const base=scaled('b')*2, height=row.type==='11'?scaled('H')*2:base
   const foot=scaled('Dm'), tip=scaled('Dn')
   if(Number.isFinite(inner)&&Number.isFinite(base)&&Number.isFinite(height)){
     svg=''
     for(const side of [-1,1]){
       const x=r=>120+side*r
       const bottom=115+height/2, shoulder=bottom-base, top=bottom-height
       const neck=row.type==='11'&&Number.isFinite(foot)&&Number.isFinite(tip)
       const straight=Number.isFinite(scaled('H1'))?2*scaled('H1'):0
       const path=neck?`L${x(foot)} ${shoulder} L${x(tip)} ${top+straight} V${top} H${x(inner)}`:`L${x(inner)} ${shoulder}`
       svg+=`<path d="M${x(inner)} ${bottom} H${x(radius)} V${shoulder} ${path} Z" fill="#d9e5e0" stroke="#275654" stroke-width="1.5"/>`
     }
     if(selected==='H'||selected==='b'){
       const bottom=115+height/2,top=bottom-(selected==='H'?height:base)
       svg+=`<path d="M22 ${top}h12m-6 0V${bottom}m-6 0h12" fill="none" stroke="#bc4a23" stroke-width="2"/>`
     }
   }
 }
 const axis='<path d="M17 100H223 M120 6V194" fill="none" stroke="#698278" stroke-width=".6" stroke-dasharray="7 3 1 3"/>'
 if(!profile){
   const key=['D','D1','D2','dв','d1'].includes(selected)?selected:null
   const r=key?scaled(key):NaN
   if(Number.isFinite(r)){
     const measureY=12
     svg+=`<path d="M${120-r} 100V${measureY+1} M${120+r} 100V${measureY+1}" stroke="#a34c29" stroke-width=".6" fill="none"/><path d="M${120-r} ${measureY+3}H${120+r} m-3 -2 3 2-3 2 M${120-r+3} ${measureY+1}l-3 2 3 2" fill="none" stroke="#a34c29" stroke-width="1"/>`
   }
 }
 $('boreNote').hidden=Number.isFinite(bore)
 $('boreNote').textContent=$('boreLabel').hidden?'Внутренний контур: размер по чертежу изделия.':'Для внутреннего контура выберите диаметр по чертежу изделия.'
 $('drawing').hidden=profile&&!Number.isFinite(bore)
 $('drawing').innerHTML=(profile?'':axis)+svg
 $('drawing').setAttribute('aria-label',profile?'Схематический разрез':'Вид спереди')
 $('flip').textContent=profile?'Вид спереди':'Разрез'
 $('hardware').textContent=Number.isFinite(holes)&&Number.isFinite(numeric('d'))?holes+' отв. × Ø'+row.d+' мм · '+row.bolt:'Схема фланца'

 for(const b of $('fields').children)b.setAttribute('aria-pressed',b.dataset.key===selected)
}
$('more').onclick=()=>{showAll=!showAll;localStorage.setItem('all-dimensions',showAll?'1':'0');render()}
$('boreChoice').onchange=()=>{
 chosenBore=$('boreChoice').value;selected=row.type==='01'?'dв':'d1';profile=false;render()
}
$('flip').onclick=()=>{profile=!profile;selected=profile?(row.type==='11'?'H':'b'):'D';draw()}
$('compareThis').onclick=()=>{pendingComparison={source:row,replacement:null};goTo('compare')}
$('compareSeries').onclick=()=>{
 pendingComparison={source:row,replacement:selectRow(row.type,row.dn,row.pn,row.series===1?2:1)}
 goTo('compare')
}
function choose(key,value){
 state[key]=value;$('query').value=''
 if(key==='type'&&!diameters(value).includes(state.dn))state.dn=diameters(value)[0]
 render()
}
function weight(){
 const count=Number($('qty').value)
 $('weight').textContent=!row?.mass?'Масса для этого типоразмера не указана.':!Number.isInteger(count)||count<1||count>1000000?'Введите от 1 до 1 000 000 шт.':'Расчётная масса партии · '+fmt(count*Number(row.mass.replace(',','.')))+' кг'
}
$('qty').oninput=weight
for(const k of ['dn','pn','series'])$(k).onchange=()=>{if($(k).value)choose(k,Number($(k).value))}
$('flat').onclick=()=>choose('type','01');$('neck').onclick=()=>choose('type','11')
$('query').oninput=()=>{
 const q=$('query').value.trim(),result=parse(q)
 if(!q)return render()
 if(!result)return /^\d+$/.test(q)?undefined:render('Введите Ду и Ру через пробел, например 200 16.')
 Object.assign(state,result);render()
}
$('fav').onclick=()=>{
 const exists=saved.some(r=>designation(r)===designation(state))
 saved=exists?saved.filter(r=>designation(r)!==designation(state)):[...saved,{...state}]
 localStorage.setItem('saved-flanges',JSON.stringify(saved));bookmarks()
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText([designation(state),...lines.map(l=>l.name+' — '+l.value)].join('\n'));$('status').textContent='Размеры скопированы.'}catch{$('status').textContent='Браузер ограничил копирование.'}}
const routes = new Set(['catalog','measure','compare','valves','seals','library'])
const initialized = new Map()

function openRow({type,dn,pn,series}){
 Object.assign(state,{type,dn,pn,series})
 $('query').value=''
 render()
 goTo('catalog')
}

async function mount(route){
 if(route==='library')return initAlbum()
 if(route==='measure'||route==='compare'){
   const tools=await import('./measures.mjs')
   return (route==='measure'?tools.mountMeasure:tools.mountCompare)($(route),openRow)
 }
 if(route==='valves')return (await import('./valves.mjs')).mountValves($(route),openRow)
 if(route==='seals')return (await import('./seals.mjs')).mountSeals($(route))
}

async function navigate(){
 const hash=location.hash.slice(1)
 if(hash==='workspace')return
 const route=routes.has(hash)?hash:'catalog'
 for(const id of routes)$(id).hidden=id!==route
 const group=['catalog','measure','compare'].includes(route)
 $('subnav').hidden=!group
 for(const a of document.querySelectorAll('nav a,#subnav a')){
   const current=a.closest('nav')&&group?'#catalog':'#'+route
   if(a.hash===current)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 $('status').textContent=''
 window.scrollTo(0,0)
 if(!initialized.has(route)){
   const pending=mount(route).catch(error=>{
     initialized.delete(route)
     if(!$(route).hidden)$('status').textContent='Раздел не открылся. '+error.message
   })
   initialized.set(route,pending)
 }
 await initialized.get(route)
 if(!$(route).hidden)window.scrollTo(0,0)
 if(route==='valves'||route==='seals'){
   const last=JSON.parse(localStorage.getItem('last-flange')||'null')
   if(last)$(route).dispatchEvent(new CustomEvent('flange-context',{detail:last}))
 }
 if(route==='compare'&&pendingComparison&&location.hash==='#compare'){
   $('compare').dispatchEvent(new CustomEvent('compare-flange',{detail:pendingComparison}));pendingComparison=null
 }
}
function goTo(route){
 if(location.hash!=='#'+route)history.pushState(null,'','#'+route)
 return navigate()
}
history.scrollRestoration='manual'
for(const bar of document.querySelectorAll('nav,#subnav'))bar.addEventListener('click',event=>{
 const link=event.target.closest('a')
 if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
 event.preventDefault()
 goTo(link.hash.slice(1))
})
window.addEventListener('hashchange',navigate)
render()
navigate()
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
   .then(()=>$('offline').textContent='Доступно офлайн')
   .catch(()=>$('offline').textContent='Онлайн')
}
