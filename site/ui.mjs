import {report} from './report.mjs'
import {parse,replay} from './model.mjs'
const $=s=>document.querySelector(s), form=$('form'), f=form.elements
const hosted=document.querySelector('meta[name=accounts]')?.content==='hosted'
const data=parse(await (await fetch('rates.csv')).text())
const colors=['#008568','#6452cb','#cd641f','#64798d']
let result,items=[],name=null,server=false
const hidden=new Set(),pct=n=>(n*100).toFixed(2)+'%'
const local=()=>JSON.parse(localStorage.getItem('fx-v5')||'[]')
const defaults={start:2010,end:2025,window:6,cost:10}
for(let y=2003;y<=2025;y++)for(const field of [f.start,f.end])field.add(new Option(y,y))
function load(config){
  f.currency.value='INR'
  for(const [k,v] of Object.entries(config))f[k].value=v
  render()
}
function render(){
  f.end.value=String(Math.max(+f.start.value+1,+f.end.value))
  f.start.lastElementChild.disabled=true
  for(const o of f.end.options)o.disabled=+o.value<=+f.start.value
  $('#w').value=f.window.value+' months'
  $('#c').value=f.cost.value+' bps'
  result=replay(data,Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,k==='currency'?v:+v])))
  $('#pair').textContent='USD / '+result.config.currency
  $('#growth').textContent='Growth of 100 '+result.config.currency
  $('#period').textContent=f.start.value+' — '+f.end.value
  $('#status').textContent=''
  $('tbody').innerHTML=result.runs.map((r,i)=>'<tr><td style="color:'+colors[i]+'">'+r.name+'</td><td>'+pct(r.total)+'</td><td>'+pct(r.cagr)+'</td><td>'+pct(r.drawdown)+'</td><td>'+pct(r.volatility)+'</td><td>'+(r.sharpe?.toFixed(2)??'—')+'</td><td>'+r.trades+'</td></tr>').join('')
  draw()
}
function draw(){
  const visible=result.runs.filter((r,i)=>!hidden.has(i))
  const values=visible.flatMap(r=>r.points.map(p=>p.level))
  const lo=Math.floor(Math.min(...values)/10)*10-5,hi=Math.ceil(Math.max(...values)/10)*10+5
  const n=visible[0].points.length-1,x=i=>55+710*i/n,y=v=>245-225*(v-lo)/(hi-lo)
  let out=''
  for(let i=0;i<=5;i++){
    const v=lo+i*(hi-lo)/5
    out+='<path stroke="#dce7e3" d="M55 '+y(v)+'h710"/><text fill="#53706c" x="4" y="'+(y(v)+5)+'">'+v.toFixed(0)+'</text>'
    const j=Math.round(i*n/5)
    out+='<text text-anchor="middle" x="'+x(j)+'" y="278" fill="#53706c">'+visible[0].points[j].month+'</text>'
  }
  $('#keys').replaceChildren()
  result.runs.forEach((r,i)=>{
    const b=document.createElement('button')
    b.textContent='● '+r.name;b.style.color=colors[i];b.setAttribute('aria-pressed',!hidden.has(i))
    b.onclick=()=>{if(!hidden.delete(i)&&hidden.size<3)hidden.add(i);draw()}
    $('#keys').append(b)
    if(!hidden.has(i))out+='<polyline fill="none" stroke-width="2.7" stroke="'+colors[i]+'" points="'+r.points.map((p,j)=>x(j)+','+y(p.level)).join(' ')+'"/>'
  })
  const svg=$('svg')
  svg.innerHTML=out+'<path id="cursor" stroke="#859993" stroke-dasharray="5 4"/>'
  const inspect=j=>{
    $('#cursor').setAttribute('d','M'+x(j)+' 20v225')
    $('#readout').textContent=visible[0].points[j].month+'   '+visible.map(r=>r.name+' '+result.config.currency+' '+r.points[j].level.toFixed(2)).join(' · ')
  }
  svg.onpointermove=e=>inspect(Math.max(0,Math.min(n,Math.round((e.offsetX/svg.clientWidth*800-55)*n/710))))
  inspect(n)
}
form.oninput=render
$('#reset').onclick=()=>{hidden.clear();load(defaults)}
$('#export').onclick=()=>{
  const a=document.createElement('a')
  a.download='replay-'+Object.values(result.config).join('-')+'.csv'
  const rows=['month,strategy,level,interval_position,start,end,window,cost_bps,currency',...result.runs.flatMap(r=>r.points.map(p=>[p.month,r.name,p.level,p.position,...Object.values(result.config)].join(',')))]
  a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const modal=$('dialog'),show=html=>{$('#body').innerHTML=html;modal.showModal()}
$('#close').onclick=()=>modal.close()
$('#method').onclick=()=>show(`<h2>How replay works</h2><p>January starts at 100 units of local currency. Each month, the moving average rule holds USD if the previous rate exceeded its trailing average. Momentum compares that rate with the rate one lookback earlier. Otherwise both hold local cash.</p><p>Each switch and final sale pays the chosen one-way cost. Hold USD pays entry and exit. Cash earns zero. Drawdown measures the largest fall from a monthly peak. Volatility uses monthly sample deviation times √12. Sharpe uses mean monthly return divided by its sample deviation times √12 with zero risk-free return. A dash indicates negligible variance.</p><p>Federal Reserve H.10 via <a href="https://github.com/datasets/exchange-rates/tree/62f45786d32df405381c68cd7f317269bad4d6ac">DataHub · PDDL 1.0</a>. Monthly averages approximate fills with a one-month delay. Interest, taxes and intramonth moves are excluded.</p>`)
$('#print').onclick=()=>print()
function sync(state){
  name=state.name;items=name?state.items:local()
  $('#login').textContent=name?'Sign out · '+name:'Sign in'
  $('#history').textContent='History · '+items.length
}
async function api(path,body){
  const res=await fetch('/api/v1/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  const state=await res.json()
  if(!res.ok)throw Error(state.error)
  sync(state)
}
$('#save').onclick=async()=>{
  try{
    if(name)await api('history',result.config)
    else{localStorage.setItem('fx-v5',JSON.stringify([{config:result.config,stamp:Date.now()},...items].slice(0,50)));sync({name:null})}
    $('#status').textContent=name?'Saved to your account.':'Saved on this browser. Open History to restore.'
  }catch(e){$('#status').textContent=e.message}
}
$('#history').onclick=()=>{
  show('<h2>Saved runs</h2><p>'+ (name?'Account history':'On this browser')+' · Latest 50</p>'+(items.length?'':'Use Save run to keep this experiment.'))
  for(const {config:r,stamp,id} of items){
    const b=document.createElement('button')
    b.textContent='USD/'+(r.currency||'INR')+' · '+r.start+'–'+r.end+' · '+r.window+' mo · '+r.cost+' bps · '+new Date(stamp).toLocaleDateString()
    b.onclick=()=>{load(r);modal.close()}
    const row=document.createElement('div')
    row.append(b)
    if(hosted&&name){
      const remove=document.createElement('button')
      remove.className='remove'
      remove.textContent='Delete'
      remove.onclick=async()=>{
        if(!confirm('Delete this saved experiment?'))return
        try{await api('remove',{id});modal.close();$('#history').click()}
        catch(e){remove.textContent=e.message}
      }
      row.append(remove)
    }
    $('#body').append(row)
  }
}
$('#login').onclick=async()=>{
  if(name){await api('logout',{});return}
  show('<h2>Research account</h2><label>Username<input id="user"></label><label>Password<input id="pass" type="password"></label><p>Use at least 12 characters.</p><button>Sign in</button> <button>Create account</button><p role="alert"></p>')
  $('#body').querySelectorAll('button').forEach((b,i)=>b.onclick=async()=>{
    try{await api(i?'register':'login',{name:$('#user').value,password:$('#pass').value});modal.close()}
    catch(e){$('[role=alert]').textContent=e.message}
  })
}
load(defaults)
sync({name:null})
if(document.querySelector('meta[name=accounts]')){
  try{await api('history');server=true}catch{$('#status').textContent='Account service unavailable'}
  $('#login').hidden=hosted||!server
  if(hosted&&server){
    const link=$('#identity')
    link.hidden=false
    link.href=(name?'/signout':'/signin')+'-with-chatgpt?return_to=%2F'
    link.textContent=name?'Sign out':'Sign in with ChatGPT'
    $('#feedback').hidden=!name
    if(name){
      $('#save').textContent='Save to account ＋'
      $('footer a').hidden=true
    }
  }
}
$('#feedback').onclick=()=>{
  show(`<h2>How did the replay go?</h2><p>The pilot owner receives your latest response with a site-specific account ID. This replaces any previous response. Omit sensitive information.</p>
  <form id="survey"><label>How useful was the comparison?
  <select required name="score"><option value="">Choose a rating</option><option value="1">1 · No use</option><option>2</option><option>3</option><option>4</option><option value="5">5 · Very useful</option></select></label>
  <label>What did you try and what would you change?<textarea required name="note" maxlength="600"></textarea></label>
  <button>Submit private feedback</button><p role="alert"></p></form>`)
  $('#survey').onsubmit=async e=>{
    e.preventDefault()
    const {score,note}=e.target.elements
    try{
      const res=await fetch('/api/v1/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({score:+score.value,note:note.value})})
      if(!res.ok)throw Error((await res.json()).error)
      $('#body').textContent='Thank you. Your feedback has been saved.'
    }catch(err){$('#survey [role=alert]').textContent=err.message}
  }
}
$('#report').onclick=()=>{
  const a=document.createElement('a')
  a.download='StoneReplay-USD-'+Object.values(result.config).join('-')+'.html'
  a.href=URL.createObjectURL(new Blob([report(result)],{type:'text/html;charset=utf-8'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
