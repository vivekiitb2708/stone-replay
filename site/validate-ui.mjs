import {parse} from './model.mjs'
import {validate,importSeries} from './validation.mjs'
const $=s=>document.querySelector(s), pct=n=>(100*n).toFixed(2)+'%'
let bundled,custom,output
const market=$('#market'),cost=$('#cost'),download=$('#download')
function render(){
  download.disabled=true
  $('#error').textContent=''
  $('#costLabel').textContent=cost.value+' bps'
  const source=market.value
  if(!bundled&&source!=='local')return
  try{
    const rows=source==='local'?custom:bundled.map(r=>({month:r.month,price:source==='INR'?r.price:r[source]}))
    const v=validate(rows,+cost.value)
    output={source,seed:2026,paths:1000,...v}
    $('#period').textContent=(source==='local'?'Imported series':'USD / '+source)+' · '+v.start+' — '+v.end+' · '+v.intervals+' months'
    $('#cards').innerHTML=[['Adaptive',v.adaptive],['6 mo momentum',v.fixed],['Hold USD',v.hold]].map(([name,value])=>'<div>'+name+'<b>'+pct(value)+'</b></div>').join('')
    const max=Math.max(.001,...v.folds.map(f=>Math.abs(f.test)))
    $('#bars').innerHTML=v.folds.map(f=>{
      const h=Math.abs(f.test)*49/max
      return '<i title="'+f.from+' to '+f.to+' · '+pct(f.test)+'" style="height:'+h+'%;top:'+(f.test<0?50:50-h)+'%;background:'+(f.test<0?'#aa4d2c':'#008568')+'"></i>'
    }).join('')
    $('#axis').innerHTML='<p>'+v.start+'</p><p>'+v.end+'</p>'
    const b=v.bootstrap
    $('#risk').textContent='Across 1,000 resampled paths, '+pct(b.loss)+' ended below the starting value. Median return was '+pct(b.median)+'. The 5th and 95th percentiles were '+pct(b.p05)+' and '+pct(b.p95)+'.'
    $('tbody').innerHTML=v.folds.map(f=>'<tr><td>'+f.trainThrough+'</td><td>'+f.from+' → '+f.to+'</td><td>'+f.rule+'</td><td>'+f.window+' mo</td><td>'+pct(f.training)+'</td><td>'+pct(f.test)+'</td></tr>').join('')
    download.disabled=false
  }catch(e){$('#error').textContent=e.message}
}
download.onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(output,null,2)],{type:'application/json'}))
  a.download='validation-'+output.source+'-'+output.cost+'bps.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
market.onchange=cost.oninput=render
$('#upload').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    if(file.size>100000)throw Error('The CSV must be under 100 KB.')
    const rows=importSeries(await file.text())
    validate(rows,+cost.value)
    custom=rows
    market.querySelector('[value=local]').disabled=false
    market.value='local'
    render()
  }catch(err){$('#error').textContent=err.message+' Previous results unchanged.'}
}
try{
  bundled=parse(await (await fetch('rates.csv')).text())
  render()
}catch{$('#error').textContent='Could not load bundled prices. Try importing a CSV.'}
