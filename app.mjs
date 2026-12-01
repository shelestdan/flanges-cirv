import {diameters, pressures, selectRow} from './catalog.mjs'
const $ = id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:3})
const names={'01':'Плоский','11':'Воротниковый'}
// Order follows the paper flange wheel: mating dimensions first, then body, then mass.
const labels={D:'Наружный диаметр D',D1:'Межосевой диаметр D₁',n:'Число отверстий n',d:'Диаметр отверстия d',bolt:'Крепёж',
 b:'Толщина с выступом b',D2:'Диаметр выступа D₂',h:'Высота выступа h','dв':'Внутренний диаметр dв',d1:'Внутренний диаметр d₁',
 Dm:'Диаметр основания воротника Dm',Dn:'Диаметр воротника Dn',H:'Общая высота H',H1:'Высота воротника H₁',c1:'Размер c₁',mass:'Масса, справочно'}
const state={type:'01',dn:200,pn:10,series:1,...JSON.parse(localStorage.getItem('last-flange')||'{}')}
// Pipe Ø under each flange row: ряд 1 — national pipes (ГОСТ 8732), ряд 2 — ISO. Bends ГОСТ 17375 and reducers ГОСТ 17378 number them the other way round: исп. 1 — ISO, исп. 2 — national.
// ponytail: only Ду 50+ where the national Ø is unambiguous; smaller Ду show the rule without a number.
const pipeOD={1:{50:57,65:76,80:89,100:108,125:133,150:159,200:219,250:273,300:325,350:377,400:426,500:530,600:630,700:720,800:820,900:920,1000:1020,1200:1220,1400:1420},
 2:{15:21.3,20:26.9,25:33.7,32:42.4,40:48.3,50:60.3,65:76.1,80:88.9,100:114.3,125:139.7,150:168.3,200:219.1,250:273,300:323.9,350:355.6,400:406.4,450:457,500:508,600:610,700:711,800:813,900:914,1000:1016,1200:1219,1400:1422}}
const fittingFor=(series,dn)=>{const od=pipeOD[series]?.[dn];return 'Отводы ГОСТ 17375 и переходы ГОСТ 17378 — исполнение '+(series===1?2:1)+(od?' (труба Ø'+fmt(od)+')':'')+'. Номера накрест: ряд '+series+' фланца = исп. '+(series===1?2:1)+' фитингов.'}
let row,lines=[],selected='D',profile=false,chosenBore='',boreRow=null

function chip(label,active,fn,extra=''){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn
 b.setAttribute('aria-pressed',active);if(extra)b.className=extra;return b
}
// Keep Ду when the new Ру has it; otherwise take the nearest Ду that exists.
function nearest(values,v){return values.includes(v)?v:values.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a)}
const allPn=type=>[...new Set(diameters(type).flatMap(dn=>pressures(type,dn)))].sort((a,b)=>a-b)
const dnFor=(type,pn)=>diameters(type).filter(dn=>pressures(type,dn).includes(pn))

