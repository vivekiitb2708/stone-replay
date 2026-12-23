import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs'
const assets={}
for(const [file,mime] of Object.entries({'example.csv':'text/csv','validation.mjs':'text/javascript','validate-ui.mjs':'text/javascript','validate.html':'text/html','index.html':'text/html','pilot.html':'text/html','report.mjs':'text/javascript','ui.mjs':'text/javascript','model.mjs':'text/javascript','rates.csv':'text/csv','style.css':'text/css','demo.mp4':'video/mp4'})){
  let value=read('site/'+file,file==='demo.mp4'?'base64':'utf8')
  if(file==='index.html')value=value.replace('<title>','<meta name="accounts" content="hosted"><title>')
  assets['/'+file]=[mime,value]
}
mkdirSync('worker',{recursive:true})
writeFileSync('worker/index.js','const assets='+JSON.stringify(assets)+'\n'+assets['/model.mjs'][1].replaceAll('export function','function')+'\n'+read('host/handler.js','utf8'))
