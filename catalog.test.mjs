import test from 'node:test'
import assert from 'node:assert/strict'
import {parse, catalog, pressures, selectRow} from './catalog.mjs'
test('Ду 200 Ру 20 сохраняет диаметр и предлагает строки ГОСТ',()=>{
  assert.deepEqual(parse('Ду 200 Ру 20'),{dn:200,pn:20})
  assert.equal(selectRow('01',200,20,1),undefined)
  assert.deepEqual(pressures('01',200),[1,2.5,6,10,16,25])
})
test('два ряда и два типа дают разные размеры',()=>{
  assert.equal(selectRow('01',200,10,1).D,'335')
  assert.equal(selectRow('01',200,10,2).D,'340')
  assert.equal(selectRow('11',200,10,1).H,'61')
  assert.equal(selectRow('11',200,10,2).H,'62')
})
test('русский и латинский ввод, десятичные значения, посторонний текст',()=>{
  assert.deepEqual(parse('PN2,5 DN80'),{pn:2.5,dn:80})
  assert.equal(parse('Ду200 Ру20 xyz'),null)
})
test('короткий ввод с телефона: «200 16», «200/2,5», «200х16»',()=>{
  assert.deepEqual(parse('200 16'),{dn:200,pn:16})
  assert.deepEqual(parse('80/2,5'),{dn:80,pn:2.5})
  assert.deepEqual(parse('200х16'),{dn:200,pn:16})
  assert.equal(parse('200'),null)
})
test('каждый вариант доступен, ключи уникальны',()=>{
 assert.ok(catalog.length>700)
 const keys=new Set(catalog.map(r=>[r.type,r.dn,r.pn,r.series].join(':')))
 assert.equal(keys.size,catalog.length)
 for(const r of catalog)assert.equal(selectRow(r.type,r.dn,r.pn,r.series),r)
})
test('масса Ду 80 для плоского фланца по приложению В',()=>{
 assert.equal(selectRow('01',80,16,1).mass,'3,71')
})
test('рабочее давление распознаётся только из явно указанных единиц',async()=>{
 const {workingBar}=await import('./catalog.mjs')
 assert.equal(workingBar('Ду 200, рабочее давление 2 МПа'),20)
 assert.equal(workingBar('Ду 100, 8,5 бар'),8.5)
 assert.equal(workingBar('Ду 200 Ру 20'),null)
 assert.equal(workingBar('-5 бар'),null)
 assert.equal(workingBar('10–16 бар'),null)
})
