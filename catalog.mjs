import records from './dimensions.json' with {type:'json'}
export const catalog = records
export const diameters = type => unique(records.filter(r=>r.type===type).map(r=>r.dn))
export const pressures = (type,dn) => unique(records.filter(r=>r.type===type && r.dn===dn).map(r=>r.pn))
export const selectRow = (type,dn,pn,series) => records.find(r=>r.type===type && r.dn===dn && r.pn===pn && r.series===series)
function unique(values){return [...new Set(values)].sort((a,b)=>a-b)}
export function parse(text){
  let rest=text.trim().toLowerCase()
  const result={}
  if(!rest)return null
  // Short form a fitter types on a phone: "200 16", "200/16", "200х16".
  const short=rest.match(/^(\d+)\s*[\s\/х×x*]\s*(\d+(?:[.,]\d+)?)$/)
  if(short)return {dn:Number(short[1]),pn:Number(short[2].replace(',','.'))}
  for(const [key,re] of [['type',/воротниковый|приварной встык|плоский|тип\s*(?:11|01)/],['dn',/(?:ду|dn)\s*(\d+(?:[.,]\d+)?)/],['pn',/(?:ру|pn)\s*(\d+(?:[.,]\d+)?)/]]){
    const m=rest.match(re)
    if(!m)continue
    result[key]=key==='type'?(/ворот|встык|11/.test(m[0])?'11':'01'):Number(m[1].replace(',','.'))
    rest=rest.replace(m[0],' ').trim()
  }
  return !rest && Object.keys(result).length ? result : null
}

// A pressure class alone cannot be used as an operating condition.
export function workingBar(text) {
  const match=String(text).trim().toLowerCase().match(/^(?:(?:ду|dn)\s*\d+[\s,]*)?(?:рабочее давление\s*)?(\d+(?:[.,]\d+)?)\s*(бар|bar|мпа|mpa)$/u)
  if(!match)return null
  const value=Number(match[1].replace(',','.'))*(/па|pa/.test(match[2])?10:1)
  return Number.isFinite(value)&&value>0?Number(value.toPrecision(12)):null
}
