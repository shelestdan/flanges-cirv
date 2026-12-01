// Plan projection from the lower drawing of ЦИРВ 02А, sheet 20.
// These are illustration coordinates of joint axes/faces, never dimensions in mm.
// In particular an unentered L or A cannot contribute a length to a calculation.
const FIRE = 'Пожарно-резервная линия'
const HOME = 'Хозяйственно-питьевая линия'
const topEdges = [325,440,620,878,1130,1310,1510,1720,1830,1940,2150]
const bottomEdges = [325,435,625,845,1090,1330,1530,1725,1830]
const topY = 400, bottomY = 710, wallX = 46, wallY = 94
const leftAxis = topEdges[0], rightAxis = bottomEdges.at(-1)

const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const path = (d,cls='line') => '<path class="'+cls+'" d="'+d+'"/>'
const text = (x,y,label,cls='size') => '<text class="'+cls+'" x="'+x+'" y="'+y+'">'+escape(label)+'</text>'
const rect = (x,y,w,h,cls='equipment') => '<rect class="'+cls+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>'
const circle = (x,y,r,cls='equipment') => '<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const flange = (x,y) => rect(x-9,y-53,7,106,'flange')+rect(x+2,y-53,7,106,'flange')
const tick = (x,y) => path('M'+(x-6)+' '+(y+10)+'l12 -20','dimtick')

function runPipe(d) {
  return path(d,'pipe-outline')+path(d,'pipe-core')+path(d,'centre')
}
function valve(x1,x2,y,electric=false,check=false) {
  const x=(x1+x2)/2, lo=x1+10, hi=x2-10
  const side=(edge,cls)=>path(`M${edge} ${y-42} L${x} ${y} L${edge} ${y+42} Z`,cls)
  const handle = electric ? path(`M${x} ${y}v-52`)+circle(x,y-58,7) : ''
  return side(lo,'equipment')+side(hi,check?'dark':'equipment')+handle
}
function meter(x,y) {
  return path(`M${x-86} ${y-22} Q${x-63} ${y-25} ${x-38} ${y-47} Q${x} ${y-70} ${x+38} ${y-47} Q${x+61} ${y-25} ${x+86} ${y-22} V${y+22} Q${x+61} ${y+25} ${x+38} ${y+47} Q${x} ${y+70} ${x-38} ${y+47} Q${x-63} ${y+25} ${x-86} ${y+22}Z`,'equipment')+
    circle(x,y,32)+path(`M${x-38} ${y}h76 M${x} ${y-42}v84`,'centre')
}
function mechanics() {
  const bottomLoop = `M${leftAxis} ${topY} V${bottomY-85} Q${leftAxis} ${bottomY} ${leftAxis+95} ${bottomY} H${rightAxis-95} Q${rightAxis} ${bottomY} ${rightAxis} ${bottomY-85} V${topY}`
  const parts=[runPipe(bottomLoop),runPipe(`M${leftAxis} ${topY}H2208`)]
  for(const x of [leftAxis,rightAxis]) {
    parts.push(circle(x,topY,49),circle(x,topY,26),path(`M${x-57} ${topY}h114 M${x} ${topY-56}v112`,'centre'))
    parts.push(rect(x-52,topY+93,104,7,'flange'),rect(x-52,topY+103,104,7,'flange'))
  }
  parts.push(valve(topEdges[1],topEdges[2],topY),meter((topEdges[3]+topEdges[4])/2,topY),
    valve(topEdges[6],topEdges[7],topY,true),valve(topEdges[9],topEdges[10],topY,false,true),
    valve(bottomEdges[1],bottomEdges[2],bottomY),meter((bottomEdges[4]+bottomEdges[5])/2,bottomY),
    valve(bottomEdges[6],bottomEdges[7],bottomY),rect(bottomEdges[2]+10,bottomY-40,bottomEdges[3]-bottomEdges[2]-20,80))
  for(const [edges,y] of [[topEdges,topY],[bottomEdges,bottomY]]) {
    for(const x of edges.slice(1,-1))if(x!==rightAxis)parts.push(flange(x,y))
  }
  parts.push(rect(topEdges[10]-4,topY-53,8,106,'flange'))
  return parts.join('')
}
function wall() {
  const lines=[path(`M${wallX} 894V${wallY}H394`,'wall')]
  for(let x=wallX;x<=386;x+=25)lines.push(path(`M${x} ${wallY}l18 -19`,'hatch'))
  for(let y=wallY+23;y<892;y+=25)lines.push(path(`M${wallX} ${y}l-18 20`,'hatch'))
  return lines.join('')
}
// The broken dimension line encodes an unknown quantity; the footprint is schematic.
function dimension(x1,x2,y,label,symbol='',note='') {
  const mid=(x1+x2)/2
  const line=symbol?path(`M${x1} ${y}H${mid-19}l7 -9m10 18l7 -9H${x2}`,'dimline'):path(`M${x1} ${y}H${x2}`,'dimline')
  const compact = String(label).length*18>x2-x1-7
  // Put the symbol and value on separate baselines when a long range is specified.
  let caption=text(mid,y-12,label)
  if(compact && String(label).includes('=')){
    const [name,value]=String(label).split('=')
    caption=text(mid,y-48,name)+text(mid,y-12,value,'value')
  }
  return '<g'+(symbol?' data-break="'+symbol+'"':'')+'>'+line+tick(x1,y)+tick(x2,y)+caption+
    (note?text(mid,y+33,note,'source'):'')+'</g>'
}
function datum(x1,x2,y,label,key,from,to) {
  return '<g data-extent="'+key+'">'+path(`M${x1} ${from}V${y} M${x2} ${to}V${y}`,'extension')+
    dimension(x1,x2,y,label)+'</g>'
}
function chain(edges,y,partY,values,joints,above) {
  let out=''
  for(const x of edges)out+=path(`M${x} ${partY+(above?-58:58)}V${y+(above?-10:10)}`,'extension')
  values.forEach((v,i)=>{out+=dimension(edges[i],edges[i+1],y,v.label,v.symbol,v.note)})
  const dy=above?-81:74
  for(const i of joints){
    const x=edges[i],end=y+dy
    out+=path(`M${x} ${y}l18 ${dy}h17`,'extension')+text(x+42,end+2,'3*','gasket')
  }
  return out
}
function getLength(info,line,rows,key) {
  const token=rows.find(row=>typeof row==='string' && row.split(' ')[2]===key)
  const v=info(line,token)
  const variable=key==='A'||key==='L'
  const known=key==='A'?/^A=[\d.,]+(?:…[\d.,]+)?$/.test(v.label):Number.isFinite(v.mm)
  if(variable&&!known)return {label:key,symbol:key,note:key==='A'?'по месту':'по паспорту'}
  return {label:v.label}
}
const literal = label=>({label})
export const planStyles=`<style>
  .n-draw.s20-plan path,.n-draw.s20-plan circle,.n-draw.s20-plan rect{stroke:currentColor;fill:none;stroke-width:3}
  .n-draw.s20-plan .equipment,.n-draw.s20-plan .pipe-core{fill:var(--paper,#fff)}
  .n-draw.s20-plan .dark{fill:currentColor}.n-draw.s20-plan .flange{fill:var(--tint,#def)}
  .n-draw.s20-plan .pipe-outline,.n-draw.s20-plan .pipe-core{fill:none;stroke-width:49;stroke-linejoin:round}
  .n-draw.s20-plan .pipe-core{stroke:var(--paper,#fff);stroke-width:43}
  .n-draw.s20-plan .dimline,.n-draw.s20-plan .dimtick,.n-draw.s20-plan .extension,.n-draw.s20-plan .hatch,.n-draw.s20-plan .centre{stroke:var(--muted,#54665c);stroke-width:2}
  .n-draw.s20-plan .extension{stroke-width:1.6}.n-draw.s20-plan .centre{stroke-dasharray:20 6 3 6;stroke-width:1.5}
  .n-draw.s20-plan text{font-family:inherit;text-anchor:middle;stroke:none;fill:currentColor;font-variant-numeric:tabular-nums}
  .n-draw.s20-plan .size,.n-draw.s20-plan .value{font-size:36px;font-weight:600}.n-draw.s20-plan .value{font-size:31px}
  .n-draw.s20-plan .gasket,.n-draw.s20-plan .source,.n-draw.s20-plan .legend{font-size:29px;fill:var(--muted,#43584d)}
  .n-draw.s20-plan .branch{font-size:40px;font-weight:650;fill:var(--accent,#215645)}
  </style>`
