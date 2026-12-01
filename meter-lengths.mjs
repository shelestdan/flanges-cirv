import {sheets} from './cirv-text.mjs'

// Table 1 was compared with the printed cells of each listed specification
// (keys are PDF page numbers, not printed sheet numbers). Its merged L₁ and
// L₂ cells are expanded below. An unlisted page never inherits these values.
const additionalTables=new Set([51,53,59,63,71,73,75,77,89,121,135,137,139,141,165,
  309,311,313,315,351,371,373,375,377,421])
const additionalRows=[[20,295,295],[25,295,225],[32,295,225],[40,295,185],[50,295,185]]

export function meterBranches(scheme){
  if(!scheme)return []
  const table=sheets[scheme.specPage]?.tables.find(t=>t.head.length===3&&
    t.head[1].includes('ПДС')&&t.head[1].includes('L₁')&&t.head[2].includes('ППС')&&t.head[2].includes('L₂'))
  const raw=table?.rows??(additionalTables.has(scheme.specPage)?additionalRows:[])
  const data=raw.map(row=>({dn:Number(row[0]),l1:Number(row[1]),l2:Number(row[2])}))
  const branch=(key,name,meters)=>({key,name,rows:data.filter(r=>meters.includes(r.dn))})
  // Drawing 20 restricts domestic meters to DN 20–40. Drawing 22 uses
  // a turbine meter & flow straightener on the fire line, outside Table 1.
  const domestic=scheme.page===20?scheme.meters.filter(d=>d<=40):scheme.meters
  const lines=scheme.layout==='single'?[branch('main','Счётчик',domestic)]:
    [branch('domestic','Хозяйственно-питьевая линия',domestic)]
  if(scheme.layout==='dual'&&scheme.page!==22)
    lines.push(branch('fire','Пожарно-резервная линия',scheme.fireMeters))
  return lines.filter(b=>b.rows.length)
}

export function threePartLength(row,meter){
  if(!row||![row.l1,row.l2,meter].every(n=>Number.isFinite(n)&&n>0))return null
  const length=row.l1+meter+row.l2
  return length<=Number.MAX_SAFE_INTEGER?length:null
}

const el=(tag,text)=>{const item=document.createElement(tag);if(text)item.textContent=text;return item}
const fmt=value=>value.toLocaleString('ru-RU',{maximumFractionDigits:8})
const remember=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
const recall=key=>{try{return localStorage.getItem(key)??''}catch{return ''}}

export function mountMeterLengths(scheme){
  const branches=meterBranches(scheme)
  if(!branches.length)return null
  const panel=el('details')
  panel.className='ml-panel'
  panel.append(el('summary','Размеры обвязки счётчика'))
  const reference=el('a','Таблица 1 · перечень, лист '+scheme.specSheet)
  reference.href='#library/'+scheme.specPage
  panel.append(el('p','Сумма длин трёх деталей по оси, без прокладок.'),reference)
  for(const branch of branches){
    const section=el('div'),select=el('select'),input=el('input')
    section.className='ml-branch'
    if(scheme.layout!=='single')section.append(el('h3',branch.name))
    const dnLabel=el('label','Диаметр счётчика, Ду')
    const lengthLabel=el('label','Монтажная длина L по паспорту, мм')
    const prefix='cirv-02a-meter:'+scheme.page+':'+branch.key+':'
    select.replaceChildren(...branch.rows.map(r=>new Option(String(r.dn),String(r.dn))))
    const storedDN=recall(prefix+'du')
    if(branch.rows.some(r=>String(r.dn)===storedDN))select.value=storedDN
    input.type='number';input.inputMode='decimal';input.min='0';input.step='any';input.placeholder='Введите длину'
    const values=el('p'),total=el('output')
    total.setAttribute('aria-live','polite')
    dnLabel.append(select);lengthLabel.append(input)
    const inputs=el('div')
    inputs.className='cirv-filters'
    inputs.append(dnLabel,lengthLabel)
    section.append(inputs,values,total);panel.append(section)
    function render(){
      const row=branch.rows.find(r=>String(r.dn)===select.value)
      values.textContent='ПДС L₁ = '+fmt(row.l1)+' мм. ППС L₂ = '+fmt(row.l2)+' мм.'
      const sum=threePartLength(row,input.valueAsNumber)
      const invalid=input.validity.badInput||input.value!==''&&sum===null
      input.setAttribute('aria-invalid',String(invalid))
      total.textContent=sum!==null?'L₁ + L + L₂ = '+fmt(row.l1)+' + '+fmt(input.valueAsNumber)+' + '+fmt(row.l2)+' = '+fmt(sum)+' мм':
        invalid?'Введите положительную монтажную длину в миллиметрах.':'Для расчёта суммы введите L.'
    }
    const restore=()=>{input.value=recall(prefix+select.value);render()}
    select.onchange=()=>{remember(prefix+'du',select.value);restore()}
    input.oninput=()=>{render();remember(prefix+select.value,input.getAttribute('aria-invalid')==='true'?'':input.value)}
    restore()
  }
  return panel
}
