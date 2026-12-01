// Orthographic assembly recipes, read individually from ЦИРВ 02А sheets 22–92.
// Each token is one physical component. Its number and face-to-face / axis-to-face
// dimension are separate. An empty number denotes part of a meter's assembly.
// Repeated numbers are intentionally retained on each separate fitting.
import {prepare} from './hand-runs.mjs'

const typeSpecs={
 E:['elbow','Колено УФ'],V:['valve','Задвижка клиновая'],Z:['electric','Задвижка с электроприводом'],
 K:['check','Клапан обратный'],F:['filter','Фильтр (или патрубок вместо фильтра)'],
 FP:['filter','Фильтр-переход ФП'],FS:['straightener','Фильтр-струевыпрямитель ФС'],
 FSP:['straightener','Фильтр-струевыпрямитель-переход ФСП'],
 P:['pipe','Патрубок до счётчика (ПДС)'],Q:['spool','Патрубок после счётчика (ППС)'],
 S:['spool','Регулируемый патрубок после счётчика (РППС)'],X:['pipe','Второй патрубок после счётчика (2-ППС)'],
 M:['meter','Счётчик'],T:['reducer','Переход ПФ'],R:['reducer','Переход ПФ'],C:['pipe','Компенсатор']
}

function run(text,dn,meterDN){
 const measuringDN=typeof meterDN==='number'?meterDN:50
 return text.trim().split(/\s+/).map(token=>{
   const [,symbol,pos,length]=token.match(/^([A-Z]+)([\d–]*):(.+)$/)
   const [kind,title]=typeSpecs[symbol]
   let name
   if(['T','R','FP','FSP'].includes(symbol))name=title+' '+dn+'×'+measuringDN
   else if(symbol==='M')name=title+' Ду '+meterDN+(pos.includes('–')?' мм в обвязке':' мм')
   else if(['V','Z','K','E'].includes(symbol))name=title+', Ду '+dn+' мм'
   else name=title+', Ду '+measuringDN+' мм'
   return {kind,pos,name,length,angle:symbol==='R'?180:0}
 })
}
const records={}
function add(page,dn,config){
 const {home,homeDN,homeMeter=homeDN,fire,fireMeter=dn,tail,tee,smallElbow,upperTotal,lowerTotal,wall,notes=[]}=config
 const homeChain=run(home,homeDN,homeMeter)
 const fireChain=fire?run(fire,dn,fireMeter):null
 const tailChain=tail?run(tail,dn,dn):null
 const [tie,stand,bend]=dn===50?[160,300,125]:dn===80?[180,300,150]:dn===100?[200,350,200]:[200,350,250]
 const el=smallElbow?homeChain.find(e=>e.kind==='elbow'&&e.pos===String(smallElbow)):null
 records[page]=prepare({dn,homeDN,home:homeChain,fire:fireChain,tail:tailChain,
  teeNo:tee,lowerElbow:el,homeTotal:lowerTotal+'**',fireTotal:upperTotal?upperTotal+'**':null,
  inletDimensions:[tie,stand,bend,wall],notes})
}

// Sheet 22. Two different metering arrangements on one 50 mm inlet.
add(22,50,{homeDN:50,homeMeter:'20–40',fireMeter:50,tee:11,smallElbow:3,wall:400,upperTotal:985,lowerTotal:1650,
 fire:'E3:125 V4:180 FS14:380 M15:М S16:А Z12:230 E3:125',
 home:'E3:125 V4:180 F13:200…230 P:L₁ M5–8:L Q:L₂ V4:180 E3:125',tail:'E3:125 K10:230'})
add(24,50,{homeDN:50,homeMeter:'20–50',tee:16,smallElbow:3,wall:400,lowerTotal:1035,
 fire:'E3:125 Z13:230 K10:230',home:'E3:125 V4:180 F14:200…230 P:L₁ M5–9:L Q:L₂ V4:180 K10:230',
 notes:['На листе 24 выноска у тройника имеет номер 16. В перечне листа 25 тройник ТФ 50×50 указан под номером 11.']})
records[24].items[16]='Выноска 16 у тройника. В перечне листа 25 тройник обозначен номером 11.'
add(26,80,{homeDN:80,homeMeter:'20–50',wall:400,lowerTotal:1440,
 home:'E3:150 V4:210 T11:200 F12:200…230 P:L₁ M5–9:L Q:L₂ R11:200 V4:210 K10:310'})
add(28,80,{homeDN:80,wall:400,lowerTotal:1440,
 home:'E3:150 V4:210 P5:425 M6:L Q7:285 X8:А V4:210 K10:310'})

