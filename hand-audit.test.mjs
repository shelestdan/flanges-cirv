import test from 'node:test'
import assert from 'node:assert/strict'
import {schemes,schemeForPage} from './cirv-catalog.mjs'
import {handModels} from './hand-library.mjs'

// Independent transcription of the printed callouts, grouped only when the
// complete multiset matches. Numbers are PDF pages; the printed sheet number
// appears in the failure message. A printed range is one leader, not five.
const calloutGroups=[
  [[22], '1 2 3 3 3 3 3 4 4 4 5-8 10 11 11 12 13 14 15 16'],
  [[24], '1 2 3 3 4 4 5-9 10 10 13 14 16'],
  [[26, 38, 62], '1 2 3 4 4 5-9 10 11 11 12'],
  [[28, 44, 68, 186], '1 2 3 4 4 5 6 7 8 10'],
  [[30], '1 2 3 3 3 4 5-9 5-9 10 11 11 12 12 13 13 14 15 15 16 17'],
  [[32, 52, 76], '1 2 3 3 3 4 5-9 10 11 11 13 13 14 15 15 16 17 18 19 20 21'],
  [[34, 58, 88], '1 2 3 4 4 5-9 10 11 12 13 14 15'],
  [[36], '1 2 3 4 4 5-9 10 11 13'],
  [[40, 202], '1 2 3 4 4 5 6 7 9 10'],
  [[42, 64, 66, 198, 200, 210, 212, 214, 226, 228, 230], '1 2 3 4 4 5 6 7 8 9 9 10'],
  [[46, 70], '1 2 3 3 3 4 5-9 5-9 10 11 11 12 12 13 13 14 15 15 16 17 18'],
  [[48], '1 2 3 3 3 4 5 6 7 10 11 11 12 12 13 13 14 15 16 17 18'],
  [[50, 72, 74], '1 2 3 3 3 4 5-9 10 11 11 12 12 13 13 14 15 15 16 17 18 19 20'],
  [[54, 78, 84, 102, 110, 116], '1 2 3 3 3 4 5 5 6 6 7 7 8 9 9 10 11 11 12 12 13 14 14'],
  [[56, 82, 86], '1 2 3 3 3 4 5 6 7 8 9 9 10 11 12 12 13 14 14 15 16 17'],
  [[60, 90, 92, 122, 124, 126], '1 2 3 4 4 5 6 7 8 9 10 13 14'],
  [[80, 104, 106, 112], '1 2 3 3 3 4 5 6 7 8 8 9 9 10 11 12 12 13 14 14 15 16 17'],
  [[94, 96, 98, 259, 261, 263, 300, 302, 304, 362, 364, 366], '1 2 3 4 4 5 6 7 9 9 10'],
  [[100], '1 2 3 4 4 5 6 7 10'],
  [[108, 114, 118], '1 2 3 3 3 4 5 6 7 9 9 10 11 12 12 13 14 14 15 16 17'],
  [[120, 350, 420], '1 2 3 4 4 5-9 10 11 12 13 14 15 16'],
  [[134, 136, 138, 308, 310, 312, 370, 372, 374], '1 2 3 3 3 4 5-9 10 11 11 12 12 13 13 14 15 15 16 17 18 19 20 21 21'],
  [[140, 314, 376], '1 2 3 3 3 4 5-9 10 11 11 13 13 14 15 15 16 17 18 19 20 21 21'],
  [[146], '1 2 3 4 4 5-7 10 12'],
  [[148], '1 2 3 3 3 3 3 4 4 4 5-9 10 11 11 13 14 15 16-18'],
  [[150], '1 2 3 3 4 4 5-7 10 10 11 13 14'],
  [[152, 160], '1 2 3 4 4 5-7 10 11 11 12'],
  [[154], '1 2 3 3 3 4 5-9 10 11 11 12 12 13 13 14 15 15 16 17 18-20'],
  [[156, 168], '1 2 3 3 3 4 5 6 7 10 11 11 12 13 13 14 15 15 16 17 18-20'],
  [[158, 170], '1 2 3 4 4 5-7 8 9 10 11 13 14'],
  [[162], '1 2 3 4 4 5-7 9 10 11'],
  [[164], '1 2 3 3 3 4 5-9 10 11 11 12 12 13 13 14 15 15 16 17 18-20 21'],
  [[166], '1 2 3 3 3 4 5 6 7 10 11 11 12 12 13 13 14 15 15 16 17 18-20'],
  [[188, 208, 224], '1 2 3 3 4 4 5 6 7 8 8 9 10 11'],
  [[190], '1 2 3 4 4 5 6 7 8 8 9 9'],
  [[192, 216], '1 2 3 4 4 5 6 7 8 9'],
  [[194, 204, 206, 220, 222, 234, 238], '1 2 3 4 4 5 6 7 8 9 10 11 12 13'],
  [[196], '1 2 3 3 4 4 5 6 7 8 8 9 10 12'],
  [[218], '1 2 3 4 4 5 6 7 8 9 11 12 13 13'],
  [[232], '1 2 3 4 4 5 6 7 8 9 10 11 12 13 14'],
  [[236], '1 2 3 4 4 5 6 7 8 9 10 11 12 14'],
  [[265], '1 2 3 3 3 3 3 4 4 4 5 5 6 6 7 7 8 8 9 10 10 10 10 11'],
  [[267], '1 2 3 3 3 3 3 4 4 4 5 6 7 8 9 9 10 11 11 12 13 14 15'],
  [[269, 275], '1 2 3 3 3 4 5 5 6 6 7 7 8 8 9 10 10 11 12 12 13 13 14 14 15'],
  [[271, 277, 279, 283, 316, 318, 320, 378, 380, 382], '1 2 3 3 3 4 5 6 7 8 9 9 10 11 11 12 13 14 15 16 16 17 17 18 18'],
  [[273, 281, 289, 322, 384], '1 2 3 3 3 4 5 6 7 8 9 9 10 11 11 12 13 14 15 17 17 18 18'],
  [[285, 287], '1 2 3 3 3 4 5 6 7 8 8 8 9 9 10 11 11 12 13 14 15 17 17 18 18'],
  [[291], '1 2 3 3 4 4 5 6 7 8 8 9 10 11 11'],
  [[293, 295, 297, 352, 422], '1 2 3 4 4 5 6 7 8 9 10 11 11 12 13'],
  [[306, 368], '1 2 3 4 4 5 6 7 8'],
  [[324, 326, 328, 334, 336, 342, 386, 388, 390, 394, 396, 398, 404, 406, 412], '1 2 3 3 3 4 5 6 7 8 9 9 10 12 13 14 15 16 16 17 17 18 18'],
  [[330, 344, 348, 392, 400, 408, 414, 418], '1 2 3 3 3 4 5 6 7 8 9 9 10 12 13 14 15 17 17 18 18'],
  [[332, 340, 346, 402, 410, 416], '1 2 3 3 3 4 5 5 6 6 7 7 8 9 9 10 11 12 12 13 13 14 14'],
  [[338], '1 2 3 3 3 4 5 6 7 8 9 9 10 11 12 13 14 17 17 18 18'],
  [[354, 356, 358, 360, 424, 426, 428, 430, 432], '1 2 3 4 4 5 6 7 8 9 10 12 13'],
]
const position=s=>String(s).trim().replace(/\s*(?:…|\.{2,}|[–—-])\s*/g,'-')
const labels=parts=>parts.map(p=>p[1]).filter(x=>x!=null&&x!=='').map(position)
const sort=a=>a.toSorted((x,y)=>x.localeCompare(y,'en',{numeric:true}))
const note=p=>'PDF '+p+' / печатный лист '+schemeForPage(p).sheet
const all=schemes.filter(s=>![16,18,20].includes(s.page)).map(s=>s.page)
const rows=new Map(calloutGroups.flatMap(([pages,str])=>pages.map(p=>[p,str.split(' ')])))

