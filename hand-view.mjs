import {renderProjection,fitProjection,kindNames} from './hand-render.mjs'
import {sheets} from './cirv-text.mjs'
import {mountMeterLengths} from './meter-lengths.mjs'

const el=(tag,cls='',text='')=>{
 const node=document.createElement(tag);node.className=cls;node.textContent=text;return node
}
const action=(text,handler)=>{
 const b=el('button','',text);b.type='button';b.onclick=handler;return b
}
const hasPosition=p=>p!=null&&String(p)!==''&&p!=='-'
function itemName(model,scheme,pos,kind){
 const entry=sheets[scheme.specPage]?.items.find(row=>String(row[0])===String(pos))
 const value=model.items[pos]
 const mixed=kind && model.front.parts.some(p=>String(p[1])===String(pos)&&p[0]!==kind)
 if(mixed&&model.notes?.length)return (kindNames[kind]||'Деталь')+' — см. примечание листа'
 return entry?.[1]||((typeof value==='string')?value:value?.name)||kindNames[kind]||'Деталь'
}
export function handSpecification(s,m){
 const root=el('div','hand-spec'),heading=el('h3','','Перечень элементов')
 const table=el('table','c-items'),tr=table.createTHead().insertRow()
 const amounts=m.quantities&&Object.keys(m.quantities).length>0
 for(const v of amounts?['Поз.','Наименование','Кол.']:['Поз.','Наименование']){const th=el('th','',v);th.scope='col';tr.append(th)}
 const body=table.createTBody()
 for(const pos of Object.keys(m.items).sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}))){
  const row=body.insertRow();row.dataset.pos=pos
  row.insertCell().textContent=pos
  row.insertCell().textContent=itemName(m,s,pos)
  if(amounts)row.insertCell().textContent=m.quantities[pos]??'—'
 }
 root.append(heading,table,el('p','c-hint',(amounts?'Таблицы и технические требования':'Количество, таблицы и технические требования')+' приведены в оригинале листа '+s.specSheet+'.'))
 return root
}
export function handDrawing(s,m,state,save){
 const root=el('div','hand-workspace')
 const modes=el('div','seg n-view-mode'),tools=el('div','n-view-tools'),field=el('label','n-find'),finder=el('select')
 modes.setAttribute('role','group');modes.setAttribute('aria-label','Вид листа '+s.sheet)
 const box=el('div','n-drawbox');box.setAttribute('role','region');box.setAttribute('aria-label','Область чертежа')
 const hint=el('p','c-hint'),names=el('div','hand-names'),sizes=el('div','hand-sizes')
 const rows=new Map(),parts=m.front.parts
 let selected=-1,view=state.view==='plan'?'plan':'front',observer
 const origin=action('Состав',()=>setView('front')),plan=action('Размеры',()=>setView('plan'))
 const fit=action('Целиком',()=>setZoom(false)),detail=action('Крупно',()=>setZoom(true))
 modes.append(origin,plan);tools.append(fit,detail)
 field.append('Найти позицию на схеме',finder)
 finder.add(new Option('Выберите деталь',''))
 const numbers=new Map(),seen=new Map()
 for(const [,pos] of parts)if(hasPosition(pos))numbers.set(String(pos),(numbers.get(String(pos))||0)+1)
 const descriptions=parts.map(([kind,num],i)=>{
  if(!hasPosition(num))return ''
  const pos=String(num),n=(seen.get(pos)||0)+1;seen.set(pos,n)
  const name=itemName(m,s,pos,kind),extra=numbers.get(pos)>1?' ('+n+' из '+numbers.get(pos)+')':''
  const label='Поз. '+pos+' — '+name+extra
  finder.add(new Option(label,String(i)));return label
 })
 const list=el('ol','hand-list')
 for(const [i,rowData] of parts.entries()){
  if(!descriptions[i])continue
  const row=el('li','hand-row');row.tabIndex=-1;row.dataset.row='part:'+i
  row.append(el('b','n-pos',String(rowData[1])),el('span','',itemName(m,s,rowData[1],rowData[0])))
  const locate=action('На чертеже',()=>locateBall(i));locate.setAttribute('aria-label','На чертеже: '+descriptions[i])
  row.append(locate);list.append(row);rows.set(i,row)
 }
 names.append(el('h3','','Детали на схеме'),list)
 const meterPanel=mountMeterLengths(s)
 if(meterPanel)sizes.append(meterPanel)
 sizes.append(el('p','c-hint','Размеры указаны в миллиметрах. Значения со звёздочками сверяйте с примечаниями перечня.'))
 function mark(i){
  if(selected!==-1)rows.get(selected)?.classList.remove('n-hit')
  selected=i;finder.value=String(i)
  for(const ball of box.querySelectorAll('.ball'))ball.classList.toggle('n-located',ball.dataset.row==='part:'+i)
 }
 function locateBall(i){
  if(view!=='front')return
  setZoom(true);mark(i)
  const b=box.querySelector('[data-row="part:'+i+'"]')
  if(!b)return
  b.focus({preventScroll:true});b.scrollIntoView({block:'center',inline:'center'})
  hint.textContent=descriptions[i]
 }
 function openPart(ball){
  const i=Number(ball.dataset.row.slice(5)),row=rows.get(i)
  if(!row)return
  mark(i);row.classList.add('n-hit');row.focus({preventScroll:true});row.scrollIntoView({block:'center'})
 }
 box.onclick=e=>{const b=e.target.closest('.ball');if(b)openPart(b)}
 box.onkeydown=e=>{
  const b=e.target.closest('.ball')
  if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openPart(b)}
 }
 finder.onchange=()=>{if(finder.value!=='')locateBall(Number(finder.value))}
 function setZoom(on){
  box.classList.toggle('n-detail',on);box.tabIndex=on?0:-1
  fit.setAttribute('aria-pressed',!on);detail.setAttribute('aria-pressed',on)
  if(!on)box.scrollTo(0,0)
 }
 function setView(next,persist=true){
  view=next
  if(persist){state.view=next;save()}
  selected=-1;finder.value='';for(const row of rows.values())row.classList.remove('n-hit')
  origin.setAttribute('aria-pressed',view==='front');plan.setAttribute('aria-pressed',view==='plan')
  field.hidden=names.hidden=view!=='front';sizes.hidden=view!=='plan'
  const svg=renderProjection(m[view],view==='plan',i=>descriptions[i])
  box.replaceChildren(svg)
  observer?.disconnect()
  let frame=0
  const adjust=()=>{frame=0;if(svg.isConnected)fitProjection(svg,box)}
  frame=requestAnimationFrame(adjust)
  observer=new ResizeObserver(()=>{
   if(!svg.isConnected){observer.disconnect();return}
   if(!frame)frame=requestAnimationFrame(adjust)
  })
  observer.observe(svg.querySelector('.hand-ink'))
  hint.textContent=view==='front'?'Номер на чертеже открывает соответствующую деталь.':'План без масштаба. Для чтения размерных цепей выберите «Крупно».'
  setZoom(false)
 }
 root.append(modes,field,tools,box,hint)
 for(const note of Array.isArray(m.notes)?m.notes:m.notes?[m.notes]:[])root.append(el('p','hand-note',note))
 root.append(names,sizes)
 setView(view,false)
 return root
}
