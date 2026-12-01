import {extraModels} from './valves-extra.mjs'
const ridanPDF='https://ridan.ru/files/1843/1843542-rche1607_katalog_truboprovodnaia_armatura.pdf'
const avkPDF='https://www.avkvalves.eu/-/media/websites/local-websites/avk-international/files/downloads/mounting-instructions/820_mi.pdf'
const hawlePDF='https://www.hawle.com/Product-Assets/Print/Hawle_Catalogue_Chapters/EN/hawle_water_catalogue_a_en.pdf'
const hawleGaskets='https://www.hawle.com/Product-Assets/Print/Hawle_Catalogue_Chapters/EN/water_catalogue_m_en.pdf#page=25'
const part=(key,name,per)=>({key,name,per})
const sources=(pdf,items)=>items.map(([page,title])=>({title,url:pdf+'#page='+page}))

// Ридан RC.HE.16.07: таблица 04.16 (с. 85), размеры (с. 94), крепёж (с. 97).
const ridan=[
 [100,52,16,'140.50',8],[125,56,16,'150.50',8],[150,56,20,'160.55',8],
 [200,60,20,'160.55',12],[250,68,24,'190.60',12],[300,78,24,'200.65',12],
 [350,78,24,'210.70',16],[400,102,27,'250.75',16],[500,127,30,'290.85',20],[600,154,33,'330.95',20]
].map(([dn,length,thread,stud,n],i)=>{
 const art='082X'+(4410+i)+'R'
 const types=dn===150?'01':dn>=200?'11':'01 или 11'
 const flange='Ду '+dn+', Ру 16, тип '+types+', исполнение B, ГОСТ 33259-2015'
 return {id:art,name:'Ридан ЗДМ 04.16.'+dn,art,dn,pn:16,length,family:'ridan',flange,types:types.split(' или '),boltCount:n,thread,
   gasket:'Седловое уплотнение EPDM. Дополнительные прокладки при монтаже не применяются.',
   context:'Дисковый затвор с центрирующими проушинами и ручным редуктором.',
   parts:[part('flange','Ответный фланец '+flange,2),part('stud','Шпилька А М'+thread+'×'+stud+' Ст.35',n),part('nut','Гайка М'+thread,2*n),part('washer','Шайба '+thread,2*n)],
   references:sources(ridanPDF,[[87,'Модель и среда'],[96,'Размеры корпуса'],[98,'График давления'],[99,'Ответные фланцы и крепёж'],[100,'Монтаж и уплотнение']])}
})

// AVK 820 MI rev. D: исполнения с однозначным крепежом A/C, табл. 11.
const avk=[]
const avkRows=[
 [50,43,35,53,68,4,4,16,110,16,110,8,8,16,30,16,30],
 [80,46,74,83,104,8,8,16,120,16,120,16,16,16,40,16,40],
 [100,52,93,103,126,8,8,16,120,16,120,16,16,16,40,16,40],
 [125,56,119,128,154,8,8,16,130,16,130,16,16,16,50,16,50],
 [150,56,147,153,174,8,8,20,140,20,140,16,16,20,50,20,50],
 [200,60,198,202,226,8,12,20,150,20,150,16,24,20,50,20,50],
 [250,68,247,253,277,12,12,20,160,24,170,24,24,20,60,24,60],
 [300,78,297,303,328,12,12,20,170,24,180,24,24,20,60,24,60],
 [350,78,340,345,370,16,16,20,170,24,190,32,32,20,60,24,60],
 [400,102,384,395,421,16,16,24,200,27,220,32,32,24,70,27,80]
]
for(const [dn,length,min,opt,max,wn10,wn16,wm10,wl10,wm16,wl16,ln10,ln16,lm10,ll10,lm16,ll16] of avkRows){
 for(const [style,pn,n,m,l] of [
   ['wafer',10,wn10,wm10,wl10],['wafer',16,wn16,wm16,wl16],['lug',10,ln10,lm10,ll10],['lug',16,ln16,lm16,ll16]]){
   const flange='Ду '+dn+', сверловка DIN PN '+pn
   const parts=[part('flange','Ответный фланец '+flange,2),part('bolt','Болт М'+m+'×'+l,n)]
   if(style==='wafer')parts.push(part('nut','Гайка М'+m,n))
   avk.push({id:'820-'+style+'-'+dn+'-'+pn,name:'AVK 820 '+(style==='lug'?'Lug':'Wafer'),family:'avk',dn,pn,length,flange,bore:[min,opt,max],parts,
    gasket:'Монтаж между двумя фланцами без дополнительных прокладок.',
    context:style==='lug'?'Резьбовые проушины. Болты вворачиваются с каждой стороны.':'Сквозное крепление. Один болт и гайка на каждое отверстие.',
    references:sources(avkPDF,[[2,'Требования к монтажу'],[3,'Пределы внутреннего диаметра'],[4,'Крепёж и длина корпуса']])})
 }
}

