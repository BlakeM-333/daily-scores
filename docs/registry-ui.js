"use strict";
function leagueGameIcon(key,cls){
 const g=LeagueRegistry.game(key);
 const img=node("img",cls);img.alt="";img.src=g.icon||"assets/environment/game-fallback.svg";
 img.onerror=()=>{img.onerror=null;img.src="assets/environment/game-fallback.svg";};return img;
}
function renderRegistryAudit(){
 const root=q("registry-audit");if(!root||!state.data)return;
 const preview=location.origin==="https://blakem-333.github.io"&&location.pathname.startsWith("/daily-scores-preview/");
 if(!preview){root.hidden=true;return;}
 root.hidden=false;const body=q("registry-audit-body"),extras=[...Object.values(state.data.days||{}).flatMap(d=>Object.keys(d.games||{})),...Object.values(state.data.profiles||{}).flatMap(p=>Object.keys(p.games||{}))];
 const audit=LeagueRegistry.audit(state.data.games,extras);body.replaceChildren();
 body.append(node("p","panel-note",audit.length+" games · "+audit.filter(g=>!g.icon).length+" missing custom icons · "+audit.filter(g=>!g.url).length+" missing verified links"));
 for(const g of audit){const row=node("div","registry-audit-row");row.append(leagueGameIcon(g.key,"game-icon"),node("strong",null,g.label),node("span",null,g.missing.length?g.missing.join(" · "):"Configured"));body.append(row);}
}
document.addEventListener("scoreboard:render",renderRegistryAudit);
