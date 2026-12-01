// PDF pages 94–170 and 186–204, ЦИРВ 02А. The recipes below are assembly records:
// each component, its printed callout, its Ду and its printed length. The two
// projections are assembled from these records. Drawing-space widths are not mm.
const records={}
import {prepare,bend,gate,electric,check,transition,pds,pps,second,meter,boundMeter,combo,filter,filterReducer} from './hand-runs.mjs'

// Face-to-face values actually printed for the Ду 80/100/150/200 meters on
// these sheets. A variable letter belongs to that projection's dimension chain.
const meterEnds={80:[425,285],100:[500,280],150:[750,230],200:[1000,435]}
const reduction200={80:400,100:350,150:250}
const valLen={50:180,80:210,100:230,150:280,200:330}
const bendLen={50:125,80:150,100:200,150:250,200:300}
const checkLen={50:230,80:310,100:350,150:460,200:500}
const b=(i,d)=>bend(i,d,bendLen[d])
const g=(i,d)=>gate(i,d,valLen[d])
const e=(i,d)=>electric(i,d,valLen[d])
const c=(i,d)=>check(i,d,checkLen[d])
function metered([before,device,after],d,letter){
 const [p,q]=meterEnds[d]
 return [pds(before,d,p),meter(device,d,letter),pps(after,d,q)]
}
function reduced200(idx,d,upstream){
 return d===200?[]:[transition(idx,upstream?200:d,upstream?d:200,reduction200[d])]
}
// Sheets 94/95–100/101: one line, two reductions only where the meter is smaller.
for(const [page,d] of [[94,80],[96,100],[98,150],[100,200]]){
 const line=[b(3,200),g(4,200),...reduced200(9,d,true),...metered([5,6,7],d,'L'),...reduced200(9,d,false),g(4,200),c(10,200)]
 records[page]=prepare({dn:200,homeDN:d,home:line,homeTotal:'1800**'})
}
// Upper line carries the fire meter; positions 5–7 are reused on the lower
// line only when the two meters have the same size (otherwise 15–17).
for(const [page,homeDN,fireDN] of [
 [102,80,80],[104,80,100],[106,80,150],[108,80,200],
 [110,100,100],[112,100,150],[114,100,200],[116,150,150],[118,150,200]
]){
 const equal=homeDN===fireDN
 const fire=[b(3,200),g(4,200),...reduced200(equal?11:8,fireDN,true),...metered([5,6,7],fireDN,'M'),
  ...reduced200(equal?11:8,fireDN,false),e(13,200),b(3,200)]
 const home=[b(14,homeDN),g(12,homeDN),...metered(equal?[5,6,7]:[15,16,17],homeDN,'L'),
  second(equal?8:11,homeDN,'A'),g(12,homeDN),b(14,homeDN)]
 records[page]=prepare({dn:200,homeDN,fireDN,home,fire,teeNo:9,lowerElbow:home[0],tail:[b(3,200),c(10,200)],homeTotal:'3070**',fireTotal:'1800**'})
}
const rangeMeter=(range,dn,l)=>boundMeter(range,dn,l)
const smallSpools=lo=>[pds('',50,'L₁'),rangeMeter(lo,'Ду 20–50','L'),pps('',50,'L₂')]
for(const [page,d,total] of [[120,50,'1035**'],[122,80,'995**'],[124,100,'1095**'],[126,150,'1300**']]){
 const small=page===120
 const body=small?[g(4,50),filter(14,50,'200…230'),...smallSpools('5–9'),g(4,50),c(15,50)]:[
  g(4,d),...metered([5,6,7],d,'L'),g(4,d),c(8,d)]
 const home=small?[b(12,80),transition(16,80,50,200),...body]:[b(14,d),...body]
 records[page]=prepare({dn:200,homeDN:d,fireDN:200,home,fire:[b(3,200),e(13,200),c(10,200)],teeNo:small?11:9,lowerElbow:home[0],homeTotal:total})
}
// Supplement 2, printed sheets 140–147: small domestic meter assembly and
// separate 2-ППС (A); both transitions 21 are between Ду 80 and Ду 50.
for(const [page,fireDN] of [[134,80],[136,100],[138,150],[140,200]]){
 const fire=[b(3,200),g(4,200),...reduced200(12,fireDN,true),...metered([18,19,20],fireDN,'M'),
  ...reduced200(12,fireDN,false),e(14,200),b(3,200)]
 const home=[b(15,80),transition(21,80,50,200),g(13,50),filter(16,50,'200…230'),
  ...smallSpools('5–9'),second(17,50,'A'),g(13,50),transition(21,50,80,200),b(15,80)]
 records[page]=prepare({dn:200,homeDN:50,fireDN,home,fire,teeNo:11,lowerElbow:home[0],
  tail:[b(3,200),c(10,200)],homeTotal:'3070**',fireTotal:'1800**'})
}

