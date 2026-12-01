import test from 'node:test'
import assert from 'node:assert/strict'
import {nodes,span} from './cirv-node.mjs'
import {composition18,dimensions18} from './sheet18.mjs'
const def=nodes[18]
test('Лист 18: восемь позиций перечня 19, две отдельные задвижки',()=>{
 const rows=def.chain.filter(s=>!s.startsWith('@'))
 assert.deepEqual(rows.map(s=>s.split(' ')[1]),['2','1','3','4','5','6','7','4','10'])
 const svg=composition18(def)
 assert.doesNotMatch(svg,/<image|<use|base64/)
 assert.equal([...svg.matchAll(/class="ball"/g)].length,9)
 assert.equal([...svg.matchAll(/data-pos="4"/g)].length,2)
})
test('Лист 18: цепь 380 + L + A и четыре прокладки по 3 мм',()=>{
 const rows=def.chain.filter(s=>!s.startsWith('@'))
 assert.deepEqual(span(rows,4,6,k=>({L:250,A:350})[k],2),{lo:992,hi:992,unknown:false})
 const svg=dimensions18(def,(_,token)=>({mm:null,label:token.split(' ')[2]}))
 assert.equal([...svg.matchAll(/>400\*\*<\/text>/g)].length,2)
 assert.match(svg,/>1035\*\*<\/text>/)
 assert.match(svg,/data-break="L"/)
 assert.match(svg,/data-break="A"/)
 assert.equal([...svg.matchAll(/>3\*<\/text>/g)].length,6)
})
