const rates=parse(assets['/rates.csv'][1])
function file(path,request){
  const [mime,value]=assets[path]
  const headers={'Content-Type':mime,'X-Content-Type-Options':'nosniff'}
  if(mime!=='video/mp4'){
    headers['Content-Type']+='; charset=utf-8'
    return new Response(request.method==='HEAD'?null:value,{headers})
  }
  const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
  headers['Accept-Ranges']='bytes'
  const range=request.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
  const start=range?Number(range[1]):0
  const end=Math.min(Number(range?.[2]||bytes.length-1),bytes.length-1)
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.length}})
  if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+bytes.length
  headers['Content-Length']=String(end-start+1)
  return new Response(request.method==='HEAD'?null:bytes.slice(start,end+1),{status:range?206:200,headers})
}
export default {
  async fetch(req,env){
    const url=new URL(req.url), path=url.pathname==='/'?'/index.html':url.pathname
    if(['GET','HEAD'].includes(req.method)&&Object.hasOwn(assets,path))return file(path,req)
    const owner=req.headers.get('oai-authenticated-user-id')
    const send=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store'}})
    const error=(status,message)=>send({error:message},status)
    const history=async()=>{
      if(!owner)return send({name:null,items:[]})
      const {results}=await env.DB.prepare('SELECT id,config,stamp FROM experiments WHERE owner=? ORDER BY id DESC LIMIT 50').bind(owner).all()
      return send({name:'My account',items:results.map(row=>({...row,config:JSON.parse(row.config)}))})
    }
    try{
      if(req.method==='GET'){
        if(path==='/api/v1/health')return send({status:'ok'})
        if(path==='/api/v1/market')return send(rates)
        if(path==='/api/v1/history')return await history()
      }
      if(req.method!=='POST')return error(404,'Unknown route')
      if(req.headers.get('content-type')!=='application/json'||(req.headers.has('origin')&&req.headers.get('origin')!==url.origin))return error(403,'Invalid origin or content type')
      if(path!=='/api/v1/replay'&&!owner)return error(401,'Sign in first')
      let body
      try{
        const reader=req.body.getReader(),decoder=new TextDecoder()
        let size=0,raw=''
        while(true){
          const {done,value}=await reader.read()
          if(done)break
          size+=value.byteLength
          if(size>4096)return error(413,'Too large')
          raw+=decoder.decode(value,{stream:true})
        }
        body=JSON.parse(raw+decoder.decode())
        if(!body||typeof body!=='object'||Array.isArray(body))throw Error()
      }catch{return error(422,'Expected JSON object')}
      if(path==='/api/v1/feedback'){
        const {score,note}=body
        if(!Number.isInteger(score)||score<1||score>5||typeof note!=='string'||!note.trim()||note.length>600)return error(422,'Add a rating and up to 600 characters.')
        await env.DB.prepare('INSERT OR REPLACE INTO feedback(owner,score,note,stamp) VALUES(?,?,?,?)').bind(owner,score,note.trim(),Date.now()).run()
        return send({saved:true})
      }
      if(path==='/api/v1/remove'){
        if(!Number.isSafeInteger(body.id))return error(422,'Choose a saved run')
        await env.DB.prepare('DELETE FROM experiments WHERE owner=? AND id=?').bind(owner,body.id).run()
        return await history()
      }
      if(!['/api/v1/history','/api/v1/replay'].includes(path))return error(404,'Unknown route')
      let result
      try{
        if(Object.keys(body).some(k=>!['start','end','window','cost','currency'].includes(k)))throw Error()
        result=replay(rates,body)
      }catch{return error(422,'Invalid experiment settings')}
      if(path.endsWith('/replay'))return send(result)
      await env.DB.batch([
        env.DB.prepare('INSERT INTO experiments(owner,config,stamp) VALUES(?,?,?)').bind(owner,JSON.stringify(result.config),Date.now()),
        env.DB.prepare('DELETE FROM experiments WHERE owner=? AND id NOT IN (SELECT id FROM experiments WHERE owner=? ORDER BY id DESC LIMIT 50)').bind(owner,owner)
      ])
      return await history()
    }catch{return error(503,'Account storage unavailable. Please retry.')}
  }
}
