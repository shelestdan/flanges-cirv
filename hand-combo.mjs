// Hand assembly records for combined meters (supplement 4) and DN65 (supplement 7).
// Keys are PDF pages; diameters and dimension strings below were read from each paired sheet.
// Layout widths are in illustration units. They do not determine a physical length.
const sheets = {}
const shapes = {b:'elbow', v:'valve', e:'electric', f:'filter', m:'meter', c:'combined',
  r:'reducer', x:'reducer', u:'pipe', d:'spool', a:'pipe', k:'check', t:'tee', p:'pipe', j:'joint'}
const nominalWidth = {b:54,v:65,e:65,f:80,m:84,c:102,r:58,x:58,u:94,d:76,a:74,k:76,t:42,p:52,j:32}
const wallOffset = {80:400,100:400,150:500,200:500}
const radius = {50:125,80:150,100:200,150:250,200:300}
const mainEnds = {80:[150,210,310],100:[200,230,350],150:[250,280,460],200:[300,330,500]}
function view(){return {pipes:[],guides:[],parts:[],dims:[],labels:[]}}
function addPart(v,token,x,y,width,side,angle=0){
  const code=token[0], pos=token.slice(1)
  v.parts.push([shapes[code],pos,x,y,code==='x'?180:angle,width,side])
}
function dim(v,x1,y1,x2,y2,value,offset){v.dims.push([x1,y1,x2,y2,String(value),offset])}
function inletFront(v,x,y,dn,fork){
  const middle=dn===80?300:350,base=dn===80?180:200
  const bottom=y+211,joint=y+157,upper=y+61
  v.pipes.push('M'+x+' '+bottom+'V'+(fork?y:y+30))
  const floor=bottom-6
  v.guides.push(`M${x-48} ${floor}h96`)
  for(let dx=-42;dx<46;dx+=12)v.guides.push(`M${x+dx} ${floor}l-7 7`)
  addPart(v,'j2',x,joint,35,'left',90)
  addPart(v,'p1',x,(joint+upper)/2,joint-upper,'left',90)
  v.parts.push(['joint','',x,upper,90,30,'right'])
  dim(v,x,bottom-6,x,joint,base+'**',-120)
  dim(v,x,joint,x,upper,middle+'**',-120)
  dim(v,x,upper,x,y,radius[dn],-120)
  v.guides.push(`M${x-13} ${upper}h-48l-8 -16h-13`)
  v.labels.push([x-82,upper-20,'3*'],[x+38,bottom+27,'Ввод Ду '+dn+' ↑'])
  if(fork){
    dim(v,x,y,x,y-70,radius[dn],-120)
    dim(v,x,y-70,x,y-140,radius[dn],-120)
    v.parts.push(['joint','',x,y-70,90,30,'left'])
    v.guides.push(`M${x-13} ${y-70}h-48l-8 -16h-13`)
    v.labels.push([x-82,y-90,'3*'])
  }
}
function planWall(v,x,y,wall,datumY){
  const wx=x-135,wy=y-146
  v.guides.push(`M${wx} ${datumY+8}V${wy}h185`)
  for(let wallY=wy+12;wallY<datumY+8;wallY+=12)v.guides.push(`M${wx} ${wallY}l-7 7`)
  for(let wallX=wx+10;wallX<wx+185;wallX+=12)v.guides.push(`M${wallX} ${wy}l7 -7`)
  dim(v,wx,y,x,y,wall+'**',datumY-y)
  dim(v,x,wy,x,y,'400**',-76)
}
function chain(v,seq,x,y,extent,side,plan,offset,first='end',last='end'){
  const total=seq.reduce((a,t)=>a+nominalWidth[t[0]],0)
  const scale=extent?extent/total:1
  const edges=[x]
  for(const [index,token] of seq.entries()){
    const w=nominalWidth[token[0]]*scale
    const a=edges.at(-1),center=a+w/2
    if(token[0]==='b'&&(index===0||index===seq.length-1)){
      const atStart=index===0, axis=atStart?a:a+w, turn=atStart?first:last
      if(turn==='end')addPart(v,token,axis,y,24,side)
      else{
        const before=turn==='from-below'?30:-30, after=turn==='to-below'?30:-30
        if(atStart && turn!=='axis')v.pipes.push(`M${axis} ${y+before}Q${axis} ${y} ${axis+30} ${y}`)
        if(!atStart && turn!=='axis')v.pipes.push(`M${axis-30} ${y}Q${axis} ${y} ${axis} ${y+after}`)
        v.parts.push(['bend',token.slice(1),axis+(atStart?8:-8),y+(atStart?before:after)/4,0,20,side])
      }
    }else{
      addPart(v,token,center,y,w,side,plan&&token[0]==='c'?180:0)
    }
    edges.push(a+w)
  }
  // Instrument take-offs are part of the after-meter spool assembly.
  const end=edges.at(-1)
  const cutLeft=seq[0][0]==='b'&&first!=='end'&&first!=='axis'?30:0
  const cutRight=seq.at(-1)[0]==='b'&&last!=='end'&&last!=='axis'?30:0
  v.pipes.push(`M${x+cutLeft} ${y}H${end-cutRight}`)
  if(plan){
    if(seq.length!==plan.length)throw Error('Dimension count does not match components: '+seq.join(' '))
    for(const [i,length] of plan.entries())dim(v,edges[i],y,edges[i+1],y,length,offset)
    const dy=offset>0?19:-19
    for(const edge of edges.slice(1,-1)){
      v.guides.push(`M${edge} ${y+offset}l9 ${dy}h10`)
      v.labels.push([edge+18,y+offset+dy-3,'3*'])
    }
  }
  return edges
}
const tokens=s=>s.split(' ')
const lengths=s=>s.split(' ')
const name=(kind,dn)=>({
 p:'Патрубок ПФГ '+dn, j:'Стяжка, Ду '+dn, b:'Колено УФ '+dn,
 v:'Задвижка клиновая, Ду '+dn, e:'Задвижка с электроприводом, Ду '+dn,
 u:'Патрубок до счётчика (ПДС), Ду '+dn, d:'Патрубок после счётчика (ППС), Ду '+dn,
 m:'Счётчик, Ду '+dn, c:'Комбинированный счётчик, основной канал Ду '+dn,
 k:'Клапан обратный, Ду '+dn, f:'Фильтр, Ду '+dn+' (патрубок вместо фильтра)',
 t:'Тройник ТФ '+dn, r:'Переход ПФ '+dn, x:'Переход ПФ '+dn, a:'Патрубок-компенсатор, Ду '+dn
}[kind])
function lineNames(items,seq,pipeDN,meterDN){
  for(const t of seq){
    const k=t[0], id=t.slice(1)
    if(id in items)continue
    const dn='mcuda'.includes(k)?meterDN:'rx'.includes(k)?pipeDN+'×'+meterDN:pipeDN
    items[id]=name(k,dn)
  }
}
function commonNames(dn){return {1:name('p',dn),2:name('j',dn),3:name('b',dn)}}
const output=(v,x,y,description)=>{v.pipes.push('M'+x+' '+y+'h42');v.labels.push([x+55,y+44,description+' →'])}
function single(page,dn,meterDN,parts,dimensions,between){
  const seq=tokens(parts),ds=lengths(dimensions)
  const items=commonNames(dn);lineNames(items,seq,dn,meterDN)
  const front=view(),plan=view(),x=155,y=125
  inletFront(front,x,y,dn,false)
  const frontEdges=chain(front,seq,x,y,0,'top',null,0,'from-below')
  output(front,frontEdges.at(-1),y,'Ду '+dn)
  const py=215
  const edges=chain(plan,seq,x,py,0,'top',ds,83)
  // End-on inlet elbow in plan (flange seen across its axis).
  plan.parts.push(['joint','',x,py,0,35,'left'])
  planWall(plan,x,py,dn===150?450:wallOffset[dn],py+83)
  const first=seq.findIndex(t=>t[0]==='v'),last=seq.findLastIndex(t=>t[0]==='v')
  dim(plan,edges[first+1],py,edges[last],py,between+(page===259?'*':'**'),125)
  output(plan,edges.at(-1),py,'Ду '+dn)
  sheets[page]={front,plan,items}
}
// One combined meter on the main line. The reducer pair is absent on PDF 216.
single(210,150,50,'b3 v4 f10 r9 u5 c6 d7 x9 v4 k8','250 280 480 350 295 L 185 350 280 460',1950)
single(212,150,80,'b3 v4 f10 r9 u5 c6 d7 x9 v4 k8','250 280 480 300 425 L 285 300 280 460',2110)
single(214,150,100,'b3 v4 f10 r9 u5 c6 d7 x9 v4 k8','250 280 480 250 500 L 280 250 280 460',2130)
single(216,150,150,'b3 v4 f8 u5 c6 d7 v4 k9','250 280 480 750 L 230 280 460',1970)
single(226,200,80,'b3 v4 f10 r9 u5 c6 d7 x9 v4 k8','300 330 650 400 425 L 285 400 330 500',2450)
single(228,200,100,'b3 v4 f10 r9 u5 c6 d7 x9 v4 k8','300 330 650 350 500 L 280 350 330 500',2500)
single(230,200,150,'b3 v4 f10 r9 u5 c6 d7 x9 v4 k8','300 330 650 250 750 L 230 250 330 500',2650)
// Appendix 7: single domestic line with DN65 meter. No filter in these sheets.
single(259,80,65,'b3 v4 r9 u5 m6 d7 x9 v4 k10','150 210 200 350 L 200 200 210 310',1270)
single(261,100,65,'b3 v4 r9 u5 m6 d7 x9 v4 k10','200 230 250 350 L 200 250 230 350',1370)
single(263,150,65,'b3 v4 r9 u5 m6 d7 x9 v4 k10','250 280 300 350 L 200 300 280 460',1470)

