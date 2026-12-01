import {extracts} from './cirv-extracts.mjs'
import {schemes,findSchemes,schemeForPage,layoutNames,printedItems,billText} from './cirv-catalog.mjs'

const $ = id=>document.getElementById(id)
const storeKey='cirv-02a-selected-positions-v1'
function action(label,fn){
  const button=document.createElement('button')
  button.type='button';button.textContent=label;button.onclick=fn
  return button
}
function sizeLabel(values){return values.length===1?String(values[0]):values[0]+'–'+values.at(-1)}
function schemeLabel(s){
 const parts=['Лист '+s.sheet,'Ду '+sizeLabel(s.meters)]
 if(s.fireMeters.length)parts.push('резерв Ду '+sizeLabel(s.fireMeters))
 if(s.variant)parts.push(s.variant)
 return parts.join(' · ')
}
function setOptions(el,values,selected){
  el.replaceChildren(...values.map(([value,text])=>new Option(text,String(value))))
  if(values.some(([v])=>String(v)===String(selected)))el.value=String(selected)
}
export function attachCirvPanel(show){
 const large=document.createElement('section')
 large.className='cirv-pick';large.hidden=true
 large.innerHTML=`
 <h2>Подбор водомерного узла</h2>
 <div class="cirv-filters">
 <label>Ввод, Ду<select id="cirvInlet"></select></label>
 <label>Линии<select id="cirvLayout"></select></label>
 <label>Счётчик, Ду<select id="cirvMeter"></select></label>
 <label id="cirvFireLabel">Резервный счётчик, Ду<select id="cirvFire"></select></label></div>
 <label>Подходящие схемы<select id="cirvChoices"></select></label>
 <button type="button" class="cirv-main" id="cirvOpen">Открыть схему</button>`
 const contextual=document.createElement('div')
 contextual.className='cirv-context';contextual.id='cirvContext'
 const selection=document.createElement('section');selection.className='cirv-selection'
 selection.innerHTML=`<details id="cirvItems"><summary>Добавить позицию в ведомость</summary>
 <p id="cirvItemHint"></p><form id="cirvLineForm">
 <label id="cirvKnownLabel">Позиция из листа<select id="cirvKnown"></select></label>
 <div class="cirv-entry"><label>Поз.<input id="cirvPos" maxlength="24" required></label>
 <label>Наименование<input id="cirvName" maxlength="240" required></label>
 <label>Шт.<input id="cirvQty" type="number" step="1" min="1" max="1000000" required></label></div>
 <label id="cirvReview" hidden><input type="checkbox" id="cirvConfirmed"> Сверено с листом: позиция, название и количество</label><button>Добавить в ведомость</button></form></details>
 <details id="cirvBill"><summary>Ведомость <span id="cirvCount"></span></summary><div id="cirvRows"></div>
 <button type="button" id="cirvCopy">Скопировать ведомость</button><span id="cirvCopyStatus" role="status"></span></details>`
 $('reader').before(large);$('go').before(contextual);$('mark').before(selection)
 const link=document.createElement('link');link.rel='stylesheet';link.href='cirv.css';document.head.append(link)
 const sizes=[...new Set(schemes.map(s=>s.inlet))].sort((a,b)=>a-b)
 const numbers=(rows,key)=>[...new Set(rows.flatMap(r=>r[key]))].sort((a,b)=>a-b)
 const numberOptions=values=>[[0,'Любой'],...values.map(n=>[n,'Ду '+n])]
 let items=[]
 try{const parsed=JSON.parse(localStorage.getItem(storeKey)||'[]');if(Array.isArray(parsed))items=parsed.filter(r=>Number.isSafeInteger(r.qty)&&r.qty>0&&Number.isSafeInteger(r.sheet)&&typeof r.name==='string'&&typeof r.pos==='string')}catch{}
 let currentPage=0,isBuiltIn=false
 function choices(){
    const inlet=Number($('cirvInlet').value), available=findSchemes({inlet})
    const layouts=Object.keys(layoutNames).filter(l=>available.some(s=>s.layout===l))
    setOptions($('cirvLayout'),layouts.map(l=>[l,layoutNames[l]]),$('cirvLayout').value)
    const layout=$('cirvLayout').value
    const meters=findSchemes({inlet,layout})
    setOptions($('cirvMeter'),numberOptions(numbers(meters,'meters')),$('cirvMeter').value)
    const meter=Number($('cirvMeter').value)
    const applicable=findSchemes({inlet,layout,meter})
    setOptions($('cirvFire'),numberOptions(numbers(applicable,'fireMeters')),$('cirvFire').value)
    $('cirvFireLabel').hidden=layout!=='dual'
    const fire=layout==='dual'?Number($('cirvFire').value):0
    const matches=findSchemes({inlet,layout,meter,fire})
    setOptions($('cirvChoices'),matches.map(s=>[s.page,schemeLabel(s)]),$('cirvChoices').value)
    $('cirvOpen').disabled=!matches.length
 }
 setOptions($('cirvInlet'),sizes.map(n=>[n,'Ду '+n]),50)
 for(const id of ['cirvInlet','cirvLayout','cirvMeter','cirvFire'])$(id).onchange=choices
 choices()
 $('cirvOpen').onclick=()=>{show(Number($('cirvChoices').value));contextual.scrollIntoView({block:'start'})}
 function redrawBill(){
   const rows=$('cirvRows');rows.replaceChildren()
   for(const [i,r] of items.entries()){
     const line=document.createElement('div');line.className='cirv-bill-line'
     const name=document.createElement('span');name.textContent='Лист '+r.sheet+' · поз. '+r.pos+' · '+r.name
     const qty=document.createElement('strong');qty.textContent=r.qty+' шт.'
     const del=action('Удалить',()=>{items.splice(i,1);save()});del.setAttribute('aria-label','Удалить '+r.name)
     line.append(name,qty,del);rows.append(line)
   }
   $('cirvCount').textContent=items.length?'('+items.length+')':''
   $('cirvCopy').hidden=!items.length
   if(!items.length)rows.textContent='Здесь появятся выбранные позиции из перечней.'
 }
 function save(){try{localStorage.setItem(storeKey,JSON.stringify(items))}catch{$('status').textContent='Ведомость доступна до закрытия страницы. Скопируйте её для сохранения.'}redrawBill()}
 $('cirvCopy').onclick=async()=>{
   try{await navigator.clipboard.writeText(billText(items));$('cirvCopyStatus').textContent='Скопировано.'}
   catch{const box=document.createElement('textarea');box.value=billText(items);box.setAttribute('aria-label','Текст ведомости для копирования');$('cirvCopyStatus').replaceChildren(box);box.select()}
 }
 $('cirvKnown').onchange=()=>{
   const s=schemeForPage(currentPage)
   const sheet=s?.specSheet
   const row=(printedItems[sheet]||extracts[sheet])?.find(r=>r[0]===$('cirvKnown').value)
   const confirm=Boolean(row&&!printedItems[sheet])
   $('cirvReview').hidden=!confirm;$('cirvConfirmed').required=confirm;$('cirvConfirmed').checked=false
   $('cirvPos').value=row?.[0]||'';$('cirvName').value=row?.[1]||'';$('cirvQty').value=row?.[2]||1
 }
 $('cirvLineForm').onsubmit=e=>{
   e.preventDefault();const s=schemeForPage(currentPage)
   const qty=Number($('cirvQty').value),name=$('cirvName').value.trim(),pos=$('cirvPos').value.trim()
   if(!isBuiltIn||!s||s.specPage!==currentPage||!name||!pos||!Number.isSafeInteger(qty)||qty<1||qty>1000000)return
   const item={sheet:s.specSheet,pos,name,qty}
   const previous=items.find(r=>r.sheet===item.sheet&&r.pos===pos&&r.name===name)
   if(previous)previous.qty=qty;else items.push(item)
   $('cirvBill').open=true;$('cirvCopyStatus').textContent='Позиция сохранена.';save()
 }
 redrawBill()
 return function update(page,builtIn){
   if(page===currentPage&&builtIn===isBuiltIn)return
   currentPage=page;isBuiltIn=builtIn
   large.hidden=!builtIn;selection.hidden=!builtIn
   contextual.replaceChildren();const s=builtIn?schemeForPage(page):null
   contextual.hidden=!s
   const spec=!!s&&s.specPage===page
   $('cirvItems').hidden=!spec
   $('cirvItems').open=false
   if(!s)return
   const title=document.createElement('strong')
   title.textContent=(spec?'Перечень элементов · лист ':'Схема узла · лист ')+(spec?s.specSheet:s.sheet)
   contextual.append(title,action(spec?'К схеме · лист '+s.sheet:'К перечню · лист '+s.specSheet,
     ()=>show(spec?s.page:s.specPage)))
   if(spec){
     contextual.append(action('В ведомость',()=>{$('cirvItems').open=true;$('cirvItems').scrollIntoView({block:'start'})}))
     const verified=printedItems[s.specSheet], rows=verified||extracts[s.specSheet]||[]
     $('cirvItemHint').textContent=verified?'Выберите нужную позицию и проверьте примечания на листе.':rows.length?'Подсказки получены распознаванием. Сверьте выбранную строку с изображением листа; поля можно исправить.':'Перенесите позицию, название и количество с открытого листа '+s.specSheet+'.'
     $('cirvKnownLabel').hidden=!rows.length
     setOptions($('cirvKnown'),[['','Ввести позицию вручную'],...rows.map(r=>[r[0],r[0]+' · '+r[1]])],'')
     $('cirvKnown').onchange()
   }
 }
}