const hawle=[['4000E1+',230],['4700E1+',400]].map(([model,length])=>{
 const flange='Ду 200, PN 16, EN 1092-2'
 return {id:model,name:'Hawle '+model,art:model,dn:200,pn:16,length,family:'hawle',flange,
  context:'Клиновая задвижка. '+(length===230?'Короткая серия EN 558 GR 14.':'Длинная серия EN 558 GR 15.'),
  gasket:'Для исполнения PN 16 — плоская прокладка Hawle 3390 PN 16 по заказу. Уточните материал для рабочей среды и температуры.',
  parts:[part('flange','Ответный фланец '+flange,2),part('gasket','Плоская прокладка Hawle 3390, Ду 200, 6 мм, PN 16 по заказу',2),part('bolt','Крепёж М20 — длина и исполнение по сборочному чертежу',24)],
  references:[...sources(hawlePDF,[[39,'Исполнения задвижки'],[40,'Размеры, сверловка и строительная длина']]),{title:'Прокладки 3390 и 3470',url:hawleGaskets}]}
})
export const models=[...ridan,...avk,...hawle,...extraModels]
export function modelLabel(m){return m.name+' · Ду '+m.dn+' · PN '+m.pn+(m.art && (m.manufacturer??m.family)==='ridan'?' · '+m.art:'')}
export function filterModels(query){
 const norm=s=>s.toLowerCase().replace(/х/g,'x').replace(/[,·]/g,' ').replace(/\s+/g,' ').trim()
 const words=norm(query).split(' ')
 return models.filter(m=>words.every(w=>norm(modelLabel(m)+' '+m.context+' '+(m.manufacturer??m.family)).includes(w)))
}
export function buildKit(m,count,stock={}){
 if(!Number.isSafeInteger(count)||count<1||count>100000)throw Error('Введите целое количество арматуры от 1 до 100 000.')
 return m.parts.map(p=>{
   const available=stock[p.key]??0
   if(!Number.isSafeInteger(available)||available<0)throw Error('Остатки указывают целыми числами от нуля.')
   const total=p.per*count
   return {...p,total,available,order:Math.max(0,total-available)}
 })
}
const num=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
export function checkFit(m,values){
 const result=[]
 const add=(key,status,text,extra={})=>result.push({key,status,text,...extra})
 const {length,bore,pressure,temp,medium}=values
 if(Number.isFinite(length)){
   const delta=m.length-length
   add('length',delta===0?'ok':'conflict',delta===0?'Строительная длина совпадает: '+m.length+' мм.':'Корпус '+(delta>0?'длиннее':'короче')+' измеренного промежутка на '+num(Math.abs(delta))+' мм. Размер корпуса '+m.length+' мм. Сравнение по плоскостям корпуса, без толщины прокладок.',{delta})
 }
 if(Number.isFinite(bore)){
  if(m.bore){const [lo,opt,hi]=m.bore;add('bore',bore<lo||bore>hi?'conflict':'ok','Проход фланца '+num(bore)+' мм. Диапазон AVK '+lo+'–'+hi+' мм, оптимальный '+opt+' мм при соосной сборке.')}
  else add('bore','unknown',m.family==='ridan'?'У Ридан для этого исполнения заданы типы ответных фланцев. Свободный поворот диска проверяют по сборочному чертежу.':'Для задвижки проверку прохода диска не применяют.')
 }
 if(Number.isFinite(temp)){
  if(m.family==='ridan')add('temp',temp<-15||temp>120?'conflict':'ok','Температура среды по каталогу Ридан от −15 до +120 °C.')
  else if(m.temperature){
    const [min,max]=m.temperature
    add('temp',temp<min||temp>max?'conflict':'ok','Для этой модели диапазон '+min+'…'+max+' °C.')
  }else add('temp','unknown','Температурный предел уточните по паспорту конкретного исполнения.')
 }
 if(Number.isFinite(pressure)){
  if(m.family==='ridan'&&Number.isFinite(temp)&&temp>=-15&&temp<=120){
    const limit=temp<=90?16:16-(temp-90)*4/30
    add('pressure',pressure>limit?'conflict':'ok','По графику Ридан при '+num(temp)+' °C предел '+num(limit)+' бар (между отметками — линейная интерполяция).')
  }else if(pressure>m.pn)add('pressure','conflict','Введено '+num(pressure)+' бар, выше выбранного PN '+m.pn+'.')
  else add('pressure','unknown',m.family==='ridan'?'Для проверки рабочего давления укажите температуру в паспортном диапазоне.':'Требуется давление при рабочей температуре из паспорта конкретной комплектации.')
 }
 if(medium){
   if(m.kind==='ball'&&medium==='вода')add('medium','unknown','Паспорт допускает воду систем отопления. Подтвердите назначение воды на объекте.')
   else if(m.media?.includes(medium))add('medium','ok','Среда указана в паспорте модели.')
   else if(m.family==='ridan'&&['вода','гликоль до 50 %'].includes(medium))add('medium','ok','Среда указана в каталоге Ридан: вода либо раствор гликоля до 50 %.')
   else if(m.family==='hawle'&&medium==='вода')add('medium','ok','Вода предусмотрена каталогом Hawle. Материал прокладки подтверждают для температуры объекта.')
   else add('medium','unknown','Совместимость среды с материалами корпуса и уплотнения требует отдельного подтверждения.')
 }
 return result
}
export function exportKit(m,count,items,csv=false){
 const rows=[[modelLabel(m),'Арматуры, шт.',count],['Позиция','На одну','Всего','Есть','Заказать'],...items.map(r=>[r.name,r.per,r.total,r.available,r.order]),['Уплотнение',m.gasket],...m.references.map(r=>[r.title,r.url])]
 return rows.map(r=>r.map(v=>csv?'"'+String(v).replaceAll('"','""')+'"':String(v)).join(csv?';':'\t')).join('\r\n')
}

export function flangeChoices(model,catalog){
 if(!model.types?.length)return []
 return catalog.filter(r=>r.dn===model.dn && r.pn===model.pn && model.types.includes(r.type)
   && (!model.drilling || Number(r.D1)===model.drilling.circle)
   && Number.parseInt(r.n,10)===model.boltCount && r.bolt.replace('M','М')==='М'+model.thread)
}
