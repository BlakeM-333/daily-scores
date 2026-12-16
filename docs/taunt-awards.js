"use strict";
// IDs and award copy are separate from player messages. Never persist message text here.
const TauntAwards=(()=>{
 const rules=[
  ["costly","Talk Shit, Get Hit","Lose a win that keeping your taunt point would have secured.","☠"],
  ["revenge","Fuck Around and Find Out","Win after someone targets you directly.","⚔"],
  ["karma","Instant Karma","Lose first place within 15 minutes of sending a taunt.","⚡"],
  ["margin","Worth Every Point","Send a taunt and win by exactly one point.","◆"],
  ["enemy","Public Enemy #1","Taunt everyone and finish last.","⚑"],
  ["laugh","The Last Laugh","Lose first after taunting, then reclaim it and win.","♛"],
  ["rent","Rent Free","Get targeted by the same player five times.","♟"],
  ["unbothered","Unbothered","Win on three different days you were directly targeted.","♜"],
  ["hater","Generational Hater","Spend 25 lifetime points on taunts.","✦"],
  ["calculated","Calculated Disrespect","Taunt and win a points tie with a higher Daily Roll.","⚄"]
 ];
 function earned(key,data,events){
  if(!key||!events?.length)return [];
  const found=new Set(), senders=new Map(), wins=new Set(), days=new Map();
  let spent=0;
  for(const e of events){
   if(e.actor!==key&&e.target!==key)continue;
   if(!days.has(e.day))days.set(e.day,[]);
   days.get(e.day).push(e);
   if(e.actor===key){
    spent+=e.cost;
    const elapsed=Date.parse(e.first_loss)-Date.parse(e.sent);
    if(elapsed>=0&&elapsed<=900000)found.add("karma");
   }else{
    const count=(senders.get(e.actor)||0)+1;
    senders.set(e.actor,count);
    if(count>=5)found.add("rent");
   }
  }
  if(spent>=25)found.add("hater");
  // Use full career rows, including days that have aged out of the recent board.
  const boards=new Map();
  for(const [id,p] of Object.entries(data.profiles||{})){
   for(const row of p.history||[]){
    if(!days.has(row.date)||row.date>=data.today||!row.finalized)continue;
    if(!boards.has(row.date))boards.set(row.date,[]);
    boards.get(row.date).push({...row,id});
   }
  }
  for(const [day,rows] of boards){
   const me=rows.find(r=>r.id===key);
   if(!me||rows.length<2)continue;
   const others=rows.filter(r=>r!==me),list=days.get(day);
   if(me.win&&list.some(e=>e.target===key&&e.actor!==key)){
    found.add("revenge");wins.add(day);
   }
   const own=list.filter(e=>e.actor===key);
   if(!own.length)continue;
   const restored=me.points+own.reduce((n,e)=>n+e.cost,0);
   // Replay just this player's deduction. Equal rolls retain a shared first.
   if(!me.win&&restored>0&&others.every(r=>restored>r.points||
     (restored===r.points&&(me.roll??0)>=(r.roll??0))))found.add("costly");
   if(me.place>1&&others.every(r=>r.place<=me.place)&&own.some(e=>e.target==="all"))found.add("enemy");
   if(!me.win)continue;
   const runner=Math.max(...others.map(r=>r.points));
   if(me.points-runner===1)found.add("margin");
   if(own.some(e=>e.first_loss&&Date.parse(e.first_loss)>=Date.parse(e.sent)))found.add("laugh");
   if(me.points===runner&&me.roll&&others.filter(r=>r.points===runner)
      .every(r=>me.roll>(r.roll??0)))found.add("calculated");
  }
  if(wins.size>=3)found.add("unbothered");
  return rules.filter(([id])=>found.has(id)).map(([id,name,description,icon])=>({
   id:"taunt-"+id,name,description,icon,category:"Champion Taunts",earned:true,value:1,target:1
  }));
 }
 return {earned};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=TauntAwards;