const domestic30='E15:125 V13:180 F16:200…230 P:L₁ M5–9:L Q:L₂ X17:А V13:180 E15:125'
add(30,80,{homeDN:50,homeMeter:'20–50',fireMeter:'20–50',tee:11,smallElbow:15,wall:400,upperTotal:1210,lowerTotal:1935,
 fire:'E3:150 V4:210 T12:200 P:L₁ M5–9:L Q:L₂ R12:200 Z14:210 E3:150',home:domestic30,tail:'E3:150 K10:310'})
add(32,80,{homeDN:50,homeMeter:'20–50',tee:11,smallElbow:15,wall:400,upperTotal:1210,lowerTotal:1935,
 fire:'E3:150 V4:210 P18:425 M19:М Q20:285 X21:В Z14:210 E3:150',home:domestic30,tail:'E3:150 K10:310'})
const separate50='E12:125 V4:180 F14:200…230 P:L₁ M5–9:L Q:L₂ V4:180 K15:230'
add(34,80,{homeDN:50,homeMeter:'20–50',tee:11,smallElbow:12,wall:400,lowerTotal:1035,
 fire:'E3:150 Z13:210 K10:310',home:separate50})
add(36,100,{homeDN:100,homeMeter:'20–50',wall:400,lowerTotal:1305,
 home:'E3:200 V4:230 FP13:250 P:L₁ M5–9:L Q:L₂ R11:250 V4:230 K10:350'})
add(38,100,{homeDN:100,homeMeter:'20–50',wall:400,lowerTotal:1540,
 home:'E3:200 V4:230 T11:250 F12:200…230 P:L₁ M5–9:L Q:L₂ R11:250 V4:230 K10:350'})
add(40,100,{homeDN:100,homeMeter:50,wall:400,lowerTotal:1305,
 home:'E3:200 V4:230 FSP5:435 M6:L S7:А R9:250 V4:230 K10:350'})
add(42,100,{homeDN:100,homeMeter:80,wall:400,lowerTotal:1540,
 home:'E3:200 V4:230 T9:200 P5:425 M6:L Q7:285 X8:А R9:200 V4:230 K10:350'})
add(44,100,{homeDN:100,wall:400,lowerTotal:1540,
 home:'E3:200 V4:230 P5:500 M6:L Q7:280 X8:А V4:230 K10:350'})

const outlet100='E3:200 K10:350'
add(46,100,{homeDN:50,homeMeter:'20–50',fireMeter:'20–50',tee:11,smallElbow:15,wall:400,upperTotal:1400,lowerTotal:2270,
 fire:'E3:200 V4:230 T12:250 P:L₁ M5–9:L Q:L₂ C18:В R12:250 Z14:230 E3:200',home:domestic30,tail:outlet100})
add(48,100,{homeDN:50,fireMeter:50,tee:11,smallElbow:12,wall:400,upperTotal:1400,lowerTotal:2270,
 fire:'E3:200 V4:230 FSP5:435 M6:М S7:В R18:250 Z14:230 E3:200',
 home:'E12:125 V13:180 FS15:380 M16:L S17:А V13:180 E12:125',tail:outlet100})
add(50,100,{homeDN:50,homeMeter:'20–50',fireMeter:80,tee:11,smallElbow:15,wall:400,upperTotal:1400,lowerTotal:2270,
 fire:'E3:200 V4:230 T12:200 P18:425 M19:М Q20:285 R12:200 Z14:230 E3:200',home:domestic30,tail:outlet100})
add(52,100,{homeDN:50,homeMeter:'20–50',tee:11,smallElbow:15,wall:400,upperTotal:1400,lowerTotal:2270,
 fire:'E3:200 V4:230 P18:500 M19:М Q20:280 X21:В Z14:230 E3:200',home:domestic30,tail:outlet100,
 notes:['На схеме листа 52 и в позиции 19 перечня на листе 53 указан резервный счётчик Ду 100. В заголовке перечня на листе 53 напечатано Ду 80.']})
add(54,100,{homeDN:80,fireMeter:80,tee:9,smallElbow:14,wall:400,upperTotal:1400,lowerTotal:2270,
 fire:'E3:200 V4:230 T11:200 P5:425 M6:М Q7:285 R11:200 Z13:230 E3:200',
 home:'E14:150 V12:210 P5:425 M6:L Q7:285 X8:А V12:210 E14:150',tail:outlet100})
add(56,100,{homeDN:80,tee:9,smallElbow:14,wall:400,upperTotal:1400,lowerTotal:2270,
 fire:'E3:200 V4:230 P5:500 M6:М Q7:280 X8:В Z13:230 E3:200',
 home:'E14:150 V12:210 P15:425 M16:L Q17:285 X11:А V12:210 E14:150',tail:outlet100})
add(58,100,{homeDN:50,homeMeter:'20–50',tee:11,smallElbow:12,wall:400,lowerTotal:1035,
 fire:'E3:200 Z13:230 K10:350',home:separate50})
