import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {create} from './server.mjs'
import {parse,replay} from './site/model.mjs'
import {data,results} from './benchmark.mjs'

test('monthly source integrity and gaps',()=>{
  const csv=readFileSync('site/rates.csv','utf8')
  assert.equal(createHash('sha256').update(csv).digest('hex'),'6bb08d59c44034812153e9c7ef8380a4a1bf17bf0ec85fcf0586bbd18c66cd7b')
  assert.throws(()=>parse(csv.replace('2001-01','2002-01')))
})
test('three cost scenarios match published results',()=>{
  const round=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?+v.toFixed(10):v)
  assert.equal(round(results),round(JSON.parse(readFileSync('results/reference.json'))))
})
test('hold pays both conversions, cash unchanged',()=>{
  const [,,hold,cash]=replay(data).runs
  assert.ok(Math.abs(1+hold.total-data.at(-1).price/data[120].price*.999**2)<1e-12)
  assert.equal(hold.trades,2)
  assert.equal(cash.total,0)
})
test('prices from fill month onward cannot alter the decision',()=>{
  const changed=data.map((r,i)=>i<200?r:{...r,price:1})
  replay(changed).runs.forEach(({points},k)=>{
    const base=replay(data).runs[k].points
    assert.deepEqual(points.slice(0,80),base.slice(0,80))
    assert.equal(points[81].position,base[81].position)
  })
})
test('HTTP website, market and simulation',async t=>{
  const call=await client(t)
  assert.match(await (await call('/')).text(),/meta name=accounts/)
  for(const file of ['style.css','ui.mjs','model.mjs','rates.csv'])await call('/'+file)
  assert.deepEqual(await (await call('health')).json(),{status:'ok'})
  assert.deepEqual(await (await call('market')).json(),data)
  assert.deepEqual(await (await call('replay',{window:12})).json(),replay(data,{window:12}))
  for(const body of [{window:1},{cost:-1},{start:2025},{extra:1}])await call('replay',body,422)
  await call('replay',{},403,'',{Origin:'https://example.org'})
})
test('HTTP registration, isolation, logout, login and restore',async t=>{
  const call=await client(t)
  const account={name:'tester',password:'test-only-passphrase'}
  const cookie=r=>r.headers.get('set-cookie').split(';')[0]
  const a=cookie(await call('register',account))
  await call('register',account,409)
  await call('history',{cost:40},201,a)
  const b=cookie(await call('register',{...account,name:'other'}))
  assert.deepEqual((await (await call('history',undefined,200,b)).json()).items,[])
  await call('logout',{},200,a)
  await call('history',{},401,a)
  await call('login',{...account,password:'a wrong password'},401)
  assert.equal((await (await call('login',account)).json()).items[0].config.cost,40)
})
async function client(t){
  const s=create(':memory:')
  await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve))
  t.after(()=>s.close())
  return async(path,body,expected=200,cookie='',extra={})=>{
    const r=await fetch('http://127.0.0.1:'+s.address().port+(path.startsWith('/')?'':'/api/v1/')+path,{
      method:body?'POST':'GET',body:JSON.stringify(body),headers:{cookie,'Content-Type':'application/json',...extra}})
    assert.equal(r.status,expected,path)
    return r
  }
}

import {risk} from './site/model.mjs'
import {report} from './site/report.mjs'

test('all markets reconcile with independent price ratios after two costs',()=>{
  for(const currency of ['INR','JPY','CAD']){
    const key=currency==='INR'?'price':currency
    const result=replay(data,{currency,cost:50})
    const expected=data.at(-1)[key]/data[120][key]*.995**2-1
    assert.ok(Math.abs(result.runs[2].total-expected)<1e-12)
    assert.equal(result.runs[3].sharpe,null)
    assert.equal(result.runs[3].name,currency+' cash')
  }
  assert.equal(replay(data,{start:2011}).config.currency,'INR')
  assert.throws(()=>replay(data,{currency:'EUR'}))
})
test('annualized sample deviation and zero-rate Sharpe',()=>{
  const r=risk([100,110,110].map(level=>({level})))
  assert.ok(Math.abs(r.volatility-Math.sqrt(.06))<1e-12)
  assert.ok(Math.abs(r.sharpe-Math.sqrt(6))<1e-12)
})
test('offline report contains full chart and chosen settings',()=>{
  const html=report(replay(data,{currency:'JPY',cost:34,window:9}))
  assert.match(html,/USD\/JPY/)
  assert.match(html,/9 months lookback · 34 bps/)
  assert.equal(html.match(/<polyline/g).length,4)
  assert.doesNotMatch(html,/<script|NaN|Infinity|>undefined</)
})
test('HTTP serves report and validates the selected currency',async t=>{
  const call=await client(t)
  await call('/report.mjs')
  await call('replay',{currency:'EUR'},422)
  assert.deepEqual(await (await call('replay',{currency:'CAD'})).json(),replay(data,{currency:'CAD'}))
})
