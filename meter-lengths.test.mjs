import test from 'node:test'
import assert from 'node:assert/strict'
import {schemes,schemeForPage} from './cirv-catalog.mjs'
import {meterBranches,threePartLength} from './meter-lengths.mjs'

test('Ду и линии ограничены схемой, включая исключения для пожарного счётчика',()=>{
  const both=meterBranches(schemeForPage(20))
  assert.deepEqual(both[0].rows.map(r=>r.dn),[20,25,32,40])
  assert.deepEqual(both[1].rows.map(r=>r.dn),[20,25,32,40,50])
  assert.deepEqual(meterBranches(schemeForPage(22)).map(b=>b.key),['domestic'])
  assert.deepEqual(meterBranches(schemeForPage(148)).map(b=>b.key),['fire'])
  assert.deepEqual(meterBranches(schemeForPage(308)).map(b=>b.key),['domestic'])
})
test('длина включает только ПДС, счётчик и ППС',()=>{
  const rows=meterBranches(schemeForPage(308))[0].rows
  assert.deepEqual(rows.find(r=>r.dn===25),{dn:25,l1:295,l2:225})
  assert.equal(threePartLength(rows[1],200.5),720.5)
  for(const n of [0,-5,Infinity,NaN,null,''])assert.equal(threePartLength(rows[1],n),null)
})
test('включены только 38 перечней с проверенной таблицей №1',()=>{
  assert.equal(schemes.filter(s=>meterBranches(s).length).length,38)
  for(const n of [18,40,186,432])assert.deepEqual(meterBranches(schemeForPage(n)),[])
})
