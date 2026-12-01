// Draws a ЦИРВ node as a front view, like the album sheet: real lengths in mm, Ду 50 pipe and flanges to scale.
// Geometry tokens inside a chain: '@U' / '@R' / '@D' set the direction, '@125' is a bare pipe run (e.g. a tee's half).
// A bend's 4th field is the direction it turns to; '(' / ')' draw it end-on (turning towards the viewer) at its start / end.
// A tee with a 4th field leaves its centre in that direction; without one it is entered and its centre is reached.
const V={R:[1,0],L:[-1,0],U:[0,-1],D:[0,1]},ANGLE={R:0,D:90,L:180,U:-90}
const R=29,FL=82,FT=8 // Ду 50: pipe Ø57, flange Ø165 (ГОСТ 33259, Ру 16), half flange thickness
const at=(p,d,n)=>[p[0]+V[d][0]*n,p[1]+V[d][1]*n]
const flange=(p,d)=>V[d][0]?`<rect class="fl" x="${p[0]-FT}" y="${p[1]-FL}" width="${2*FT}" height="${2*FL}"/>`:`<rect class="fl" x="${p[0]-FL}" y="${p[1]-FT}" width="${2*FL}" height="${2*FT}"/>`

// Element bodies in local coordinates: axis along +x from 0 to w.
const bow=(w,h=70)=>`M${FT} ${-h}L${w/2} 0L${FT} ${h}ZM${w-FT} ${-h}L${w/2} 0L${w-FT} ${h}Z`
const body={
 valve:w=>`<path d="${bow(w)}"/><path class="ln" d="M${w/2} 0V-118M${w/2-45} -118H${w/2+45}"/>`,
 evalve:w=>`<path d="${bow(w)}"/><path class="ln" d="M${w/2} 0V-100"/><circle cx="${w/2}" cy="-128" r="28"/><text class="m" x="${w/2}" y="-115">M</text>`,
 check:w=>`<path d="M${FT} -70L${w/2} 0L${FT} 70Z"/><path class="f" d="M${w-FT} -70L${w/2} 0L${w-FT} 70Z"/>`,
 filter:w=>`<rect x="${FT*2}" y="-40" width="${w-FT*4}" height="80"/><g transform="rotate(-35 ${w*.42} 20)"><rect x="${w*.42-24}" y="20" width="48" height="105"/><rect class="fl" x="${w*.42-34}" y="120" width="68" height="18"/></g>`,
 meter:w=>`<rect x="${w*.18}" y="-48" width="${w*.64}" height="96" rx="44"/><circle cx="${w/2}" cy="0" r="34"/><path class="ln" d="M${w/2-34} 0H${w/2+34}"/>`,
}

