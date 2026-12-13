"use strict";
// Pure projections of published scoreboards; never change official rankings.
const QuestData=(()=>{
 function entries(day, roster, key){
  if(!key)return [];
  const order=[...new Set([...Object.keys(roster||{}),...Object.keys(day?.games||{})])];
  return order.map(game=>({game,label:roster?.[game]||game,score:(day?.games?.[game]||[]).find(r=>r.profile_key===key)||null}));
 }
 function breakdown(day,roster,row,best){
  const games=entries(day,roster,row.profile_key).filter(g=>g.score).sort((a,b)=>b.score.points-a.score.points);
  const cap=Math.max(0,Number(best)||0);
  const result=games.map((g,i)=>({...g,counted:i<cap}));
  const total=result.reduce((n,g)=>n+(g.counted?g.score.points:0),0);
  return {games:result,total,excluded:result.reduce((n,g)=>n+(!g.counted?g.score.points:0),0),valid:games.length===row.games&&Math.min(games.length,cap)===row.counted&&total===row.points};
 }
 return {entries,breakdown};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=QuestData;