export {path,text,rect,circle,flange,tick,runPipe,valve,meter,dimension,datum,chain}

export function dimensions20(def,info) {
  const branches=def.chain.find(part=>typeof part==='object')
  const length=(line,key)=>getLength(info,line,branches[line],key)
  const upper=['125','180'].map(literal).concat(['L1','L','L2','A'].map(k=>length(FIRE,k)),['230','125','125','230'].map(literal))
  const lower=['125','180','200…230'].map(literal).concat(['L1','L','L2'].map(k=>length(HOME,k)),['180','125'].map(literal))
  const topChain=224,bottomChain=839
  const vertical400=path(`M142 ${wallY}V${topY} M142 ${topY}H${leftAxis-53}`,'dimline')+
    tick(142,wallY)+tick(142,topY)+`<text class="size" transform="translate(125 249) rotate(-90)">400**</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" class="n-draw s20-plan" viewBox="0 0 2260 1080" role="img" aria-label="Лист 20, размеры в плане. Верхняя линия пожарно-резервная, нижняя хозяйственно-питьевая.">
${planStyles}`+wall()+mechanics()+vertical400+
    chain(topEdges,topChain,topY,upper,[1,2,3,4,5,6,7,9],true)+
    chain(bottomEdges,bottomChain,bottomY,lower,[1,2,3,4,5,6,7],false)+
    datum(topEdges[2],topEdges[6],67,'985**','fire-between-valves',topChain,topChain)+
    datum(leftAxis,rightAxis,976,'1650**','domestic-tee-axes',bottomChain,bottomChain)+
    dimension(wallX,leftAxis,bottomChain,'400**')+
    text(970,505,FIRE,'branch')+text(970,620,HOME,'branch')+
    text(1130,1050,'мм     ·     3* — прокладка на стыке     ·     ** — уточнить по месту     ·     схема без масштаба','legend')+'</svg>'
}
