import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../worker/index.js'

const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_pilot.sql','utf8'))
const DB={
  prepare:sql=>({bind:(...args)=>({
    all:()=>({results:db.prepare(sql).all(...args)}),
    run:()=>db.prepare(sql).run(...args)
  })}),
  batch:stmts=>stmts.map(s=>s.run())
}
const call=(route,owner,body,headers={})=>worker.fetch(new Request('https://test.example'+route,{
  method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
  headers:{'Content-Type':'application/json',...owner?{'oai-authenticated-user-id':owner}:{},...headers}
}),{DB})
test('hosted assets, seeking and simulation',async()=>{
  assert.match(await (await call('/')).text(),/content="hosted"/)
  const film=await call('/demo.mp4',null,null,{Range:'bytes=0-19'})
  assert.equal(film.status,206)
  assert.equal((await film.arrayBuffer()).byteLength,20)
  assert.equal((await (await call('/api/v1/replay',null,{})).json()).runs.length,4)
  assert.equal((await call('/api/v1/replay',null,{cost:-1})).status,422)
})
test('account ownership, retention and removal',async()=>{
  const path='/api/v1/history'
  assert.equal((await call(path,null,{})).status,401)
  assert.equal((await call(path,'a',{},{origin:'https://other.example'})).status,403)
  for(let cost=0;cost<51;cost++)assert.equal((await call(path,'a',{cost})).status,200)
  const saved=async owner=>(await (await call(path,owner)).json()).items
  assert.equal((await saved('a')).length,50)
  assert.equal((await saved('b')).length,0)
  const {id}= (await saved('a'))[0]
  await call('/api/v1/remove','b',{id})
  assert.equal((await saved('a'))[0].config.cost,50)
  await call('/api/v1/remove','a',{id})
  assert.equal((await saved('a')).length,49)
})
test('private feedback requires identity and permits corrections',async()=>{
  const path='/api/v1/feedback'
  assert.equal((await call(path,null,{})).status,401)
  assert.equal((await call(path,'a',{score:6,note:'test'})).status,422)
  for(const score of [2,5])assert.equal((await call(path,'a',{score,note:'test'})).status,200)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM feedback').get().n,1)
  assert.equal(db.prepare('SELECT score FROM feedback').get().score,5)
  assert.equal((await call(path,'b')).status,404)
})
test('hosted replay preserves selected pair in account history',async()=>{
  assert.equal((await call('/report.mjs')).status,200)
  const res=await call('/api/v1/history','researcher',{currency:'JPY'})
  assert.equal((await res.json()).items[0].config.currency,'JPY')
  assert.equal((await call('/api/v1/replay',null,{currency:'GBP'})).status,422)
})
test('hosted assets include validation workspace and CSV',async()=>{
  for(const path of ['/validate.html','/validation.mjs','/validate-ui.mjs','/example.csv']){
    assert.equal((await call(path)).status,200)
  }
})