test('каждый из 184 ручных узлов имеет отдельную модель и контрольный перечень выносок',()=>{
  assert.equal(all.length,184)
  assert.deepEqual([...rows.keys()].sort((a,b)=>a-b),all)
  assert.deepEqual(Object.keys(handModels).map(Number).sort((a,b)=>a-b),all)
})
test('номера позиций, диапазоны и количество повторных выносок совпадают с чертежами',()=>{
  const mismatches=[]
  for(const p of all){
    const actual=sort(labels(handModels[p].front.parts)),expected=sort(rows.get(p))
    if(JSON.stringify(actual)!==JSON.stringify(expected))mismatches.push(note(p)+': ожидается '+expected.join(' ')+'; показано '+actual.join(' '))
  }
  assert.equal(mismatches.length,0,mismatches.join('\n'))
})
test('проекции состоят из параметризованных элементов, размерных линий и простых осей',()=>{
  for(const p of all){
    const model=handModels[p]
    for(const mode of ['front','plan']){
      const v=model[mode],where=note(p)+' / '+mode
      assert.ok(v.pipes.length>0&&v.parts.length>0,where)
      for(const d of v.pipes){
        assert.equal(typeof d,'string',where)
        assert.match(d,/^\s*[Mm]/,where)
        assert.ok(!/[<>]/.test(d)&&!/(NaN|undefined|Infinity)/.test(d),where)
      }
      for(const [kind,,x,y,angle,width] of v.parts){
        assert.ok(typeof kind==='string'&&kind&&Number.isFinite(x)&&Number.isFinite(y),where)
        assert.ok(angle==null||Number.isFinite(angle),where)
        assert.ok(width==null||Number.isFinite(width)&&width>0,where)
      }
      for(const [x1,y1,x2,y2,label] of v.dims){
        assert.ok([x1,y1,x2,y2].every(Number.isFinite),where)
        assert.ok(x1!==x2||y1!==y2,where)
        assert.ok(String(label??'').trim(),where)
      }
      assert.doesNotMatch(JSON.stringify(v),/data:image|<image\b|\.(?:webp|jpe?g|png)\b/i,where)
    }
    assert.ok(model.plan.dims.length>=3,note(p))
  }
})

