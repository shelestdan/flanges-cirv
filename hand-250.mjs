// ЦИРВ 02А, приложение 8. Ключ — страница PDF; на этих листах печатный номер больше на 8.
// Состав, позиции и размерные цепи считаны раздельно с вида спереди, плана и парного перечня.
// Размеры на полках в мм; координаты и ширина знаков заданы только для размещения.
const pageSettings = [
  // PDF, компоновка, хозяйственный счётчик, резервный счётчик, габарит с двумя звёздочками
  [300,'single',100,0,2000], [302,'single',150,0,2000], [304,'single',200,0,2300],
  [306,'single',250,0,2300],
  [308,'dual',0,100,3500], [310,'dual',0,150,3500], [312,'dual',0,200,4000],
  [314,'dual',0,250,4000],
  [316,'dual',65,100,3500], [318,'dual',65,150,3500], [320,'dual',65,200,4000],
  [322,'dual',65,250,4000],
  [324,'dual',80,100,3500], [326,'dual',80,150,3500], [328,'dual',80,200,4000],
  [330,'dual',80,250,4000],
  [332,'dual',100,100,3500], [334,'dual',100,150,3500], [336,'dual',100,200,4000],
  [338,'dual',100,250,4000],
  [340,'dual',150,150,3500], [342,'dual',150,200,4000], [344,'dual',150,250,4000],
  [346,'dual',200,200,4000], [348,'dual',200,250,4000],
  [350,'split',0,0,1040], [352,'split',65,0,1270], [354,'split',80,0,995],
  [356,'split',100,0,1100], [358,'split',150,0,1300], [360,'split',200,0,1820],
]
const fireLengths = {100:[450,500,280],150:[350,750,230],200:[250,1000,450],250:[0,1250,580]}
const homeLengths = {
  // Колено слева, задвижка, ПДС, ППС, колено справа (цифры как на плане).
  65:[150,210,350,200,150],80:[150,210,425,285,150],100:[200,230,500,280,200],
  150:[250,280,750,230,250],200:[250,280,1000,450,300],
}
const smallMeters=[20,25,32,40,50]
const makeView=()=>({pipes:[],parts:[],dims:[],labels:[],guides:[]})
const seg=(kind,pos,size,reverse=false)=>({kind,pos:String(pos),size:String(size),reverse})
function standardItems(){
  return {1:'Патрубок ПФГ 250',2:'Стяжка, Ду 250 мм',3:'Колено УФ 250'}
}
const valve=dn=>'Задвижка клиновая, Ду '+dn+' мм'
const check=dn=>'Клапан обратный, Ду '+dn+' мм'
const pds=dn=>'Патрубок до счётчика (ПДС), Ду '+dn+' мм'
const pps=dn=>'Патрубок после счётчика (ППС), Ду '+dn+' мм'
const meter=dn=>'Счётчик Ду '+dn+' мм'
const electric='Задвижка с электроприводом, Ду 250 мм'
const comp=dn=>'2-й патрубок после счётчика (компенсатор), Ду '+dn+' мм'
function smallItems(items){
  smallMeters.forEach((dn,i)=>{items[5+i]=meter(dn)+' в обвязке ЦИРВ02.'+String(1+2*i).padStart(2,'0')+'.00.00'})
  items['5–9']='Один счётчик выбранного Ду: 20, 25, 32, 40 или 50 мм (поз. 5–9)'
}
function single(page,dn){
  const [red,before,after]=fireLengths[dn]
  // У одиночной линии с Ду 200 ППС имеет 435; пожарная ветвь с тем же Ду имеет 450.
  const items={...standardItems(),4:valve(250),5:pds(dn),6:meter(dn),7:pps(dn)}
  const run=[seg('elbow',3,300),seg('valve',4,450)]
  if(red){items[9]='Переход ПФ 250×'+dn;run.push(seg('reducer',9,red))}
  run.push(seg('pipe',5,before),seg('meter',6,'L'),seg('spool',7,page===304?435:after))
  if(red)run.push(seg('reducer',9,red,true))
  const cv=dn===250?8:10
  items[cv]=check(250);run.push(seg('valve',4,450),seg('check',cv,600))
  return {items,upper:run}
}
function dual(page,dn,fire){
  const small=dn===0, same=dn===fire
  const branch=small||dn===65?80:dn
  const tee=small?11:9
  const endBend=small?15:same?14:18
  const fireMeter=small?19:6,firePds=small?18:5,firePps=small?20:7
  const fireRed=small?12:same?12:16
  const electricPos=small?14:same?11:15
  const fireValveLabel=page===338?11:electricPos
  const valvePos=small?13:same?13:17
  const lowerPds=small?'':same?5:12,lowerMeter=small?'5–9':same?6:13,lowerPps=small?'':same?7:14
  const [red,pred,post]=fireLengths[fire]
  const items={...standardItems(),4:valve(250),10:check(250),[tee]:'Тройник ТФ 250×'+branch,
    [endBend]:'Колено УФ '+branch,[electricPos]:electric,[firePds]:pds(fire),
    [firePps]:pps(fire),[fireMeter]:meter(fire),[valvePos]:valve(small?50:branch)}
  const upper=[seg('elbow',3,300),seg('valve',4,450)]
  if(red){items[fireRed]='Переход ПФ 250×'+fire;upper.push(seg('reducer',fireRed,red))}
  upper.push(seg('pipe',firePds,pred),seg('meter',fireMeter,'M'),seg('spool',firePps,post))
  if(red)upper.push(seg('reducer',fireRed,red,true))
  if(page===338)items[11]='Выноска 11 над электрозадвижкой; в перечне электрозадвижка указана под № 15'
  upper.push(seg('electric',fireValveLabel,450),seg('elbow',3,300))
  const l=homeLengths[dn]
  const lower=[seg('elbow',endBend,small?150:l[0])]
  if(small){
    smallItems(items)
    Object.assign(items,{16:'Фильтр, Ду 50 мм (патрубок вместо фильтра)',17:comp(50),21:'Переход ПФ 50×80'})
    lower.push(seg('reducer',21,200),seg('valve',13,180),seg('filter',16,230),
      seg('pipe','','L₁'),seg('meter','5–9','L'),seg('pipe','','L₂'),seg('spool',17,'A'),
      seg('valve',13,180),seg('reducer',21,200,true),seg('elbow',15,150))
  }else{
    Object.assign(items,{8:comp(dn),[lowerPds]:pds(dn),[lowerMeter]:meter(dn),[lowerPps]:pps(dn)})
    lower.push(seg('valve',valvePos,l[1]))
    if(dn===65){items[11]='Переход ПФ 80×65';lower.push(seg('reducer',11,200))}
    lower.push(seg('pipe',lowerPds,l[2]),seg('meter',lowerMeter,'L'),seg('spool',lowerPps,l[3]),seg('spool',8,'A'))
    if(dn===65)lower.push(seg('reducer',11,200,true))
    lower.push(seg('valve',valvePos,l[1]),seg('elbow',endBend,l[4]))
  }
  return {items,upper,lower,tee}
}
function split(dn){
  const small=dn===0, branch=small||dn===65?80:dn
  const tee=small?11:9, fireValve=small?13:10, fireCheck=small?10:12, bend=small?12:13
  const items={...standardItems(),4:valve(small?50:branch),[tee]:'Тройник ТФ 250×'+branch,
    [fireValve]:electric,[fireCheck]:check(250),[bend]:'Колено УФ '+branch}
  const upper=[seg('elbow',3,300),seg('electric',fireValve,450),seg('check',fireCheck,600)]
  const lower=[seg('elbow',bend,small?150:dn===200?300:homeLengths[dn][0])]
  if(small){
    smallItems(items)
    Object.assign(items,{14:'Фильтр, Ду 50 мм (патрубок вместо фильтра)',15:check(50),16:'Переход ПФ 80×50'})
    lower.push(seg('reducer',16,200),seg('valve',4,180),seg('filter',14,230),seg('pipe','','L₁'),
      seg('meter','5–9','L'),seg('pipe','','L₂'),seg('valve',4,180),seg('check',15,230))
  }else{
    const v=dn===200?330:homeLengths[dn][1]
    Object.assign(items,{5:pds(dn),6:meter(dn),7:pps(dn),8:check(branch)})
    lower.push(seg('valve',4,v))
    if(dn===65){items[11]='Переход ПФ 80×65';lower.push(seg('reducer',11,200))}
    lower.push(seg('pipe',5,homeLengths[dn][2]),seg('meter',6,'L'),seg('spool',7,dn===200?435:homeLengths[dn][3]))
    if(dn===65)lower.push(seg('reducer',11,200,true))
    lower.push(seg('valve',4,v),seg('check',8,({65:310,80:310,100:350,150:480,200:500})[dn]))
  }
  return {items,upper,lower,tee}
}

