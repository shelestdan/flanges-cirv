// Symbolic runs for the front and plan of single, parallel and independently discharged water-meter lines.
const item=(kind,pos,name,length,angle=0)=>({kind,pos:String(pos),name,length:String(length),angle})
const tube=(n,dn,l)=>item('pipe',n,'Патрубок ПФГ '+dn,l)
const tie=(n,dn,l)=>item('joint',n,'Стяжка, Ду '+dn,l)
const bend=(n,dn,l)=>item('elbow',n,'Колено УФ '+dn,l)
const tee=(n,dn,branch,l)=>item('tee',n,'Тройник ТФ '+dn+'×'+branch,l)
const gate=(n,dn,l)=>item('valve',n,'Задвижка клиновая, Ду '+dn,l)
const electric=(n,dn,l)=>item('electric',n,'Задвижка с электроприводом, Ду '+dn,l)
const check=(n,dn,l)=>item('check',n,'Клапан обратный, Ду '+dn,l)
const transition=(n,a,b,l)=>item('reducer',n,'Переход ПФ '+Math.max(a,b)+'×'+Math.min(a,b),l,a<b?180:0)
const pds=(n,dn,l)=>item('pipe',n,'Патрубок до счётчика (ПДС), Ду '+dn,l)
const pps=(n,dn,l)=>item('spool',n,'Патрубок после счётчика (ППС), Ду '+dn,l)
const second=(n,dn,l)=>item('pipe',n,'Второй патрубок после счётчика, Ду '+dn,l)
const meter=(n,dn,l)=>item('meter',n,'Счётчик Ду '+dn,l)
const boundMeter=(n,dn,l)=>item('meter',n,'Счётчик '+dn+' в обвязке',l)
const combo=(n,dn)=>item('combined',n,'Комбинированный счётчик, основной канал Ду '+dn,'L')
const filter=(n,dn,l)=>item('filter',n,'Фильтр, Ду '+dn+' (или патрубок вместо фильтра)',l)
const filterReducer=(n,dn,small,l)=>item('filter',n,'Фильтр-переход ФП '+dn+'×'+small,l)

