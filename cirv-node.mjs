// Digital ЦИРВ nodes: each scheme is a chain of modules read off the drawing, flowing from the inlet to the network.
// Row = 'kind pos length'. Names come from the transcribed specification (cirv-text) by position;
// L₁/L₂ come from its Табл. 1 for the chosen meter. A parallel block lists its lines by name.
// Lengths ending in * are «уточнить по месту» (** on the drawing). Text after ~ is a fitter's note.
// spans sum chain rows from..to (0-based, inclusive) plus a 3 mm gasket at every joint (1* on the drawing);
// edges counts the gaskets at the span's own ends when it is measured flange to flange.
export const nodes={
 16:{in:'Ввод Ду 50 · ось ввода в 400 мм от стены (по месту)',out:'В сеть объекта Ду 50',
  chain:['pipe 2 160*','pipe 1 300*','bend 3 125','valve 4 180','filter 12 200…230','pds - L1','meter 5-9 L','pps - L2','valve 4 180',
   'check 10 230 ~При одном водопроводном вводе на объект не ставится (прим. 6)'],
  spans:[{label:'Между фланцами задвижек',from:4,to:7,edges:2,drawn:1035},{label:'От оси ввода до выходного фланца клапана',from:2,to:9}]},
 // Both lines run tee axis to tee axis, so A (поз. 15) is what makes the fire line as long as the domestic one:
 // 985** = L₁+L+L₂+A + 5 gaskets checks out against 1650** to within 1 mm.
 20:{in:'Ввод Ду 50 · ось ввода в 400 мм от стены (по месту)',out:'В сеть объекта Ду 50',
  chain:['pipe 2 160*','pipe 1 300*','tee 11 125',{
   'Пожарно-резервная линия':['bend 3 125','valve 4 180','pds - L1','meter 5-9 L','pps - L2','pipe 15 A','evalve 13 230','bend 3 125'],
   'Хозяйственно-питьевая линия':['bend 3 125','valve 4 180','filter 14 200…230','pds - L1','meter 5-8 L','pps - L2','valve 4 180','bend 3 125']},
  'tee 11 125','bend 3 125','check 10 230 ~При одном водопроводном вводе на объект не ставится (прим. 6)'],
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
 const lines={main:def.chain.filter(s=>typeof s==='string')}
 for(const step of def.chain)if(typeof step!=='string')Object.assign(lines,step)
 const picks={}
 for(const [where,list] of Object.entries(lines)){
  const m=list.map(r=>r.split(' ')).find(([k])=>k==='meter')
  const opts=m?meterChoices(m[1],items):[]
  const pick=opts.find(o=>o.dn===state[where])||opts[opts.length-1]
  picks[where]={opts,pick,dims:table.find(r=>Number(r[0])===pick?.dn)}
 }
 const value=where=>len=>{const {pick,dims}=picks[where]
  return len==='L1'?dims?.[1]:len==='L2'?dims?.[2]:len==='L'?state['L'+pick?.dn]:null}
 function rows(where){
  const {opts,pick,dims}=picks[where]
  return lines[where].map(r=>{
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
   if(kind!=='meter')return row
   const seg=opts.length<2?null:el('div',{className:'seg seg-small n-meters'},...opts.map(m=>{
    const b=el('button',{type:'button',textContent:'Ду '+m.dn,className:m===pick?'active':''});b.setAttribute('aria-pressed',m===pick)
    b.onclick=()=>{state[where]=m.dn;save(true)};return b}))
   // L is the same for every meter of one size, so it is kept per Ду, not per line.
   const input=!def.spans?null:el('label',{className:'n-L'},'L счётчика Ду '+pick.dn+' по паспорту',
    el('span',{className:'ft-unit'},el('input',{type:'number',inputMode:'numeric',min:1,value:state['L'+pick.dn]||'',
     name:'L'+pick.dn,
     oninput:e=>{state['L'+pick.dn]=Number(e.target.value)||undefined;save(false);drawTotals()
      for(const i of document.getElementsByName(e.target.name))if(i!==e.target)i.value=e.target.value}}),el('small',{textContent:'мм'})))
   return el('li',{className:'n-meter'},row,seg,input)
  })
 }
 const mm=n=>n.toLocaleString('ru')+' мм'
 const range=(lo,hi)=>lo===hi?mm(lo):lo.toLocaleString('ru')+'…'+mm(hi)
 function drawTotals(){
  if(!def.spans)return
  // A closes the fire line to the domestic line's tee-to-tee length.
  let A=null
  if(def.a){
   const full=lines[def.a.equals],fire=lines[def.a.line],v=value(def.a.line)
   const target=span(full,0,full.length-1,value(def.a.equals)),known=span(fire,0,fire.length-1,len=>len==='A'?0:v(len))
   if(!target.unknown&&!known.unknown)A=[target.lo-known.lo,target.hi-known.hi]
  }
  const resolve=line=>len=>len==='A'?A&&A.join('…'):value(line)(len)
  const out=def.spans.map(sp=>{
   const line=sp.line||'main',{lo,hi,unknown}=span(lines[line],sp.from,sp.to,resolve(line),sp.edges)
   return el('div',{className:'n-total'},el('span',{textContent:sp.label}),el('b',{textContent:range(lo,hi)+(unknown?' + L':'')}),
    sp.drawn?el('small',{textContent:'на чертеже '+sp.drawn+' мм, уточнить по месту'}):null)
  })
  if(def.a)out.push(el('div',{className:'n-total n-a'},el('span',{textContent:'Размер A, патрубок поз. 15'}),
   el('b',{textContent:A?range(...A):'—'}),
   el('small',{textContent:A?'чтобы пожарная линия совпала с хоз.-питьевой по оси тройников':'введите L обоих счётчиков — посчитаю A'})))
  totals.replaceChildren(el('h3',{textContent:'Длины по оси'}),...out,
   el('p',{className:'c-hint',textContent:'С учётом прокладок по '+GASKET+' мм на каждом стыке. Фильтр 200…230 мм — длина зависит от модели.'}))
 }
 const mainRows=rows('main')
 const out=[el('li',{className:'n-in',textContent:'↑ '+def.in})]
 for(const step of def.chain){
  if(typeof step==='string'){out.push(mainRows.shift());continue}
  for(const name of Object.keys(step))out.push(el('li',{className:'n-branch'},el('p',{textContent:name}),el('ol',{className:'n-list'},...rows(name))))
 }
 out.push(el('li',{className:'n-in',textContent:'→ '+def.out}))
 drawTotals()
 return [el('ol',{className:'n-list n-root'},...out),totals,
  el('p',{className:'c-hint',textContent:'Порядок элементов и длины — с листа альбома; при сомнении сверьте с вкладкой «Скан».'})]
}