export function drawScheme(def,info){
 const pipes=[],parts=[],dims=[],vdims=[]
 let p=[0,0],dir='U',riserX=0
 const pipe=(a,b)=>pipes.push(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`)
 function seg(a,b,label,side){
  if(!label)return
  if(a[1]===b[1])dims.push({y:a[1],x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),label,side})
  else if(a[0]===riserX)vdims.push({x:a[0],y0:Math.min(a[1],b[1]),y1:Math.max(a[1],b[1]),label})
 }
 function walk(list,line,side){
  let index=-1
  function ball(pos,pt,placement){
   if(!pos)return
   const where=placement==='left'||placement==='right'?placement:line==='main'?def.balls||'up':placement
   balls_.push({pos,pt,side:where,far:line!=='main',line,index})
  }
  for(const t of list){
   if(typeof t!=='string'){
    const c=[...p];let end=c
    Object.entries(t).forEach(([name,branch],i)=>{p=[...c];walk(branch,name,i?'down':'up');end=p})
    p=end;continue
   }
   if(t[0]==='@'){if(V[t[1]])dir=t[1];else{const a=p;p=at(p,dir,Number(t.slice(1)));pipe(a,p);seg(a,p,'',side)}continue}
   index++
   const [kind,,,turn]=t.split(' ~')[0].split(' '),{mm,label,pos}=info(line,t)
   const a=p
   if(kind==='bend'&&V[turn]){
    const c=at(p,dir,mm),e=at(c,turn,mm),r=Math.min(70,mm*.6)
    const s=at(c,dir,-r),f=at(c,turn,r)
    pipes.push(`M${a[0]} ${a[1]}L${s[0]} ${s[1]}Q${c[0]} ${c[1]} ${f[0]} ${f[1]}L${e[0]} ${e[1]}`)
    parts.push(flange(at(a,dir,FT),dir),flange(at(e,turn,-FT),turn))
    seg(a,c,label,side);seg(c,e,label,side)
    ball(pos,at(c,dir,-r*.3).map((v,i)=>v+(at([0,0],turn,r*.3)[i])),side)
    dir=turn;p=e;continue
   }
   if(kind==='tee'){
    if(turn){ball(pos,a,'right');dir=turn;p=at(p,dir,mm);pipe(a,p);parts.push(flange(at(p,dir,-FT),dir));seg(a,p,label,side);continue}
    p=at(p,dir,mm);pipe(a,p);parts.push(flange(at(a,dir,FT),dir),`<circle class="tee" cx="${p[0]}" cy="${p[1]}" r="52"/>`)
    seg(a,p,label,side);ball(pos,p,'left');continue
   }
   p=at(p,dir,mm);pipe(a,p)
   if(kind==='bend'){ // end-on: a ring where the pipe turns towards the viewer
    const o=turn===')'?p:a
    parts.push(`<circle class="tee" cx="${o[0]}" cy="${o[1]}" r="52"/>`,flange(turn===')'?at(a,dir,FT):at(p,dir,-FT),dir))
    seg(a,p,label,side);ball(pos,[o[0]+(turn===')'?-70:70),o[1]],side);continue
   }
   if(kind==='pipe'&&!V[dir][0]){seg(a,p,label,side);if(a[0]===riserX)parts.push(flange(at(p,dir,-FT),dir));ball(pos,[(a[0]+p[0])/2,(a[1]+p[1])/2],'left');continue}
   parts.push(`<g transform="translate(${a[0]} ${a[1]}) rotate(${ANGLE[dir]})">${(body[kind]||(()=>''))(mm)}${
    `<rect class="fl" x="0" y="${-FL}" width="${2*FT}" height="${2*FL}"/><rect class="fl" x="${mm-2*FT}" y="${-FL}" width="${2*FT}" height="${2*FL}"/>`}</g>`)
   seg(a,p,label,side);ball(pos,[(a[0]+p[0])/2,(a[1]+p[1])/2],side)
  }
 }
 const balls_=[]
 walk(def.chain,'main','down')

 // Dimension chains: one line per row and side, 125 mm off the flanges; balloons beyond them.
 const off=side=>side==='up'?-1:1
 let prevTight=false
 const svgDims=dims.map(d=>{
  const y=d.y+off(d.side)*(FL+110),mid=(d.x0+d.x1)/2
  const tight=d.label.length*26>d.x1-d.x0-8,lift=tight&&!prevTight?54:0;prevTight=tight&&!prevTight
  return `<path class="dim" d="M${d.x0} ${y}H${d.x1}M${d.x0} ${d.y+off(d.side)*(FL+12)}V${y+off(d.side)*20}M${d.x1} ${d.y+off(d.side)*(FL+12)}V${y+off(d.side)*20}"/>`+
   `<path class="tick" d="M${d.x0-12} ${y+12}L${d.x0+12} ${y-12}M${d.x1-12} ${y+12}L${d.x1+12} ${y-12}"/>`+
   `<text class="dt" x="${mid}" y="${y-14-lift}">${d.label}</text>`
 })
 const vx=riserX-FL-110
 const svgV=vdims.map(d=>`<path class="dim" d="M${vx} ${d.y0}V${d.y1}M${vx-20} ${d.y0}H${riserX-FL-12}M${vx-20} ${d.y1}H${riserX-FL-12}"/>`+
  `<path class="tick" d="M${vx-12} ${d.y0+12}L${vx+12} ${d.y0-12}M${vx-12} ${d.y1+12}L${vx+12} ${d.y1-12}"/>`+
  `<text class="dt" transform="translate(${vx-14} ${(d.y0+d.y1)/2}) rotate(-90)">${d.label}</text>`)
 const reach=far=>FL+(far?330:190)
 const svgBalls=balls_.map(({pos,pt,side,far,line,index})=>{
  const b=side==='left'?[pt[0]-330,pt[1]]:side==='right'?[pt[0]+200,pt[1]]:[pt[0],pt[1]+off(side)*reach(far)]
  return `<g class="ball" data-pos="${pos}" data-row="${line}:${index}" tabindex="0" role="button" aria-label="Позиция ${pos}${line==='main'?'':', '+line.toLowerCase()}"><path class="lead" d="M${pt[0]} ${pt[1]}L${b[0]} ${b[1]}"/><circle cx="${b[0]}" cy="${b[1]}" r="40"/><text x="${b[0]}" y="${b[1]+15}">${pos}</text><circle class="ball-hit" cx="${b[0]}" cy="${b[1]}" r="47"/></g>`
 })
 // Inlet and outlet arrows.
 const start=[0,0],arrows=`<text class="lbl c" x="${start[0]}" y="${start[1]+110}">↑ ${def.in.split(' · ')[0]}</text>`+
  `<path class="arrow" d="M${p[0]+40} ${p[1]}h180m-50-24l50 24l-50 24"/><text class="lbl" x="${p[0]+40}" y="${p[1]+90}">в сеть</text>`

 // Fit the view box around everything drawn.
 const xs=[],ys=[]
 const note=(x,y)=>{xs.push(x);ys.push(y)}
 for(const d of pipes)d.match(/-?[\d.]+ -?[\d.]+/g).forEach(s=>{const [x,y]=s.split(' ').map(Number);note(x-FL,y-FL-80);note(x+FL,y+FL+20)})
 dims.forEach(d=>{note(d.x0,d.y+off(d.side)*(FL+170));note(d.x1,d.y)})
 balls_.forEach(({pt,side,far})=>side==='left'?note(pt[0]-380,pt[1]):side==='right'?note(pt[0]+250,pt[1]):note(pt[0],pt[1]+off(side)*(reach(far)+50)))
 note(vx-80,0);note(p[0]+260,p[1]);note(start[0]-220,start[1]+130);note(start[0]+220,start[1]+130)
 const x0=Math.min(...xs)-40,y0=Math.min(...ys)-40,w=Math.max(...xs)+40-x0,h=Math.max(...ys)+40-y0
 const floor=`<path class="floor" d="M${-260} 0H${260}"/>`+Array.from({length:13},(_,i)=>`<path class="hatch" d="M${-240+i*40} 0l-30 40"/>`).join('')
 return `<svg class="n-draw" viewBox="${x0} ${y0} ${w} ${h}" width="${Math.round(w*.3)}" role="group" aria-label="Чертёж узла с переходом к позициям">`+
  floor+`<path class="pipe-o" d="${pipes.join('')}"/><path class="pipe-i" d="${pipes.join('')}"/><path class="axis" d="${pipes.join('')}"/>`+
  parts.join('')+svgDims.join('')+svgV.join('')+svgBalls.join('')+arrows+'</svg>'
}