const view=()=>({pipes:[],parts:[],dims:[],labels:[],guides:[]})
const widths={straightener:115,gauge:65,tap:64,cap:44,support:54,other:84,valve:84,electric:86,check:90,meter:108,combined:118,spool:92,filter:100,reducer:80,pipe:118,elbow:60,tee:60,joint:46}
const rowWidth=a=>a.reduce((w,e)=>w+widths[e.kind],0)
const part=(v,e,x,y,w,side,angle=e.angle)=>v.parts.push([e.kind,e.pos,x,y,angle,w,side])
const source=(proj,x,y,xEnd,value,dy)=>proj.dims.push([x,y,xEnd,y,value,dy])
const vertical=(v,x,from,to,len,dx)=>v.dims.push([x,from,x,to,len,dx])
// A short oblique witness line ties each 3* label to the actual flange face.
function gasket(v,x,y,side){
 const dy=side==='top'?-1:1, anchor=y+dy*17, end=y+dy*91
 v.guides.push(`M${x} ${anchor}V${y+dy*62}l12 ${dy*29}h10`)
 v.labels.push([x+20,end-3,'3*'])
}
function hatch(v,x,y,dx,dy,count){
 v.guides.push(`M${x} ${y}l${dx*count} ${dy*count}`)
 for(let n=0;n<count;n++)v.guides.push(`M${x+dx*n} ${y+dy*n}l-7 ${dy?7:-7}`)
}
function row(v,elems,start,end,y,side,positions,profile=false) {
 let x=start
 const limits=[start],scale=(end-start)/rowWidth(elems)
 for(const [index,e] of elems.entries()){
  const w=widths[e.kind]*scale
  if(e.kind==='elbow'){
   const atLeft=index===0
   if(positions&&profile){
    const turnX=atLeft?x+10:x+w-10
    v.parts.push(['bend',e.pos,turnX,y+(side==='bottom'?-9:9),0,24,side])
   }else if(positions){
    part(v,e,atLeft?x:x+w,y,38,side)
   }
  }else{
   // Adjacent equipment meets at the same pair of flange faces.
   part(v,positions?e:{...e,pos:''},x+w/2,y,w-2,side)
  }
  if(!positions) {
   source(v,x,y,x+w,e.length,side==='top'?-67:65)
   if(x!==start)gasket(v,x,y,side)
  }
  x+=w
  limits.push(x)
 }
 return limits
}
const groupName=d=>d===200?[200,350,300,500]:d===100?[200,350,200,400]:d===80?[180,300,150,400]:[160,300,125,400]
function prepare({dn,homeDN,fireDN,home,fire,teeNo,lowerElbow,specialTie=2,tubeNo=1,tail,homeTotal,fireTotal,inletDimensions=groupName(dn),notes=[]}){
 const front=view(), plan=view(), items={}
 const [base,stand,axis,wall]=inletDimensions
 const riser=tube(tubeNo,dn,stand+'**'),clamp=tie(specialTie,dn,base+'**')
 const x=155, y=100, y2=310, floor=fire?548:359
 const homeStart=x, homeEnd=x+rowWidth(home), commonEnd=x+Math.max(rowWidth(home),fire?rowWidth(fire):0)
 const dual=!!tail,split=!!fire&&!dual
 const topEnd=dual?commonEnd:fire?x+rowWidth(fire):homeEnd
 const lowerEnd=dual?commonEnd:homeEnd
 const addItems=seq=>{for(const e of seq)if(e.pos)items[e.pos]=e.name}
 addItems([riser,clamp,...(fire||[]),...home,...(tail||[])])
 front.labels.push([x+62,floor+31,'Ввод Ду '+dn])
 front.pipes.push('M'+x+' '+floor+'V'+(y+32)+'Q'+x+' '+y+' '+(x+32)+' '+y+'H'+(dual?topEnd-32:topEnd+28))
 const clampY=floor-48,tubeTop=fire?y2+64:y+63
 part(front,clamp,x,clampY,40,'left',90)
 part(front,riser,x,(clampY+tubeTop)/2,clampY-tubeTop,'left',90)
 hatch(front,x-85,floor,10,0,15)
 vertical(front,x,floor,floor-48,base+'**',-105)
 vertical(front,x,floor-48,fire?y2+64:y+63,stand+'**',-105)
 const topRow=fire||home
 if(!fire){
  front.guides.push(`M${x-26} ${tubeTop}l-12 8h-18`)
  vertical(front,x,y+63,y,axis,-105)
  front.labels.push([x-48,tubeTop+5,'3*'])
  row(front,home,x,homeEnd,y,'top',true,true)
  front.labels.push([homeEnd-32,y+60,'В сеть Ду '+dn+' →'])
 }else{
  const t=tee(teeNo,dn,lowerElbow.name.match(/\d+/)[0],axis)
  addItems([t,lowerElbow])
  front.parts.push(['tee',t.pos,x,y2-65,90,42,'left','side'])
  vertical(front,x,y2+64,y2,axis,-105);vertical(front,x,y2,y2-65,axis,-105);vertical(front,x,y2-65,y,axis,-105)
  for(const z of [y2+64,y2-65]){
   front.guides.push(`M${x-24} ${z}l-12 -9h-18`)
   front.labels.push([x-47,z-13,'3*'])
  }
  front.pipes.push('M'+x+' '+y2+'H'+(split?lowerEnd+28:lowerEnd))
  row(front,fire,x,topEnd,y,'top',true,true)
  row(front,home,x,lowerEnd,y2,'bottom',true)
  if(dual){
   front.pipes.push('M'+(topEnd-32)+' '+y+'Q'+topEnd+' '+y+' '+topEnd+' '+(y+32)+'V'+(floor-69)+'Q'+topEnd+' '+(floor-37)+' '+(topEnd+32)+' '+(floor-37)+'H'+(topEnd+rowWidth(tail)))
   front.parts.push(['tee',t.pos,topEnd,y2-65,90,42,'right','side'],['joint','',topEnd,y2+64,90,34,'right'])
   row(front,tail,topEnd,topEnd+rowWidth(tail),floor-37,'bottom',true,true)
   front.labels.push([topEnd+40,floor+69,'В сеть Ду '+dn+' →'])
  }else{
   front.labels.push([topEnd-95,y+56,'Пожарный выход Ду '+dn+' →'],[lowerEnd-100,y2+109,'Хозяйственный выход Ду '+homeDN+' →'])
  }
  front.labels.push([x+160,y-108,dual?'Пожарно-резервная линия':'Противопожарный водопровод'],[x+168,y2-55,'Хозяйственно-питьевая линия'])
 }
 // Plan. The inlet and, for a joined circuit, the outlet have coincident riser
 // axes; unlike the elevation, the domestic line curves toward the observer.
 const upperY=130,lowerY=365
 hatch(plan,x-110,upperY-155,10,0,30)
 hatch(plan,x-110,upperY-155,0,10,fire?46:25)
 plan.pipes.push('M'+x+' '+upperY+'H'+((dual?topEnd+rowWidth(tail):topEnd)+30))
 function ring(a){plan.parts.push(['elbow','',a,upperY,90,48,'left'])}
 ring(x)
 vertical(plan,x,upperY-155,upperY,'400**',-111)
 const upperLimits=row(plan,topRow,x,topEnd,upperY,fire?'top':'bottom',false)
 if(dual){
  ring(topEnd);row(plan,tail,topEnd,topEnd+rowWidth(tail),upperY,'top',false)
 }
 const between=(v,limits,chain,yPos,total,offset)=>{
  const valves=chain.flatMap((e,i)=>(e.kind==='valve'||e.kind==='electric')?[i]:[])
  if(valves.length>=2&&total)source(v,limits[valves[0]+1],yPos,limits[valves.at(-1)],total,offset)
 }
 if(fire){
  plan.pipes.push(dual?'M'+x+' '+upperY+'V'+(lowerY-31)+'Q'+x+' '+lowerY+' '+(x+31)+' '+lowerY+'H'+(lowerEnd-31)+'Q'+lowerEnd+' '+lowerY+' '+lowerEnd+' '+(lowerY-31)+'V'+upperY:'M'+x+' '+upperY+'V'+(lowerY-31)+'Q'+x+' '+lowerY+' '+(x+31)+' '+lowerY+'H'+lowerEnd)
  plan.parts.push(['joint','',x,upperY+40,90,36,'left'])
  if(dual)plan.parts.push(['joint','',lowerEnd,upperY+40,90,36,'right'])
  const lowerLimits=row(plan,home,x,lowerEnd,lowerY,'bottom',false)
  source(plan,x-110,lowerY,x,wall+'**',65)
  between(plan,upperLimits,fire,upperY,fireTotal,-122)
  if(dual&&homeTotal)source(plan,x,lowerY,lowerEnd,homeTotal,127)
  else between(plan,lowerLimits,home,lowerY,homeTotal,127)
  plan.labels.push([x+225,upperY+64,dual?'Пожарно-резервная линия':'Противопожарный водопровод'],[x+225,lowerY-61,'Хозяйственно-питьевая линия'])
 }else{
  source(plan,x-110,upperY,x,wall+'**',65)
  between(plan,upperLimits,home,upperY,homeTotal,-105)
 }
 return {front,plan,items,notes}
}


export {prepare,item,tube,tie,bend,tee,gate,electric,check,transition,pds,pps,second,meter,boundMeter,combo,filter,filterReducer}
