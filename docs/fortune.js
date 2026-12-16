"use strict";
const Fortune=(()=>{
 const hall=q("fortune"), tabs=q("fortune-tabs"), list=q("fortune-list"), profile=q("fortune-profile");
 let client, board="top", data, pending, refreshed=0, message="Roll history unavailable.";
 const labels={top:"Highest Rolls",bottom:"Lowest Rolls",highs:"Personal Highs",lows:"Personal Lows"};
 for(const [id,label] of Object.entries(labels)){
  const button=node("button",null,label);
  button.type="button";button.dataset.board=id;
  button.onclick=()=>{board=id;draw();};
  tabs.append(button);
 }
 function draw(){
  for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.dataset.board===board));
  list.replaceChildren();
  q("fortune-status").textContent=!data?message:!data.top.length?"No official rolls yet.":
   (board==="top"||board==="bottom"?"Top 10 · Repeat players allowed":"One record per player")+" · Newest wins ties";
  for(const [i,r] of (data?.[board]||[]).entries()){
   const name=state.data?.profiles?.[r.key]?.name||state.data?.all_time?.find(p=>p.profile_key===r.key)?.name;
   const row=node("li","fortune-row");
   row.append(node("span",null,i+1),name?avatar(name,""):node("span",null,"⚄"),
     node("strong",null,name||"Player "+r.key.slice(0,6)),node("b",null,r.value),node("time",null,r.date));
   list.append(row);
  }
  if(!activeProfile)return;
  const key=activeProfile.profile_key||resolveProfile(activeProfile).career?.profile_key;
  const s=data?.stats[key];
  profile.replaceChildren(node("h3",null,"ROLL RECORD"));
  if(!data||!s){profile.append(node("p",null,!data?message:key?"No official rolls yet.":"Profile unavailable."));return;}
  const grid=node("dl","fortune-grid");
  const diff=s.average-data.mean;
  for(const [label,value] of [["Highest",s.high],["Lowest",s.low],["Average",s.average.toFixed(1)],
    ["Official rolls",s.count],["Natural Disasters",s.ones],["Blazes of Glory",s.maxes],
    ["Top 10 highs",s.top],["Top 10 lows",s.bottom],["Avg vs league",(diff>0?"+":"")+diff.toFixed(1)]]){
   const cell=node("div");cell.append(node("dt",null,label),node("dd",null,value));grid.append(cell);
  }
  profile.append(grid);
 }
 function refresh(force=false){
  if(!client){draw();return;}
  if(pending){if(force)pending.then(()=>refresh(true));return;}
  if(!force&&data&&Date.now()-refreshed<60000){draw();return;}
  message="Loading official rolls…";draw();
  pending=Promise.resolve().then(()=>client.rpc("fortune_history")).then(result=>{
   if(result.error)throw result.error;
   data=FortuneData.rank(result.data);refreshed=Date.now();
  }).catch(()=>{data=null;message="History incomplete · Rankings unavailable. Retry in Hall of Fortune.";})
   .finally(()=>{pending=null;draw();});
 }
 hall.ontoggle=()=>{if(hall.open)refresh();};
 q("fortune-refresh").onclick=()=>refresh(true);
 document.addEventListener("scoreboard:render",draw);
 const visible=()=>!document.hidden&&(hall.open||activeProfile);
 setInterval(()=>{if(visible())refresh();},60000);
 document.addEventListener("visibilitychange",()=>{if(visible())refresh();});
 return {connect(c){client=c;if(visible())refresh();},refresh};
})();