function split(page,dn,homeDN,meterDN,fireParts,houseParts,houseDims,between){
  const fire=tokens(fireParts),home=tokens(houseParts),ds=lengths(houseDims)
  const x=155,hy=284,fy=hy-140
  const items=commonNames(dn);lineNames(items,home,homeDN,meterDN);lineNames(items,fire,dn,dn)
  const front=view(),plan=view()
  inletFront(front,x,hy,dn,true)
  front.pipes.push('M'+x+' '+hy+'V'+(fy+30))
  const tee=9
  const outletDN=page===232?50:homeDN
  addPart(front,'t'+tee,x,hy,27,'left',90)
  items[tee]=name('t',dn+'×'+homeDN)
  const f=chain(front,fire,x,fy,0,'top',null,0,'from-below')
  const h=chain(front,home,x,hy,0,'bottom')
  output(front,f.at(-1),fy,'Пожарный выход Ду '+dn)
  output(front,h.at(-1),hy,'Хозяйственный выход Ду '+outletDN)
  // In plan, the fire line continues straight. The domestic branch leaves the tee at right angles.
  const fp=225,hp=fp+151
  addPart(plan,'t'+tee,x,fp,29,'top',90)
  plan.pipes.push(`M${x} ${fp}V${hp-30}`)
  plan.parts.push(['joint','',x,fp+57,90,28,'left'])
  const ef=chain(plan,fire,x,fp,0,'top',mainEnds[dn],-66)
  const eh=chain(plan,home,x,hp,0,'bottom',ds,84,'from-above')
  planWall(plan,x,fp,wallOffset[dn],hp+84)
  // The left wall-to-riser dimension lies on the domestic chain baseline.
  const a=home.findIndex(t=>t[0]==='v'),b=home.findLastIndex(t=>t[0]==='v')
  dim(plan,eh[a+1],hp,eh[b],hp,between+'**',page===224||page===238?-254:129)
  output(plan,ef.at(-1),fp,'Пожарный выход Ду '+dn)
  output(plan,eh.at(-1),hp,'Хозяйственный выход Ду '+outletDN)
  sheets[page]={front,plan,items}
}
// Separate fire and domestic outlets, combined meter on domestic branch.
split(206,100,80,80,'b3 e10 k12','b13 v4 f11 u5 c6 d7 v4 k8','150 210 310 425 L 285 210 310',1330)
split(208,100,100,100,'b3 e10 k8','b3 v4 f11 u5 c6 d7 v4 k8','200 230 350 500 L 280 230 350',1490)
split(218,150,50,50,'b3 e13 k12','b13 v4 f11 u5 c6 d7 v4 k8','125 180 200…230 295 L 185 180 230',990)
split(220,150,80,80,'b3 e10 k12','b13 v4 f11 u5 c6 d7 v4 k8','150 210 310 425 L 285 210 310',1330)
split(222,150,100,100,'b3 e10 k12','b13 v4 f11 u5 c6 d7 v4 k8','200 230 350 500 L 280 230 350',1490)
split(224,150,150,150,'b3 e10 k8','b3 v4 f11 u5 c6 d7 v4 k8','250 280 480 750 L 230 280 460',1970)
split(232,200,80,50,'b3 e10 k12','b13 r14 v4 f11 u5 c6 d7 v4 k8','150 200 180 200…230 295 L 185 180 230',990)
split(234,200,80,80,'b3 e10 k12','b13 v4 f11 u5 c6 d7 v4 k8','150 210 310 425 L 285 210 310',1330)
split(236,200,100,100,'b3 e10 k12','b14 v4 f11 u5 c6 d7 v4 k8','200 230 350 500 L 280 230 350',1490)
split(238,200,150,150,'b3 e10 k12','b13 v4 f11 u5 c6 d7 v4 k8','250 280 480 750 L 230 280 460',1970)
// Separate fire and domestic outlets, domestic DN65 meter.
split(291,80,80,65,'b3 e10 k8','b3 v4 r11 u5 m6 d7 x11 v4 k8','150 210 200 350 L 200 200 210 310',1270)
split(293,100,80,65,'b3 e10 k12','b13 v4 r11 u5 m6 d7 x11 v4 k8','150 210 200 350 L 200 200 210 310',1270)
split(295,150,80,65,'b3 e10 k12','b13 v4 r11 u5 m6 d7 x11 v4 k8','150 210 200 350 L 200 200 210 310',1270)
split(297,200,80,65,'b3 e10 k12','b13 v4 r11 u5 m6 d7 x11 v4 k8','150 210 200 350 L 200 200 210 310',1270)