function render(){
 const focusedGroup=document.activeElement?.closest('#pnChips, #dnChips, #seriesSeg')
 const {type}=state
 state.pn=nearest(allPn(type),state.pn)
 const dns=dnFor(type,state.pn)
 state.dn=nearest(dns,state.dn)
 const rs=[1,2].filter(v=>selectRow(type,state.dn,state.pn,v))
 if(!rs.includes(state.series))state.series=rs[0]
 row=selectRow(type,state.dn,state.pn,state.series)
 localStorage.setItem('last-flange',JSON.stringify(state))
 $('flat').setAttribute('aria-pressed',type==='01');$('neck').setAttribute('aria-pressed',type==='11')
 $('pnChips').replaceChildren(...allPn(type).map(v=>chip(fmt(v),v===state.pn,()=>{state.pn=v;render()})))
 $('dnChips').replaceChildren(...dns.map(v=>chip(String(v),v===state.dn,()=>{state.dn=v;render()})))
 $('seriesSeg').hidden=rs.length<2
 $('seriesSeg').replaceChildren(...rs.map(v=>chip('Ряд '+v,v===state.series,()=>{state.series=v;render()})))
 focusedGroup?.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 if(boreRow!==row){chosenBore='';boreRow=row}
 const boreKey=type==='01'?'dв':'d1'
 const bores=(row[boreKey]||'').match(/\d+(?:,\d+)?/g)||[]
 $('boreLabel').hidden=bores.length<2
 if(bores.length>1){
  $('boreChoice').replaceChildren(...['',...bores].map(v=>new Option(v?v+' мм':'Выберите по чертежу',v)))
  $('boreChoice').value=chosenBore
 }
 $('subtitle').textContent=names[type]+' · тип '+type+(rs.length>1?' · ряд '+state.series:'')
 $('designation').textContent='Ду '+state.dn+' · Ру '+fmt(state.pn)
 $('hardware').textContent=row.n&&row.bolt?row.n.replace(/\s*<\*+>/g,'')+' × '+row.bolt+' · отверстия Ø'+row.d+' мм':''
 $('fit').hidden=rs.length<2;$('fit').textContent=rs.length<2?'':fittingFor(state.series,state.dn)
 lines=Object.entries(labels).filter(([k])=>k in row&&row[k]!=='-').map(([key,name])=>{
  const raw=row[key], unit=key==='bolt'?'':key==='n'?' шт.':key==='mass'?' кг':' мм'
  let value=raw.replace(/ <(\*+)>/g,' $1')
  if(!raw)value='нет в ГОСТ'
  else if(raw==='<*>')value='по заказу'
  else value=value.replace(/(\d) (?=\d)/g,'$1 / ')+unit
  if(key===boreKey&&chosenBore)value=chosenBore+' мм'
  return {key,name,value}
 })
 // Paper wheels print thickness without the raised face; GOST b includes it, so show b − h too.
 const bNum=Number(String(row.b).replace(',','.')),hNum=Number(String(row.h).replace(',','.'))
 if(bNum>0&&hNum>0)lines.splice(lines.findIndex(l=>l.key==='b')+1,0,{key:'b0',name:'Толщина без выступа b − h',value:fmt(bNum-hNum)+' мм'})
 if(!lines.some(l=>l.key===selected))selected='D'
 $('fields').replaceChildren(...lines.map(line=>{
  const b=chip('',false,()=>{selected=line.key;profile=['b','b0','H','H1','Dm','Dn','c1','h'].includes(selected);draw()})
  const name=document.createElement('span'),val=document.createElement('b');name.textContent=line.name;val.textContent=line.value
  b.append(name,val);b.dataset.key=line.key;return b
 }))
 $('origin').textContent='ГОСТ 33259-2015 с изм. № 1, таблица '+(type==='01'?'3':'6')+'. Выступ — таблица 2, масса — таблица В.1 (справочно). '+(rs.length>1?'Ряд 1 — прежние ГОСТ 12820/12821, ряд 2 — по EN 1092-1; ряд сверяйте с ответным фланцем. ':'')+(type==='01'?'** — четыре отверстия по согласованию; *** — ограничение для исполнений D и M.':'* — размер задаётся заказчиком.')
 draw()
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

 for(const b of $('fields').children)b.setAttribute('aria-pressed',b.dataset.key===selected)
}

$('boreChoice').onchange=()=>{chosenBore=$('boreChoice').value;selected=row.type==='01'?'dв':'d1';profile=false;render()}
$('flip').onclick=()=>{profile=!profile;selected=profile?(row.type==='11'?'H':'b'):'D';draw()}
$('flat').onclick=()=>{state.type='01';render()};$('neck').onclick=()=>{state.type='11';render()}
$('copy').onclick=async()=>{
 const text=[names[row.type]+' фланец тип '+row.type+' Ду '+row.dn+' Ру '+fmt(row.pn)+' ряд '+row.series+' ГОСТ 33259-2015',...lines.map(l=>l.name+' — '+l.value),...($('fit').hidden?[]:[$('fit').textContent])].join('\n')
 try{await navigator.clipboard.writeText(text);$('status').textContent='Размеры скопированы.'}catch{$('status').textContent='Браузер ограничил копирование.'}
 setTimeout(()=>$('status').textContent='',2500)
}

const routes=new Set(['catalog','measure','library'])
const mounted=new Map()
function openRow(r){Object.assign(state,{type:r.type,dn:r.dn,pn:r.pn,series:r.series});render();location.hash='#catalog'}
async function mount(route){
 if(route==='measure')return (await import('./measures.mjs')).mountMeasure($('measure'),openRow)
 if(route==='library')return (await import('./cirv.mjs')).mountCirv($('library'))
}
async function navigate(){
 const [route0,arg]=location.hash.slice(1).split('/')
 if(route0==='workspace')return
 const route=routes.has(route0)?route0:'catalog'
 for(const id of routes)$(id).hidden=id!==route
 for(const a of document.querySelectorAll('nav a'))a.hash==='#'+route?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')
 if(!mounted.has(route))mounted.set(route,mount(route).catch(e=>{mounted.delete(route);$('status').textContent='Раздел не открылся. '+e.message}))
 const api=await mounted.get(route)
 if(route==='library')api?.route(arg)
 else window.scrollTo(0,0)
}
window.addEventListener('hashchange',navigate)
render();navigate()
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
  .then(()=>$('offline').textContent='Доступно офлайн')
  .catch(()=>$('offline').textContent='')
}
