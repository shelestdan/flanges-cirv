import {dimensions16} from './sheet16.mjs'
import {drawScheme} from './cirv-draw.mjs'
import {composition20} from './sheet20-composition.mjs'
import {dimensions20} from './sheet20-dimensions.mjs'
import {composition18,dimensions18} from './sheet18.mjs'
// Digital ЦИРВ nodes: each scheme is a chain of modules read off the drawing, flowing from the inlet to the network.
// Row = 'kind pos length'. Names come from the transcribed specification (cirv-text) by position;
// L₁/L₂ come from its Табл. 1 for the chosen meter. A parallel block lists its lines by name.
// '@…' tokens and a 4th field are drawing geometry only (see cirv-draw.mjs). Lengths ending in * are «уточнить по месту» (** on the drawing). Text after ~ is a fitter's note.
// spans sum chain rows from..to (0-based, inclusive) plus a 3 mm gasket at every joint (1* on the drawing);
// edges counts the gaskets at the span's own ends when it is measured flange to flange.
export const nodes={
 16:{in:'Ввод Ду 50 · ось ввода в 400 мм от стены (по месту)',out:'В сеть объекта Ду 50',
  chain:['@U','pipe 2 160*','pipe 1 300*','bend 3 125 R','valve 4 180','filter 12 200…230','pds - L1','meter 5-9 L','pps - L2','valve 4 180',
   'check 10 230 ~При одном водопроводном вводе на объект не ставится (прим. 6)'],
  spans:[{label:'Между фланцами задвижек',from:4,to:7,edges:2,drawn:1035},{label:'От оси ввода до выходного фланца клапана',from:2,to:9}]},
 18:{in:'Ввод Ду 50 · ось ввода в 400 мм от стены (по месту)',out:'В сеть объекта Ду 50',
  chain:['@U','pipe 2 160*','pipe 1 300*','bend 3 125 R','valve 4 180','filter 5 380','meter 6 L','pipe 7 A','valve 4 180',
   'check 10 230 ~При одном водопроводном вводе на объект не ставится (прим. 5)'],
  spans:[{label:'Между фланцами задвижек',from:4,to:6,edges:2,drawn:1035}]},
 // Both lines run tee axis to tee axis, so A (поз. 15) is what makes the fire line as long as the domestic one:
 // 985** = L₁+L+L₂+A + 5 gaskets checks out against 1650** to within 1 mm.
 20:{in:'Ввод Ду 50 · ось ввода в 400 мм от стены (по месту)',out:'В сеть объекта Ду 50',balls:'down',
  chain:['@U','pipe 2 160*','pipe 1 300*','tee 11 125',{
   'Пожарно-резервная линия':['@U','@125','bend 3 125 R','valve 4 180','pds - L1','meter 5-9 L','pps - L2','pipe 15 A','evalve 13 230','bend 3 125 D','@125'],
   'Хозяйственно-питьевая линия':['@R','bend 3 125 (','valve 4 180','filter 14 200…230','pds - L1','meter 5-8 L','pps - L2','valve 4 180','bend 3 125 )']},
  'tee 11 125 D','bend 3 125 R','check 10 230 ~При одном водопроводном вводе на объект не ставится (прим. 6)'],
  spans:[{label:'Хоз.-питьевая линия, от оси до оси тройников',line:'Хозяйственно-питьевая линия',from:0,to:7,drawn:1650},
   {label:'Пожарная линия, между фланцами задвижек',line:'Пожарно-резервная линия',from:2,to:5,edges:2,drawn:985}],
  a:{line:'Пожарно-резервная линия',equals:'Хозяйственно-питьевая линия'}},
}
const GASKET=3

