// Front elevation, ЦИРВ 02А, sheet 20. Coordinates are drawing-space anchors
// for the symbols and leaders; none are used to determine an installation length.
const FIRE='Пожарно-резервная линия'
const HOME='Хозяйственно-питьевая линия'
const viewport={x:275,y:2,width:785,height:440}
const pipe=d=>`<path class="s20-pipe" d="${d}"/><path class="s20-bore" d="${d}"/><path class="s20-axis" d="${d}"/>`
const joint=(x,y,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle})"><rect class="s20-flange" x="-4" y="-19" width="8" height="38" rx="1"/><path class="s20-seam" d="M0 -19v38"/></g>`
const bonnet=(x,y,electric=false)=>`<g transform="translate(${x} ${y})">
  <path class="s20-piece" d="M-23 -17 0 0 -23 17ZM23 -17 0 0 23 17Z"/>
  <path class="s20-seam" d="M0 0v-22${electric?'':'m-7 0h14'}"/>
  ${electric?'<circle class="s20-piece" cy="-24" r="4"/>':''}</g>`
const meter=(x,y)=>`<g transform="translate(${x} ${y})"><path class="s20-piece" d="M-28 -7 -19 -8Q-15 -15 5 -15Q18 -15 22 -8L28 -7V7L22 8Q18 15 3 15Q-15 15 -20 8L-28 7Z"/><rect class="s20-piece" x="-12" y="-18" width="22" height="4"/><path class="s20-seam" d="M-16 -8h33"/></g>`
const tap=(x,y)=>`<g transform="translate(${x} ${y})"><path class="s20-piece" d="M-3 6h6v18h-6z"/><circle class="s20-piece" cy="31" r="7"/><path class="s20-seam" d="M-5 28l10 5"/></g>`
const check=(x,y)=>`<g transform="translate(${x} ${y})"><path class="s20-piece" d="M-29 -19 0 0 -29 19Z"/><path class="s20-dark" d="M29 -19 0 0 29 19Z"/></g>`

// line, component index (drawing-only @ tokens excluded), part anchor, balloon centre.
// The two rows around each tee are distinct physical parts: an end-on elbow
// and the tee on the riser. Keep the leaders on their individual outlines.
const leaders=[
 ['main',0,389,380,325,393],['main',1,387,331,325,339],
 ['main',2,385,213,322,202],['main',3,847,210,919,195],
 ['main',4,855,286,955,247],['main',5,909,313,970,288],
 [FIRE,0,410,138,398,78],[FIRE,1,451,131,459,78],
 [FIRE,3,601,120,601,78],[FIRE,5,719,129,700,78],
 [FIRE,6,776,115,769,78],[FIRE,7,829,137,835,78],
 [HOME,0,378,250,321,254],[HOME,1,452,247,458,303],
 [HOME,2,507,266,521,303],[HOME,4,655,247,656,303],
 [HOME,6,781,248,776,303],[HOME,7,861,242,914,242]
]
const partNames={
 main:['Стяжка','Патрубок','Входной тройник','Выходной тройник','Выходное колено','Обратный клапан'],
 [FIRE]:['Входное колено','Задвижка перед счётчиком','','Счётчик','','Второй патрубок после счётчика','Задвижка с электроприводом','Выходное колено'],
 [HOME]:['Входное колено','Задвижка перед фильтром','Фильтр','','Счётчик','','Задвижка после счётчика','Выходное колено']
}
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])

const drawingStyles=`<style>
.s20 path.s20-pipe,.s20 path.s20-bore,.s20 path.s20-axis,.s20 path.s20-seam,.s20 path.s20-flow,.s20 path.s20-lead{fill:none;stroke-linejoin:round;stroke-linecap:round}
.s20 path.s20-pipe{stroke:#24413a;stroke-width:16}
.s20 path.s20-bore{stroke:#fff;stroke-width:12}
.s20 path.s20-axis{stroke:#90a69a;stroke-width:1;stroke-dasharray:12 3 2 3}
.s20 path.s20-piece,.s20 rect.s20-piece,.s20 circle.s20-piece,.s20 rect.s20-flange,.s20 path.s20-dark{fill:white;stroke:#24413a;stroke-width:2}
.s20 rect.s20-flange{fill:#e2ebe5}.s20 path.s20-dark{fill:#24413a}
.s20 path.s20-seam,.s20 path.s20-flow{stroke:#24413a;stroke-width:1.6}
.s20 .ball path.s20-lead{stroke:#607a6d;stroke-width:1.2}
.s20 .ball circle.s20-disc{fill:#fff;stroke:var(--accent);stroke-width:1.6}
.s20 .ball circle.ball-hit{fill:transparent;stroke:none}
.s20 .ball text{font:650 16px system-ui;fill:var(--accent)}
.s20 .ball:focus-visible circle.s20-disc{stroke:var(--hot);stroke-width:4}
.s20 text.s20-line{font:650 24px system-ui;fill:#24413a}
.s20 text.s20-out{font:500 17px system-ui;fill:#39584a;text-anchor:start}
.s20 .ball text,.s20 text.s20-line{text-anchor:middle}
</style>`

