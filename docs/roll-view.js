"use strict";
// Display-only provisional ranking. Canonical history and career statistics remain in the export.
const RollView=(()=>{
 function parse(rows,day){
   if(!Array.isArray(rows))throw Error("Invalid roll response");
   const values=new Map();
   for(const r of rows){
     if(!r||typeof r.profile_key!=="string"||!/^[0-9a-f]{24}$/.test(r.profile_key)||r.game_date!==day||!Number.isInteger(r.value)||r.value<1||r.value>420||values.has(r.profile_key))throw Error("Invalid roll row");
     values.set(r.profile_key,r.value);
   }
   return values;
 }
 function project(rows,values){
   const out=rows.map(r=>({...r,roll:values.get(r.profile_key)??r.roll??null}));
   out.sort((a,b)=>b.points-a.points||(b.roll??0)-(a.roll??0)||a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
   out.forEach((r,i)=>{r.place=i&&r.points===out[i-1].points&&(r.roll??0)===(out[i-1].roll??0)?out[i-1].place:i+1;});
   return out;
 }
 function current(data,view,day,live){
   if(!data||view!=="today"||data.today!==day||!data.roll_launch||day<data.roll_launch)return false;
   return data.days[day]?.roll_status!=="final"&&(!live||live.day===day);
 }
 function indicator(value,status){
   if(Number.isInteger(value)&&value>=1&&value<=420)return {text:String(value),kind:value===420?"gold":value===1?"red":"recorded",label:"Daily roll "+value};
   if(status==="unavailable")return {text:"?",kind:"unknown",label:"Roll status unavailable"};
   return {text:"—",kind:"missing",label:"No recorded roll"};
 }
 return {parse,project,current,indicator};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=RollView;
