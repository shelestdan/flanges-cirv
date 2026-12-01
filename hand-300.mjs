// ЦИРВ 02А, приложение 8: ввод Ду 300. Ключ — страница PDF; печатный номер на восемь больше.
// Видами управляют перечни компонентов. Шаги компоновки обеих проекций — графические единицы.
// Числа размерных цепей, обозначение L/M и общий размер задаются отдельно от этих шагов.
const common = {
  1:'Патрубок ПФГ 300',2:'Стяжка, Ду 300',3:'Колено УФ 300',
  4:'Задвижка клиновая, Ду 300',10:'Клапан обратный, Ду 300'
}
const dn=(name,size)=>name+', Ду '+size
const gate=s=>dn('Задвижка клиновая',s), check=s=>dn('Клапан обратный',s)
const before=s=>dn('Патрубок до счётчика (ПДС)',s), after=s=>dn('Патрубок после счётчика (ППС)',s)
const counter=s=>dn('Счётчик',s), spacer=s=>dn('Второй патрубок после счётчика (компенсатор)',s)
const con=(a,b)=>'Переход ПФ '+a+'×'+b, tee=(a,b)=>'Тройник ТФ '+a+'×'+b
const electric='Задвижка с электроприводом, Ду 300'
const smallMeters=Object.fromEntries([20,25,32,40,50].map((n,i)=>[
  5+i,'Счётчик Ду '+n+' в обвязке ЦИРВ02.'+String(1+2*i).padStart(2,'0')+'.00.00'
]))

// Сверено по верхним размерным цепям отдельных листов. Числа — мм.
const upperPipes={
  150:{transition:450,pds:750,pps:230},
  200:{transition:350,pds:1000,pps:435},
  250:{transition:250,pds:1250,pps:580},
  300:{pds:1500,pps:780}
}
// Остальные типы нижних ветвей сверены по плану: колено, задвижка, ПДС, ППС.
const lowerPipes={
  65:[150,210,350,200],80:[150,210,425,285],100:[200,230,500,280],
  150:[250,280,750,230],200:[300,330,1000,435],250:[300,450,1250,580]
}
const foot=(kind,pos,display,measure,angle=0)=>({kind,pos:String(pos),display,measure,angle})
const bend=(pos,measure,width=70)=>foot('elbow',pos,width,measure)
const joint=(v,x,y,angle)=>v.parts.push(['joint','',x,y,angle,24])
const addDim=(v,x,y,X,Y,label,offset)=>v.dims.push([x,y,X,Y,String(label),offset])
function projection(){return {pipes:[],parts:[],dims:[],labels:[]}}
function baseItems(page,domestic,fire,split){
  if(!fire&&!split){
    const items={...common,5:before(domestic),6:counter(domestic),7:after(domestic)}
    if(domestic<300)items[9]=con(300,domestic)
    else {delete items[10];items[8]=check(300)}
    return items
  }
  if(split && domestic===50){
    return {...common,...smallMeters,4:gate(50),'5–9':'Счётчик Ду 20–50 в соответствующей обвязке (позиции 5–9)',11:tee(300,80),
      12:'Колено УФ 80',13:electric,14:'Фильтр, Ду 50 (патрубок вместо фильтра)',15:check(50),16:con(80,50)}
  }
  if(split){
    const b=Math.max(domestic,80)
    const items={...common,4:gate(page===428?100:b),5:before(domestic),6:counter(domestic),7:after(domestic),
      8:check(b),9:tee(300,b),10:electric,12:check(300),13:'Колено УФ '+b}
    if(domestic===65)items[11]=con(80,65)
    return items
  }
  if(domestic===50){
    const items={...common,...smallMeters,'5–9':'Счётчик Ду 20–50 в соответствующей обвязке (позиции 5–9)',11:tee(300,80),
      13:gate(50),14:electric,15:'Колено УФ 80',16:'Фильтр, Ду 50 (патрубок вместо фильтра)',17:spacer(50),
      18:before(fire),19:counter(fire),20:after(fire),21:con(50,80)}
    if(fire<300)items[12]=con(300,fire)
    return items
  }
  const b=Math.max(domestic,80)
  const items={...common,5:before(fire),6:counter(fire),7:after(fire),8:spacer(domestic),9:tee(300,b)}
  if(domestic===fire){
    Object.assign(items,{11:electric,12:con(300,fire),13:gate(b),14:'Колено УФ '+b})
  }else{
    Object.assign(items,{12:before(domestic),13:counter(domestic),14:after(domestic),15:electric,17:gate(b),18:'Колено УФ '+b})
    if(fire<300)items[16]=con(300,fire)
    if(domestic===65)items[11]=con(80,65)
  }
  return items
}
function mainChain(size,ids,lengthLetter,joined){
  const u=upperPipes[size]
  const [red,pre,meter,post,shut,chk]=ids
  const list=[bend(3,300),foot('valve',4,64,500)]
  if(red)list.push(foot('reducer',red,52,u.transition))
  list.push(foot('pipe',pre,Math.round(75+size*.22),u.pds),foot('meter',meter,66,lengthLetter),
    foot('spool',post,Math.round(45+size*.16),u.pps))
  if(red)list.push(foot('reducer',red,52,u.transition,180))
  list.push(foot(joined?'electric':'valve',shut,64,500))
  if(joined)list.push(bend(3,300))
  else list.push(foot('check',chk,76,700,180))
  return list
}
// The housing assemblies for the meters on positions 5…9 include two unnumbered pipe pieces L₁ and L₂.
function domesticChain(size,fire,split){
  if(size===50){
    const [elbow,red,shut,fil,comp]=split?[12,16,4,14,null]:[15,21,13,16,17]
    const list=[bend(elbow,150,62),foot('reducer',red,48,200),foot('valve',shut,54,180),
      foot('filter',fil,58,230),foot('pipe','',55,'L₁'),foot('meter','5–9',60,'L'),foot('spool','',55,'L₂')]
    if(comp)list.push(foot('pipe',comp,105,'A'))
    list.push(foot('valve',shut,54,180))
    if(split)list.push(foot('check',15,60,230))
    else list.push(foot('reducer',red,48,200,180),bend(elbow,150,62))
    return list
  }
  const same=size===fire
  const [elbow,shut,pre,met,post]=split?[13,4,5,6,7]:same?[14,13,5,6,7]:[18,17,12,13,14]
  const [el,vl,pds,pps]=lowerPipes[size]
  const list=[bend(elbow,el,62),foot('valve',shut,54,vl)]
  if(size===65)list.push(foot('reducer',11,44,200))
  list.push(foot('pipe',pre,86,pds),foot('meter',met,62,'L'),foot('spool',post,65,pps))
  if(!split)list.push(foot('pipe',8,115,'A'))
  if(size===65)list.push(foot('reducer',11,44,200,180))
  list.push(foot('valve',shut,54,vl))
  if(split)list.push(foot('check',8,65,{65:310,80:310,100:350,150:460,200:500,250:600}[size]))
  else list.push(bend(elbow,el,62))
  return list
}

