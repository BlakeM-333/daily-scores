"use strict";
let achievementFilter="all",achievementProfile=null,achievementSignature="";
function renderAchievements(p,full,career,key){
 const root=q("profile-achievements");
 if(!root)return;
 if(key!==achievementProfile){achievementProfile=key;achievementFilter="all";achievementSignature="";}
 const awards=Achievements.evaluate({history:p.history,career,full,key,data:state.data,live:liveRollView}).concat(window.Taunts?.awards?.(key)||[]);
 const totalEarned=awards.filter(a=>a.earned).length;
 q("profile-awards-count").textContent=totalEarned+" / "+awards.length+" unlocked";q("profile-awards-progress").max=awards.length;q("profile-awards-progress").value=totalEarned;
 const signature=JSON.stringify([key,achievementFilter,awards]);if(signature===achievementSignature&&root.children.length)return;achievementSignature=signature;
 root.replaceChildren();
 const earned=awards.filter(a=>a.earned).length;
 const head=node("div","achievement-summary");head.append(node("strong",null,earned+" / "+awards.length+" unlocked"),node("span",null,Math.round(earned/awards.length*100)+"%"));
 const meter=node("progress","achievement-meter");meter.max=awards.length;meter.value=earned;meter.setAttribute("aria-label","Achievements unlocked");
 const filters=node("div","achievement-filters");for(const [value,label] of [["all","All"],["earned","Unlocked"],["locked","Locked"]]){const b=node("button","achievement-filter",label);b.type="button";b.setAttribute("aria-pressed",String(achievementFilter===value));b.onclick=()=>{achievementFilter=value;renderAchievements(p,full,career,key);root.querySelector('[aria-pressed="true"]')?.focus();};filters.append(b);}
 root.append(head,meter,filters);
 const visible=awards.filter(a=>achievementFilter==="all"||(achievementFilter==="earned"?a.earned:!a.earned));
 for(const category of [...new Set(visible.map(a=>a.category))]){
  root.append(node("h4","achievement-category",category));
  const grid=node("div","achievement-grid");
  for(const a of visible.filter(a=>a.category===category)){
   const tile=node("article","achievement-tile "+(a.earned?"earned":"locked"));tile.dataset.achievement=a.id;
   const icon=node("span","achievement-icon",a.icon);icon.setAttribute("aria-hidden","true");
   const body=node("div","achievement-info");body.append(node("strong",null,a.name),node("span","achievement-description",a.description),node("span","achievement-state",a.earned?"✓ Unlocked":a.limited?"Progress based on limited history":"Locked · "+Math.min(a.value,a.target).toLocaleString()+" / "+a.target.toLocaleString()));
   const progress=node("progress","achievement-meter");progress.max=a.target;progress.value=Math.min(a.value,a.target);progress.setAttribute("aria-label",a.name+" progress");
   body.append(progress);tile.append(icon,body);grid.append(tile);
  }root.append(grid);
 }
 if(!visible.length)root.append(node("p","empty",achievementFilter==="earned"?"Your first achievement awaits.":"All achievements unlocked!"));
 root.append(node("p","profile-chart-caption","Derived from recorded history. Daily victories and streaks require completed, finalized competitive days. Practice rolls never count. Career points and participation may update during today's games; corrected scores may change achievement progress."));
}
