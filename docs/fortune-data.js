"use strict";
const FortuneData=(()=>{
 function rank(feed){
  if(!Array.isArray(feed?.rows)||feed.count!==feed.rows.length) throw Error("Incomplete history");
  const players=new Set(),orders=new Set();
  const rows=feed.rows.map(({game_date:date,profile_key:key,value,sequence})=>{
   const id=date+":"+key, order=date+":"+sequence;
   if(typeof key!=="string"||!/^[a-f0-9]{24}$/.test(key)||
      !/^\d{4}-\d\d-\d\d$/.test(date)||new Date(date).toISOString().slice(0,10)!==date||
      !Number.isInteger(value)||value<1||value>420||!Number.isSafeInteger(sequence)||
      sequence<1||players.has(id)||orders.has(order)) throw Error("Invalid official roll");
   players.add(id);orders.add(order);
   return {key,date,value,sequence};
  });
  const cmp=dir=>(a,b)=>dir*(a.value-b.value)||b.date.localeCompare(a.date)||b.sequence-a.sequence;
 const high=[...rows].sort(cmp(-1)),low=[...rows].sort(cmp(1));
 const unique=arr=>{const seen=new Set();return arr.filter(r=>{if(seen.has(r.key))return false;seen.add(r.key);return true;});};
 const top=high.slice(0,10),bottom=low.slice(0,10),stats={};for(const r of rows){const s=stats[r.key]??={count:0,sum:0,high:0,low:421,ones:0,maxes:0,top:0,bottom:0};s.count++;s.sum+=r.value;s.high=Math.max(s.high,r.value);s.low=Math.min(s.low,r.value);s.ones+=Number(r.value===1);s.maxes+=Number(r.value===420);}
 for(const r of top)stats[r.key].top++;for(const r of bottom)stats[r.key].bottom++;
 for(const s of Object.values(stats))s.average=s.sum/s.count;
 return {top,bottom,highs:unique(high),lows:unique(low),stats,
   mean:rows.length?rows.reduce((n,r)=>n+r.value,0)/rows.length:null};
 }
 return {rank};
})();
if(typeof module!=="undefined")module.exports=FortuneData;
