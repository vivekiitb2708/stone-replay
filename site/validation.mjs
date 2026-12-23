// Each observation is a monthly local-currency price for one USD.
export function importSeries(csv){
  const [header,...lines]=csv.trim().split(/\r?\n/)
  if(header!=='month,price')throw Error('Use the exact header month,price')
  if(lines.length<73||lines.length>1200)throw Error('Use 73–1,200 monthly prices.')
  let previous
  return lines.map((line,index)=>{
    const m=/^([1-9]\d{3})-(0[1-9]|1[0-2]),(\d+(?:\.\d+)?)$/.exec(line.trim())
    if(!m||+m[3]<1e-8||+m[3]>1e8)throw Error('Invalid date or price on line '+(index+2))
    const serial=12*Number(m[1])+Number(m[2])
    if(index&&serial!==previous+1)throw Error('Missing, duplicate or unordered month on line '+(index+2))
    previous=serial
    return {month:m[1]+'-'+m[2],price:+m[3]}
  })
}
function signal(rows,i,rule,w){
  if(rule==='Hold USD')return true
  const prior=rows[i-1].price
  if(rule==='Momentum')return prior>rows[i-w-1].price
  const sum=rows.slice(i-w,i).reduce((s,r)=>s+r.price,0)
  return prior>sum/w
}
function accrue(rows,from,to,rule,w,fee,held=false,close=true){
  const factors=[]
  for(let i=from;i<to;i++){
    const next=signal(rows,i,rule,w)
    let factor=held===next?1:fee
    if(next)factor*=rows[i+1].price/rows[i].price
    if(close&&next&&i===to-1)factor*=fee
    factors.push(factor)
    held=next
  }
  return {factors,held:held&&!close}
}
function compound(factors){
  const result=factors.reduce((a,b)=>a*b,1)
  if(!Number.isFinite(result)||result<=0)throw Error('Series exceeds numerical limits.')
  return result-1
}
export function bootstrap(factors,seed=2026){
  // Seeded circular blocks retain adjacent observations within each block.
  const sample=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const paths=[]
  for(let k=0;k<1000;k++){
    const path=[]
    for(let b=0;b<4;b++){
      const start=Math.floor(sample()*factors.length)
      for(let j=0;j<3;j++)path.push(factors[(start+j)%factors.length])
    }
    paths.push(compound(path))
  }
  paths.sort((a,b)=>a-b)
  return {p05:paths[49],median:paths[499],p95:paths[949],loss:paths.filter(v=>v<0).length/paths.length}
}
export function validate(rows,cost=10){
  if(rows.length<73||!Number.isInteger(cost)||cost<0||cost>200)throw Error('Check data and costs.')
  const fee=1-cost/10000,last=rows.length-1
  const folds=[],factors=[]
  let held=false
  for(let i=60;i<last;i+=12){
    const choices=[]
    for(const rule of ['Moving average','Momentum'])for(const window of [3,6,9,12]){
      const train=accrue(rows,i-37,i-1,rule,window,fee)
      choices.push({rule,window,training:compound(train.factors)})
    }
    const best=choices.sort((a,b)=>b.training-a.training)[0]
    const end=Math.min(i+12,last)
    const test=accrue(rows,i,end,best.rule,best.window,fee,held,end===last)
    held=test.held
    factors.push(...test.factors)
    folds.push({trainThrough:rows[i-1].month,from:rows[i].month,to:rows[end].month,...best,test:compound(test.factors)})
  }
  const baseline=(rule)=>compound(accrue(rows,60,last,rule,6,fee).factors)
  return {start:rows[60].month,end:rows[last].month,cost,intervals:factors.length,
    adaptive:compound(factors),fixed:baseline('Momentum'),hold:baseline('Hold USD'),
    bootstrap:bootstrap(factors),folds}
}
