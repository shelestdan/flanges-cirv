import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog, pressures, selectRow} from './catalog.mjs'
test('два ряда и два типа дают разные размеры',()=>{
  assert.equal(selectRow('01',200,10,1).D,'335')
  assert.equal(selectRow('01',200,10,2).D,'340')
  assert.equal(selectRow('11',200,10,1).H,'61')
  assert.equal(selectRow('11',200,10,2).H,'62')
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
test('сверка с бумажными кругами производителей (ряд 1)',()=>{
 const r=selectRow('01',200,10,1)
 assert.deepEqual([r.mass,r.D,r.D1,r.D2,r['dв'],r.d,r.n,Number(r.b)-Number(r.h),r.h],['8,05','335','295','268','222','22','8',21,'3'])
 for(const [dn,b0] of [[65,15],[80,17]]){const n=selectRow('11',dn,16,1);assert.equal(Number(n.b)-Number(n.h),b0)}
})
