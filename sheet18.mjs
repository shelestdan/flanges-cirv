// Orthographic views assembled from the same symbols as sheet 20.
// Coordinates lay out the drawing; only the printed or entered labels are dimensions.
import {pipe,joint,bonnet,meter,tap,check,balloon,drawingStyles} from './sheet20-composition.mjs'
import {planStyles,path,text,rect,circle,flange,tick,runPipe,valve,meter as planMeter,dimension,datum,chain} from './sheet20-dimensions.mjs'

const ports=[136,190,306,400,518,572,646]
const axis=104
function straightener(){
 // The strainer and the straightening section are one item between the two flanges.
 return '<path class="s20-piece" d="M194 96h33l18 25-15 10-18-19h-18Z"/>'+
 '<path class="s20-piece" d="m226 128 23-14 3 6-22 14Z"/>'+
 '<rect class="s20-piece" x="254" y="94" width="38" height="20" rx="4"/>'
}
function adjustableSpool(){
 return '<rect class="s20-flange" x="448" y="92" width="8" height="24"/>'+tap(489,axis)
}
// Vertical chain of the inlet on the front elevation. Double asterisks follow the sheet.
function inletDimensions(){
 const y=[104,136.5,214.5,256]
 const x=0
 const segments=['125','300**','160**'].map((value,i)=>{
  const centre=(y[i]+y[i+1])/2
  return `<text class="s18-vdim" transform="translate(-8 ${centre}) rotate(-90)">${value}</text>`
 })
 const ticks=y.map(h=>`<path class="s20-seam" d="M-4 ${h+3}l8 -6M0 ${h}H26"/>`)
 return `<g aria-label="Размеры ввода сверху вниз: 125, 300 и 160 мм"><path class="s20-seam" d="M${x} 104V256"/>${ticks.join('')}${segments.join('')}<path class="s20-seam" d="M75 136.5l-20-10H40"/><text class="s18-vdim" x="48" y="123">3*</text></g>`
}
const anchors=[
 [86,215,41,225],[86,180,41,181],[98,113,99,49],[163,99,155,36],
 [219,117,220,53],[355,93,355,36],[455,94,455,36],[545,99,538,36],[615,98,619,36]
]
export function composition18(def){
 const rows=def.chain.filter(token=>!token.startsWith('@'))
 const callouts=rows.map((token,i)=>{
  const pos=token.split(' ')[1]
  return balloon(pos,'main:'+i,...anchors[i],'Позиция '+pos)
 })
 return `<svg xmlns="http://www.w3.org/2000/svg" class="n-draw s20" viewBox="-78 0 2205 873" role="group" aria-label="Лист 18. Состав турбинного водомерного узла, вид спереди">${drawingStyles}<style>.s20 text.s18-vdim{font:500 12px system-ui;fill:#39584a;text-anchor:middle}</style><g transform="scale(3)">`+
   pipe('M86 263V136Q86 104 118 104H673')+joint(86,214.5,90)+joint(86,136.5,90)+
   ports.map(x=>joint(x,axis)).join('')+bonnet(163,axis)+straightener()+meter(353,axis)+
   '<rect class="s20-piece" x="340" y="84" width="26" height="8" rx="2"/>'+
   adjustableSpool()+bonnet(545,axis)+check(609,axis)+
   '<path class="s20-seam" d="M28 256h115m-4 0-7 8m-6-8-7 8m-6-8-7 8m-6-8-7 8m-6-8-7 8m-6-8-7 8m-6-8-7 8m-6-8-7 8"/>'+
   '<path class="s20-flow" d="M113 237v-26m-4 5 4-6 4 6M648 142h33m-6-4 7 4-7 4"/>'+
   '<text class="s20-out" x="128" y="236">Ввод Ду 50</text><text class="s20-out" x="562" y="171">В сеть Ду 50</text>'+
   inletDimensions()+callouts.join('')+'</g></svg>'
}

export function dimensions18(def,info){
 const edges=[295,426,610,934,1182,1468,1654,1870]
 const y=380,baseline=574
 const lengths=['125','180','380','L','A','180','230'].map(key=>{
   if(key!=='L'&&key!=='A')return {label:key}
   const part=def.chain.find(t=>t.split(' ')[2]===key)
   const {mm,label}=info('main',part)
   return mm==null?{label:key,symbol:key,note:key==='L'?'по паспорту':'по месту'}:{label}
 })
 const wall=path('M45 578V105H384','wall')+
   Array.from({length:14},(_,i)=>path(`M${48+i*25} 105l15 -16`,'hatch')).join('')+
   Array.from({length:18},(_,i)=>path(`M45 ${130+i*25}l-16 17`,'hatch')).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" class="n-draw s20-plan" viewBox="0 0 1960 775" role="img" aria-label="Лист 18. Размеры узла в плане, миллиметры">${planStyles}`+
   wall+runPipe('M295 380H1910')+circle(295,y,48)+circle(295,y,24)+
   rect(285,y-84,7,166,'flange')+rect(295,y-84,7,166,'flange')+
   valve(edges[1],edges[2],y)+rect(623,y-39,152,78)+circle(744,y,19)+rect(790,y-32,109,64)+
   planMeter(1058,y)+rect(1328,y-42,14,84,'flange')+circle(1399,y,11)+
   valve(edges[5],edges[6],y)+valve(edges[6],edges[7],y,false,true)+
   edges.slice(1).map(x=>flange(x,y)).join('')+
   path('M130 105V380H242','dimline')+tick(130,105)+tick(130,380)+
   '<text class="size" transform="translate(113 245) rotate(-90)">400**</text>'+
   dimension(45,edges[0],baseline,'400**')+
   chain(edges,baseline,y,lengths,[1,2,3,4,5,6],false)+
   datum(edges[2],edges[5],166,'1035**','between-valves',y-55,y-55)+
   text(980,741,'мм · 3* — прокладка на стыке · ** — уточнить по месту · без масштаба','legend')+'</svg>'
}
