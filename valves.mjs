import {models, modelLabel, filterModels, flangeChoices, buildKit, checkFit, exportKit} from './valve-data.mjs'

import {catalog} from './catalog.mjs'

const format=n=>n.toLocaleString('ru-RU')
const byId=(root,id)=>root.querySelector('[data-v="'+id+'"]')

export function mountValves(container,openRow){
  container.innerHTML=`
    <h1>Арматура и комплект</h1>
    <section data-v="request" hidden aria-label="Переданные условия">
      <p data-v="requestTitle"></p>
      <button data-v="reset" type="button">Сбросить условия</button>
      <a href="#catalog">Вернуться к фланцу</a>
    </section>
    <div class="v-selectors">
      <label>Ду<select data-v="dn"><option value="">Все</option></select></label>
      <label>Модель или артикул<input data-v="query" type="search" placeholder="Например, 082X4413R" autocomplete="off"></label>
      <label>Вид арматуры<select data-v="kind"><option value="">Все виды</option><option value="butterfly">Дисковый затвор</option><option value="gate">Задвижка</option><option value="ball">Шаровой кран</option><option value="check">Обратный клапан</option></select></label>
      <label>Производитель<select data-v="brand"><option value="">Все производители</option><option value="ridan">Ридан</option><option value="avk">AVK</option><option value="hawle">Hawle</option></select></label>
    </div>
    <label>Арматура<select data-v="model"></select></label>
    <p data-v="empty" role="status" hidden></p>
    <article data-v="body">
      <div class="v-heading"><div><p data-v="code" class="eyebrow"></p><h2 data-v="title"></h2></div></div>
      <p data-v="context"></p>
      <dl class="v-data"><dt>Ответные фланцы</dt><dd data-v="flange"></dd><dt>Строительная длина</dt><dd data-v="length"></dd><dt>Уплотнение</dt><dd data-v="gasket"></dd></dl>
      <div class="v-flanges" data-v="gotoFlange" hidden><label>Карточка фланца по ГОСТ<select data-v="flangeRow"></select></label><p>Ряд сверьте по чертежу трубы и фактическим размерам.</p><button type="button" data-v="openFlange">Открыть размеры</button></div>
      <details class="v-fit"><summary>Проверить замеры и условия работы</summary>
        <div class="v-inputs">
          <label>Между плоскостями корпуса, мм<input data-v="gap" type="number" step="any" min="0.001"></label>
          <label data-v="boreLabel">Внутренний Ø фланца, мм<input data-v="bore" type="number" step="any" min="0.001"></label>
          <label>Рабочее давление, бар<input data-v="pressure" type="number" step="any" min="0"></label>
          <label>Температура среды, °C<input data-v="temp" type="number" step="any"></label>
          <label>Среда<select data-v="medium"><option value="">Выберите</option><option value="вода">Вода</option><option value="гликоль до 50 %">Раствор гликоля до 50 %</option><option value="другая">Другая среда</option></select></label>
        </div><ul class="v-checks" data-v="checks" aria-live="polite"></ul>
      </details>
      <section class="v-order"><div class="v-heading"><h3>Ведомость на заказ</h3><label>Арматура, шт.<input data-v="count" type="number" min="1" max="100000" step="1" value="1"></label></div>
        <p>На каждый узел учтены два ответных фланца. Укажите общий остаток на объекте.</p>
        <div class="v-stock" data-v="stock"></div>
        <p data-v="error" role="status"></p>
        <div class="actions"><button type="button" data-v="copy">Скопировать ведомость</button><button type="button" data-v="csv">Скачать CSV</button></div>
      </section>
      <details><summary>Документы производителя</summary><div data-v="sources" class="v-sources"></div></details>
    </article>
    <style>
    .v-selectors,.v-inputs,.v-heading{display:flex;flex-wrap:wrap;gap:12px;align-items:end}
    .v-selectors>label:first-child{flex:0 1 110px}.v-selectors>label:nth-child(2){flex:2 1 180px}.v-selectors>label:last-child{flex:1 1 160px}
    .v-selectors~label,.v-selectors label,.v-inputs label,.v-heading label{display:grid;gap:5px}
    .v-selectors~label{margin:12px 0 16px}.v-selectors select,.v-selectors input,.v-selectors~label select,.v-inputs select,.v-inputs input{width:100%;margin:0;min-width:0}
    .v-heading{justify-content:space-between}.v-heading h3{margin:0}.v-heading label{max-width:125px}
    .v-data{display:grid;grid-template-columns:minmax(125px,0.6fr) 2fr;gap:0;margin:16px 0}.v-data dt,.v-data dd{padding:9px 0;border-top:1px solid #d5dedb;margin:0}.v-data dd{font-weight:550}
    .v-inputs{margin:16px 0}.v-inputs label{flex:1 1 155px}.v-checks{padding-left:21px}.v-checks li{margin:8px 0}.v-checks li[data-status=conflict]{color:#983a26;font-weight:650}
    .v-flanges{padding:10px 0}.v-flanges label{display:grid;gap:4px}.v-flanges select{max-width:100%}.v-flanges p{margin:5px 0 8px;font-size:14px}.v-order{margin-top:24px}.v-stock-row{padding:10px 0;border-top:1px solid #d5dedb;display:grid;grid-template-columns:minmax(125px,1fr) repeat(4, minmax(54px,auto));align-items:center;gap:12px}
    .v-stock-row label,.v-stock-row span{display:grid;font-size:12px;color:#425962;font-weight:450}.v-stock-row strong,.v-stock-row output{font-size:16px;font-variant-numeric:tabular-nums;color:#183d46}.v-stock-row input{width:74px;padding:4px 8px;min-height:40px}.v-sources a{display:inline-block;margin:8px 14px 0 0}
    @media(max-width:600px){.v-stock-row{grid-template-columns:repeat(4,1fr);gap:6px}.v-stock-row>b{grid-column:1/-1}.v-stock-row input{width:100%}.v-data{display:block}.v-data dd{padding:0 0 8px;border:0}.v-data dt{padding:8px 0 2px;color:#425962;font-size:13px}}
    </style>`
  const el=id=>byId(container,id)
  let model=models.find(m=>m.id==='082X4413R'),items=[],checks=[]
  let request=null
  const onHand=new Map()
  function setRequest(value){
    request=value
    model=request?undefined:models.find(m=>m.id==='082X4413R')
    items=[];checks=[]
    for(const key of ['query','kind','brand','gap','bore','temp','medium'])el(key).value=''
    el('count').value='1'
    el('pressure').value=request?.bar??''
    el('pressure').closest('details').open=!!request
    el('request').hidden=!request
    el('requestTitle').textContent=request?'Исходный запрос: Ду '+request.dn+'. Рабочее давление '+String(request.bar).replace('.',',')+' бар.':''
    updateList()
  }
  container.addEventListener('working-conditions',({detail})=>{
    if(!detail||!Number.isSafeInteger(detail.dn)||detail.dn<=0||!Number.isFinite(detail.bar)||detail.bar<=0)return
    setRequest(detail)
  })
  el('reset').onclick=()=>setRequest(null)
  function updateList(){
    const available=filterModels(el('query').value).filter(m=>!el('brand').value||(m.manufacturer??m.family)===el('brand').value)
      .filter(m=>!el('kind').value||(m.kind??(m.family==='hawle'?'gate':'butterfly'))===el('kind').value)
    const candidates=available.filter(m=>!request||m.dn===request.dn).filter(m=>!el('dn').value||m.dn===Number(el('dn').value))
    const previous=model?.id
    model=candidates.find(m=>m.id===previous)||(request?undefined:candidates[0])
    const choices=candidates.map(m=>new Option(modelLabel(m),m.id))
    if(request){
      const placeholder=new Option('Выберите модель','')
      placeholder.disabled=true
      choices.unshift(placeholder)
    }
    el('model').replaceChildren(...choices)
    el('model').value=model?.id??''
    el('model').disabled=!candidates.length
    el('empty').hidden=!!model
    el('empty').textContent=request?(candidates.length?'Выберите арматуру нужного исполнения для проверки условий.':
      'С такими параметрами поиска нет моделей Ду '+request.dn+'.'):'Такой модели в каталоге пока нет. Попробуйте название серии или выберите другого производителя.'
    el('body').hidden=!model
    if(model){el('model').value=model.id;renderModel()}
  }
  function renderModel(){
    el('title').textContent=model.name
    el('code').textContent='Ду '+model.dn+' · PN '+model.pn+(model.art?' · '+model.art:'')
    el('context').textContent=model.context;el('flange').textContent=model.flange
    el('gasket').textContent=model.gasket;el('length').textContent=model.length+' мм'
    const choices=flangeChoices(model,catalog)
    el('gotoFlange').hidden=!choices.length || typeof openRow!=='function'
    const options=choices.map((r,i)=>new Option('Тип '+r.type+' · ряд '+r.series+' · Ø '+r.D+' мм · проход '+(r['dв']||r.d1)+' мм',String(i)))
    if(choices.length!==1)options.unshift(new Option('Выберите тип и размерный ряд',''))
    el('flangeRow').replaceChildren(...options)
    el('openFlange').disabled=el('flangeRow').value===''
    el('flangeRow').onchange=()=>{el('openFlange').disabled=el('flangeRow').value===''}
    el('openFlange').onclick=()=>{if(el('flangeRow').value!=='')openRow(choices[Number(el('flangeRow').value)])}
    el('boreLabel').hidden=model.family==='hawle'||!!model.kind
    el('sources').replaceChildren(...model.references.map(ref=>{
      const a=document.createElement('a');a.textContent=ref.title;a.href=ref.url;a.target='_blank';a.rel='noopener';return a
    }))
    const stock=onHand.get(model.id)||{}
    el('stock').replaceChildren(...model.parts.map(p=>{
      const line=document.createElement('div');line.className='v-stock-row';line.dataset.key=p.key
      line.innerHTML='<b></b><span>На одну<strong></strong></span><span>Всего<strong></strong></span><label>Есть, шт.<input type="number" step="1" min="0"></label><span>Заказать<output></output></span>'
      line.querySelector('b').textContent=p.name;line.querySelector('strong').textContent=p.per
      const input=line.querySelector('input');input.setAttribute('aria-label','Есть на объекте: '+p.name);input.value=stock[p.key]??0
      return line
    }))
    updateFit()
  }
  function updateOrder(){
    if(!model)return
    const stock={}
    try{
      const lines=[...el('stock').children]
      for(const line of lines){
        const input=line.querySelector('input')
        stock[line.dataset.key]=input.value===''&&!input.validity.badInput?0:input.valueAsNumber
      }
      items=buildKit(model,el('count').valueAsNumber,stock);onHand.set(model.id,stock)
      for(const [i,p] of items.entries()){
        lines[i].querySelectorAll('strong')[1].textContent=format(p.total)
        lines[i].querySelector('output').textContent=format(p.order)+' шт.'
      }
      el('error').textContent=checks.some(c=>c.status==='conflict'||c.status==='invalid')?'Проверьте расхождения в разделе замеров перед выгрузкой.':''
    }catch(error){
      items=[];el('error').textContent=error.message
      for(const line of el('stock').children){line.querySelectorAll('strong')[1].textContent='—';line.querySelector('output').textContent='—'}
    }
    el('copy').disabled=el('csv').disabled=!items.length||checks.some(c=>c.status==='conflict'||c.status==='invalid')
  }
  function updateFit(){
    if(!model)return
    const values={medium:el('medium').value},invalid=[]
    for(const [field,key] of [['length','gap'],['bore','bore'],['pressure','pressure'],['temp','temp']]){
      if(field==='bore'&&el('boreLabel').hidden)continue
      const input=el(key)
      if(!input.validity.valid)invalid.push({status:'invalid',text:'Проверьте значение в поле «'+input.closest('label').textContent.trim()+'».'})
      else if(input.value!=='')values[field]=input.valueAsNumber
    }
    checks=[...invalid,...checkFit(model,values)]
    const prefixes={conflict:'Расхождение',unknown:'Уточнить',ok:'По каталогу',invalid:'Ошибка ввода'}
    el('checks').replaceChildren(...checks.map(c=>{
      const li=document.createElement('li');li.dataset.status=c.status;li.textContent=prefixes[c.status]+'. '+c.text;return li
    }))
    updateOrder()
  }
  el('dn').append(...[...new Set(models.map(m=>m.dn))].sort((a,b)=>a-b).map(v=>new Option('Ду '+v,v)))
  // Follow the last flange the fitter opened, but only when it changes, so a manual choice here sticks.
  let lastContext=''
  container.addEventListener('flange-context',({detail})=>{
    const key=String(detail?.dn)
    if(key===lastContext)return
    lastContext=key
    if(models.some(m=>m.dn===detail.dn)){el('dn').value=key;updateList()}
  })
  el('query').oninput=updateList;el('dn').onchange=el('brand').onchange=el('kind').onchange=updateList
  el('model').onchange=()=>{model=models.find(m=>m.id===el('model').value);el('empty').hidden=true;el('body').hidden=false;renderModel()}
  for(const key of ['gap','bore','pressure','temp','medium'])el(key).oninput=updateFit
  el('count').oninput=el('stock').oninput=updateOrder
  function report(csv){
    const summary=checks.map(c=>c.text).join(' ')
    const lines=exportKit(model,el('count').valueAsNumber,items,csv)
    return summary?lines+'\r\n'+(csv?'"Условия";"'+summary.replaceAll('"','""')+'"':'Условия: '+summary):lines
  }
  el('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(report(false));el('error').textContent='Ведомость скопирована.'}
    catch{el('error').textContent='Браузер ограничил копирование. Скачайте ведомость в CSV.'}
  }
  el('csv').onclick=()=>{
    const url=URL.createObjectURL(new Blob(['\uFEFF',report(true)],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='Комплект '+model.id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
  }
  updateList()
}
