import {planStyles,path,text,rect,circle,flange,tick,runPipe,valve,meter,dimension,datum,chain} from './sheet20-dimensions.mjs'

// Lower projection of ЦИРВ 02А sheet 16. Coordinates are schematic.
export function dimensions16(def,info){
 const edges=[295,426,610,856,1100,1320,1510,1696,1912]
 const y=380,baseline=574
 const lengths=['125','180','200…230','L1','L','L2','180','230'].map(key=>{
   const part=def.chain.find(t=>t.split(' ')[2]===key)
   if(!part||!key.startsWith('L'))return {label:key}
   const {mm,label}=info('main',part)
   return mm==null?{label,symbol:key,note:'по паспорту'}:{label}
 })
 const wall=path('M45 578V105H384','wall')+
   Array.from({length:14},(_,i)=>path(`M${48+i*25} 105l15 -16`,'hatch')).join('')+
   Array.from({length:18},(_,i)=>path(`M45 ${130+i*25}l-16 17`,'hatch')).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" class="n-draw s20-plan" viewBox="0 0 1990 775" role="img" aria-label="Лист 16. Размеры узла в плане, миллиметры">${planStyles}`+
   wall+runPipe('M295 380H1960')+circle(295,y,48)+circle(295,y,24)+
   rect(285,y-84,7,166,'flange')+rect(295,y-84,7,166,'flange')+
   valve(edges[1],edges[2],y)+rect(623,y-36,220,72)+circle(744,y,19)+
   rect(873,y-40,58,80,'equipment')+circle(902,y,12)+meter(1210,y)+
   rect(1410,y-40,58,80,'equipment')+circle(1439,y,12)+
   valve(edges[6],edges[7],y)+valve(edges[7],edges[8],y,false,true)+
   edges.slice(1).map(x=>flange(x,y)).join('')+
   path('M130 105V380H242','dimline')+tick(130,105)+tick(130,380)+
   '<text class="size" transform="translate(113 245) rotate(-90)">400**</text>'+
   dimension(45,edges[0],baseline,'400**')+
   chain(edges,baseline,y,lengths,[1,2,3,4,5,6,7],false)+
   datum(edges[2],edges[6],166,'1035**','between-valves',y-55,y-55)+
   text(980,741,'мм · 3* — прокладка на стыке · ** — уточнить по месту · без масштаба','legend')+'</svg>'
}