function dual(page,dn,fireDN,fireParts,fireDims,homeParts,homeDims,tee,check,total){
  const upper=tokens(fireParts),lower=tokens(homeParts),x=155,end=1025,extent=end-x
  const items=commonNames(dn)
  lineNames(items,lower,80,65);lineNames(items,upper,dn,fireDN)
  items[tee]=name('t',dn+'×80');items[check]=name('k',dn)
  const front=view(),plan=view(),fy=128,hy=268
  inletFront(front,x,hy,dn,true)
  front.pipes.push(`M${x} ${hy}V${fy+30}`,
    `M${end} ${fy+30}V${hy+81}Q${end} ${hy+110} ${end+29} ${hy+110}`)
  chain(front,upper,x,fy,extent,'top',null,0,'from-below','to-below')
  chain(front,lower,x,hy,extent,'bottom')
  addPart(front,'t'+tee,x,hy,27,'left',90)
  addPart(front,'t'+tee,end,hy,27,'right',90)
  front.parts.push(['joint','',end,hy-70,90,30,'right'],['joint','',end,hy+61,90,30,'right'])
  front.parts.push(['bend','3',end+13,hy+101,0,31,'bottom'])
  const outlet=chain(front,['k'+check],end+29,hy+110,0,'bottom')
  output(front,outlet.at(-1),hy+110,'В сеть Ду '+dn)
  front.labels.push([(x+end)/2,fy-105,'Пожарно-резервная линия, Ду '+fireDN],
    [(x+end)/2,hy+100,'Хозяйственно-питьевая линия, Ду 65'])

  const py=190,lowerY=365
  const u=chain(plan,upper,x,py,extent,'top',lengths(fireDims),-70)
  const h=chain(plan,lower,x,lowerY,extent,'bottom',lengths(homeDims),83,'from-above','to-above')
  // The straight branch is shown on top in plan, the domestic branch loops below it.
  plan.pipes.push(`M${x} ${py}V${lowerY-30}`,
    `M${end} ${lowerY-30}V${py}`)
  for(const axis of [x,end]){
    addPart(plan,'t'+tee,axis,py,29,'top',90)
    plan.parts.push(['joint','',axis,py+58,90,28,'left'])
  }
  const exit=chain(plan,['b3','k'+check],u.at(-1),py,0,'top',[radius[dn],mainEnds[dn][2]],-70,'axis')
  output(plan,exit.at(-1),py,'В сеть Ду '+dn)
  planWall(plan,x,py,wallOffset[dn],lowerY+83)
  dim(plan,h[0],lowerY,h.at(-1),lowerY,total+'**',135)
  plan.labels.push([(x+end)/2,py+45,'Пожарно-резервная линия'],[(x+end)/2,lowerY-45,'Хозяйственно-питьевая линия'])
  sheets[page]={front,plan,items}
}
// Dual-line drawings: the original designations are M for fire meter and L for domestic meter.
// A may occur on either branch. The printed individual chains, not a normalized size lookup,
// distinguish the twelve pairs below.
dual(265,80,65,
 'b3 v4 r10 u5 m6 d7 x10 e11 b3','150 210 200 350 М 200 200 210 150',
 'b3 v4 r10 u5 m6 d7 x10 v4 b3','150 210 200 350 L 200 200 210 150',8,9,2000)