// A run is placed symbol by symbol along the pipe. Distances below are screen spacing;
// each separate printed measurement is attached to the two corresponding axis/face anchors.
function boundaries(run,x,extent){
  const weights=run.map(s=>s.size==='A'?170:s.size==='L'||s.size==='M'?86:
    Math.min(165,Math.max(74,49+(Number.parseInt(s.size)||290)*0.084)))
  const scale=extent/weights.reduce((a,b)=>a+b,0), edges=[x]
  for(const w of weights)edges.push(edges.at(-1)+w*scale)
  return edges
}
function lineParts(view,run,edges,y,side,{skipFirst=false,skipLast=false}={}){
  run.forEach((s,i)=>{
    if(!i&&skipFirst||i===run.length-1&&skipLast)return
    const a=edges[i],b=edges[i+1],w=b-a
    view.parts.push([s.kind,s.pos,(a+b)/2,y,s.reverse?180:0,w-8,side])
  })
}
function measure(view,a,y,b,value,offset){
  view.dims.push([a,y,b,y,String(value),offset])
}
function chain(view,run,edges,y,offset,skipGaskets=[]){
  run.forEach(({size},i)=>{
    measure(view,edges[i],y,edges[i+1],size,offset)
    if(i>0&&!skipGaskets.includes(i)){
      const x=edges[i], axis=y+offset, tip=axis+(offset<0?-22:22)
      view.guides.push('M'+x+' '+axis+'L'+(x+10)+' '+tip+'h12')
      view.labels.push([x+17,tip-3,'3*'])
    }
  })
}
function vert(view,x,a,b,value,offset=-72){
  view.dims.push([x,a,x,b,String(value),offset])
}
function wall(view,x,y,length=170){
  view.guides.push('M'+x+' '+(y+length)+'V'+y+'h180')
  for(let dx=0;dx<180;dx+=13)view.guides.push('M'+(x+dx)+' '+y+'l7 -8')
  for(let dy=10;dy<length;dy+=13)view.guides.push('M'+x+' '+(y+dy)+'l-7 8')
}
function frontInlet(v,x,yJunction,yUpper,single,tee){
 const yB=yJunction+70, yCoupling=yB+80, yFloor=yCoupling+48
 v.pipes.push('M'+x+' '+(yFloor+18)+'V'+(yUpper+35)+'Q'+x+' '+yUpper+' '+(x+35)+' '+yUpper)
 v.guides.push('M'+(x-60)+' '+yFloor+'h125')
 for(let dx=-55;dx<=55;dx+=12)v.guides.push('M'+(x+dx)+' '+yFloor+'l-6 7')
 v.guides.push('M'+(x+26)+' '+(yFloor-5)+'v-23m-4 5 4-6 4 6')
 v.parts.push(['joint','2',x,yCoupling,90,42,'left'],['pipe','1',x,(yB+yCoupling)/2,90,yCoupling-yB-5,'left'])
 vert(v,x,yCoupling,yFloor,'300**',-92);vert(v,x,yB,yCoupling,'500**',-92)
 if(single){vert(v,x,yUpper,yB,300,-92);v.parts.push(['joint','',x,yB,90,37])}
 else{
   v.parts.push(['tee',String(tee),x,yJunction,90,40,'left'],['joint','',x,yB,90,37],['joint','',x,(yUpper+yJunction)/2,90,37])
   for(const [a,b] of [[yB,yJunction],[yJunction,(yUpper+yJunction)/2],[(yUpper+yJunction)/2,yUpper]])vert(v,x,a,b,300,-92)
   v.labels.push([x-70,yB-8,'3*'])
 }
 v.labels.push([x-66,single?yB-7:(yUpper+yJunction)/2-12,'3*'],[x+124,yFloor,'Ввод Ду 250'])
}
function build(page,layout,home,fire,overall){
 const singleLine=layout==='single', splitLines=layout==='split'
 const {items,upper,lower,tee}=singleLine?single(page,home):splitLines?split(home):dual(page,home,fire)
 const front=makeView(), plan=makeView(), x=170,top=185,low=375
 const extent=singleLine?Math.max(580,upper.length*98):splitLines?360:Math.max(upper.length,lower.length)*92
 const a=boundaries(upper,x,extent), b=singleLine?null:boundaries(lower,x,splitLines?lower.length*86:extent)
 const end=a.at(-1)
 frontInlet(front,x,singleLine?top:low,top,singleLine,tee)
 front.parts.push(['bend','3',x+10,top+10,-90,42,'top'])
 lineParts(front,upper,a,top,'top',{skipFirst:true,skipLast:!singleLine&&!splitLines})
 front.pipes.push('M'+(x+35)+' '+top+'H'+(!singleLine&&!splitLines?end-35:end+58))
 if(singleLine){
   front.guides.push('M'+(end+23)+' '+(top+29)+'h35m-6 -4 7 4-7 4');front.labels.push([end+55,top+54,'В сеть Ду 250'])
 }else{
   front.labels.push([x+extent/2,top-125,splitLines?'Противопожарная линия':'Пожарно-резервная линия'])
   front.labels.push([x+(b.at(-1)-x)/2,low+115,'Хозяйственно-питьевая линия'])
   if(!splitLines){
     front.pipes.push('M'+(end-35)+' '+top+'Q'+end+' '+top+' '+end+' '+(top+35)+'V'+(low+60)+'Q'+end+' '+(low+90)+' '+(end+35)+' '+(low+90)+'H'+(end+210))
     front.parts.push(['bend','3',end-10,top+10,0,42,'top'],['joint','',end,(top+low)/2,90,38],
       ['tee',String(tee),end,low,90,40,'right'],['joint','',end,low+43,90,38],['bend','3',end+10,low+82,0,42,'right'],['check','10',end+118,low+90,0,65,'right'])
     front.labels.push([end+115,low+148,'В сеть Ду 250'])
   }else{
     front.labels.push([end+88,top+43,'Пожарный выход Ду '+(page===358?'200':'250')],[b.at(-1)+75,low+44,'Питьевой выход Ду '+(home||50)])
   }
   const endLower=b.at(-1)
   front.pipes.push('M'+x+' '+low+'H'+(splitLines?endLower+36:endLower))
   // In front elevation these elbows are seen end-on, adjoining the tees.
   front.parts.push(['elbow',lower[0].pos,x+29,low,0,34,'bottom'])
   if(!splitLines)front.parts.push(['elbow',lower.at(-1).pos,end-28,low,180,34,'bottom'])
   lineParts(front,lower,b,low,'bottom',{skipFirst:true,skipLast:!splitLines})
 }
 // Plan. The inlet and the outlet (dual layout) lie on the fire line axis;
 // the domestic line curves down from the inlet, rejoining only in the dual layout.
 const y=190, h=370, wallX=x-110, wallY=y-115
 wall(plan,wallX,wallY,h-wallY+100)
 plan.pipes.push('M'+x+' '+y+'H'+(end+(layout==='dual'?215:55)))
 plan.parts.push(['elbow','',x,y,0,40])
 lineParts(plan,upper,a,y,'top',{skipFirst:true,skipLast:layout==='dual'})
 if(layout==='dual'){
   const extra=[...a,end+76,end+176]
   const topParts=[...upper,seg('elbow','',300),seg('check','10',600)]
   chain(plan,topParts,extra,y,-75,[upper.length])
   plan.parts.push(['elbow','',end,y,0,40],['check','10',end+126,y,0,62])
 }else chain(plan,upper,a,y,singleLine?82:-75)
 vert(plan,x,wallY,y,'500**',-62)
 if(singleLine){
   measure(plan,wallX,y,x,'600**',82)
   measure(plan,a[2],y,a[a.length-3],overall+'**',145)
 }else{
   const right=b.at(-1)
   plan.pipes.push('M'+x+' '+y+'V'+(h-34)+'Q'+x+' '+h+' '+(x+36)+' '+h+'H'+(splitLines?right+40:end-36)+(splitLines?'':'Q'+end+' '+h+' '+end+' '+(h-34)+'V'+y))
   lineParts(plan,lower,b,h,'bottom',{skipFirst:true,skipLast:!splitLines})
   chain(plan,lower,b,h,80)
   measure(plan,wallX,h,x,'600**',80)
   if(splitLines){
     // Sheet 362 uniquely terminates the 995** extension at the meter outlet.
     const start=home===0?3:2
     const stop=page===354?4:lower.length-2
     measure(plan,b[start],h,b[stop],overall+'**',146)
     plan.labels.push([end+114,y+22,'Пожарный выход Ду '+(page===358?'200':'250')],[right+75,h+35,'Питьевой выход Ду '+(home||50)])
   }else measure(plan,x,h,end,overall+'**',145)
   plan.labels.push([x+extent/2,y+52,splitLines?'Противопожарная линия':'Пожарно-резервная линия'],
     [x+(right-x)/2,h-48,'Хозяйственно-питьевая линия'])
 }
 const notes=['3* — толщина прокладки в стыке; размеры ** уточняют по месту.']
 if(layout==='dual')notes.push('L и M — монтажные длины счётчиков, A — размер по месту.')
 if(page===338)notes.push('На схеме листа 346 электрозадвижка подписана № 11. В перечне листа 347 электрозадвижка стоит под № 15, строка 11 пуста.')
 if(page===358)notes.push('На листе 366 пожарный выход подписан Ду 200. В перечне листа 367 пожарная арматура указана Ду 250. Уточните присоединение по проекту.')
 if(page===354)notes.push('На листе 362 границы размера 995** проведены от выходного фланца первой задвижки до выходного фланца счётчика.')
 return {front,plan,items,notes}
}
export default Object.fromEntries(pageSettings.map(([page,...selection])=>[page,build(page,...selection)]))
