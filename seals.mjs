const sources = {
  material: ['ГОСТ 481-80 · табл. 1', 'https://www.gostrf.com/normadata/1/4294848/4294848087.pdf#page=5'],
  size: ['ГОСТ 15180-86 · табл. 3', 'https://sibrti.ru/wp-content/uploads/2023/08/gost_15180_86.pdf#page=3'],
  ridan: ['Ридан · фланцевое присоединение РПТО', 'https://ridan.ru/files/1811/1811865-katalog_rpto_ridan_2025.pdf#page=37'],
  gf: ['GF Piping Systems · стр. IV–118', 'https://www.gfps.com/content/dam/gfps/com/planning-fundamentals/en/gfps-planning-fundamentals-utility-en.pdf#page=118'],
  sylax: ['Ридан · монтаж SYLAX, стр. 54', 'https://ridan.ru/files/1759/1759555-Каталог%20Danfoss%20Запорно-регулирующая%202021.pdf#page=54']
}

// ГОСТ 15180-86, табл. 3, исполнение А: внутренний диаметр и наружные
// диаметры для PN 10, 16, 25, 40 соответственно. Значения в миллиметрах.
const sizes = {
  10:[14,45,45,45,45],15:[20,50,50,50,50],20:[25,60,60,60,60],
  25:[29,69,69,69,69],32:[38,81,81,81,81],40:[45,91,91,91,91],
  50:[57,106,106,106,106],65:[75,126,126,126,126],80:[87,141,141,141,141],
  100:[106,161,161,166,166],125:[132,191,191,191,191],150:[161,216,216,222,222],
  200:[216,271,271,282,288],250:[264,327,327,338,350],300:[318,376,382,398,415],
  350:[372,436,442,455,475],400:[421,487,495,515,543]
}
const series = [10,16,25,40]
const materialLimits = {
  water:{maxP:40,minT:0,maxT:450}, steam:{maxP:40,minT:0,maxT:450},
  air:{maxP:10,minT:-50,maxT:100}, inert:{maxP:40,minT:-50,maxT:450}
}
function number(value) {
  if(typeof value !== 'number' && typeof value !== 'string')return NaN
  const txt=String(value).trim().replace(',','.')
  return txt && /^[-+]?\d+(?:\.\d+)?$/.test(txt)?Number(txt):NaN
}
function response(state,title,detail,refs,parts=[]) {
  return {state,title,detail,refs,parts}
}
export function selectSeal(input) {
  if (input.joint==='sylax')
    return response('integral','Отдельная прокладка не устанавливается','Для SYLAX Ду 400–1200 руководство предусматривает монтаж между ответными фланцами без дополнительной прокладки. Количество отдельных прокладок на один затвор — 0.',['sylax'])
  const dn=number(input.dn),pn=number(input.pn),p=number(input.pressure),t=number(input.temp)
  if (![dn,p,t].every(Number.isFinite) || dn<=0 || p<=0 || !Number.isInteger(dn))
    return response('incomplete','Уточните исходные данные','Введите Ду, положительное рабочее давление в барах и температуру среды в °C.',[])
  if (input.material==='gf') {
    if (!['grooves','smooth'].includes(input.face) || !['drinking','water'].includes(input.medium))
      return response('unknown','Требуются данные о стойкости материала','Здесь доступны рекомендации GF для водяных линий с полимерным буртом. Для другой среды или поверхности проверьте таблицу химической стойкости производителя.',['gf'])
    if (t<=0 || t>40 || p>16)
      return response('outside','Условия вне проверенного диапазона','Для положительного давления этот подбор охватывает воду выше 0 и до 40 °C включительно, до 16 бар. При иных условиях нужен график давления и температуры конкретной системы.',['gf'])
    const flatLimit=dn>200?6:10
    const parts=[]
    if (input.face==='grooves' && p<=flatLimit)
      parts.push({name:'Плоское кольцо EPDM',description:'Бурт с канавками. При выбранном Ду рекомендация GF для этой формы ограничена '+flatLimit+' бар.'})
    parts.push({name:'Профильное кольцо EPDM',description:'Для бурта с канавками или без них. Рекомендация GF по давлению для формы кольца — до 16 бар.'})
    return response('candidate','Кандидаты для бурта GF','Для заказа нужны наружный диаметр трубы, SDR и размеры бурта. Проверьте допустимое давление всей системы при указанной температуре.'+(input.medium==='drinking'?' Для питьевой воды требуется исполнение с допуском для контакта с питьевой водой.':''),['gf'],parts)
  }
  if (input.material!=='steel' || input.face!=='B')
    return response('unknown','Нужна другая таблица исполнения','Для стальных фланцев в этом разделе приведена пара с соединительным выступом B и прокладкой исполнения А. Сверьте исполнение обеих поверхностей.',['ridan','size'])
  if (!Object.hasOwn(sizes,dn) || !series.includes(pn))
    return response('unknown','Размер вне внесённой таблицы','Выберите типоразмер из перечня или откройте таблицу 3 ГОСТ 15180-86.', ['size'])
  const limit=materialLimits[input.medium]
  if (!limit)
    return response('unknown','Нет подтверждённой строки для этой среды','Для питьевой воды нужен гигиенический допуск конкретной прокладки. Для другой среды — данные о химической стойкости и условиях её применения.', ['material'])
  if (p>limit.maxP || t<limit.minT || t>limit.maxT)
    return response('outside','Условия вне диапазона ПОН-Б','Для этой среды и гладкого соединения предел проверки по ГОСТ 481-80 — '+limit.maxP+' бар; температурный диапазон подбора '+limit.minT+'…'+limit.maxT+' °C.', ['material'])
  if(p>pn)
    return response('unknown','Проверьте давление соединения','Указанное рабочее давление выше номинального класса выбранного фланца. Для подбора требуются паспортные пределы давления при заданной температуре.', ['material','size'])
  const values=sizes[dn],dimensions=values[1+series.indexOf(pn)]+' × '+values[0]+' мм'
  return response('candidate','Материал и размеры прокладки','Ру использовано для выбора размеров. Допустимое рабочее давление самого фланца и арматуры при заданной температуре определяется отдельно по их паспортам.', ['size','material','ridan'],[
    {name:'ПОН-Б · исполнение А',dimensions,description:'Ду '+dn+' · Ру '+pn+' · наружный × внутренний диаметр. Область применения материала проверена для выбранной среды.'}
  ])
}

