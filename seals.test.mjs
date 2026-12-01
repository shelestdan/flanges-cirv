import {test} from 'node:test'
import assert from 'node:assert/strict'
import {selectSeal} from './seals.mjs'

const steel={joint:'separate',material:'steel',face:'B',medium:'air',dn:200,pn:16,pressure:8,temp:40}
test('ПОН-Б · ГОСТ 15180, Ду 200, Ру 16: наружный 271, внутренний 216',()=>{
 const res=selectSeal(steel)
 assert.equal(res.state,'candidate');assert.equal(res.parts[0].dimensions,'271 × 216 мм')
})
test('рабочее давление не подменяется значением PN; допуска ПОН-Б для воздуха недостаточно',()=>{
 assert.equal(selectSeal({...steel,pressure:11}).state,'outside')
 assert.equal(selectSeal({...steel,temp:101}).state,'outside')
})
test('запрет в паспорте исключает дополнительную прокладку с любыми параметрами',()=>{
 assert.equal(selectSeal({joint:'sylax'}).state,'integral')
})
test('геометрия для Ру 10 и 16 расходится при Ду 300',()=>{
 assert.equal(selectSeal({...steel,dn:300,pn:10}).parts[0].dimensions,'376 × 318 мм')
 assert.equal(selectSeal({...steel,dn:300,pn:16}).parts[0].dimensions,'382 × 318 мм')
})
test('плоская прокладка GF при Ду 250 выше 6 бар уступает профильной',()=>{
 const gf={...steel,material:'gf',face:'grooves',medium:'drinking',dn:250,pressure:6,temp:20}
 assert.equal(selectSeal(gf).parts.length,2)
 assert.equal(selectSeal({...gf,pressure:6.1}).parts.length,1)
 assert.equal(selectSeal({...gf,face:'smooth'}).parts.length,1)
 assert.equal(selectSeal({...gf,pressure:17}).state,'outside')
})
test('пустые поля, неизвестная среда, поверхности и Ду не создают результата',()=>{
 for(const patch of [{pressure:''},{temp:''},{pressure:0},{pressure:-4},{dn:201},{face:'C'},{medium:'unknown'},{pressure:NaN}])
   assert.notEqual(selectSeal({...steel,...patch}).state,'candidate')
})
test('давление выше класса фланца требует проверки соединения по паспорту',()=>{
 const result=selectSeal({...steel,medium:'water',pn:10,pressure:30,temp:70})
 assert.equal(result.state,'unknown')
 assert.deepEqual(result.parts,[])
})
