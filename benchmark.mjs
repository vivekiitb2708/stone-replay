import {readFileSync} from 'node:fs'
import {parse,replay} from './site/model.mjs'
export const data=parse(readFileSync(new URL('./site/rates.csv',import.meta.url),'utf8'))
export const results=['INR','JPY','CAD'].flatMap(currency=>[0,10,50].map(cost=>replay(data,{cost,currency}).runs.map(({points,...r})=>({currency,cost,...r}))))
if(import.meta.main) console.log(JSON.stringify(results,null,2))
