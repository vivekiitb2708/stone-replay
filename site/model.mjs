export function parse(csv){
  const rows=csv.trim().split(/\r?\n/).slice(1).map((line,i)=>{
    const [date,v]=line.split(',')
    if(date!==new Date(Date.UTC(2000,i,1)).toISOString().slice(0,10)||!(+v>0&&isFinite(+v))) throw Error('Broken monthly series')
    return {month:date.slice(0,7),price:+v}
  })
  if(rows.length!==312)throw Error('Missing data')
  return rows
}

export function replay(data,config={}){
  const {start=2010,end=2025,window=6,cost=10}=config
  if(![start,end,window,cost].every(Number.isInteger)||start<2003||end>2025||end<=start||window<2||window>24||cost<0||cost>200)throw Error('Check years, window and costs')
  const first=(start-2000)*12,last=(end-2000)*12+11
  const runs=['Moving average','Momentum','Hold USD','INR cash'].map((name,k)=>{
    let level=100,peak=100,drawdown=0,pos=0,trades=0
    const points=[{month:data[first].month,level,position:0}]
    for(let i=first;i<last;i++){
      // At fill month i only observations up to i-1 enter the rule.
      const prev=data[i-1].price
      const avg=data.slice(i-window,i).reduce((s,r)=>s+r.price,0)/window
      const target=Number([prev>avg,prev>data[i-window-1].price,true,false][k])
      if(pos!==target){
        level*=1-cost/10000
        trades++
      }
      pos=target
      if(pos)level*=data[i+1].price/data[i].price
      if(i===last-1&&pos){level*=1-cost/10000;trades++}
      peak=Math.max(peak,level)
      drawdown=Math.max(drawdown,1-level/peak)
      points.push({month:data[i+1].month,level,position:pos})
    }
    return {name,total:level/100-1,cagr:(level/100)**(12/(last-first))-1,drawdown,trades,points}
  })
  return {dataset:'H10-INR-2000-2025',config:{start,end,window,cost},runs}
}