// Independently read from the lower projection of the indicated PDF page.
// Keep qualifiers and unknown dimensions instead of filling the spaces by
// subtracting from an overall size in a different configuration.
const controls={
  22:'985** 1650** 380 M А 200…230',
  24:'1035** 200…230 125 180 230',
  36:'1305** 250 230 350',
  48:'1400** 2270** 435 380',
  90:'500** 425 285 310',
  94:'1800** 425 285 400 330',
  112:'1800** 3070** 750 250 280',
  126:'1300** 750 230 460',
  140:'1800** 3070** 1000 435',
  146:'570**…765** 200…230 N',
  158:'570**…765** 150 210 310 N',
  170:'1035** 200 230 350 N',
  190:'1520** 295 185 210 310',
  204:'990** 295 185 230 350',
  208:'1490** 500 280 350',
  218:'990** 460 295 185',
  238:'1970** 480 750 460',
  259:'1270* 210 350 200 310',
  283:'3070** 425 285 350',
  297:'1270** 330 500 350',
  300:'2000** 600** 450 500 280',
  314:'4000** 1250 580 A',
  336:'4000** 1000 450 250',
  354:'995** 425 285 450',
  360:'1820** 1000 435 600',
  362:'2200** 750 230 700',
  376:'4400** 1500 780 230',
  392:'4400** 425 285 1500',
  400:'4400** 500 280 780',
  416:'4400** 1250 580 450',
  420:'1040** 500 700 230',
  432:'2300** 1250 580 600'
}
function dim(s){
  return String(s).replace(/[АВМН]/g,c=>({А:'A',В:'B',М:'M',Н:'H'})[c]).replace(/\s+/g,'').replace(/\.{2,}|[–—-]/g,'…')
}
test('контрольные размеры на 32 оригинальных планах',()=>{
  const missing=[]
  for(const [p,source] of Object.entries(controls)){
    const actual=handModels[p].plan.dims.map(d=>dim(d[4]))
    for(const label of source.split(' ')){
      if(!actual.includes(dim(label)))missing.push(note(+p)+' '+label+'; на плане '+actual.join(' '))
    }
  }
  assert.equal(missing.length,0,missing.join('\n'))
})

