"use strict";
let questIdentity=null,questFilter="remaining",questSignature="",breakdownDate="",expandedBreakdowns=new Set();
function setQuestIdentity(key,name,roll,day){questIdentity=key?{key,name,roll,day}:null;renderQuest();
 if(activeProfile){
  const {p,full,career}=resolveProfile(activeProfile);
  renderAchievements(p,full,career,activeProfile.profile_key||null);
 }
}
function questIcon(game){return leagueGameIcon(game,"quest-icon");}
function renderQuest(){
 const panel=q("quest-log");if(!panel||!state.data)return;
 panel.hidden=state.view!=="today";
 if(panel.hidden)return;
 const today=state.data.today,now=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const user=questIdentity,body=q("quest-body"),summary=q("quest-summary");
 const signature=JSON.stringify([today,now,user,questFilter,state.data.games,state.data.days[today]?.games]);
 if(signature===questSignature)return;questSignature=signature;
 body.replaceChildren();
 if(today!==now){summary.textContent="Waiting for today's scoreboard";body.append(node("p","quest-note","The new Central Time game day is awaiting its first score refresh."));return;}
 if(!user||user.day!==today){summary.textContent="Sign in to track your games";const b=node("button","quest-filter","Sign in / account");b.type="button";b.onclick=()=>{q("roll-account").scrollIntoView({behavior:"smooth",block:"center"});if(!q("roll-login").hidden)q("roll-login").focus();else q("roll-menu").open=true;};body.append(node("p","quest-note","Sign in with an approved Discord account to see your submitted games."),b);return;}
 const entries=QuestData.entries(state.data.days[today],state.data.games,user.key),done=entries.filter(g=>g.score).length;
 summary.textContent=done+" completed · "+(entries.length-done)+" remaining";
 const progress=node("progress","quest-progress");progress.max=Math.max(1,entries.length);progress.value=done;progress.setAttribute("aria-label","Submitted games");
 const heading=node("div","quest-player");heading.append(avatar(user.name||"Adventurer",""),node("strong",null,(user.name||"Adventurer")+" · "+done+" / "+entries.length+" submitted"));
 const filters=node("div","quest-filters");for(const [key,label] of [["remaining","Remaining"],["all","All games"],["completed","Completed"]]){const b=node("button","quest-filter",label);b.type="button";b.setAttribute("aria-pressed",String(key===questFilter));b.onclick=()=>{questFilter=key;renderQuest();q("quest-body").querySelector('[aria-pressed="true"]')?.focus();};filters.append(b);}
 const grid=node("div","quest-grid");const visible=entries.filter(g=>questFilter==="all"||(questFilter==="completed"?!!g.score:!g.score));for(const g of visible){const tile=node("div","quest-game "+(g.score?"quest-done":""));tile.append(questIcon(g.game));const label=node("div");label.append(node("strong",null,g.label),node("small",null,g.score?"✓ Submitted · "+g.score.score:"○ Not submitted"));tile.append(label);const link=LeagueRegistry.game(g.game).url;if(link){const a=node("a","quest-link","Play ↗");a.href=link;a.target="_blank";a.rel="noopener noreferrer";a.setAttribute("aria-label","Play "+g.label);tile.append(a);}grid.append(tile);}
 if(!visible.length)grid.append(node("p","quest-note",questFilter==="remaining"?"All games submitted!": "No games submitted yet."));
 body.append(heading,progress,filters,grid,node("p","quest-roll",user.roll===null?"⚄ Daily Roll · Available":"⚄ Daily Roll · "+user.roll+" / 420"),node("p","quest-note","Updates after Discord scores are processed. Games played but not submitted will appear as remaining."));
}
function appendBreakdown(target,line,row,day){
 const date=currentDate();if(breakdownDate!==date){expandedBreakdowns.clear();breakdownDate=date;}
 const key=row.profile_key||row.name,wrap=node("div","quest-standing"),toggle=node("button","breakdown-toggle"),panel=node("div","breakdown-panel");
 toggle.type="button";toggle.setAttribute("aria-label","Score breakdown for "+row.name);panel.id="breakdown-"+Array.from(target.children).length;toggle.setAttribute("aria-controls",panel.id);
 const data=QuestData.breakdown(day,state.data.games,{...row,points:row.gross??row.points},state.data.best_of);
 if(!data.valid)panel.append(node("p","quest-note","Score details unavailable or awaiting refresh. Official total: "+row.points));
 else{
  const header=node("div","breakdown-header");header.append(node("span",null,"GAME / SCORE"),node("span",null,"PLACE"),node("span",null,"POINTS"));panel.append(header);
  for(const g of data.games){const item=node("div","breakdown-game "+(g.counted?"counted":"excluded"));const label=node("div","breakdown-label");label.append(questIcon(g.game));const text=node("div");text.append(node("strong",null,g.label),node("small",null,g.score.score+" · "+(g.counted?"Counted":"Not counted")));label.append(text);item.append(label,node("span",null,"#"+g.score.place),node("strong",null,"+"+g.score.points));panel.append(item);}
  const total=node("div","breakdown-total");total.append(node("strong",null,"Best "+state.data.best_of+" total"),node("strong",null,data.total+" pts"));panel.append(total,node("p","quest-note","Excluded game points: "+data.excluded+". Equal-point games at the cutoff follow game-list order. Daily Roll is separate."));
 }
 if(row.gross>row.points)panel.append(node("strong",null,"Taunts −"+(row.gross-row.points)+" · Net "+row.points+" pts"));
 function refresh(){const open=expandedBreakdowns.has(key);toggle.textContent=open?"⌃":"⌄";toggle.setAttribute("aria-expanded",String(open));panel.hidden=!open;}
 toggle.onclick=()=>{if(expandedBreakdowns.has(key))expandedBreakdowns.delete(key);else expandedBreakdowns.add(key);refresh();};refresh();
 const top=node("div","breakdown-top");top.append(line,toggle);wrap.append(top,panel);target.append(wrap);
}
document.addEventListener("scoreboard:render",renderQuest);