const X=190, FIRE_Y=135, HOME_Y=320
function edges(start,parts,total){
  const sum=parts.reduce((s,p)=>s+p.display,0), points=[start]
  for(const p of parts)points.push(points.at(-1)+p.display*(total??sum)/sum)
  return points.map(Math.round)
}
function equipment(view,chain,xx,y,side,{skipFirst=false,skipLast=false}={}){
  chain.forEach((s,i)=>{
    if(i===0&&skipFirst||i===chain.length-1&&skipLast)return
    const a=xx[i],b=xx[i+1],w=b-a
    view.parts.push([s.kind,s.pos,(a+b)/2,y,s.angle,Math.max(14,w-1),side])
  })
}
function measure(view,chain,xx,y,offset,skipGaskets=[]){
  for(let i=0;i<chain.length;i++){
    addDim(view,xx[i],y,xx[i+1],y,chain[i].measure,offset)
    if(i && !skipGaskets.includes(i))view.labels.push([xx[i],y+offset+(offset<0?-24:24),'3*'])
  }
}
function inlet(view,branched){
  const y=branched?HOME_Y:FIRE_Y, topFlange=y+50, coupling=topFlange+75, floor=coupling+46
  view.parts.push(['pipe','1',X,(topFlange+coupling)/2,90,coupling-topFlange,'left'],
    ['joint','2',X,coupling,90,25,'left'])
  addDim(view,X,topFlange,X,coupling,'500**',-93)
  addDim(view,X,coupling,X,floor,'300**',-93)
  if(branched){
    const upperJoint=(FIRE_Y+y)/2
    for(const [a,b] of [[FIRE_Y,upperJoint],[upperJoint,y],[y,topFlange]])addDim(view,X,a,X,b,300,-93)
    joint(view,X,upperJoint,90)
    view.labels.push([X-72,upperJoint-9,'3*'])
  } else addDim(view,X,FIRE_Y,X,topFlange,300,-93)
  view.labels.push([X-72,topFlange-9,'3*'],[X,floor+31,'Ввод Ду 300 ↑'])
  return floor
}
function planWall(view,y,target,vertical='600**',horizontal='600**'){
  addDim(view,X-90,y,X,y,horizontal,target-y)
  addDim(view,X,y-85,X,y,vertical,-74)
}
function one(page,dn,reach){
  const u=mainChain(dn,[dn===300?0:9,5,6,7,4,dn===300?8:10],'L',false)
  const xx=edges(X,u),right=xx.at(-1)
  const front=projection(),plan=projection(),floor=inlet(front,false)
  front.pipes.push(`M${X} ${floor+8}V${FIRE_Y+32}Q${X} ${FIRE_Y} ${X+32} ${FIRE_Y}H${right+36}`)
  front.parts.push(['bend','3',X+8,FIRE_Y+15,0,24,'top'])
  equipment(front,u,xx,FIRE_Y,'top',{skipFirst:true})
  front.labels.push([right+40,FIRE_Y+59,'В сеть Ду 300 →'])
  plan.pipes.push(`M${X} ${FIRE_Y}H${right+36}`)
  plan.parts.push(['elbow','',X,FIRE_Y,0,24])
  equipment(plan,u,xx,FIRE_Y,'top',{skipFirst:true})
  measure(plan,u,xx,FIRE_Y,82,page===364?[3,7]:[])
  planWall(plan,FIRE_Y,FIRE_Y+82,'500**')
  addDim(plan,xx[2],FIRE_Y,xx[xx.length-3],FIRE_Y,reach+'**',145)
  return {front,plan,items:baseItems(page,dn,0,false)}
}
function branched(page,d,fire,overall,letter,split=false){
  const small=d===50, same=d===fire
  const inletTee=small?11:9
  const high=split?[bend(3,300),foot('electric',small?13:10,64,500),foot('check',small?10:12,76,700,180)]:
    mainChain(fire,[fire===300?0:small||same?12:16,small?18:5,small?19:6,small?20:7,small?14:same?11:15,10],letter,true)
  const low=domesticChain(d,fire,split)
  const front=projection(),plan=projection(),floor=inlet(front,true)
  const lowEdges=edges(X,low,split?null:760)
  // The unmetered fire outlet ends with a pipe of unspecified length.
  // Reserve the relative space occupied by its two devices in each published front view.
  const unmeteredFraction={420:.74,422:.71,424:.72,426:.62,428:.56,430:.52,432:.43}
  const highSpan=split?(lowEdges.at(-1)-X)*unmeteredFraction[page]:760
  const highEdges=edges(X,high,highSpan)
  const topEnd=highEdges.at(-1),bottomEnd=lowEdges.at(-1)
  if(split){
    // Separate outlets: the small branch is projected toward the observer on the front elevation.
    front.pipes.push(`M${X} ${floor+8}V${FIRE_Y+38}Q${X} ${FIRE_Y} ${X+38} ${FIRE_Y}H${Math.max(topEnd,bottomEnd)+35}`,
      `M${X} ${HOME_Y}H${bottomEnd+35}`)
  }else{
    front.pipes.push(`M${X} ${floor+8}V${FIRE_Y+38}Q${X} ${FIRE_Y} ${X+38} ${FIRE_Y}H${topEnd-38}Q${topEnd} ${FIRE_Y} ${topEnd} ${FIRE_Y+38}V${HOME_Y+60}Q${topEnd} ${HOME_Y+95} ${topEnd+35} ${HOME_Y+95}H${topEnd+170}`,
      `M${X} ${HOME_Y}H${bottomEnd}`)
    front.parts.push(['bend','3',topEnd-8,FIRE_Y+12,0,25,'top'],['tee',inletTee,topEnd,HOME_Y-27,90,25,'right'],
      ['bend','3',topEnd+10,HOME_Y+82,0,25,'right'],['check','10',topEnd+108,HOME_Y+95,180,76,'right'])
    joint(front,topEnd,(FIRE_Y+HOME_Y)/2,90);joint(front,topEnd,HOME_Y+50,90)
  }
  front.parts.push(['bend','3',X+8,FIRE_Y+12,0,25,'top'],['tee',inletTee,X,HOME_Y-27,90,25,'left'])
  equipment(front,high,highEdges,FIRE_Y,'top',{skipFirst:true,skipLast:!split})
  equipment(front,low,lowEdges,HOME_Y,'bottom',{skipFirst:true,skipLast:!split})
  front.parts.push(['elbow',low[0].pos,X+9,HOME_Y,0,25,'left'])
  if(!split)front.parts.push(['elbow',low.at(-1).pos,topEnd-9,HOME_Y,180,25,'right'])
  if(!split)front.labels.push([X+330,FIRE_Y-102,'Пожарно-резервная линия'],[X+340,HOME_Y+105,'Хозяйственно-питьевая линия'],
    [topEnd+130,HOME_Y+158,'В сеть объекта Ду 300 →'])
  else front.labels.push([Math.max(topEnd,bottomEnd)+24,FIRE_Y+47,'Противопожарный выход Ду 300 →'],[bottomEnd-70,HOME_Y+158,'Хозяйственный выход Ду '+Math.max(d,small?50:80)+' →'])

  const y=175, yy=345, after=split?Math.max(topEnd,bottomEnd)+35:topEnd+174
  plan.pipes.push(`M${X} ${y}H${after}`)
  if(split){
    plan.pipes.push(`M${X} ${y}V${yy-38}Q${X} ${yy} ${X+38} ${yy}H${bottomEnd+35}`)
  }else{
    plan.pipes.push(`M${X} ${y}V${yy-38}Q${X} ${yy} ${X+38} ${yy}H${topEnd-38}Q${topEnd} ${yy} ${topEnd} ${yy-38}V${y}`)
  }
  plan.parts.push(['tee','',X,y,90,26]);joint(plan,X,y+45,90)
  equipment(plan,high,highEdges,y,'top',{skipFirst:true,skipLast:!split})
  equipment(plan,low,lowEdges,yy,'bottom',{skipFirst:true,skipLast:!split})
  let hiSegments=high, hiPoints=highEdges
  if(!split){
    plan.parts.push(['tee','',topEnd,y,90,26],['check','10',topEnd+104,y,180,76]);joint(plan,topEnd,y+45,90)
    hiSegments=[...high,bend(3,300),foot('check',10,76,700,180)]
    hiPoints=[...highEdges,topEnd+66,topEnd+142]
  }
  measure(plan,hiSegments,hiPoints,y,-70,split?[]:[high.length])
  measure(plan,low,lowEdges,yy,74)
  planWall(plan,y,yy+74,'600**')
  if(split){
    // Face-to-face dimension between shut-off valves on the metered domestic outlet.
    const first=low.findIndex(t=>t.kind==='valve'),last=low.findLastIndex(t=>t.kind==='valve')
    addDim(plan,lowEdges[first+1],yy,lowEdges[last],yy,overall+'**',136)
  }else addDim(plan,X,yy,topEnd,yy,overall+'**',136)
  plan.labels.push([X+345,y+45,split?'Противопожарный водопровод':'Пожарно-резервная линия'],[X+350,yy-43,'Хозяйственно-питьевая линия'])
  const notes=[]
  if(page===428)notes.push('На схеме листа 436 хозяйственный выход указан Ду 150. В позиции 4 перечня листа 437 для задвижки напечатан Ду 100. Уточнить по проекту.')
  if(!split && letter==='L')notes.push('На плане пожарно-резервной линии монтажная длина счётчика обозначена L. Длины счётчиков каждой линии определяют отдельно по их паспортам.')
  return {front,plan,items:baseItems(page,d,fire,split),notes}
}

