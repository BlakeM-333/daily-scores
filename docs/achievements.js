"use strict";
function renderAchievements(p,full,career,key){
 const root=q("profile-achievements"), count=q("profile-awards-count");
 root.replaceChildren();
 if(!key||questIdentity?.key!==key){
  count.textContent="Hidden";
  root.append(node("p","empty",questIdentity?"Only this player can view their awards.":"Sign in to discover your own awards."));
  return;
 }
 const earned=Achievements.evaluate({history:p.history,career,full,key,data:state.data,live:liveRollView}).concat(window.Taunts?.awards?.(key)||[]).filter(a=>a.earned);
 count.textContent=earned.length+" unlocked";
 if(!earned.length)root.append(node("p","empty","Your first discovery awaits."));
 for(const category of new Set(earned.map(a=>a.category))){
  root.append(node("h4","achievement-category",category));
  const grid=node("div","achievement-grid");
  for(const a of earned.filter(a=>a.category===category)){
   const tile=node("article","achievement-tile earned");
   tile.dataset.achievement=a.id;
   const icon=node("span","achievement-icon",a.icon);
   icon.setAttribute("aria-hidden","true");
   const body=node("div","achievement-info");
   body.append(node("strong",null,a.name),node("span","achievement-description",a.description),node("span","achievement-state","✓ Unlocked"));
   tile.append(icon,body);grid.append(tile);
  }
  root.append(grid);
 }
}
