// Digital ЦИРВ nodes: each scheme is a chain of modules read off the drawing, flowing from the inlet to the network.
// Row = 'kind pos length'. Names come from the transcribed specification (cirv-text) by position;
// L₁/L₂ come from its Табл. 1 for the chosen meter. A parallel block lists its lines by name.
export const nodes={
 16:['pipe 2 160','pipe 1 300','bend 3 125','valve 4 180','filter 12 200…230','pds - L1','meter 5-9 L','pps - L2','valve 4 180','check 10 230','out'],
 20:['pipe 2 160','pipe 1 300','bend 3 125','tee 11 125',{
   'Пожарно-резервная линия':['bend 3 125','valve 4 180','pds - L1','meter 5-9 L','pps - L2','pipe 15 A','evalve 13 230','bend 3 125'],
   'Хозяйственно-питьевая линия':['valve 4 180','filter 14 200…230','pds - L1','meter 5-8 L','pps - L2','valve 4 180']},
  'tee 11 125','bend 3 125','check 10 230','out'],
}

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
 out:'<path d="M10 28L18 40L26 28"/>',
}
function symbol(kind){
 const svg=document.createElementNS(NS,'svg')
 svg.setAttribute('viewBox','0 0 36 44');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','n-sym n-'+kind)
 svg.innerHTML=(shapes[kind]||'')+(kind==='evalve'?'<text x="31" y="15">M</text>':'')
 return svg
}
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(k=>k!=null));return n}
const label={pds:'Патрубок до счётчика (ПДС)',pps:'Патрубок после счётчика (ППС)',out:'В сеть объекта'}

// Meter sizes a position range offers, taken from item names like «Счётчик Ду 20 мм …».
function meterChoices(range,items){
 const [a,b=a]=range.split('-').map(Number)
 return items.filter(([p])=>Number(p)>=a&&Number(p)<=b).map(([pos,name])=>({pos,name,dn:Number(name.match(/Ду\s*(\d+)/)?.[1])})).filter(m=>m.dn)
}

export function renderNode(def,spec,state,rerender){
 const items=spec?.items||[]
 const table=spec?.tables.find(t=>/ПДС/.test(t.head.join()))?.rows||[]
 function rows(list,where){
  const meterKey=where
  const choices=list.map(r=>r.split(' ')).find(([k])=>k==='meter')
  const opts=choices?meterChoices(choices[1],items):[]
  const pick=opts.find(m=>m.dn===state[meterKey])||opts[opts.length-1]
  const dims=table.find(r=>Number(r[0])===pick?.dn)
  return list.map(r=>{
   const [kind,pos,len]=r.split(' ')
   let name=label[kind]||items.find(i=>i[0]===pos)?.[1]||'',length=len||''
   if(kind==='meter'){name=pick?.name||name;length='L — по паспорту счётчика'}
   if(len==='L1')length=dims?'L₁ = '+dims[1]+' мм':'L₁'
   if(len==='L2')length=dims?'L₂ = '+dims[2]+' мм':'L₂'
   if(len==='A')length='A — по месту'
   if(/^\d/.test(length))length+=' мм'
   const shownPos=kind==='meter'?pick?.pos:pos!=='-'?pos:''
   const row=el('li',{className:'n-row k-'+kind},symbol(kind),el('b',{className:'n-pos',textContent:shownPos||''}),
    el('span',{className:'n-name',textContent:name}),el('span',{className:'n-len',textContent:length}))
   if(kind!=='meter'||opts.length<2)return row
   const seg=el('div',{className:'seg seg-small n-meters'},...opts.map(m=>{
    const b=el('button',{type:'button',textContent:'Ду '+m.dn,className:m===pick?'active':''});b.setAttribute('aria-pressed',m===pick)
    b.onclick=()=>{state[meterKey]=m.dn;rerender()};return b}))
   return el('li',{className:'n-meter'},row,seg)
  })
 }
 // The main line keeps one meter size; each branch of a parallel block keeps its own.
 const main=def.filter(s=>typeof s==='string')
 const mainRows=rows(main,'main')
 const out=[el('li',{className:'n-in',textContent:'↑ Ввод'})]
 for(const step of def){
  if(typeof step==='string'){out.push(mainRows.shift());continue}
  for(const [name,list] of Object.entries(step))out.push(el('li',{className:'n-branch'},el('p',{textContent:name}),el('ol',{className:'n-list'},...rows(list,name))))
 }
 return [el('ol',{className:'n-list n-root'},...out),
  el('p',{className:'c-hint',textContent:'Размеры в мм — монтажные длины по оси, как на чертеже; со звёздочками на чертеже — уточнить по месту. Схема собрана из листа альбома; сверьте с вкладкой «Скан».'})]
}