// Each row corresponds to one checked drawing/specification pair. In particular the
// fire meter symbol is L on some drawings and M on others, even at the same DN.
const singles=[[362,150,2200],[364,200,2500],[366,250,2800],[368,300,2800]]
const duals=[
  [370,50,150,3800,'M'],[372,50,200,4200,'M'],[374,50,250,4400,'L'],[376,50,300,4400,'L'],
  [378,65,150,3800,'M'],[380,65,200,4200,'M'],[382,65,250,4400,'L'],[384,65,300,4400,'M'],
  [386,80,150,3800,'M'],[388,80,200,4200,'M'],[390,80,250,4400,'L'],[392,80,300,4400,'M'],
  [394,100,150,3800,'M'],[396,100,200,4200,'M'],[398,100,250,4400,'L'],[400,100,300,4400,'M'],
  [402,150,150,3800,'M'],[404,150,200,4200,'M'],[406,150,250,4400,'M'],[408,150,300,4400,'M'],
  [410,200,200,4200,'M'],[412,200,250,4400,'L'],[414,200,300,4400,'M'],
  [416,250,250,4400,'M'],[418,250,300,4400,'M']
]
const splits=[[420,50,1040],[422,65,1270],[424,80,995],[426,100,1100],[428,150,1300],[430,200,1820],[432,250,2300]]
export default Object.fromEntries([
 ...singles.map(([page,dn,reach])=>[page,one(page,dn,reach)]),
 ...duals.map(([page,d,fire,reach,letter])=>[page,branched(page,d,fire,reach,letter)]),
 ...splits.map(([page,d,reach])=>[page,branched(page,d,0,reach,'',true)])
])