const choices = {
  joint:[['separate','Отдельная прокладка'],['sylax','Затвор SYLAX · Ду 400–1200']],
  material:[['steel','Стальные фланцы'],['gf','Полимерный бурт GF'],['other','Другое соединение']],
  medium:[['water','Пресная техническая вода'],['drinking','Питьевая вода'],['steam','Водяной пар'],['air','Воздух'],['inert','Сухой нейтральный или инертный газ'],['unknown','Другая среда']],
  steelFace:[['B','Оба фланца с выступом B'],['C','Другое исполнение / неизвестно']],
  gfFace:[['grooves','Бурт с канавками'],['smooth','Бурт без канавок'],['unknown','Неизвестно']]
}
function node(tag,text){const el=document.createElement(tag);if(text)el.textContent=text;return el}
function options(control,entries){control.replaceChildren(...entries.map(([value,label])=>new Option(label,value)))}

export function mountSeals(container) {
  const section=node('div');section.className='seal-workspace'
  const heading=node('h1','Подбор прокладки')
  const form=node('form'),result=node('section');form.className='seal-form';result.className='seal-result'
  result.setAttribute('aria-live','polite');form.addEventListener('submit',e=>e.preventDefault())
  const fields={},labels={}
  function field(key,title,entries,initial) {
    const label=node('label',title)
    const control=node(entries?'select':'input');control.name=key;control.setAttribute('aria-label',title)
    if(entries)options(control,entries)
    else {control.type='text';control.inputMode='decimal';control.autocomplete='off'}
    if(initial!==undefined)control.value=initial
    fields[key]=control;labels[key]=label;label.dataset.k=key;label.append(control);form.append(label)
  }
  field('joint','Узел',choices.joint)
  field('material','Материал соединения',choices.material)
  field('face','Поверхность',choices.steelFace)
  field('dn','Ду',Object.keys(sizes).map(x=>[x,x]),'200')
  field('pn','Ру по маркировке',series.map(x=>[x,x]),'16')
  field('medium','Рабочая среда',choices.medium)
  field('pressure','Рабочее давление, бар',null,'6')
  field('temp','Температура среды, °C',null,'20')
  function display() {
    const integral=fields.joint.value==='sylax',gf=fields.material.value==='gf'
    for(const [key,label] of Object.entries(labels))label.hidden=(integral && key!=='joint') || (gf && key==='pn')
    const data=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]))
    const match=selectSeal(data)
    result.replaceChildren(node('h2',match.title))
    for(const part of match.parts){
      const item=node('div');item.className='seal-part'
      item.append(node('h3',part.name))
      if(part.dimensions)item.append(node('strong',part.dimensions))
      item.append(node('p',part.description));result.append(item)
    }
    result.append(node('p',match.detail))
    if(match.refs.length){
      const refs=node('div');refs.className='seal-refs'
      for(const key of match.refs){const [label,url]=sources[key],a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';refs.append(a)}
      result.append(refs)
    }
  }
  form.addEventListener('input',event=>{
    if(event.target===fields.material)options(fields.face,fields.material.value==='gf'?choices.gfFace:choices.steelFace)
    display()
  })
  let lastContext=''
  container.addEventListener('flange-context',({detail})=>{
    const key=detail?.dn+'/'+detail?.pn
    if(key===lastContext)return
    lastContext=key
    for(const k of ['dn','pn'])if([...fields[k].options].some(o=>o.value===String(detail[k])))fields[k].value=String(detail[k])
    display()
  })
  section.append(heading,form,result);container.replaceChildren(section);display()
}
