import records from './dimensions.json' with {type:'json'}
export const catalog = records
export const diameters = type => unique(records.filter(r=>r.type===type).map(r=>r.dn))
export const pressures = (type,dn) => unique(records.filter(r=>r.type===type && r.dn===dn).map(r=>r.pn))
export const selectRow = (type,dn,pn,series) => records.find(r=>r.type===type && r.dn===dn && r.pn===pn && r.series===series)
function unique(values){return [...new Set(values)].sort((a,b)=>a-b)}
