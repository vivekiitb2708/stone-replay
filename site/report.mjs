const percent=n=>(100*n).toFixed(2)+'%'
const colors=['#007764','#5944bc','#b65618','#526979']
export function report({runs,config,dataset}){
  const {start,end,currency,window,cost}=config
  const levels=runs.flatMap(r=>r.points.map(p=>p.level))
  const low=Math.floor(Math.min(...levels)/10)*10-5,high=Math.ceil(Math.max(...levels)/10)*10+5
  const y=n=>255-230*(n-low)/(high-low)
  const ticks=Array.from({length:6},(_,i)=>{
    const n=low+(high-low)*i/5
    return `<path d="M50 ${y(n)}h810" stroke="#dae4e1"/><text x="5" y="${y(n)+5}">${n.toFixed(0)}</text>`
  }).join('')
  const lines=runs.map(({points},i)=>`<polyline fill="none" stroke="${colors[i]}" stroke-width="2.6" points="${points.map((p,j)=>[50+j*810/(points.length-1),y(p.level)].join(',')).join(' ')}"/>`).join('')
  const best=runs.reduce((a,b)=>a.total>=b.total?a:b)
  const rows=runs.map((r,i)=>`<tr><th style="color:${colors[i]}">${r.name}</th><td>${percent(r.total)}</td><td>${percent(r.cagr)}</td><td>${percent(r.drawdown)}</td><td>${percent(r.volatility)}</td><td>${r.sharpe?.toFixed(2)??'—'}</td><td>${r.trades}</td></tr>`).join('')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>USD/${currency} • ${start}–${end} • StoneReplay</title>
<style>body{margin:4% auto;padding:0 4%;max-width:920px;font:16px/1.5 system-ui;color:#163a36}header{border-top:5px solid #007764;padding-top:16px;font-weight:700;color:#007764}h1{line-height:1.1;margin-bottom:8px}svg{width:100%;fill:#53716c}div{overflow:auto}table{width:100%;border-collapse:collapse;font-size:14px;white-space:nowrap}td,th{text-align:right;padding:10px 6px;border-bottom:1px solid #d6e3df}th:first-child{text-align:left}footer{font-size:14px;color:#435e59}a{color:inherit}@media print{body{margin:0;font-size:12px}svg{max-height:240px}div{overflow:visible}table,footer{font-size:11px}}</style>
<header>◈ StoneReplay &nbsp; / &nbsp; FX LAB &nbsp; / &nbsp; v0.7</header>
<h1>USD/${currency} strategy comparison</h1>
January ${start} – December ${end} · ${window} months lookback · ${cost} bps per conversion
<p><b>${best.name}</b> finished at ${currency} ${best.points.at(-1).level.toFixed(2)} from 100. The four paths cover ${runs[0].points.length-1} monthly intervals.</p>
<svg viewBox="0 0 890 300" role="img" aria-label="Growth of 100 in local currency">${ticks}${lines}<text x="50" y="288">Jan ${start}</text><text x="860" text-anchor="end" y="288">Dec ${end}</text></svg>
<div><table><tr><th>Strategy</th><th>Return</th><th>CAGR</th><th>Max decline</th><th>Volatility</th><th>Sharpe</th><th>Trades</th></tr>${rows}</table></div>
<footer><h3>How to read these results</h3>
<p>Each rule uses prior observations and trades at the following monthly average. Moving average compares the latest observation with its trailing mean. Momentum compares it with the rate one lookback earlier. Both switch between USD and local cash. Costs include the final sale.</p>
<p>Annualized volatility uses the sample deviation of monthly returns. Sharpe assumes zero risk-free return and is undefined for a flat series. Maximum decline measures loss from a monthly peak. The model excludes interest, taxes and intramonth moves. Simulated outcomes do not establish future performance.</p>
<p>${dataset} · Federal Reserve H.10 via <a href="https://github.com/datasets/exchange-rates/tree/62f45786d32df405381c68cd7f317269bad4d6ac">DataHub, PDDL 1.0</a></p></footer></html>`
}
