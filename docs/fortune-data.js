"use strict";
// Read-only ranking over validated official records. No score or authorization changes.
const FortuneData=(()=>{
 const validDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
 function parse(rows,day){if(!Array.isArray(rows)||!validDate(day))throw Error("Invalid roll feed");const seen=new Set();return rows.map(r=>{if(!r||r.game_date!==day||!(/^[a-f0-9]{24}$/.test(r.profile_key))||!Number.isInteger(r.value)||r.value<1||r.value>420||seen.has(r.profile_key))throw Error("Invalid roll row");seen.add(r.profile_key);return {key:r.profile_key,date:day,value:r.value};});}
 function rank(rows){const seen=new Set();for(const r of rows){const id=r.key+":"+r.date;if(seen.has(id)||!validDate(r.date)||!Number.isInteger(r.value)||r.value<1||r.value>420)throw Error("Invalid history");seen.add(id);}
 const cmp=dir=>(a,b)=>dir*(a.value-b.value)||b.date.localeCompare(a.date)||a.key.localeCompare(b.key);
 const high=[...rows].sort(cmp(-1)),low=[...rows].sort(cmp(1));
 const unique=arr=>{const seen=new Set();return arr.filter(r=>{if(seen.has(r.key))return false;seen.add(r.key);return true;});};
 const top=high.slice(0,10),bottom=low.slice(0,10),stats={};for(const r of rows){const s=stats[r.key]??={count:0,sum:0,high:0,low:421,ones:0,maxes:0,top:0,bottom:0};s.count++;s.sum+=r.value;s.high=Math.max(s.high,r.value);s.low=Math.min(s.low,r.value);s.ones+=Number(r.value===1);s.maxes+=Number(r.value===420);}
 for(const r of top)stats[r.key].top++;for(const r of bottom)stats[r.key].bottom++;
 for(const s of Object.values(stats))s.average=s.sum/s.count;
 return {top,bottom,highs:unique(high),lows:unique(low),stats};
 }
 function days(start,end){if(!validDate(start)||!validDate(end)||start>end)return [];const list=[];for(let t=Date.parse(start+"T00:00:00Z");t<=Date.parse(end+"T00:00:00Z");t+=86400000)list.push(new Date(t).toISOString().slice(0,10));return list;}
 return {parse,rank,days};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=FortuneData;
