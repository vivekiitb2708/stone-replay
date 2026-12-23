import {data} from './benchmark.mjs'
import {validate} from './site/validation.mjs'
export const runs=['INR','JPY','CAD'].map(currency=>({
  currency,...validate(data.map(row=>({month:row.month,price:currency==='INR'?row.price:row[currency]})))
}))
if(import.meta.main)console.log(JSON.stringify(runs,null,2))