export function balloon(pos,row,x,y,cx,cy,description){
   return `<g class="ball" role="button" tabindex="0" data-row="${row}" data-pos="${escape(pos)}" aria-label="${escape(description)}">
     <title>${escape(description)}</title><path class="s20-lead" d="M${x} ${y}L${cx} ${cy}"/>
     <circle class="s20-disc" cx="${cx}" cy="${cy}" r="14"/><text x="${cx}" y="${cy+5.5}">${escape(pos)}</text>
     <circle class="ball-hit" cx="${cx}" cy="${cy}" r="17"/></g>`
}
export {pipe,joint,bonnet,meter,tap,check,drawingStyles}

export function composition20(def,info){
 const branches=def.chain.find(step=>typeof step==='object')
 const actual=steps=>steps.filter(step=>typeof step==='string' && !step.startsWith('@'))
 const lines={main:actual(def.chain),[FIRE]:actual(branches[FIRE]),[HOME]:actual(branches[HOME])}
 const balloons=leaders.map(([line,index,x,y,cx,cy])=>{
   const token=lines[line][index]
   const {pos}=info(line,token)
   const description='Позиция '+pos+'. '+partNames[line][index]+', '+(line==='main'?'общий участок':line.toLowerCase())
   return balloon(pos,line+':'+index,x,y,cx,cy,description)
 }).join('')
 const upper=135, lower=235
 const assembly=[
   pipe('M390 411V167Q390 135 423 135H812Q844 135 844 167V281Q844 312 878 312H963'),
   pipe('M390 235H844'),
   // Circular end views of the elbows at the ends of the domestic line.
   ...[390,844].map(x=>`<circle class="s20-piece" cx="${x}" cy="${lower}" r="18"/>`),
   pipe('M390 235h17M844 235h-17'),
   joint(390,375,90),joint(390,270,90),joint(390,190,90),joint(844,190,90),joint(844,270,90),
   ...[425,478,559,641,695,748,810].map(x=>joint(x,upper)),
   ...[425,478,535,620,696,754,810].map(x=>joint(x,lower)),
   bonnet(452,upper),bonnet(777,upper,true),bonnet(452,lower),bonnet(782,lower),
   meter(601,upper),meter(657,lower),tap(672,upper),tap(735,lower),
   '<path class="s20-piece" d="M484 228H529V242H518L511 262L501 265L489 242H484Z"/><path class="s20-piece" d="M495 260l22 -10 3 6 -22 10Z"/>',
   joint(879,312),check(910,312),joint(942,312),
   '<path class="s20-seam" d="M320 412h147m-141 0-7 8m25-8-7 8m25-8-7 8m25-8-7 8m25-8-7 8m25-8-7 8m25-8-7 8m25-8-7 8"/>',
   '<path class="s20-flow" d="M416 390v-23m-4 5 4-6 4 6M969 312h43m-7-4 8 4-8 4"/>',
   '<text class="s20-out" x="431" y="387">Ввод Ду 50</text><text class="s20-out" x="908" y="348">В сеть Ду 50</text>'
 ].join('')
 // Both views are registered in drawing units; scale is only a display transform.
 return `<svg xmlns="http://www.w3.org/2000/svg" class="n-draw s20" viewBox="${viewport.x*3} ${viewport.y*3} ${viewport.width*3} ${viewport.height*3}" role="group" aria-label="Состав водомерного узла, вид спереди по листу 20">${drawingStyles}<g transform="scale(3)">${assembly}${balloons}
 <text class="s20-line" x="620" y="43">${FIRE}</text><text class="s20-line" x="624" y="349">${HOME}</text></g></svg>`
}
