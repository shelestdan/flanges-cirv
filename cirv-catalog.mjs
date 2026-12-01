// Built-in ЦИРВ 02А only. Page numbers refer to the supplied 433-page PDF.
// Encoded ranges are the meter sizes listed in the specification, not every integer in the interval.
const small = [20, 25, 32, 40, 50]
const rows = []
function entry(page, inlet, meter, layout = 'single', fire = [], variant = '') {
  const offset = page <= 127 ? 0 : page <= 240 ? 6 : page < 299 ? 7 : 8
  const meters = Array.isArray(meter) ? [...meter] : [meter]
  const fireMeters = Array.isArray(fire) ? [...fire] : [fire]
  rows.push({ page, specPage:page+1, sheet:page+offset, specSheet:page+offset+1, inlet, meters, layout, fireMeters, variant })
}
function singles(start,inlet,sizes,variant='') {
  sizes.forEach((meter,i)=>entry(start+2*i,inlet,meter,'single',[],variant))
}
function duals(start,inlet,meter,fires) {
  fires.forEach((fire,i)=>entry(start+2*i,inlet,meter,'dual',fire))
}
function split(start,inlet,sizes,variant='') {
  sizes.forEach((meter,i)=>entry(start+2*i,inlet,meter,'split',[],variant))
}
// Contents, printed sheets 2–10; sheet 22 gives a narrower domestic range than its contents entry.
singles(16,50,[small]);entry(18,50,50,'single',[],'турбинный, с ФС')
duals(20,50,small,[small]);entry(22,50,[20,25,32,40],'dual',50,'на резервной линии турбинный счётчик с ФС')
split(24,50,[small]);singles(26,80,[small,80]);duals(30,80,small,[small,80]);split(34,80,[small])
entry(36,100,small,'single',[],'с фильтром-переходом')
entry(38,100,small);entry(40,100,50,'single',[],'турбинный, с ФСП')
singles(42,100,[80,100]);duals(46,100,small,[small]);entry(48,100,50,'dual',50,'турбинные, с ФС и ФСП')
duals(50,100,small,[80,100]);duals(54,100,80,[80,100]);split(58,100,[small,80])
singles(62,150,[small,80,100,150]);duals(70,150,small,[small,80,100,150]);duals(78,150,80,[80,100,150]);duals(84,150,100,[100,150]);split(88,150,[small,80,100])
singles(94,200,[80,100,150,200]);duals(102,200,80,[80,100,150,200]);duals(110,200,100,[100,150,200]);duals(116,200,150,[150,200]);split(120,200,[small,80,100,150])
// Supplement 2: scheme and specification sheets 140–147.
duals(134,200,small,[80,100,150,200])
// Supplement 3: 15 mm meters, sheets 152–177.
entry(146,50,15);duals(148,50,15,[small]);split(150,50,[15])
entry(152,80,15);duals(154,80,15,[small,80]);split(158,80,[15])
entry(160,100,15);entry(162,100,15,'single',[],'с фильтром-переходом')
duals(164,100,15,[small,80,100]);split(170,100,[15])
// Supplement 4 distinguishes the main channel of a combined meter.
const combo='комбинированный, Ду основного канала'
singles(186,50,[50],combo);split(188,50,[50],combo)
singles(190,80,[50,80],combo);split(194,80,[50,80],combo)
singles(198,100,[50,80,100],combo);split(204,100,[50,80,100],combo)
singles(210,150,[50,80,100,150],combo);split(218,150,[50,80,100,150],combo)
singles(226,200,[80,100,150],combo);split(232,200,[50,80,100,150],combo)
// Supplement 7: meter 65 mm; supplement 8: inlets 250 and 300 mm.
singles(259,80,[65]);singles(261,100,[65]);singles(263,150,[65])
duals(265,80,65,[65,80]);duals(269,100,65,[65,80,100]);duals(275,150,65,[65,80,100,150]);duals(283,200,65,[80,100,150,200])
;[80,100,150,200].forEach((inlet,i)=>split(291+i*2,inlet,[65]))
singles(300,250,[100,150,200,250]);duals(308,250,small,[100,150,200,250])
duals(316,250,65,[100,150,200,250]);duals(324,250,80,[100,150,200,250]);duals(332,250,100,[100,150,200,250])
duals(340,250,150,[150,200,250]);duals(346,250,200,[200,250]);split(350,250,[small,65,80,100,150,200])
singles(362,300,[150,200,250,300]);duals(370,300,small,[150,200,250,300]);duals(378,300,65,[150,200,250,300])
duals(386,300,80,[150,200,250,300]);duals(394,300,100,[150,200,250,300]);duals(402,300,150,[150,200,250,300])
duals(410,300,200,[200,250,300]);duals(416,300,250,[250,300]);split(420,300,[small,65,80,100,150,200,250])
export const schemes=rows
export const layoutNames={single:'Одна линия',dual:'Питьевая и пожарно-резервная',split:'Раздельные водопроводы'}
export const schemeForPage=page=>schemes.find(s=>s.page===page || s.specPage===page)
export function findSchemes({inlet,meter,fire,layout}={}){
  return schemes.filter(s=>(!inlet||s.inlet===inlet)&&(!meter||s.meters.includes(meter))&&(!layout||s.layout===layout)&&(!fire||s.fireMeters.includes(fire)))
}
const common50=[
 ['1','Патрубок ПФГ 50',1],['2','Стяжка, Ду 50 мм',1],['3','Колено УФ 50',1],['4','Задвижка клиновая, Ду 50 мм',2],
]
const checkValve=['10','Клапан обратный, Ду 50 мм',1]
export const printedItems={
  17:[...common50,...small.map((d,i)=>[String(5+i),'Счётчик Ду '+d+' мм в обвязке ЦИРВ02.'+String(1+i*2).padStart(2,'0')+'.00.00',1]),checkValve,['12','Фильтр, Ду 50 мм (патрубок вместо фильтра)',1]],
  19:[...common50,['5','Фильтр-струевыпрямитель (ФС), Ду 50 мм',1],['6','Счётчик Ду 50 мм',1],['7','Регулируемый патрубок после счётчика (РППС), Ду 50 мм',1],checkValve]
}
export function billText(items) {
 return ['ЦИРВ 02А.00.00.00','Лист\tПоз.\tНаименование\tКоличество, шт.',...items.map(r=>[r.sheet,r.pos,r.name,r.qty].join('\t'))].join('\n')
}
