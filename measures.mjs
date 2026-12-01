import { catalog, diameters, pressures, selectRow } from './catalog.mjs'

const typeNames = {'01':'Плоский', '11':'Воротниковый'}
const measures = {
  D: ['Наружный диаметр', 'Между внешними краями через центр.'],
  D1: ['Окружность отверстий', 'Рулеткой: от ближнего края одного отверстия до дальнего края противоположного, минус диаметр отверстия.'],
  n: ['Число отверстий', 'Посчитайте все крепёжные отверстия по кругу.'],
  d: ['Диаметр отверстия', 'Измерьте одно крепёжное отверстие изнутри.']
}
const fieldNames = {
  type:'Тип фланца', dn:'Номинальный диаметр (Ду)', pn:'Номинальное давление (Ру)', series:'Размерный ряд',
  D:'Наружный диаметр D', D1:'Диаметр окружности отверстий D₁', n:'Крепёжные отверстия n', d:'Диаметр отверстия d',
  bolt:'Резьба крепежа', bore:'Внутренний диаметр', b:'Толщина фланца b', H:'Общая высота H', H1:'Размер H₁',
  Dm:'Диаметр основания воротника', Dn:'Диаметр шейки', D2:'Диаметр выступа B', h:'Высота выступа B',
  c1:'Размер c₁', mass:'Макс. расчётная масса'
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
function valueOf(row,key){
  return key==='bore'?row[row.type==='01'?'dв':'d1']:row[key]
}
function valueLabel(row,key) {
  const raw=valueOf(row,key)
  if(raw===undefined||raw==='-')return '—'
  if(raw==='')return 'Нет данных'
  if(raw==='<*>')return 'По заказу'
  if(key==='type')return typeNames[raw]+' '+raw
  const val=String(raw).replace(/ <(\*+)>/g,' $1').replace(/(\d) (?=\d)/g,'$1 / ')
  if(key==='n')return val+' шт.'
  if(key==='mass')return val+' кг'
  return ['dn','pn','series','bolt'].includes(key)?num(val):val+' мм'
}
export function compareRows(a,b) {
  return Object.keys(fieldNames).filter(k=>valueOf(a,k)!==undefined||valueOf(b,k)!==undefined).map(key=>{
    const v1=valueOf(a,key),v2=valueOf(b,key)
    const clean=v=>String(v??'').replace(/ <\*+>$/,'')
    const n1=numeric(clean(v1)),n2=numeric(clean(v2))
    const missing=v=>v===''||v==='<*>'||v==='-'||v===undefined
    const differentNotes=String(v1).match(/ <\*+>$/)?.[0]!==String(v2).match(/ <\*+>$/)?.[0]
    const equal=!differentNotes&&(v1===v2||Number.isFinite(n1)&&n1===n2)
    return {key,label:fieldNames[key],a:valueLabel(a,key),b:valueLabel(b,key),status:missing(v1)||missing(v2)?'unknown':equal?'same':'different'}
  })
}
// Keep conversion and equality exact for decimals printed in drawings (1 in = 25.4 mm).
function normalDecimal(raw, inches=false){
  const text=String(raw??'').trim().replace(',','.')
  if(text.length>32||!/^\d+(?:\.\d+)?$/.test(text))return null
  const [whole,fraction='']=text.split('.')
  const digits=BigInt(whole+fraction)*(inches?254n:1n)
  if(digits===0n)return null
  const scale=fraction.length+(inches?1:0)
  const padded=digits.toString().padStart(scale+1,'0')
  if(!scale)return padded
  return (padded.slice(0,-scale)+'.'+padded.slice(-scale)).replace(/0+$/,'').replace(/\.$/,'')
}
export function comparePassport(row,inputs,unit='mm'){
  return Object.keys(measures).map(key=>{
    const raw=inputs[key],a=valueLabel(row,key)
    const result={key,label:fieldNames[key],a,b:'Не указано',status:'unknown'}
    if(!isPresent(raw))return result
    const converted=normalDecimal(raw,unit==='in'&&key!=='n')
    if(!converted||key==='n'&&converted.includes('.'))return {...result,b:'Проверьте ввод',status:'invalid'}
    const expected=normalDecimal(String(row[key]??'').replace(/ <\*+>$/,''))
    const value=num(converted)+(key==='n'?' шт.':' мм')
    const status=expected===null?'unknown':expected===converted?'same':'different'
    return {...result,b:value,status}
  })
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
function selector(label,key){
  const outer=make('label'),select=make('select')
  select.dataset.field=key;select.setAttribute('aria-label',label);outer.append(make('span',label),select)
  return [outer,select]
}
export function mountCompare(container,openRow) {
  container.classList.add('flange-tools')
  container.innerHTML=`<h1>Сравнить фланцы</h1><p class="ft-lead">Выберите исходный фланец и вариант для замены.</p>
    <div class="ft-pair"></div><div class="ft-result"><h2>Сравнение размеров</h2>
    <p data-summary aria-live="polite"></p><label class="ft-check"><input type="checkbox" checked>Только различия и неполные данные</label>
    <div data-table></div><p class="ft-muted">Размеры сверяются по ГОСТ 33259-2015. Исполнение поверхности, материал, температуру и допустимое давление соединения проверяют отдельно.</p></div>`
  const $=sel=>container.querySelector(sel)
  const refreshers=[]
  const passport={name:'',standard:'',unit:'mm'}
  let manual=false
  const emptySide={type:'',dn:null,pn:null,series:null}
  const sides=[{type:'01',dn:200,pn:10,series:1},{...emptySide}]
  function getRow(s){return selectRow(s.type,s.dn,s.pn,s.series)}
  for(const [index,state] of sides.entries()){
    const group=make('fieldset',undefined,'ft-side')
    group.append(make('legend',index===0?'Исходный фланец':'Вариант для замены'))
    const grid=make('div',undefined,'ft-side-grid'),fields={}
    const open=action('Открыть карточку',()=>openRow(getRow(state)),'ft-open')
    function refresh(){
      setOptions(fields.type,Object.entries(typeNames),state.type)
      const ds=diameters(state.type)
      setOptions(fields.dn,ds.map(v=>[v,num(v)]),state.dn)
      const ps=pressures(state.type,state.dn)
      setOptions(fields.pn,ps.map(v=>[v,num(v)]),state.pn)
      const rs=[1,2].filter(v=>selectRow(state.type,state.dn,state.pn,v))
      if(rs.length===1)state.series=rs[0]
      setOptions(fields.series,rs.map(v=>[v,'Ряд '+v]),state.series)
      for(const [key,available] of [['type',Object.keys(typeNames)],['dn',ds],['pn',ps],['series',rs]]){
        if(!available.includes(state[key])){
          fields[key].add(new Option('Выберите','',true,true),0)
          fields[key].options[0].disabled=true
        }
      }
      fields.dn.disabled=!typeNames[state.type]
      fields.pn.disabled=!ds.includes(state.dn)
      fields.series.disabled=rs.length<2
      open.disabled=!getRow(state)
    }
    for(const [key,label] of [['type','Тип'],['dn','Ду'],['pn','Ру'],['series','Ряд']]){
      const [outer,select]=selector(label,key);fields[key]=select
      select.onchange=()=>{
        state[key]=key==='type'?select.value:Number(select.value)
        refresh();draw()
      }
      grid.append(outer)
    }
    if(index===1){
      const [sourceLabel,source]=selector('Источник размеров','source')
      sourceLabel.className='ft-mode'
      setOptions(source,[['catalog','Каталог ГОСТ'],['passport','Размеры из паспорта']],'catalog')
      const pane=make('div',undefined,'ft-passport'),inputs=make('div',undefined,'ft-side-grid')
      pane.hidden=true
      function textField(key,label,placeholder,parent){
        const field=make('label'),input=make('input')
        field.append(make('span',label),input);parent.append(field)
        input.type='text';input.dataset.passport=key;input.setAttribute('aria-label',label)
        input.placeholder=placeholder;input.maxLength=key in measures?32:90
        if(key in measures)input.inputMode=key==='n'?'numeric':'decimal'
        input.oninput=()=>{passport[key]=input.value;draw()}
        return field
      }
      textField('standard','Стандарт','Например, EN 1092-1',pane)
      textField('name','Обозначение изделия','Модель или артикул',pane)
      const [unitLabel,unit]=selector('Размеры в паспорте','unit')
      setOptions(unit,[['mm','Миллиметры'],['in','Дюймы']],'mm')
      unit.onchange=()=>{passport.unit=unit.value;draw()}
      pane.append(unitLabel,inputs)
      for(const [key,[name]] of Object.entries(measures))textField(key,key==='n'?'Число отверстий, шт.':name,'',inputs)
      source.onchange=()=>{
        manual=source.value==='passport';pane.hidden=!manual;grid.hidden=open.hidden=manual
        draw()
      }
      group.append(sourceLabel,pane)
    }
    group.append(grid,open);$('.ft-pair').append(group);refreshers.push(refresh);refresh()
  }
  function draw(){
    const a=getRow(sides[0]),b=getRow(sides[1])
    const target=$('[data-table]');target.replaceChildren()
    const summary=$('[data-summary]')
    if(!a||!manual&&!b){
      summary.textContent=!a?'Укажите параметры исходного фланца.':'Выберите фланец для замены или укажите размеры из паспорта.'
      return
    }
    if(manual&&!Object.keys(measures).some(k=>isPresent(passport[k]))){
      summary.textContent='Введите известные размеры из паспорта изделия.'
      return
    }
    const records=manual?comparePassport(a,passport,passport.unit):compareRows(a,b)
    const fastening=records.filter(r=>['D1','n','d'].includes(r.key))
    const different=fastening.filter(r=>r.status==='different')
    if(manual){
      const same=records.filter(r=>r.status==='same').length
      const invalid=records.some(r=>r.status==='invalid')
      const differs=records.filter(r=>r.status==='different').length
      const missing=records.filter(r=>r.status==='unknown').length
      summary.textContent=invalid?'Проверьте значения: нужны положительные размеры и целое число отверстий.':
        ['Совпадают: '+same+' из 4',differs?'различаются: '+differs:'',missing?'нет данных: '+missing:''].filter(Boolean).join(' · ')
      for(const r of records)$('[data-passport="'+r.key+'"]').setAttribute('aria-invalid',r.status==='invalid')
    }
    else if(different.length)summary.textContent='Сверловка различается: '+different.map(r=>r.label+' ('+r.a+' / '+r.b+')').join(', ')+'.'
    else if(fastening.some(r=>r.status==='unknown'))summary.textContent='Для проверки сверловки нужны недостающие размеры.'
    else summary.textContent='Окружность, число и диаметр отверстий совпадают.'
    const recordsToShow=$('.ft-check input').checked?records.filter(r=>r.status!=='same'):records
    if(!recordsToShow.length){target.append(make('p',manual?'Четыре введённых размера совпадают с табличными.':'Все приведённые параметры совпадают.'));return}
    const table=make('table',undefined,'ft-table'),head=table.createTHead().insertRow()
    for(const label of ['Параметр','Исходный',manual?[passport.standard.trim(),passport.name.trim()].filter(Boolean).join(' · ')||'По паспорту':'Замена']){
      const th=make('th',label);th.scope='col';head.append(th)
    }
    const body=table.createTBody()
    for(const field of recordsToShow){
      const tr=body.insertRow(),th=make('th',field.label)
      th.scope='row';tr.append(th)
      tr.insertCell().textContent=field.a;tr.insertCell().textContent=field.b
      tr.dataset.status=field.status
    }
    target.append(table)
    if(recordsToShow.some(field=>field.status==='unknown'))target.append(make('p',manual?'Введите недостающие паспортные размеры, чтобы дополнить сравнение.':'Прочерк — параметр отсутствует для выбранного варианта. «Нет данных» — пустая ячейка источника.','ft-muted'))
    if(recordsToShow.some(field=>[field.a,field.b].some(v=>v.includes('*'))))target.append(make('p','Звёздочки обозначают примечания стандарта. Откройте карточку соответствующего фланца для подробностей.','ft-muted'))
  }
  container.addEventListener('compare-flange',({detail})=>{
    const source=detail?.source??detail
    if(!source||!getRow(source))return
    const replacement=detail?.replacement
    const pair=[source,replacement&&getRow(replacement)?replacement:emptySide]
    pair.forEach(({type,dn,pn,series},i)=>{
      Object.assign(sides[i],{type,dn,pn,series})
      refreshers[i]()
    })
    const mode=$('[data-field=source]')
    mode.value='catalog'
    mode.dispatchEvent(new Event('change'))
  })
  $('.ft-check input').onchange=draw
  draw()
}
