import { catalog } from './catalog.mjs'

const typeNames = {'01':'Плоский', '11':'Воротниковый'}
const measures = {
  D: ['Наружный диаметр', 'Между внешними краями через центр.'],
  D1: ['Окружность отверстий', 'Рулеткой: от ближнего края одного отверстия до дальнего края противоположного, минус диаметр отверстия.'],
  n: ['Число отверстий', 'Посчитайте все крепёжные отверстия по кругу.'],
  d: ['Диаметр отверстия', 'Измерьте одно крепёжное отверстие изнутри.']
}
const num = n=>String(n).replace('.',',')
const isPresent = v=>v!==undefined && v!==null && String(v).trim()!==''
function numeric(v) {
  const clean=String(v??'').trim()
  return /^\d+(?:[.,]\d+)?$/.test(clean) ? Number(clean.replace(',','.')) : NaN
}
function catalogNumber(row,key) {
  return numeric(String(row[key]??'').replace(/\s*<\*+>$/,''))
}
function rowText(r) { return typeNames[r.type]+' · Ду '+r.dn+' · Ру '+num(r.pn)+' · ряд '+r.series }

export function findByMeasures(values,tolerance=0) {
  const keys=Object.keys(measures).filter(k=>isPresent(values[k]))
  const empty={rows:[],incomplete:0,error:''}
  if(!keys.length) return empty
  if(!Number.isFinite(tolerance)||tolerance<0||isPresent(values.type)&&!typeNames[values.type]) return {...empty,error:'Проверьте параметры поиска.'}
  for(const key of keys){
    const value=numeric(values[key])
    if(!(value>0)||key==='n'&&!Number.isInteger(value))return {...empty,error:key==='n'?'Число отверстий должно быть целым и больше нуля.':'Введите положительное число в миллиметрах.'}
  }
  const rows=[]
  let incomplete=0
  for(const row of catalog){
    if(values.type && values.type!==row.type)continue
    let missing=false
    const fits=keys.every(key=>{
      const actual=catalogNumber(row,key)
      if(!Number.isFinite(actual)){missing=true;return true}
      // A four-hole version of these type 01 rows requires a separate agreement.
      if(key==='n'&&row.type==='01'&&row.n.includes('<**>')&&numeric(values.n)===4){missing=true;return true}
      return Math.abs(actual-numeric(values[key]))<=(key==='n'?0:tolerance)
    })
    if(fits){if(missing)incomplete++;else rows.push(row)}
  }
  return {rows,incomplete,error:''}
}
export function nextMeasure(rows,values) {
  if(rows.length<2)return null
  return ['n','D1','D','d','type'].find(k=>!isPresent(values[k])&&new Set(rows.map(r=>r[k])).size>1)??null
}
function make(tag,text,className){
  const node=document.createElement(tag)
  if(text!==undefined)node.textContent=text
  if(className)node.className=className
  return node
}
function action(text,callback,className){
  const b=make('button',text,className);b.type='button';b.onclick=callback;return b
}
function setOptions(el,entries,val){
  el.replaceChildren(...entries.map(([value,label])=>new Option(label,value)))
  el.value=String(val)
}
function showSketch(target,active){
  const colors=k=>k===active?'var(--measure-hot)':'#71847e'
  const points=Array.from({length:8},(_,i)=>{
    const a=2*Math.PI*i/8
    return `<circle cx="${130+68*Math.cos(a)}" cy="${95+68*Math.sin(a)}" r="6" fill="${active==='n'||active==='d'&&i===0?colors(active):'#f8faf8'}" stroke="#3a5b54"/>`
  }).join('')
  let lines=''
  if(active==='D')lines='<path d="M47 95v104m166-104v104M47 193h166m-166-4v8m166-8v8"/>'
  if(active==='D1')lines='<path d="M62 95h136m-136-5v10m136-10v10"/>'
  if(active==='d')lines='<path d="M192 95h12l18-20h17"/>'
  target.innerHTML=`<svg viewBox="0 0 260 207" role="img" aria-label="${measures[active][0]} — схема измерения"><circle cx="130" cy="95" r="83" fill="#dbe6df" stroke="${colors('D')}" stroke-width="2"/><circle cx="130" cy="95" r="48" fill="#f3f6f2" stroke="#70857e"/><circle cx="130" cy="95" r="68" fill="none" stroke="${colors('D1')}" stroke-dasharray="4 4"/>${points}<g stroke="var(--measure-hot)" fill="none" stroke-width="2">${lines}</g></svg>`
}
export function mountMeasure(container,openRow){
  container.classList.add('flange-tools')
  container.innerHTML=`<h1>Определить по замерам</h1><p class="ft-lead">Хватит двух-трёх размеров. Пустые поля пропускайте.</p>
    <div class="ft-measure-grid"><figure class="ft-measure-figure"><div data-sketch></div><figcaption></figcaption></figure>
    <div><div class="ft-measure-inputs"></div><div class="ft-filters"><label>Тип фланца<select data-type></select></label>
    <label>Погрешность замера<select data-tolerance><option value="2" selected>±2 мм · рулетка</option><option value="1">±1 мм · штангенциркуль</option><option value="0.5">±0,5 мм</option><option value="0">Точно по таблице</option></select></label></div></div></div>
    <div data-result class="ft-result" aria-live="polite"></div>`
  const $=sel=>container.querySelector(sel)
  const type=$('[data-type]'),matches=$('[data-result]'),tolerance=$('[data-tolerance]')
  setOptions(type,[['','Любой'],['01','Плоский · 01'],['11','Воротниковый · 11']],'')
  const controls={}
  const changeSketch=k=>{showSketch($('[data-sketch]'),k);$('figcaption').textContent=measures[k][1]}
  function read(){return Object.fromEntries(Object.entries(controls).map(([k,el])=>[k,el.value.trim()]))}
  for(const [key,[label]] of Object.entries(measures)){
    const outer=make('label'),name=make('span',label),unit=make('small',key==='n'?'шт.':'мм')
    const input=make('input');input.type='text';input.inputMode=key==='n'?'numeric':'decimal';input.autocomplete='off'
    input.placeholder='Напр. '+{D:'335',D1:'295',n:'8',d:'22'}[key];input.setAttribute('aria-label',label)
    input.onfocus=()=>changeSketch(key)
    input.oninput=()=>render();controls[key]=input
    const wrap=make('span',undefined,'ft-unit');wrap.append(input,unit);outer.append(name,wrap);$('.ft-measure-inputs').append(outer)
  }
  function render(limit=8){
    const input={...read(),type:type.value}
    const {rows,error,incomplete}=findByMeasures(input,Number(tolerance.value))
    matches.replaceChildren()
    const active=Object.values(controls).some(c=>c.value.trim())
    if(!active){
      matches.append(action('Попробовать на примере',()=>{
        controls.D.value='335';controls.D1.value='295';controls.d.value='22'
        changeSketch('n');render()
      }))
      return
    }
    if(error){matches.append(make('p',error));return}
    const heading=make('h2',rows.length?'Совпадений: '+rows.length:'Совпадений в каталоге нет')
    matches.append(heading)
    if(!rows.length)matches.append(make('p','Проверьте расстояние между центрами отверстий и погрешность замера.'))
    if(incomplete)matches.append(make('p','Для части вариантов требуется чертёж изделия: в таблице есть условные значения или пропуски.','ft-muted'))
    if(!rows.length)return
    const next=nextMeasure(rows,input)
    if(next){
      const prompt=make('div',undefined,'ft-ask')
      const msg=next==='type'?'Как выглядит ступица фланца?':{n:'Сколько крепёжных отверстий?',D1:'Какой диаметр окружности отверстий?',D:'Какой наружный диаметр?',d:'Какой диаметр одного отверстия?'}[next]
      prompt.append(make('strong',msg))
      const distinct=[...new Set(rows.map(r=>next==='type'?r.type:catalogNumber(r,next)).filter(v=>next==='type'||Number.isFinite(v)))]
      if(distinct.length<=6){
        const actions=make('div',undefined,'ft-buttons')
        for(const v of distinct.sort((a,b)=>a-b)){
          actions.append(action(next==='type'?(v==='01'?'Плоский, без воротника':'С коническим воротником'):num(v)+(next==='n'?' шт.':' мм'),()=>{
            if(next==='type')type.value=v
            else {controls[next].value=num(v);changeSketch(next)}
            render()
          }))
        }
        prompt.append(actions)
      }else prompt.append(action('Ввести размер',()=>controls[next].focus()))
      matches.append(prompt)
    }
    const list=make('div',undefined,'ft-candidates')
    for(const row of rows.slice(0,limit)){
      const b=action('',()=>openRow(row),'ft-candidate')
      b.append(make('b','Ду '+row.dn+' · Ру '+num(row.pn)),make('span',typeNames[row.type]+' · ряд '+row.series),make('span','→','ft-arrow'))
      b.setAttribute('aria-label','Открыть '+rowText(row));list.append(b)
    }
    matches.append(list)
    if(rows.length>limit)matches.append(action('Ещё '+Math.min(rows.length-limit,12)+' вариантов',()=>render(limit+12)))
    matches.append(make('p','Совпадение геометрии помогает определить типоразмер. Рабочее давление уточняется по маркировке и паспорту.','ft-muted'))
  }
  tolerance.onchange=type.onchange=()=>render()
  changeSketch('D');render()
}
