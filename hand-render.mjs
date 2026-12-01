// Both projections reuse the symbols of the approved sheets. Coordinates are
// layout units; dimension values come exclusively from the authored sheet model.
import {pipe,joint,bonnet,meter,tap,check,balloon,drawingStyles} from './sheet20-composition.mjs'
import {valve as planValve,meter as planMeter} from './sheet20-dimensions.mjs'
const escape=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[c])
const path=(d,cls='s20-seam')=>`<path class="${cls}" d="${d}"/>`
const piece=d=>path(d,'s20-piece')
const circle=(x,y,r)=>`<circle class="s20-piece" cx="${x}" cy="${y}" r="${r}"/>`
const rect=(x,y,w,h)=>`<rect class="s20-piece" x="${x}" y="${y}" width="${w}" height="${h}"/>`
export const kindNames={pipe:'Патрубок',joint:'Соединение',bend:'Колено',elbow:'Колено',tee:'Тройник',valve:'Задвижка',electric:'Арматура с электроприводом',meter:'Счётчик',combined:'Комбинированный счётчик',filter:'Фильтр',straightener:'Фильтр-струевыпрямитель',spool:'Регулируемый патрубок',reducer:'Переход',check:'Обратный клапан',gauge:'Манометр',tap:'Кран',cap:'Заглушка',support:'Опора',other:'Элемент узла'}

