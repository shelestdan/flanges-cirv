// Ответный комплект для двух фланцевых соединений. Размер резьбы M16
// для наружного крепежа взят из таблиц 3 и 6 ГОСТ 33259-2015 (DN50 PN16).
const standard='https://protect.gost.ru/gost/details/66ebf93e-1d81-4202-b092-e10a05ad5c1d'
const catalog='https://ridan.ru/files/1843/1843542-rche1607_katalog_truboprovodnaia_armatura.pdf'
const ballManual='https://ridan.ru/files/1959/1959316-065N9625R_Руководство_по_эксплуатации.pdf'
const checkManual='https://ridan.ru/files/1955/1955120-082X8471R_Руководство_по_эксплуатации.pdf'
function connection(model) {
 const flange='Ду 50, Ру 16, тип 01 или 11, исполнение B, ГОСТ 33259-2015'
 return {
   ...model,id:model.art,manufacturer:'ridan',dn:50,pn:16,flange,types:['01','11'],
   boltCount:4,thread:16,drilling:{count:4,circle:125},
   gasket:'По одной отдельной прокладке на каждую сторону. Материал, размер и толщину согласуют по среде, температуре и поверхностям фланцев.',
   parts:[
     {key:'flange',name:'Ответный фланец '+flange,per:2},
     {key:'gasket',name:'Межфланцевая прокладка Ду 50, под выступ B; исполнение по спецификации',per:2},
     {key:'fastener',name:'Комплект крепежа М16 на одно отверстие; длина, гайки и шайбы по сборочному чертежу',per:8}
   ],
   references:[...model.references,{title:'ГОСТ 33259-2015 · крепёж, таблицы 3 и 6',url:standard}]
 }
}
export const extraModels=[
 connection({
   name:'Ридан RJIP Standard FF',art:'065N9625R',family:'ridan-ball',kind:'ball',length:230,
   temperature:[0,150],media:['вода систем отопления'],
   context:'Шаровой кран 065N9625R со стандартным проходом и рукояткой. Для воды систем отопления, 0…150 °C. Наружный диаметр фланца корпуса 160 мм. Ответные фланцы, уплотнения и крепёж комплектуют отдельно.',
   references:[
     {title:'Артикул и документы RJIP Standard FF',url:'https://ridan.ru/product/065N9625R/docs'},
     {title:'Паспортные условия, тип ответного фланца',url:ballManual+'#page=4'},
     {title:'Строительная длина L',url:ballManual+'#page=5'},
     {title:'Монтаж с прокладками и крепежом',url:ballManual+'#page=6'},
     {title:'Габариты и сверловка FF',url:'https://ridan.ru/files/2032/2032305-ТО%20RJIP%20Standard%20%28Стандарт%29.pdf#page=4'}
   ]
 }),
 connection({
   name:'Ридан NVD-402R',art:'082X8471R',family:'ridan-check',kind:'check',length:100,
   temperature:[-15,100],media:['вода','гликоль до 50 %'],
   context:'Обратный клапан 082X8471R с пружиной и аксиальным затвором. Устанавливается по стрелке на корпусе. Для воды и растворов гликоля до 50 %, −15…100 °C. Наружный диаметр фланца корпуса 165 мм. Расчёт дан для клапана с установленной пружиной.',
   references:[
     {title:'Артикул и руководство NVD-402R',url:'https://ridan.ru/product/082X8471R/docs'},
     {title:'Параметры выбранного артикула',url:checkManual},
     {title:'Рабочая среда и температура',url:catalog+'#page=123'},
     {title:'Размер A, сверловка, ответные фланцы и прокладки',url:catalog+'#page=125'}
   ]
 })
]