add(60,100,{homeDN:80,tee:9,smallElbow:14,wall:400,lowerTotal:'?95',
 notes:['Лист 60: первый разряд общего размера между задвижками хозяйственной линии неразборчив. Размер уточнить по оригиналу и по месту.'],
 fire:'E3:200 Z13:230 K10:350',home:'E14:150 V4:210 P5:425 M6:L Q7:285 V4:210 K8:310'})

add(62,150,{homeDN:150,homeMeter:'20–50',wall:450,lowerTotal:1640,
 home:'E3:250 V4:280 T11:350 F12:200…230 P:L₁ M5–9:L Q:L₂ R11:350 V4:280 K10:460'})
add(64,150,{homeDN:150,homeMeter:80,wall:450,lowerTotal:1640,
 home:'E3:250 V4:280 T9:300 P5:425 M6:L Q7:285 X8:А R9:300 V4:280 K10:460'})
add(66,150,{homeDN:150,homeMeter:100,wall:450,lowerTotal:1640,
 home:'E3:250 V4:280 T9:250 P5:500 M6:L Q7:280 X8:А R9:250 V4:280 K10:460'})
add(68,150,{homeDN:150,wall:450,lowerTotal:1640,
 home:'E3:250 V4:280 P5:750 M6:L Q7:230 X8:А V4:280 K10:460'})

const outlet150='E3:250 K10:460'
add(70,150,{homeDN:50,homeMeter:'20–50',fireMeter:'20–50',tee:11,smallElbow:15,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 T12:350 P:L₁ M5–9:L Q:L₂ C18:В R12:350 Z14:280 E3:250',home:domestic30,tail:outlet150})
add(72,150,{homeDN:50,homeMeter:'20–50',fireMeter:80,tee:11,smallElbow:15,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 T12:300 P18:425 M19:М Q20:285 R12:300 Z14:280 E3:250',home:domestic30,tail:outlet150})
add(74,150,{homeDN:50,homeMeter:'20–50',fireMeter:100,tee:11,smallElbow:15,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 T12:250 P18:500 M19:М Q20:280 R12:250 Z14:280 E3:250',home:domestic30,tail:outlet150})
add(76,150,{homeDN:50,homeMeter:'20–50',tee:11,smallElbow:15,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 P18:750 M19:М Q20:230 X21:В Z14:280 E3:250',home:domestic30,tail:outlet150})
add(78,150,{homeDN:80,fireMeter:80,tee:9,smallElbow:14,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 T11:300 P5:425 M6:М Q7:285 R11:300 Z13:280 E3:250',
 home:'E14:150 V12:210 P5:425 M6:L Q7:285 X8:А V12:210 E14:150',tail:outlet150})
const domestic80='E14:150 V12:210 P15:425 M16:L Q17:285 X11:А V12:210 E14:150'
add(80,150,{homeDN:80,fireMeter:100,tee:9,smallElbow:14,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 T8:250 P5:500 M6:М Q7:280 R8:250 Z13:280 E3:250',home:domestic80,tail:outlet150})
add(82,150,{homeDN:80,tee:9,smallElbow:14,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 P5:750 M6:М Q7:230 X8:А Z13:280 E3:250',home:domestic80,tail:outlet150})
add(84,150,{homeDN:100,fireMeter:100,tee:9,smallElbow:14,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 T11:250 P5:500 M6:М Q7:280 R11:250 Z13:280 E3:250',
 home:'E14:200 V12:230 P5:500 M6:L Q7:280 X8:А V12:230 E14:200',tail:outlet150})
add(86,150,{homeDN:100,tee:9,smallElbow:14,wall:500,upperTotal:1600,lowerTotal:2670,
 fire:'E3:250 V4:280 P5:750 M6:М Q7:230 X8:В Z13:280 E3:250',
 home:'E14:200 V12:230 P15:500 M16:L Q17:280 X11:А V12:230 E14:200',tail:outlet150})
add(88,150,{homeDN:50,homeMeter:'20–50',tee:11,smallElbow:12,wall:500,lowerTotal:1035,
 fire:'E3:250 Z13:280 K10:460',home:separate50})
add(90,150,{homeDN:80,tee:9,smallElbow:14,wall:500,lowerTotal:'?95',
 notes:['Лист 90: первый разряд общего размера между задвижками хозяйственной линии неразборчив. Размер уточнить по оригиналу и по месту.'],
 fire:'E3:250 Z13:280 K10:460',home:'E14:150 V4:210 P5:425 M6:L Q7:285 V4:210 K8:310'})
add(92,150,{homeDN:100,tee:9,smallElbow:14,wall:500,lowerTotal:1095,
 fire:'E3:250 Z13:280 K10:460',home:'E14:200 V4:230 P5:500 M6:L Q7:280 V4:230 K8:350'})

export default records
