import test from 'node:test'
import assert from 'node:assert/strict'
import {nodes} from './cirv-node.mjs'
import {dimensions20} from './sheet20-dimensions.mjs'

const def=nodes[20]
function values(L=null,A=null) {
  return (_line,token)=>{
    const kind=token.split(' ')[2]
    const labels={L1:'L₁=295',L2:'L₂=185',L:L?'L='+L:'L',A:A?'A='+A:'A'}
    return {label:labels[kind]??kind,mm:kind==='L'?L:null}
  }
}
test('План листа 20: общие размеры, обе привязки стены и размер каждой прокладки',()=>{
  const svg=dimensions20(def,values())
  assert.equal(svg.match(/>400\*\*<\/text>/g)?.length,2)
  assert.equal(svg.match(/>3\*<\/text>/g)?.length,15)
  for(const label of ['985**','1650**','Пожарно-резервная линия','Хозяйственно-питьевая линия'])assert.ok(svg.includes('>'+label+'<'))
  assert.match(svg,/data-extent="fire-between-valves"/)
  assert.match(svg,/data-extent="domestic-tee-axes"/)
})
test('У неизвестных L и A разрыв вместо размера, после ввода — паспортные значения и расчётный интервал',()=>{
  const unknown=dimensions20(def,values())
  assert.equal(unknown.match(/data-break="L"/g)?.length,2)
  assert.equal(unknown.match(/data-break="A"/g)?.length,1)
  assert.ok(!unknown.includes('260 мм'))
  const known=dimensions20(def,values(200,'50…80'))
  assert.ok(!known.includes('data-break='))
  assert.match(known,/>A=50…80<\/text>/)
  assert.equal(known.match(/>L=200<\/text>/g)?.length,2)
})
