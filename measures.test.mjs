import test from 'node:test'
import assert from 'node:assert/strict'
import { selectRow } from './catalog.mjs'
import { findByMeasures, nextMeasure, compareRows } from './measures.mjs'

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
test('сравнение показывает отдельные свойства и неизвестные ячейки', () => {
  const a=selectRow('01',200,10,1), b=selectRow('01',200,16,1)
  const result=compareRows(a,b)
  assert.equal(result.find(x=>x.key==='D1').status,'same')
  assert.equal(result.find(x=>x.key==='n').status,'different')
  assert.equal(compareRows({...a,D1:''},b).find(x=>x.key==='D1').status,'unknown')
  assert.equal(compareRows({...a,D:'335,0'},b).find(x=>x.key==='D').status,'same')
})
test('паспортные размеры сравниваются без округления и допуска', async () => {
  const {comparePassport}=await import('./measures.mjs')
  const rows=comparePassport(selectRow('01',200,10,1),{D:'335,0',D1:'295,01',n:'8',d:'22'})
  assert.deepEqual(rows.map(f=>[f.key,f.status]),[['D','same'],['D1','different'],['n','same'],['d','same']])
})
test('пустые и недопустимые паспортные значения показываются отдельно', async () => {
  const {comparePassport}=await import('./measures.mjs')
  const rows=comparePassport(selectRow('01',200,10,1),{D:'',D1:'-1',n:'8,5',d:'дюйм'})
  assert.deepEqual(rows.map(f=>f.status),['unknown','invalid','invalid','invalid'])
  assert.notEqual(rows[0].b, '0 мм')
})
test('дюймовые размеры приводятся к миллиметрам, отверстия остаются в штуках', async () => {
  const {comparePassport}=await import('./measures.mjs')
  const rows=comparePassport({D:'215,9',D1:'177,8',n:'8',d:'22,225'},{D:'8.5',D1:'7',n:'8',d:'0.875'},'in')
  assert.deepEqual(rows.map(f=>f.status),['same','same','same','same'])
  assert.match(rows[0].b,/215,9 мм/)
})