dual(267,80,80,
 'b3 v4 u5 m6 d7 a8 e15 b3','150 210 425 М 285 A 210 150',
 'b3 v4 r11 u12 m13 d14 x11 v4 b3','150 210 200 350 L 200 200 210 150',9,10,2000)
dual(269,100,65,
 'b3 v4 r13 u5 m6 d7 x13 e11 b3','200 230 250 350 М 200 250 230 200',
 'b12 v14 r10 u5 m6 d7 a15 x10 v14 b12','150 210 200 350 L 200 A 200 210 150',8,9,2240)
dual(271,100,80,
 'b3 v4 r16 u5 m6 d7 x16 e15 b3','200 230 200 425 М 285 200 230 200',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,2240)
dual(273,100,100,
 'b3 v4 u5 m6 d7 a8 e15 b3','200 230 500 М 280 A 230 200',
 'b18 v17 r11 u12 m13 d14 x11 v17 b18','150 210 200 350 L 200 200 210 150',9,10,2000)
dual(275,150,65,
 'b3 v4 r13 u5 m6 d7 x13 e11 b3','250 280 300 350 М 200 300 280 250',
 'b12 v14 r10 u5 m6 d7 a15 x10 v14 b12','150 210 200 350 L 200 A 200 210 150',8,9,2540)
