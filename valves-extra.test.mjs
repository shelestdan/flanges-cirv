import test from 'node:test'
import assert from 'node:assert/strict'
import {extraModels} from './valves-extra.mjs'

test('паспорт RJIP Standard FF Ду 50, артикул с суффиксом R',()=>{
 const m=extraModels.find(x=>x.art==='065N9625R')
 assert.deepEqual([m.kind,m.dn,m.pn,m.length,m.thread,m.boltCount],['ball',50,16,230,16,4])
 assert.deepEqual(m.temperature,[0,150])
})
test('NVD-402R Ду 50: размер между торцами A, не поперечный размер D',()=>{
 const m=extraModels.find(x=>x.art==='082X8471R')
 assert.deepEqual([m.kind,m.length,m.drilling.circle,m.drilling.count],['check',100,125,4])
 assert.deepEqual(m.temperature,[-15,100])
})
test('каждая из двух фланцевых сторон получает прокладку и свой комплект крепежа',()=>{
 for(const m of extraModels){
   assert.deepEqual(m.parts.map(p=>[p.key,p.per]),[['flange',2],['gasket',2],['fastener',8]])
   assert.ok(m.context.includes(m.art))
   assert.ok(m.references.length>=2)
 }
})
