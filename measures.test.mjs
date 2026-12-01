import test from 'node:test'
import assert from 'node:assert/strict'
import { findByMeasures, nextMeasure } from './measures.mjs'

test('Ду 200 определяется по числу отверстий, остаются оба типа', () => {
  const values = { D:'335', D1:'295', d:'22' }
  const both = findByMeasures(values)
  assert.equal(nextMeasure(both.rows, values), 'n')
  for (const [n,pn] of [[8,10],[12,16]]) {
    const {rows} = findByMeasures({...values, n})
    assert.deepEqual(rows.map(r=>[r.type,r.dn,r.pn]), [['01',200,pn],['11',200,pn]])
    assert.equal(nextMeasure(rows,{...values,n}), 'type')
    assert.equal(findByMeasures({...values,n,type:'11'}).rows.length,1)
  }
})
test('допуск действует только на измерения в мм', () => {
  assert.equal(findByMeasures({D:'335,5',D1:295,d:22,n:8},0).rows.length,0)
  assert.equal(findByMeasures({D:'335,5',D1:295,d:22,n:8},0.5).rows.length,2)
  assert.equal(findByMeasures({D:335,D1:295,d:22,n:7},1).rows.length,0)
})
test('некорректный или пустой ввод не возвращает ложные совпадения', () => {
  for (const values of [{},{n:'3,5'},{D:0},{d:'22xx'},{D:'-335'},{D:'1e2'},{D:335,type:'x'}]) {
    assert.equal(findByMeasures(values).rows.length,0)
  }
})
