"use strict";
// Profiles use published aggregate data only. Older exports remain compatible.
let activeProfile=null, profileTrigger=null, profileByKeyboard=false;
const profileTabs=["overview","games","history","awards"];
function selectProfileTab(tab,focus=false){
  if(!profileTabs.includes(tab))return;
  for(const id of profileTabs){const button=q("profile-tab-"+id),selected=id===tab;button.setAttribute("aria-selected",String(selected));button.tabIndex=selected?0:-1;q("profile-panel-"+id).hidden=!selected;}
  q("profile-dialog").scrollTop=0;
  if(focus)q("profile-tab-"+tab).focus({preventScroll:true});
}
function profileButton(el,row){
  el.tabIndex=0;el.setAttribute("role","button");el.setAttribute("aria-label","View profile for "+row.name);
  el.classList.add("profile-trigger");
  el.addEventListener("click",()=>openProfile(row,el,false));
  el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openProfile(row,el,true)}});
}
function profileStreak(history,today){
  const wins=new Set(history.filter(r=>r.win&&r.date<today).map(r=>r.date));
  let longest=0;for(const date of wins){if(wins.has(priorDay(date)))continue;let n=1,d=date;while(wins.has(new Date(Date.parse(d+"T00:00:00Z")+86400000).toISOString().slice(0,10))){d=new Date(Date.parse(d+"T00:00:00Z")+86400000).toISOString().slice(0,10);n++}longest=Math.max(longest,n)}
  let current=0,d=priorDay(today);while(wins.has(d)){current++;d=priorDay(d)}return {current,longest};
}
function resolveProfile(row){
  const data=state.data, direct=data.profiles?.[row.profile_key];
  if(direct)return {p:direct,full:true,career:data.all_time.find(r=>r.profile_key===row.profile_key)};
  const matches=Object.values(data.profiles||{}).filter(p=>p.name===row.name);
  if(matches.length===1)return {p:matches[0],full:true,career:data.all_time.find(r=>r.name===row.name)};
  const history=[],games={};for(const [date,day] of Object.entries(data.days).sort()){
    const r=day.overall.find(x=>x.name===row.name);if(r)history.push({date,points:r.points,place:r.place,games:r.games,win:r.place===1&&r.points>0});
    for(const [key,board] of Object.entries(day.games)){const g=board.find(x=>x.name===row.name);if(!g)continue;const s=games[key]??={played:0,firsts:0,wins:0,points:0,place_sum:0,best:null};s.played++;s.firsts+=Number(g.place===1);s.wins+=Number(g.place===1&&g.points>0);s.points+=g.points;s.place_sum+=g.place}
  }return {p:{name:row.name,history,games},full:false,career:data.all_time.find(r=>r.name===row.name)};
}
function openProfile(row,trigger,byKeyboard=false){
  activeProfile=row;profileTrigger=trigger;profileByKeyboard=byKeyboard;const dialog=q("profile-dialog");q("profile-range").value="30";q("profile-metric").value="daily";q("profile-games").replaceChildren();q("profile-chart").replaceChildren();achievementFilter="all";achievementSignature="";selectProfileTab("overview");renderProfile();Fortune.refresh();if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}
}
function renderProfile(){
  if(!activeProfile)return;const {p,full,career}=resolveProfile(activeProfile),history=p.history;
  q("profile-name").textContent=p.name;q("profile-active-name").textContent=p.name;q("profile-role").textContent=cfg(p.name).role;
  q("profile-art").replaceChildren(avatar(p.name,p.name+" character portrait","portrait"));
  q("profile-coverage").textContent=(full?"All recorded history":"Detailed statistics limited to available recent history")+(history.length?" · "+prettyDate(history[0].date)+" – "+prettyDate(history.at(-1).date):"")+" · Today's results are provisional.";
  const streak=profileStreak(history,state.data.today),points=career?.points??history.reduce((s,r)=>s+r.points,0),days=career?.days??history.length,wins=career?.wins??history.filter(r=>r.win).length;
  const stats=[["Career points",points],["Days played",days],["Daily wins",wins],["Win rate",days?(100*wins/days).toFixed(0)+"%":"—"],["Average daily points",days?(points/days).toFixed(1):"—"],[full?"Best day":"Recent best day",history.length?Math.max(...history.map(r=>r.points)):"—"],[full?"Current win streak":"Recent win streak",streak.current], [full?"Longest win streak":"Recent longest streak",streak.longest]];
  const target=q("profile-stats");target.replaceChildren();stats.forEach(([label,value])=>{const cell=node("div","profile-stat");cell.append(node("strong",null,value),node("span",null,label));target.append(cell)});
  const games=q("profile-games"),openGames=new Set([...games.querySelectorAll("details[open]")].map(el=>el.dataset.game));games.replaceChildren();
  for(const key of LeagueRegistry.gameKeys(state.data.games,Object.keys(p.games||{}))){const label=LeagueRegistry.game(key,state.data.games[key]).label;const g=p.games[key];if(!g)continue;const item=node("details","profile-game");item.dataset.game=key;item.open=openGames.has(key);const title=node("summary","profile-game-title");const icon=leagueGameIcon(key,"profile-game-icon");const heading=node("span","profile-game-label",label+" · "+g.played+" played");title.append(icon,heading);const body=node("div","profile-game-detail");for(const [k,v] of [["First places",g.firsts],["Competitive wins",g.wins],["Avg. place",(g.place_sum/g.played).toFixed(1)],["Avg. game points",(g.points/g.played).toFixed(1)],["Participation",history.length?Math.round(g.played/history.length*100)+"%":"—"],["Personal best",g.best??"Unavailable in recent export"]]){const line=node("div");line.append(node("span",null,k),node("strong",null,v));body.append(line)}item.append(title,body);games.append(item)}
  if(!games.children.length)games.append(node("p","empty","No recorded games yet."));
  renderAchievements(p,full,career,activeProfile.profile_key||null);
  renderProfileChart(history);
}
function profileAxis(maxValue){
  const raw=Math.max(1,maxValue)/4;
  const magnitude=10**Math.floor(Math.log10(Math.max(1,raw)));
  const step=Math.max(1,([1,2,5,10].find(n=>n*magnitude>=raw)||10)*magnitude);
  return {step,max:step*4};
}
function profileDate(date){return new Date(date+"T00:00:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"short",day:"numeric",year:"numeric"})}
function renderProfileChart(history){
  const root=q("profile-chart"),wasExpanded=!!root.querySelector("details[open]");root.replaceChildren();
  const range=q("profile-range").value,metric=q("profile-metric").value;
  const today=state.data.today,cut=range==="all"?"0000-00-00":new Date(Date.parse(today+"T00:00:00Z")-(Number(range)-1)*86400000).toISOString().slice(0,10);
  let running=0;const series=history.map(r=>({date:r.date,value:metric==="cumulative"?(running+=r.points):r.points})).filter(r=>r.date>=cut);
  if(!series.length){root.append(node("p","empty","No recorded results in this period."));return}
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 340 155");svg.setAttribute("role","img");svg.setAttribute("aria-label",(metric==="cumulative"?"Cumulative":"Daily")+" points, "+series.length+" recorded days.");
  const add=(tag,attrs,value)=>{const x=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>x.setAttribute(k,v));if(value!==undefined)x.textContent=value;svg.append(x);return x};
  const {max,step}=profileAxis(series.reduce((m,r)=>Math.max(m,r.value),0)),first=Date.parse(series[0].date),last=Date.parse(series.at(-1).date),X=r=>first===last?180:36+(Date.parse(r.date)-first)/(last-first)*290,Y=r=>120-r.value/max*100;
  for(let i=0;i<=4;i++){const y=120-i*25;add("line",{x1:36,x2:326,y1:y,y2:y,stroke:"#52627c","stroke-dasharray":"3 4"});add("text",{x:30,y:y+4,fill:"#d1dced","font-size":10,"text-anchor":"end"},step*i)}
  add("polyline",{points:series.map(r=>X(r)+","+Y(r)).join(" "),fill:"none",stroke:"#efc66b","stroke-width":2.5});
  for(const r of series){const c=add("circle",{cx:X(r),cy:Y(r),r:series.length>90?1.5:3,fill:"#ffe09a"});const t=document.createElementNS(ns,"title");t.textContent=profileDate(r.date)+": "+r.value+" points";c.append(t)}
  add("text",{x:36,y:142,fill:"#d1dced","font-size":10},prettyDate(series[0].date));if(series.length>1)add("text",{x:326,y:142,fill:"#d1dced","font-size":10,"text-anchor":"end"},prettyDate(series.at(-1).date));root.append(svg);
  const summary=node("p","profile-chart-caption",series.length+" recorded days · "+(metric==="cumulative"?"Career total through last shown day: ":"Points in period: ")+(metric==="cumulative"?series.at(-1).value:series.reduce((s,r)=>s+r.value,0)));root.append(summary);
  const table=node("details","profile-game");table.open=wasExpanded;table.append(node("summary",null,"View chart data"));const body=node("div","profile-game-detail");series.slice().reverse().forEach(r=>{const line=node("div");line.append(node("span",null,profileDate(r.date)),node("strong",null,r.value));body.append(line)});table.append(body);root.append(table);
}
function initProfiles(){
  const dialog=q("profile-dialog");for(const id of profileTabs){const tab=q("profile-tab-"+id);tab.addEventListener("click",()=>selectProfileTab(id));tab.addEventListener("keydown",e=>{const i=profileTabs.indexOf(id),next=e.key==="ArrowRight"?(i+1)%4:e.key==="ArrowLeft"?(i+3)%4:e.key==="Home"?0:e.key==="End"?3:null;if(next!==null){e.preventDefault();selectProfileTab(profileTabs[next],true);}});}q("profile-awards-summary").addEventListener("click",()=>selectProfileTab("awards",true));q("profile-close").addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener("close",()=>{activeProfile=null;const t=profileTrigger,kb=profileByKeyboard;profileTrigger=null;profileByKeyboard=false;
    // Return focus to the player only for keyboard users; after a tap or click, a restored focus ring lingers on the player (most visibly on iPhone).
    if(kb){if(t?.isConnected)t.focus();else document.querySelector(".profile-trigger")?.focus()}else{document.activeElement?.blur?.()}});for(const id of ["profile-range","profile-metric"])q(id).addEventListener("change",()=>{if(activeProfile)renderProfileChart(resolveProfile(activeProfile).p.history)});
}
initProfiles();
