"use strict";
// Derived awards, not a second scoring system. No writes, credentials or client-side award persistence.
const Achievements=(()=>{
 const catalog=[
 ["first-adventure","Participation","First Adventure","Play your first game", "⚑","days",1],
 ["dedicated","Participation","Dedicated Adventurer","Play on 10 different days","⚑","days",10],
 ["seasoned","Participation","Seasoned Adventurer","Play on 50 different days","⚑","days",50],
 ["veteran","Participation","Veteran Adventurer","Play on 100 different days","⚑","days",100],
 ["first-blood","Victory","First Blood","Win your first finalized daily competition","♜","wins",1],
 ["champion","Victory","Champion","Win 10 finalized game days","♜","wins",10],
 ["hall-of-legends","Victory","Hall of Legends","Win 50 finalized game days","♜","wins",50],
 ["century-club","Victory","The Century Club","Win 100 finalized game days","♜","wins",100],
 ["heating-up","Streak","Heating Up","Win 3 consecutive calendar days","✦","streak",3],
 ["unstoppable","Streak","Unstoppable","Win 5 consecutive calendar days","✦","streak",5],
 ["legendary","Streak","Legendary","Win 10 consecutive calendar days","✦","streak",10],
 ["treasure-hunter","Points","Treasure Hunter","Earn 100 career points","◆","points",100],
 ["treasure-master","Points","Treasure Master","Earn 500 career points","◆","points",500],
 ["dragons-hoard","Points","Dragon's Hoard","Earn 1,000 career points","◆","points",1000],
 ["natural-disaster","Luck","Natural Disaster","Officially roll a 1","⚄","one",1],
 ["blaze-of-glory","Luck","Blaze of Glory","Officially roll a 420","⚄","max",1]
 ];
 const prev=d=>new Date(Date.parse(d+"T00:00:00Z")-86400000).toISOString().slice(0,10);
 function evaluate({history=[],career,full=false,key,data,live}){
  const today=data.today,days=new Set(),wins=new Set();let points=0;
  for(const r of history){if(r.date>today||days.has(r.date))continue;days.add(r.date);points+=r.points||0;if(r.date<today&&r.finalized!==false&&r.win===true&&r.points>0&&r.place===1)wins.add(r.date);}
  let streak=0;const ordered=[...wins].sort();let run=0,last=null;for(const d of ordered){run=last===prev(d)?run+1:1;streak=Math.max(streak,run);last=d;}
  // Luck uses only official published snapshots or the validated current-day RPC projection.
  // Roll-only days count, even if no score/profile history exists for that date.
  const rolls=new Set();const launch=data.roll_launch;
  if(key&&launch){for(const [d,s] of Object.entries(data.roll_history||{})){if(d>=launch&&d<=today){const v=s?.rolls?.[key];if(Number.isInteger(v)&&v>=1&&v<=420)rolls.add(v);}}
   if(live?.day===today&&today>=launch){const v=live.values?.get(key);if(Number.isInteger(v)&&v>=1&&v<=420)rolls.add(v);}
  }
  const values={days:career?.days??days.size,wins:wins.size,streak,points:career?.points??points,one:Number(rolls.has(1)),max:Number(rolls.has(420))};
  return catalog.map(([id,category,name,description,icon,metric,target])=>{
   const value=Math.max(0,values[metric]||0),earned=value>=target;
   return {id,category,name,description,icon,target,value,earned,limited:!earned&&!full&&((metric==="wins"||metric==="streak")||(!career&&(metric==="days"||metric==="points")))};
  });
 }
 return {evaluate};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=Achievements;