const NS='http://www.w3.org/2000/svg'
// ГОСТ 21.205-style symbols on a vertical pipe (x = 18), 36×44.
const shapes={
 pipe:'',pds:'',pps:'',
 valve:'<path d="M6 8H30L6 36H30Z"/>',
 evalve:'<path d="M6 8H30L6 36H30Z"/><path d="M18 22H28"/>',
 check:'<path d="M6 8H30L18 22Z"/><path d="M6 36H30L18 22Z" class="f"/>',
 filter:'<path d="M18 16L30 30"/><rect x="25" y="27" width="9" height="12" transform="rotate(-45 29 33)"/>',
 meter:'<circle cx="18" cy="22" r="11"/><path d="M11 22H25"/>',
 bend:'<path d="M18 0V12Q18 22 28 22" fill="none"/>',
 tee:'<path d="M18 22H34"/>',
}
function symbol(kind){
 const svg=document.createElementNS(NS,'svg')
 svg.setAttribute('viewBox','0 0 36 44');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','n-sym n-'+kind)
 svg.innerHTML=(shapes[kind]||'')+(kind==='evalve'?'<text x="31" y="15">M</text>':'')
 return svg
}
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(k=>k!=null));return n}
const label={pds:'Патрубок до счётчика (ПДС)',pps:'Патрубок после счётчика (ППС)'}

// Meter sizes a position range offers, taken from item names like «Счётчик Ду 20 мм …».
function meterChoices(range,items){
 const [a,b=a]=range.split('-').map(Number)
 return items.filter(([p])=>Number(p)>=a&&Number(p)<=b).map(([pos,name])=>({pos,name,dn:Number(name.match(/Ду\s*(\d+)/)?.[1])})).filter(m=>m.dn)
}

// Sums rows from..to (0-based, inclusive) + gaskets; "200…230" → lo/hi. value(len) resolves L₁, L₂, L, A or returns null.
export function span(list,from,to,value,edges=0){
 let lo=GASKET*(to-from+edges),hi=lo,unknown=false
 for(const r of list.slice(from,to+1)){
  const len=r.split(' ~')[0].split(' ')[2]
  const v=/^\d/.test(len)?len:value(len)
  if(v==null){unknown=true;continue}
  const [x,y=x]=String(v).replace('*','').split('…').map(Number);lo+=x;hi+=y
 }
 return {lo,hi,unknown}
}