function symbol(kind,w,plan,profile){
 if(kind==='bend')return ''
 if(kind==='tee'&&profile==='side')return joint(0,0)
 const mid=w/2
 const ends=()=>joint(-mid,0)+joint(mid,0)
 const scaleShape=(shape,width)=>`<g transform="scale(${w/width} 1)">${shape}</g>`
 switch(kind){
 case 'pipe':return ends()
 case 'joint':return joint(0,0)
 case 'spool':return ends()+rect(-4,-12,8,24)+tap(w*.23,0)
 case 'valve':case 'electric':case 'check':{
  if(plan)return ends()+`<g class="hand-plan-part" transform="scale(${w/150} .32)">${planValve(-75,75,0,kind==='electric',kind==='check')}</g>`
  return ends()+scaleShape(kind==='check'?check(0,0):bonnet(0,0,kind==='electric'),kind==='check'?64:52)
 }
 case 'combined':case 'meter':{
  const face=plan?`<g class="hand-plan-part" transform="scale(.31)">${planMeter(0,0)}</g>`:meter(0,0)
  return ends()+scaleShape(face,66)+(kind==='combined'?pipe(`M${-w*.31} -8v-19h${w*.62}v19`)+circle(0,-27,6):'')
 }
 case 'filter':case 'straightener':{
  const cx=kind==='filter'?0:-w*.18
  return ends()+rect(-mid+3,-8,w-6,16)+(plan?rect(cx-8,-12,16,24):
    `<g transform="translate(${cx} 0)">${piece('M-16 -5h21l16 28-14 8L-11 5Z')}${piece('M6 28l18-11 3 6-18 10Z')}</g>`)+
    (kind==='straightener'?rect(w*.1,-10,w*.27,20):'')
 }
 case 'reducer':return ends()+piece(`M${-mid+3} -15L${mid-3} -7v14L${-mid+3} 15Z`)
 case 'elbow':case 'tee':return circle(0,0,12)+path(kind==='tee'?'M-10 0h20M0 0v9':'M-9 0h9q5 0 5 5')
 case 'gauge':return path('M0 0v-17')+circle(0,-23,7)+path('M0 -23l3 -4')
 case 'tap':return tap(0,0)
 case 'support':return path('M0 9v20m-14 0h28m-24 0-5 5m13-5-5 5m13-5-5 5')
 case 'cap':return joint(0,0)+path('M5 -17v34')
 case 'other':return rect(-9,-8,18,16)
 default:throw Error('Неизвестный тип детали: '+kind)
 }
}
function dimGeometry([x1,y1,x2,y2,raw,offset=0]){
 const vertical=Math.abs(y2-y1)>Math.abs(x2-x1)
 return {x1,y1,x2,y2,vertical,offset,label:String(raw),x:(x1+x2)/2+(vertical?offset:0),y:(y1+y2)/2+(vertical?0:offset)}
}
function drawDimension(d,used){
 const {x1,y1,x2,y2,vertical,offset,label,x,y}=d
 const n=vertical?Math.abs(y2-y1):Math.abs(x2-x1)
 const gap=/^(?:[LMАAМВБNНH]|[Ll][₁₂12])(?:\*+)?$/.test(label)
 const textWidth=Math.max(16,label.length*7.6+7)
 let lift=-5
 for(let tries=0;tries<8;tries++){
  const tx=vertical?x+lift:x,ty=vertical?y:y+lift
  const w=vertical?14:textWidth,h=vertical?textWidth:14
  if(!used.some(a=>Math.abs(a[0]-tx)<(a[2]+w)/2&&Math.abs(a[1]-ty)<(a[3]+h)/2)){
   used.push([tx,ty,w,h]);break
  }
  lift-=15
 }
 const ext=vertical?`M${x1} ${y1}H${x} M${x2} ${y2}H${x}`:`M${x1} ${y1}V${y} M${x2} ${y2}V${y}`
 const lines=gap?`M${-n/2} 0H-6l3 -3m4 6 3-3H${n/2}`:`M${-n/2} 0h${n}`
 return path(ext,'hand-ext')+`<g class="hand-dimension" transform="translate(${x} ${y}) rotate(${vertical?-90:0})">`+
  path(lines+`M${-n/2-2} 3l4 -6M${n/2-2} 3l4 -6`,'hand-dim')+`<text class="hand-number" y="${lift}">${escape(label)}</text></g>`
}
function overlaps(a,b){return Math.abs(a.x-b.x)<a.w+b.w && Math.abs(a.y-b.y)<a.h+b.h}
function arrangeCallouts(parts,labels){
 const used=parts.map(([,pos,x,y,angle=0,w=48])=>({x,y,w:angle%180===0?w/2:15,h:angle%180===0?17:w/2}))
 for(const [x,y,text] of labels)used.push({x,y:y-5,w:String(text).length*4,h:10})
 return parts.flatMap(([kind,pos,x,y,angle=0,width=48,side='top'],i)=>{
  if(pos==null||String(pos)===''||pos==='-')return []
  const half=Math.max(17,String(pos).length*4.5+5)
  const dx=side==='left'?-1:side==='right'?1:0,dy=dx?0:side==='bottom'?1:-1
  let place
  for(let dist=58;dist<=420&&!place;dist+=40){
   for(const shift of [0,-20,20,-42,42]){
    const target={x:x+dx*dist+dy*shift,y:y+dy*dist+dx*shift,w:half+3,h:19}
    if(!used.some(v=>overlaps(target,v))){place=target;break}
   }
  }
  place??={x:x+dx*465,y:y+dy*465,w:half+3,h:19}
  used.push(place)
  return [{x,y,cx:place.x,cy:place.y,index:i,pos:String(pos),half}]
 })
}
const viewStyles=`<style>
.hand-model .hand-dim,.hand-model .hand-ext,.hand-model .hand-plan-part .centre,.hand-model .hand-plan-part .line{fill:none;stroke:#50685c;stroke-width:1.15}
.hand-model .hand-ext{stroke-width:.7}.hand-model text.hand-number,.hand-model text.hand-label{font:600 14px system-ui;fill:#253d33;text-anchor:middle;stroke:none}
.hand-model text.hand-label{font:600 17px system-ui;fill:#24584b}.hand-model .hand-plan-part .equipment{fill:white;stroke:#24413a;stroke-width:5}.hand-model .hand-plan-part .dark{fill:#24413a;stroke:#24413a;stroke-width:5}
.hand-model .hand-plan-part .pipe-outline,.hand-model .hand-plan-part .pipe-core,.hand-model .hand-plan-part .centre{fill:none;stroke:#24413a;stroke-width:49;stroke-linejoin:round}.hand-model .hand-plan-part .pipe-core{stroke:#fff;stroke-width:43}.hand-model .hand-plan-part .centre{stroke:#90a69a;stroke-width:3;stroke-dasharray:20 6 3 6}
.hand-model .ball rect.s20-disc{fill:white;stroke:var(--accent);stroke-width:1.6}.hand-model .ball.n-located .s20-disc{stroke:var(--hot);stroke-width:3}
</style>`
export function renderProjection(view,plan,nameFor){
 const {pipes,parts,dims=[],labels=[]}=view
 const positions=plan?[]:arrangeCallouts(parts,labels)
 const paths=pipes.map(pipe)
 const guides=(view.guides||[]).map(d=>path(d,'hand-ext'))
 const bodies=parts.map(([kind,,x,y,angle=0,w=48,,profile])=>`<g transform="translate(${x} ${y}) rotate(${angle})">${symbol(kind,w,plan,profile)}</g>`)
 const used=[]
 const annotations=dims.map(dimGeometry).map(d=>drawDimension(d,used))
 const notes=labels.map(([x,y,t])=>`<text class="hand-label" x="${x}" y="${y}">${escape(t)}</text>`)
 const hits=positions.map(({x,y,cx,cy,index,pos,half})=>{
  let markup=balloon(pos,'part:'+index,x,y,cx,cy,nameFor(index))
  if(half>17)markup=markup.replace(/<circle class="s20-disc"[^>]+\/>/,`<rect class="s20-disc" x="${cx-half}" y="${cy-14}" width="${half*2}" height="28" rx="14"/>`)
  return markup
 })
 const result=document.createElementNS('http://www.w3.org/2000/svg','svg')
 result.setAttribute('class','n-draw s20 hand-model');result.setAttribute('role',plan?'img':'group')
 result.setAttribute('aria-label',plan?'Размеры узла, план':'Состав узла, вид спереди с номерами деталей')
 result.innerHTML=drawingStyles+viewStyles+'<g class="hand-ink">'+guides.join('')+paths.join('')+bodies.join('')+annotations.join('')+notes.join('')+hits.join('')+'</g>'
 return result
}
export function fitProjection(svg,box){
 const b=svg.querySelector('.hand-ink').getBBox()
 if(b.width<=0||b.height<=0)return
 // Mobile WebKit refines glyph metrics after the first layout pass. Leave
 // room for the end labels and snap the frame to avoid subpixel resize loops.
 const left=Math.floor((b.x-32)/8)*8,top=Math.floor((b.y-20)/8)*8
 const right=Math.ceil((b.x+b.width+32)/8)*8,bottom=Math.ceil((b.y+b.height+20)/8)*8
 const bounds=[left,top,right-left,bottom-top].join(' ')
 if(svg.getAttribute('viewBox')!==bounds)svg.setAttribute('viewBox',bounds)
 const width=Math.ceil((right-left)*1.6)+'px'
 if(box.style.getPropertyValue('--detail-width')!==width)box.style.setProperty('--detail-width',width)
}
