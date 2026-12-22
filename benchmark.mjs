import {readFileSync} from 'node:fs'
import {parse,replay} from './site/model.mjs'
export const data=parse(readFileSync(new URL('./site/rates.csv',import.meta.url),'utf8'))
export const results=[0,10,50].map(cost=>replay(data,{cost}).runs.map(({points,...r})=>({cost,...r})))
if(import.meta.main) console.log(JSON.stringify(results,null,2))