dual(277,150,80,
 'b3 v4 r16 u5 m6 d7 x16 e15 b3','250 280 300 425 М 285 300 280 250',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,2670)
dual(279,150,100,
 'b3 v4 r16 u5 m6 d7 x16 e15 b3','250 280 250 500 М 280 250 280 250',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,2670)
dual(281,150,150,
 'b3 v4 u5 m6 d7 e15 b3','250 280 750 М 230 280 250',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,2420)
dual(283,200,80,
 'b3 v4 r16 u5 m6 d7 x16 e15 b3','300 330 400 425 М 285 400 330 300',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,3070)
dual(285,200,100,
 'b3 v4 r8 u5 m6 d7 x8 e15 b3','300 330 350 500 М 280 350 330 300',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,3070)
dual(287,200,150,
 'b3 v4 r8 u5 m6 d7 x8 e15 b3','300 330 250 750 М 230 250 330 300',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,3070)
dual(289,200,200,
 'b3 v4 u5 m6 d7 e15 b3','300 330 1000 М 435 330 300',
 'b18 v17 r11 u12 m13 d14 a8 x11 v17 b18','150 210 200 350 L 200 A 200 210 150',9,10,3070)

// Local differences between the printed component balloons and adjoining specification.
sheets[208].notes=['На чертеже две выноски № 3. В перечне для колена УФ 100 указана 1 шт.']
Object.assign(sheets[218].items,{10:name('e',150),13:name('b',50)})
sheets[218].notes=['На верхней задвижке и у нижнего колена напечатан № 13. В перечне № 13 — колено УФ 50, № 10 — задвижка с электроприводом Ду 150. Сверьте исполнение перед заказом.']
sheets[220].items[9]=name('t','150×50')
sheets[220].notes=['В перечне № 9 указан тройник ТФ 150×50, а хозяйственный выход чертежа обозначен Ду 80.']
sheets[232].items[4]=name('v',50);sheets[232].items[11]=name('f',50);sheets[232].items[8]=name('k',50)
sheets[232].items[14]=name('r','80×50')
sheets[232].notes=['После перехода № 14 измерительная линия Ду 50, до него отвод от тройника Ду 80.']
Object.assign(sheets[236].items,{13:name('b',100),14:'В перечне отсутствует строка 14'})
sheets[236].notes=['В ответвлении проставлен № 14. В перечне имеется колено УФ 100 под № 13, строка 14 отсутствует.']
sheets[238].items[11]=name('f',100)
sheets[238].notes=['Перечень указывает фильтр № 11 Ду 100; хозяйственный выход обозначен Ду 150.']
sheets[265].items[10]=name('r','65×80')
sheets[271].items[8]='2-й патрубок после счётчика (компенсатор), Ду 80'
sheets[271].notes=['Размер A нанесён на хозяйственной линии. Для позиции 8 перечень указывает Ду 80.']
sheets[273].items[8]='Втулка-компенсатор, Ду 100'
for(const [page,meterDN] of [[285,100],[287,150]]){
  Object.assign(sheets[page].items,{8:'2-й патрубок после счётчика (компенсатор), Ду 65',16:name('r','200×'+meterDN)})
  sheets[page].notes=['На обоих переходах верхней линии напечатан № 8. В перечне переходы указаны под № 16, а № 8 относится к компенсатору.']
}
sheets[285].items[3]=name('b',150);sheets[285].items[10]=name('k',150)
sheets[285].notes.push('В перечне № 3 и 10 указаны Ду 150 при вводе и выходе Ду 200 на чертеже.')

export default sheets
