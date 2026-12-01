import test from 'node:test'
import assert from 'node:assert/strict'
import {models, buildKit, checkFit, filterModels, exportKit} from './valve-data.mjs'
const lug=()=>models.find(m=>m.id==='820-lug-200-16')
test('комплект AVK Lug Ду 200 PN 16 по таблице C производителя',()=>{
 const kit=buildKit(lug(),6,{bolt:10,flange:3})
 assert.equal(kit.find(i=>i.key==='bolt').order,134)
 assert.equal(kit.find(i=>i.key==='flange').order,9)
 assert.match(kit.find(i=>i.key==='bolt').name,/М20×50/)
 assert.ok(!kit.some(i=>i.key==='nut'||i.key==='gasket'))
})
test('рабочее давление не подменяет PN, строительная длина сравнивается отдельно',()=>{
 const checks=checkFit(lug(),{pressure:20,length:65})
 assert.equal(checks.find(x=>x.key==='pressure').status,'conflict')
 assert.equal(checks.find(x=>x.key==='length').delta,-5)
})
test('поиск по артикулу; отрицательный остаток и дробная партия отвергаются',()=>{
 assert.ok(filterModels('082X4413R').length===1)
 assert.throws(()=>buildKit(lug(),1.1))
 assert.throws(()=>buildKit(lug(),1,{bolt:-1}))
 assert.ok(exportKit(lug(),1,buildKit(lug(),1)).includes('М20×50'))
})
test('условия Ридан проверяются по температурному графику, комплект соответствует конкретному Ду',()=>{
  const model=filterModels('082X4413R')[0]
  assert.equal(checkFit(model,{temp:120,pressure:16}).find(c=>c.key==='pressure').status,'conflict')
  assert.equal(checkFit(model,{temp:120,pressure:12}).find(c=>c.key==='pressure').status,'ok')
  assert.match(model.flange,/тип 11,/)
  assert.match(filterModels('082X4412R')[0].flange,/тип 01,/)
})
test('диапазон AVK и реальные различия по строительной длине задвижек',()=>{
  assert.equal(checkFit(lug(),{bore:197})[0].status,'conflict')
  assert.equal(checkFit(lug(),{bore:198})[0].status,'ok')
  assert.equal(checkFit(lug(),{bore:227})[0].status,'conflict')
  assert.equal(checkFit(filterModels('4700E1+')[0],{length:230})[0].delta,170)
})
test('переход к ГОСТ учитывает типы производителя, не смешивает EN и ГОСТ',async()=>{
 const {flangeChoices}=await import('./valve-data.mjs')
 const {catalog}=await import('./catalog.mjs')
 const choices=flangeChoices(filterModels('082X4413R')[0],catalog)
 assert.ok(choices.length>0)
 assert.ok(choices.every(r=>r.type==='11' && r.dn===200 && r.pn===16))
 assert.deepEqual(flangeChoices(lug(),catalog),[])
})
test('шаровой кран и обратный клапан используют собственные паспортные ограничения',()=>{
 const ball=filterModels('065N9625R')[0],check=filterModels('082X8471R')[0]
 assert.equal(ball.kind,'ball')
 assert.equal(checkFit(ball,{temp:135,pressure:16}).find(c=>c.key==='pressure').status,'unknown')
 assert.equal(checkFit(check,{temp:110}).find(c=>c.key==='temp').status,'conflict')
 assert.match(checkFit(ball,{medium:'вода'})[0].text,/отопления/)
})