// Supplement 3: N is the length of the complete small-meter assembly in one
// of three executions. It must not be silently replaced by the meter length L.
const small15=(n)=>rangeMeter(n,'Ду 15 (исполнения 1, 2, 3)','N')
for(const [page,d,body,total] of [
 [146,50,[filter(12,50,'200…230'),small15('5–7')],'570**…765**'],
 [152,80,[transition(11,80,50,200),filter(12,50,'200…230'),small15('5–7'),transition(11,50,80,200)],'975**…1170**'],
 [160,100,[transition(11,100,50,250),filter(12,50,'200…230'),small15('5–7'),transition(11,50,100,250)],'1075**…1270**'],
 [162,100,[filterReducer(9,100,50,250),small15('5–7'),transition(11,50,100,250)],'825**…1020**']
]){
 records[page]=prepare({dn:d,homeDN:15,home:[b(3,d),g(4,d),...body,g(4,d),c(10,d)],homeTotal:total})
}
for(const [page,d,fireDN,fireTotal,homeTotal] of [[148,50,50,'795**','1460**'],
 [154,80,50,'1210**','1935**'],[156,80,80,'1210**','1935**'],
 [164,100,50,'1400**','2270**'],[166,100,80,'1400**','2270**'],[168,100,100,'1400**','2270**']]){
 const narrow=d===50
 let branch
 if(page===148)branch=smallSpools('5–9')
 if(page===154||page===164)branch=[transition(12,d,50,page===154?200:250),...smallSpools('5–9'),
  ...(page===164?[second(21,50,'B')]:[]),transition(12,50,d,page===154?200:250)]
 if(page===156||page===168)branch=[...metered([5,6,7],fireDN,'M'),second(12,fireDN,'B')]
 if(page===166)branch=[transition(12,100,80,200),...metered([5,6,7],80,'M'),transition(12,80,100,200)]
 const fire=[b(3,d),g(4,d),...branch,electric(narrow?13:14,d,narrow?230:valLen[d]),b(3,d)]
 const home=[b(narrow?3:15,50),g(narrow?4:13,50),filter(narrow?14:16,50,'200…230'),
  small15(narrow?'16–18':'18–20'),second(narrow?15:17,50,'A'),g(narrow?4:13,50),b(narrow?3:15,50)]
 records[page]=prepare({dn:d,fireDN,homeDN:15,home,fire,teeNo:11,lowerElbow:home[0],
  tail:[b(3,d),c(10,d)],homeTotal,fireTotal})
}
for(const [page,d,total] of [[150,50,'570**…765**'],[158,80,'570**…765**'],[170,100,'1035**']]){
 const home=[b(d===50?3:8,50),g(4,50),filter(14,50,'200…230'),small15('5–7'),g(4,50),c(d===50?10:9,50)]
 // The upper electric valve on the Ду 50 inlet is 230 mm, not the manual valve's 180 mm.
 const fire=[b(3,d),electric(13,d,d===50?230:valLen[d]),c(10,d)]
 records[page]=prepare({dn:d,homeDN:50,fireDN:d,home,fire,teeNo:11,lowerElbow:home[0],homeTotal:total})
}
// Supplement 4: combined meters include the bypass in their own symbol.
const combinedEnds={50:[295,185],80:[425,285],100:[500,280]}
function comboTrain(d){
 const [pre,post]=combinedEnds[d]
 return [pds(5,d,pre),combo(6,d),pps(7,d,post)]
}
for(const [page,dn,d,filterPos,cvPos,fl,total] of [
 [186,50,50,10,8,'200…230','990**'],[190,80,50,8,8,310,'1520**'],
 [192,80,80,8,9,310,'1330**'],[198,100,50,10,8,350,'1620**'],
 [200,100,80,10,8,350,'1780**'],[202,100,100,10,9,350,'1490**']
]){
 const red=d<dn?(d===50&&dn===100?250:200):0
 const home=[b(3,dn),g(4,dn),filter(filterPos,dn,fl),...(red?[transition(9,dn,d,red)]:[]),
  ...comboTrain(d),...(red?[transition(9,d,dn,red)]:[]),g(4,dn),c(cvPos,dn)]
 const notes=[]
 if(page===190)notes.push('На схеме листа 196 номер 8 стоит у фильтра и обратного клапана. Перечень листа 197 указывает фильтр под № 10.')
 if(page===192)notes.push('На схеме листа 198 фильтр подписан номером 8. В перечне листа 199 строки 8 нет.')
 if(page===202)notes.push('На схеме листа 208 у фильтра стоит 10. В перечне листа 209 фильтр указан под номером 8.')
 records[page]=prepare({dn,homeDN:d,home,homeTotal:total,notes})
 if(page===190)records[page].items[8]='Позиция 8 — разные выноски в оригинале, см. примечание'
}
for(const [page,dn,d,lowerBend,t,fPos,cvFire,fl,total] of [
 [188,50,50,3,9,11,8,'200…230','990**'],
 [194,80,50,13,9,11,12,'200…230','990**'],
 [196,80,80,3,9,12,8,310,'1330**'],
 [204,100,50,13,9,11,12,'200…230','990**']
]){
 const fire=[b(3,dn),electric(10,dn,dn===50?230:valLen[dn]),c(cvFire,dn)]
 const home=[b(lowerBend,d),g(4,d),filter(fPos,d,fl),...comboTrain(d),g(4,d),c(8,d)]
 const notes=[]
 if(page===196)notes.push('На схеме листа 202 выноска фильтра 12 и подпись хозяйственного выхода Ду 50. Перечень листа 203 указывает фильтр Ду 80 под номером 11 и счётчик с основным каналом Ду 80.')
 records[page]=prepare({dn,homeDN:page===196?50:d,fireDN:dn,home,fire,teeNo:t,lowerElbow:home[0],homeTotal:total,notes})
}
// Quantities transcribed from the paired specification pages. Blank lines in
// the printed enumeration (e.g. 8 in PDF 193) are deliberately excluded.
const quantities={
 94:'1 1 1 2 1 1 1 - 2 1',96:'1 1 1 2 1 1 1 - 2 1',98:'1 1 1 2 1 1 1 - 2 1',100:'1 1 1 2 1 1 1 - - 1',
 102:'1 1 3 1 2 2 2 1 2 1 2 2 1 2',104:'1 1 3 1 1 1 1 2 2 1 1 2 1 2 1 1 1',
 106:'1 1 3 1 1 1 1 2 2 1 1 2 1 2 1 1 1',108:'1 1 3 1 1 1 1 - 2 1 1 2 1 2 1 1 1',
 110:'1 1 3 1 2 2 2 1 2 1 2 2 1 2',112:'1 1 3 1 1 1 1 2 2 1 1 2 1 2 1 1 1',
 114:'1 1 3 1 1 1 1 - 2 1 1 2 1 2 1 1 1',116:'1 1 3 1 2 2 2 1 2 1 2 2 1 2',
 118:'1 1 3 1 1 1 1 - 2 1 1 2 1 2 1 1 1',
 120:'1 1 1 2 1 1 1 1 1 1 1 1 1 1 1 1',
 122:'1 1 1 2 1 1 1 1 1 1 - - 1 1',124:'1 1 1 2 1 1 1 1 1 1 - - 1 1',126:'1 1 1 2 1 1 1 1 1 1 - - 1 1',
 134:'1 1 3 1 1 1 1 1 1 1 2 2 2 1 2 1 1 1 1 1 2',136:'1 1 3 1 1 1 1 1 1 1 2 2 2 1 2 1 1 1 1 1 2',
 138:'1 1 3 1 1 1 1 1 1 1 2 2 2 1 2 1 1 1 1 1 2',140:'1 1 3 1 1 1 1 1 1 1 2 - 2 1 2 1 1 1 1 1 2',
 146:'1 1 1 2 1 1 1 - - 1 - 1',148:'1 1 5 3 1 1 1 1 1 1 2 - 1 1 1 1 1 1',
 150:'1 1 2 2 1 1 1 - - 2 1 - 1 1',152:'1 1 1 2 1 1 1 - - 1 2 1',
 154:'1 1 3 1 1 1 1 1 1 1 2 2 2 1 2 1 1 1 1 1',156:'1 1 3 1 1 1 1 - - 1 2 1 2 1 2 1 1 1 1 1',
 158:'1 1 1 2 1 1 1 2 1 1 1 - 1 1',160:'1 1 1 2 1 1 1 - - 1 2 1',162:'1 1 1 2 1 1 1 - 1 1 1',
 164:'1 1 3 1 1 1 1 1 1 1 2 2 2 1 2 1 1 1 1 1 1',166:'1 1 3 1 1 1 1 - - 1 2 2 2 1 2 1 1 1 1 1',
 168:'1 1 3 1 1 1 1 - - 1 2 1 2 1 2 1 1 1 1 1',170:'1 1 1 2 1 1 1 2 1 1 1 - 1 1',
 186:'1 1 1 2 1 1 1 1 - 1',188:'1 1 2 2 1 1 1 2 1 1 1',190:'1 1 1 2 1 1 1 1 2 1',192:'1 1 1 2 1 1 1 - 1',
 194:'1 1 1 2 1 1 1 1 1 1 1 1 1',196:'1 1 2 2 1 1 1 2 1 1 1',198:'1 1 1 2 1 1 1 1 2 1',
 200:'1 1 1 2 1 1 1 1 2 1',202:'1 1 1 2 1 1 1 1 1',204:'1 1 1 2 1 1 1 1 1 1 1 1 1'
}
for(const [page,list] of Object.entries(quantities)){
 const record=records[page]
 record.quantities=Object.fromEntries(list.split(' ').map((v,i)=>[i+1,v]).filter(([,v])=>v!=='-').map(([p,v])=>[p,Number(v)]))
 for(const pos of Object.keys(record.items).filter(k=>k.includes('–'))){
  const [a,z]=pos.split('–').map(Number)
  for(let n=a;n<=z;n++){
   if(z-a===4){
    record.items[n]='Счётчик Ду '+[20,25,32,40,50][n-a]+' в обвязке ЦИРВ02.'+String(1+2*(n-a)).padStart(2,'0')+'.00.00'
   }else{
    record.items[n]='Счётчик Ду 15 в обвязке ЦИРВ02А.'+String(1+n-a).padStart(2,'0')+'.00.00 (исполнение '+(1+n-a)+')'
   }
  }
  record.notes.push('Позиции '+pos+' обозначают варианты одного счётчика; исполнение выбирается по перечню.')
 }
}
for(const page of [134,136,138,140])records[page].items[21]='Переход ПФ 50×80'
// In four combination-meter drawings the printed callout conflicts with the list.
records[190].items[10]='Фильтр, Ду 80 (или патрубок вместо фильтра), по перечню'
records[196].items[11]='Фильтр, Ду 80 (или патрубок вместо фильтра), по перечню'
records[202].items[8]='Фильтр, Ду 100 (или патрубок вместо фильтра), по перечню'
export default records