// These are complete successive spans on a single pipe, not an unordered
// inventory of numbers. A matching value on a different branch cannot pass.
const chains={
  22:['125 180 380 M A 230 125 125 230','125 180 200…230 L₁ L L₂ 180 125'],
  24:['125 230 230','125 180 200…230 L₁ L L₂ 180 230'],
  36:['200 230 250 L₁ L L₂ 250 230 350'],
  48:['200 230 435 M B 250 230 200 200 350','125 180 380 L A 180 125'],
  94:['300 330 400 425 L 285 400 330 500'],
  112:['300 330 250 750 M 230 250 330 300 300 500','200 230 500 L 280 A 230 200'],
  126:['250 280 750 L 230 280 460'],
  140:['300 330 1000 M 435 330 300 300 500'],
  146:['125 180 200…230 N 180 230'],
  158:['150 210 310','125 180 200…230 N 180 230'],
  170:['200 230 350','125 180 200…230 N 180 230'],
  190:['150 210 310 200 295 L 185 200 210 310'],
  204:['125 180 200…230 295 L 185 180 230'],
  208:['200 230 350 500 L 280 230 350'],
  218:['250 280 460','125 180 200…230 295 L 185 180 230'],
  238:['300 330 500','250 280 480 750 L 230 280 460'],
  259:['150 210 200 350 L 200 200 210 310'],
  283:['300 330 400 425 M 285 400 330 300 300 500','150 210 200 350 L 200 A 200 210 150'],
  297:['300 330 500','150 210 200 350 L 200 200 210 310'],
  300:['300 450 450 500 L 280 450 450 600'],
  314:['300 450 1250 M 580 450 300 300 600','150 200 180 230 L₁ L L₂ A 180 200 150'],
  336:['300 450 250 1000 M 450 250 450 300 300 600','200 230 500 L 280 A 230 200'],
  354:['300 450 600','150 210 425 L 285 210 310'],
  360:['300 450 600','300 330 1000 L 435 330 500'],
  362:['300 500 450 750 L 230 450 500 700'],
  376:['300 500 1500 L 780 500 300 300 700','150 200 180 230 L₁ L L₂ A 180 200 150'],
  392:['300 500 1500 M 780 500 300 300 700','150 210 425 L 285 A 210 150'],
  400:['300 500 1500 M 780 500 300 300 700','200 230 500 L 280 A 230 200'],
  416:['300 500 250 1250 M 580 250 500 300 300 700','300 450 1250 L 580 A 450 300'],
  420:['300 500 700','150 200 180 230 L₁ L L₂ 180 230'],
  432:['300 500 700','300 450 1250 L 580 450 600']
}
const close=(a,b)=>Math.abs(a-b)<0.015
function includesChain(dimensions,pattern){
  let candidates=dimensions.filter(d=>close(d[1],d[3])&&dim(d[4])===dim(pattern[0]))
  for(const label of pattern.slice(1)){
    candidates=dimensions.filter(d=>close(d[1],d[3])&&dim(d[4])===dim(label)&&candidates.some(prev=>close(prev[2],d[0])&&close(prev[3],d[1])))
  }
  return candidates.length>0
}
test('непрерывные размерные цепи разных ветвей привязаны к стыкам в печатном порядке',()=>{
  const mismatches=[]
  for(const [p,reference] of Object.entries(chains))for(const chain of reference){
    if(!includesChain(handModels[p].plan.dims,chain.split(' ')))mismatches.push(note(+p)+' '+chain)
  }
  assert.equal(mismatches.length,0,mismatches.join('\n'))
})