export function renderNode(def,spec,state,save){
 const items=spec?.items||[]
 const table=spec?.tables.find(t=>/ПДС/.test(t.head.join()))?.rows||[]
 const totals=el('div',{className:'n-totals'})
 // Lines: the main chain plus each branch of a parallel block. Each line keeps its own meter size.
 const real=list=>list.filter(s=>typeof s==='string'&&s[0]!=='@')
 const lines={main:real(def.chain)}
 for(const step of def.chain)if(typeof step!=='string')for(const [k,v] of Object.entries(step))lines[k]=real(v)
 const picks={}
 for(const [where,list] of Object.entries(lines)){
  const m=list.map(r=>r.split(' ')).find(([k])=>k==='meter')
  const opts=m?meterChoices(m[1],items):[]
  const pick=opts.find(o=>o.dn===state[where])||opts[opts.length-1]
  picks[where]={opts,pick,dims:table.find(r=>Number(r[0])===pick?.dn)}
 }
 const is20=def===nodes[20],is18=def===nodes[18],twoViews=is18||is20||def===nodes[16]
 const lengthKey=(where,dn)=>is20?'L:'+where+':'+dn:'L'+dn
 const meterLength=(where,dn)=>{
  const n=state[lengthKey(where,dn)]
  return Number.isFinite(n)&&n>=1&&n<=Number.MAX_SAFE_INTEGER?n:null
 }
 const value=where=>len=>{const {pick,dims}=picks[where]
  return len==='L1'?dims?.[1]:len==='L2'?dims?.[2]:len==='L'?meterLength(where,pick?.dn):len==='A'&&is18&&Number.isFinite(state.siteA)&&state.siteA>0?state.siteA:null}
 const lengthEditors=[]
 function rows(where){
  const {opts,pick,dims}=picks[where]
  return lines[where].map((r,index)=>{
   const [head,note]=r.split(' ~')
   const [kind,pos,len='']=head.split(' ')
   const site=len.endsWith('*'),v=len.replace('*','')
   let name=label[kind]||items.find(i=>i[0]===pos)?.[1]||'',length=v
   if(kind==='meter'){name=pick?.name||name;length='L — монтажная длина по паспорту счётчика'}
   if(v==='L1')length=dims?'L₁ = '+dims[1]+' мм':'L₁'
   if(v==='L2')length=dims?'L₂ = '+dims[2]+' мм':'L₂'
   if(v==='A')length=def.a?'A — по месту, расчёт ниже':'A — по месту'
   if(/^\d/.test(length))length+=' мм'+(site?' · уточнить по месту':'')
   const shownPos=kind==='meter'?pick?.pos:pos!=='-'?pos:''
   const row=el('li',{className:'n-row k-'+kind},symbol(kind),el('b',{className:'n-pos',textContent:shownPos||''}),
    el('span',{className:'n-name',textContent:name}),el('span',{className:'n-len',textContent:length}),
    note?el('span',{className:'n-note',textContent:note}):null)
   row.dataset.row=where+':'+index
   row.tabIndex=-1
   if(kind!=='meter')return row
   const seg=opts.length<2?null:el('div',{className:'seg seg-small n-meters'},...opts.map(m=>{
    const b=el('button',{type:'button',textContent:'Ду '+m.dn,className:m===pick?'active':''});b.setAttribute('aria-pressed',m===pick)
    b.onclick=()=>{
     state[where]=m.dn
     const root=b.closest('[data-text]')
     save(true)
     const updated=Array.from(root?.querySelectorAll('[data-meter-line]')||[]).find(e=>e.dataset.meterLine===where)
     updated?.querySelector('button[aria-pressed=true]')?.focus({preventScroll:true})
    };return b}))
   const key=lengthKey(where,pick.dn)
   const field=el('input',{type:'number',inputMode:'decimal',min:1,step:'any',value:meterLength(where,pick.dn)??'',name:key})
   const error=el('span',{className:'n-input-note',textContent:'Введите длину от 1 мм по паспорту.',hidden:true})
   const fieldLabel='L счётчика Ду '+pick.dn+' по паспорту'
   if(is20)field.setAttribute('aria-description',where)
   const input=el('label',{className:'n-L'},fieldLabel,el('span',{className:'ft-unit'},field,el('small',{textContent:'мм'})),error)
   // In the previous version one stored length belonged to a DN, not to an identified meter.
   const legacy=is20&&!Object.hasOwn(state,key)?state['L'+pick.dn]:null
   const reuse=Number.isFinite(legacy)&&legacy>=1&&legacy<=Number.MAX_SAFE_INTEGER?
    el('button',{type:'button',textContent:'Использовать сохранённые '+legacy+' мм для этой линии'}):null
   field.oninput=()=>{
    const n=field.valueAsNumber
    const invalid=field.validity.badInput||field.value!==''&&(!Number.isFinite(n)||n<1||n>Number.MAX_SAFE_INTEGER)
    state[key]=invalid||field.value===''?null:n
    field.setAttribute('aria-invalid',String(invalid))
    error.hidden=!invalid;reuse?.remove()
    save(false);drawTotals()
   }
   if(reuse)reuse.onclick=()=>{field.value=String(legacy);field.oninput()}
   const editor=el('div',{className:'n-length-editor'},seg,input,reuse)
   editor.dataset.meterLine=where
   const meterRow=el('li',{className:'n-meter'},row,editor)
   lengthEditors.push({where,editor,meterRow})
   return meterRow
  })
 }
 const mm=n=>n.toLocaleString('ru')+' мм'
 const range=(lo,hi)=>lo===hi?mm(lo):lo.toLocaleString('ru')+'…'+mm(hi)
 const drawBox=el('div',{className:'n-drawbox',tabIndex:0})
 drawBox.setAttribute('role','region')
 drawBox.setAttribute('aria-label','Область чертежа')
 const tools=el('div',{className:'n-view-tools'})
 tools.setAttribute('role','group');tools.setAttribute('aria-label','Масштаб чертежа')
 const fitButton=el('button',{type:'button',textContent:'Целиком'})
 const detailButton=el('button',{type:'button',textContent:'Крупно'})
 tools.append(fitButton,detailButton)
 let dimensionView=twoViews&&state.view20==='dimensions'
 const modeTools=el('div',{className:'seg n-view-mode'})
 modeTools.setAttribute('role','group');modeTools.setAttribute('aria-label','Вид чертежа')
 const composeButton=el('button',{type:'button',textContent:'Состав'})
 const dimensionsButton=el('button',{type:'button',textContent:'Размеры'})
 modeTools.append(composeButton,dimensionsButton)
 const finder=el('select')
 const positionPicker=el('label',{className:'n-find'},'Найти позицию на схеме',finder)
 finder.append(new Option('Выберите деталь',''))
 for(const [where,list] of Object.entries(lines)){
  const group=el('optgroup',{label:where==='main'?'Ввод и выход':where})
  list.forEach((token,index)=>{
   const [kind,pos]=token.split(' ')
   if(pos==='-')return
   const id=kind==='meter'?picks[where].pick?.pos:pos
   const item=items.find(r=>r[0]===id)
   if(!item)return
   const meterIndex=list.findIndex(r=>r.startsWith('meter '))
   const qualifier=list.filter(r=>r.split(' ')[1]===pos).length<2?'':where==='main'?
    (index===list.findIndex(r=>r.split(' ')[1]===pos)?' на вводе':' на выходе'):(index<meterIndex?' до счётчика':' после счётчика')
   group.append(new Option('Поз. '+id+' — '+item[1]+qualifier,where+':'+index))
  })
  finder.append(group)
 }
 const passports=el('div',{className:'n-passports'})
 let sitePanel=null
 function placeEditors(){
  passports.hidden=!dimensionView
  passports.replaceChildren()
  for(const {where,editor,meterRow} of lengthEditors){
   if(dimensionView){
    const group=el('div',{},el('strong',{textContent:is18?'Турбинный счётчик':where}),editor)
    passports.append(group)
   }else meterRow.append(editor)
  }
  if(sitePanel)passports.append(sitePanel)
 }
 const siteA=is18?el('input',{type:'number',inputMode:'decimal',min:'0',step:'any',value:value('main')('A')??''}):null
 if(siteA){
  const siteField=el('label',{className:'n-L'},'A патрубка поз. 7 по месту, мм',siteA)
  const error=el('small',{className:'n-input-note',textContent:'Введите положительную измеренную длину.',hidden:true})
  sitePanel=el('div',{},el('strong',{textContent:'Регулируемый патрубок'}),siteField,error)

  siteA.oninput=()=>{
   const a=siteA.valueAsNumber,ok=Number.isFinite(a)&&a>0&&a<=Number.MAX_SAFE_INTEGER
   state.siteA=ok?a:null
   error.hidden=!siteA.validity.badInput&&(siteA.value===''||ok)
   siteA.setAttribute('aria-invalid',String(!error.hidden))
   save(false);drawTotals()
  }
 }
 const help=el('p',{className:'c-hint n-swipe'})
 function zoom(detail){
  fitButton.setAttribute('aria-pressed',!detail)
  detailButton.setAttribute('aria-pressed',detail)
  drawBox.classList.toggle('n-detail',detail)
  drawBox.tabIndex=detail?0:-1
  if(twoViews&&dimensionView)help.textContent=detail?'Перемещайте вид в пределах чертежа. Размеры в миллиметрах.':'План без масштаба. Для чтения цепей выберите «Крупно».'
  else if(twoViews)help.textContent=detail?'Двигайте чертёж. Нажмите номер, чтобы открыть деталь.':'Выберите деталь в списке или нажмите «Крупно», чтобы открыть её по номеру.'
  else help.textContent=detail?'Двигайте чертёж. Номер на выноске открывает деталь в списке.':'Чтобы прочитать размеры, выберите «Крупно».'
  if(!detail)drawBox.scrollTo(0,0)
 }
 fitButton.onclick=()=>zoom(false);detailButton.onclick=()=>zoom(true)
 zoom(false)
 function changeView(next){
  dimensionView=next;state.view20=next?'dimensions':'composition'
  if(activeRow){activeRow.classList.remove('n-hit');activeRow=null;back.remove()}
  drawBox.scrollTo(0,0);placeEditors();drawTotals();zoom(false);save(false)
 }
 composeButton.onclick=()=>changeView(false);dimensionsButton.onclick=()=>changeView(true)
 function markPosition(ball){
  drawBox.querySelector('.n-located')?.classList.remove('n-located')
  ball.classList.add('n-located')
  finder.value=ball.dataset.row
  const option=finder.selectedOptions[0]
  if(option)help.textContent=option.text+' · '+option.parentElement.label
 }
 finder.onchange=()=>{
  const ball=[...drawBox.querySelectorAll('.ball')].find(b=>b.dataset.row===finder.value)
  if(!ball)return
  zoom(true);markPosition(ball)
  ball.focus({preventScroll:true});ball.scrollIntoView({block:'center',inline:'center',behavior:'instant'})
 }
 let activeRow=null
 const back=el('button',{className:'n-back-draw',type:'button',textContent:'К чертежу'})
 function revealRow(ball){
  const row=Array.from(listEl.querySelectorAll('.n-row')).find(r=>r.dataset.row===ball.dataset.row)
  if(!row)return
  if(twoViews)markPosition(ball)
  activeRow?.classList.remove('n-hit');activeRow=row
  row.append(back);row.classList.add('n-hit')
  row.focus({preventScroll:true});row.scrollIntoView({block:'center',behavior:'instant'})
 }
 back.onclick=()=>{
  const ball=Array.from(drawBox.querySelectorAll('.ball')).find(b=>b.dataset.row===activeRow?.dataset.row)
  if(!ball)return
  ball.focus({preventScroll:true});ball.scrollIntoView({block:'center',inline:'center',behavior:'instant'})
  activeRow.classList.remove('n-hit');activeRow=null;back.remove()
 }
 drawBox.onclick=e=>{const b=e.target.closest('.ball');if(b)revealRow(b)}
 drawBox.onkeydown=e=>{
  const b=e.target.closest('.ball')
  if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();revealRow(b)}
 }
 const mid=v=>{const [x,y=x]=String(v).replace('*','').split('…').map(Number);return (x+y)/2}
 function drawing(A){
  const info=(line,token)=>{
   const [kind,pos,len]=token.split(' ~')[0].split(' '),pick=picks[line].pick
   const v=value(line)(len)
   const variable=['L1','L2','L','A'].includes(len)
   const mm=len==='A'&&!is18?(A&&A[0]===A[1]?A[0]:null):variable?(v==null?null:Number(v)):
    /^\d+(?:\*)?$/.test(len)?Number(len.replace('*','')):null
   const name={L1:'L₁',L2:'L₂',L:'L',A:'A'}[len]
   const label=len==='A'&&A?'A='+A.join('…'):variable?name+(mm==null?'':'='+mm):len.replace('*','**')
   return {mm,label,pos:kind==='meter'?pick?.pos:pos==='-'?'':pos}
  }
  composeButton.setAttribute('aria-pressed',String(!dimensionView))
  dimensionsButton.setAttribute('aria-pressed',String(dimensionView))
  positionPicker.hidden=dimensionView
  if(is18||is20){
   const renderDrawing=is18?(dimensionView?dimensions18:composition18):(dimensionView?dimensions20:composition20)
   drawBox.innerHTML=renderDrawing(def,info)
  }else if(dimensionView){
   drawBox.innerHTML=dimensions16(def,info)
  }else{
   // The front elevation shows component positions. Its illustrative widths
   // do not supply dimension values for the separate plan or calculations.
   drawBox.innerHTML=drawScheme(def,(line,token)=>{
    const record=info(line,token),len=token.split(' ')[2]
    return {...record,label:'',mm:record.mm??(len==='L'?260:mid(len))}
   })
  }
  if(!dimensionView){
   for(const ball of drawBox.querySelectorAll('.ball')){
    const option=Array.from(finder.options).find(o=>o.value===ball.dataset.row)
    if(option)ball.setAttribute('aria-label',option.text+', '+option.parentElement.label)
   }
   const current=[...drawBox.querySelectorAll('.ball')].find(b=>b.dataset.row===finder.value)
   current?.classList.add('n-located')
  }
  const svg=drawBox.querySelector('svg')
  drawBox.style.setProperty('--detail-width',Math.ceil(svg.viewBox.baseVal.width*(Number(svg.dataset.detailScale)||0.5))+'px')

 }
 function drawTotals(){
  if(!def.spans)return drawing(null)
  // A closes the fire line to the domestic line's tee-to-tee length.
  let A=null,aHint='Введите монтажную длину каждого счётчика по его паспорту.'
  if(def.a){
   const full=lines[def.a.equals],fire=lines[def.a.line],v=value(def.a.line)
   const target=span(full,0,full.length-1,value(def.a.equals)),known=span(fire,0,fire.length-1,len=>len==='A'?0:v(len))
   if(!target.unknown&&!known.unknown){
    const lo=target.lo-known.lo,hi=target.hi-known.hi
    if(lo>0){A=[lo,hi];aHint='Чтобы пожарная линия совпала с хоз.-питьевой по оси тройников.'}
    else aHint=hi<=0?'Для введённых длин нет положительного размера A. Проверьте длины счётчиков и компоновку по листу.':'Часть диапазона A неположительна. Уточните фактическую длину фильтра и проверьте размер по месту.'
   }
  }
  const resolve=line=>len=>len==='A'&&!is18?A&&A.join('…'):value(line)(len)
  const out=def.spans.map(sp=>{
   const line=sp.line||'main',{lo,hi,unknown}=span(lines[line],sp.from,sp.to,resolve(line),sp.edges)
   const needsA=unknown&&lines[line].slice(sp.from,sp.to+1).some(r=>r.split(' ')[2]==='A')
   const result=is18&&unknown?'Введите L и A':needsA?'После уточнения A':range(lo,hi)+(unknown?' + L':'')
   return el('div',{className:'n-total'},el('span',{textContent:sp.label}),el('b',{textContent:result}),
    sp.drawn?el('small',{textContent:'на чертеже '+sp.drawn+' мм, уточнить по месту'}):null)
  })
  if(def.a)out.push(el('div',{className:'n-total n-a'},el('span',{textContent:'Размер A, патрубок поз. 15'}),
   el('b',{textContent:A?range(...A):'—'}),
   el('small',{textContent:aHint})))
  drawing(A)
  totals.replaceChildren(el('h3',{textContent:'Длины по оси'}),...out,
   el('p',{className:'c-hint',textContent:'С учётом прокладок по '+GASKET+' мм на каждом стыке.'+(is18?' ФС — 380 мм.':' Фильтр 200…230 мм — длина зависит от модели.')}))
 }
 const mainRows=rows('main')
 const out=[el('li',{className:'n-in',textContent:'↑ '+def.in})]
 for(const step of def.chain){
  if(typeof step==='string'){if(step[0]!=='@')out.push(mainRows.shift());continue}
  for(const name of Object.keys(step))out.push(el('li',{className:'n-branch'},el('p',{textContent:name}),el('ol',{className:'n-list'},...rows(name))))
 }
 out.push(el('li',{className:'n-in',textContent:'→ '+def.out}))
 drawTotals()
 const listEl=el('ol',{className:'n-list n-root'},...out)
 if(twoViews){placeEditors()}
 return [...(twoViews?[modeTools,positionPicker]:[]),tools,drawBox,help,...(twoViews?[passports]:[]),
  el('h3',{textContent:'Спецификация по ходу воды'}),listEl,totals,
  el('p',{className:'c-hint',textContent:'Порядок элементов и длины — с листа альбома; проверить обозначения можно в оригинале.'})]
}
