"use strict";
// Calendar and celebration rules are presentation-only, never ranking inputs.
const WorldData=(()=>{
 const clock=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"});
 function central(now=new Date()){const p=Object.fromEntries(clock.formatToParts(now).map(x=>[x.type,x.value]));return {date:p.year+"-"+p.month+"-"+p.day,hour:Number(p.hour)};}
 function period(hour){return hour<6||hour>=20?"night":hour<9?"morning":hour<17?"daytime":"sunset";}
 const events=[
 {id:"winter",label:"Winter Festival",start:"12-01",end:"01-05"},
 {id:"spring",label:"Spring Awakening",start:"03-20",end:"04-30"},
 {id:"summer",label:"Summer Festival",start:"06-21",end:"07-31"},
 {id:"halloween",label:"Hallow's Eve",start:"10-01",end:"10-31"}
 ];
 function season(date){const d=date.slice(5);return events.find(e=>e.start<=e.end?d>=e.start&&d<=e.end:d>=e.start||d<=e.end)||null;}
 function environment(now){const c=central(now);return {...c,period:period(c.hour),event:season(c.date)};}
 function champions(rows,{view,date,today,status}){
  if(view==="all")return {kind:"career",leaders:[],signature:""};
  const leaders=rows.filter(r=>Number(r.place)===1&&Number(r.points)>0).map(r=>({key:r.profile_key||r.name,name:r.name}));
  const current=view==="today"&&date===today;
  const kind=!leaders.length?"none":!current&&(status==="final"||status==="legacy")?"final":current&&status!=="unavailable"?"leading":"pending";
  return {kind,leaders,signature:JSON.stringify([date,kind,leaders.map(r=>r.key).sort()])};
 }
 function transition(previous,next,view,visible=true){
  // First visit or changed live leaders only. Archive navigation never restarts celebration.
  if(!visible||view!=="today"||next.kind!=="leading"||!next.leaders.length)return false;
  return previous!==next.signature;
 }
 return {central,period,season,environment,champions,transition};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=WorldData;
