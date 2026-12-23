import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {parse,replay} from './site/model.mjs'

const read=p=>readFileSync(new URL('./site/'+p,import.meta.url),'utf8')
const data=parse(read('rates.csv'))
const token=()=>randomBytes(32).toString('hex')
const derive=promisify(scrypt)
export function create(path='lab.sqlite'){
  const db=new DatabaseSync(path)
  db.exec(`CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt TEXT,hash BLOB);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT,expires INTEGER);
    CREATE TABLE IF NOT EXISTS runs(name TEXT,params TEXT,stamp INTEGER);`)
  const sql=q=>db.prepare(q)
  const limits=new Map()
  const server=createServer(async(req,res)=>{
    const send=(code,obj,type='application/json')=>{
      res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
      res.end(typeof obj==='string'?obj:JSON.stringify(obj))
    }
    try{
      const url=req.url
      const assets=new Map([['/validate.html','text/html'],['/example.csv','text/csv'],['/validate-ui.mjs','text/javascript'],['/validation.mjs','text/javascript'],['/','text/html'],['/pilot.html','text/html'],['/demo.mp4','video/mp4'],['/model.mjs','text/javascript'],['/rates.csv','text/csv'],['/report.mjs','text/javascript'],['/ui.mjs','text/javascript'],['/style.css','text/css']])
      if(req.method==='GET'&&url==='/demo.mp4'){res.writeHead(200,{'Content-Type':'video/mp4'});return res.end(readFileSync(new URL('./site/demo.mp4',import.meta.url)))}
      if(req.method==='GET'&&assets.has(url))return send(200,read(url==='/'?'index.html':url.slice(1)).replace('<title>', '<meta name=accounts><title>'),assets.get(url)+'; charset=utf-8')
      const sid=req.headers.cookie?.match(/(?:^|; )sr=([a-f0-9]{64})(?:;|$)/)?.[1]||''
      const user=sql('SELECT name FROM sessions WHERE id=? AND expires>?').get(sid,Date.now())?.name
      const history=name=>({name:name||null,items:name?sql('SELECT * FROM runs WHERE name=? ORDER BY rowid DESC LIMIT 50').all(name).map(r=>({config:JSON.parse(r.params),stamp:r.stamp})):[]})
      if(req.method==='GET'&&url==='/api/v1/history')return send(200,history(user))
      if(req.method==='GET'&&url==='/api/v1/market')return send(200,data)
      if(req.method==='GET'&&url==='/api/v1/health')return send(200,{status:'ok'})
      if(req.method!=='POST')return send(404,{error:'Unknown route'})
      if(req.headers['content-type']!=='application/json'||(req.headers.origin&&req.headers.origin!==(process.env.ORIGIN||'http://'+req.headers.host)))return send(403,{error:'Invalid origin or content type'})
      let raw=''
      for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send(413,{error:'Too large'})}
      const body=JSON.parse(raw)
      if(!body||Array.isArray(body)||typeof body!=='object')throw Error()
      if(url==='/api/v1/replay'||url==='/api/v1/history'){
        if(Object.keys(body).some(k=>!['cost','start','end','window','currency'].includes(k)))throw Error()
        const result=replay(data,body)
        if(url.endsWith('replay'))return send(200,result)
        if(!user)return send(401,{error:'Sign in first'})
        sql('INSERT INTO runs VALUES(?,?,?)').run(user,JSON.stringify(result.config),Date.now())
        return send(201,history(user))
      }
      if(url==='/api/v1/logout'){
        sql('DELETE FROM sessions WHERE id=?').run(sid)
        res.setHeader('Set-Cookie','sr=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
        return send(200,history(null))
      }
      if(!['/api/v1/login','/api/v1/register'].includes(url))return send(404,{error:'Unknown route'})
      const {name,password}=body
      if(typeof name!=='string'||!/^\w{3,32}$/.test(name)||typeof password!=='string'||password.length<12||password.length>128)return send(422,{error:'Use 3–32 letters, digits or underscores and a 12–128 character password.'})
      const ip=req.socket.remoteAddress
      const recent=(limits.get(ip)||[]).filter(t=>Date.now()-t<60000)
      if(recent.length>=12)return send(429,{error:'Try again in one minute'})
      limits.set(ip,[...recent,Date.now()])
      const record=sql('SELECT * FROM users WHERE name=?').get(name)
      const salt=record?.salt||token()
      const hash=await derive(password,salt,64,{N:32768,maxmem:67108864})
      if(url.endsWith('register')){
        if(!sql('INSERT OR IGNORE INTO users VALUES(?,?,?)').run(name,salt,hash).changes)return send(409,{error:'Name taken'})
      }else if(!record||!timingSafeEqual(record.hash,hash))return send(401,{error:'Invalid credentials'})
      const id=token()
      sql('DELETE FROM sessions WHERE id=? OR expires<=?').run(sid,Date.now())
      sql('INSERT INTO sessions VALUES(?,?,?)').run(id,name,Date.now()+86400000)
      res.setHeader('Set-Cookie','sr='+id+'; HttpOnly; Path=/; SameSite=Strict; Max-Age=86400'+(process.env.ORIGIN?.startsWith('https:')?'; Secure':''))
      send(200,history(name))
    }catch{send(422,{error:'Invalid request or settings'})}
  })
  server.on('close',()=>db.close())
  return server
}
if(import.meta.main)create().listen(8000,'127.0.0.1')
