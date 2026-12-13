"use strict";
// Visual state only. No network, database, ranking changes or additional scorekeeper work.
(()=>{
 const shell=document.querySelector(".page-shell"),hero=document.querySelector(".hero"),motion=matchMedia("(prefers-reduced-motion: reduce)");
 const label=q("world-period"),eventLabel=q("world-event"),status=q("world-champion-status"),defender=q("world-defender"),particles=q("world-particles"),burst=q("world-burst");
 let environmentKey="",lastCelebration="",burstTimer=null;
 function clearBurst(){if(burstTimer!==null){clearTimeout(burstTimer);burstTimer=null;}burst.replaceChildren();hero.classList.remove("world-celebrating");}
 function decorations(event){
  particles.replaceChildren();
  if(!event)return;
  const count=event.id==="winter"?18:event.id==="spring"?12:event.id==="summer"?8:10;
  for(let i=0;i<count;i++){const p=node("span","world-particle");p.style.setProperty("--x",((i*37+7)%100)+"%");p.style.setProperty("--y",((i*19+11)%100)+"%");p.style.setProperty("--delay",-(i*.73)+"s");p.style.setProperty("--duration",(7+i%5)+"s");p.style.setProperty("--size",(3+i%4)+"px");particles.append(p);}
 }
 function refreshWorld(){
  const world=WorldData.environment(new Date()),event=world.event?.id||"none",key=world.period+":"+event;
  if(key!==environmentKey){environmentKey=key;shell.dataset.worldPeriod=world.period;shell.dataset.worldEvent=event;label.textContent={morning:"Morning",daytime:"Daytime",sunset:"Sunset",night:"Night"}[world.period];eventLabel.textContent=world.event?.label||"";eventLabel.hidden=!world.event;decorations(world.event);}
 }
 function celebrate(){
  clearBurst();if(motion.matches||document.hidden)return;
  for(let i=0;i<12;i++){const p=node("span","world-spark","✦");const angle=i*Math.PI/6;p.style.setProperty("--dx",Math.round(Math.cos(angle)*120)+"px");p.style.setProperty("--dy",Math.round(Math.sin(angle)*80)+"px");p.style.setProperty("--delay",(i%3)*.06+"s");burst.append(p);}
  hero.classList.add("world-celebrating");burstTimer=setTimeout(clearBurst,1250);
 }
 function renderWorld(){
  refreshWorld();if(!state.data)return;
  const all=state.view==="all",date=all?null:currentDate(),day=all?null:visibleDay(),rows=all?state.data.all_time:day.overall;
  const result=WorldData.champions(rows,{view:state.view,date,today:state.data.today,status:day?.roll_status||"legacy"});
  hero.dataset.worldChampion=result.kind;
  const leaders=new Set(result.leaders.map(r=>r.name));
  for(const item of q("podium").querySelectorAll(".podium-player")){const name=item.querySelector(".champion-name")?.textContent;item.classList.toggle("world-leader",leaders.has(name));}
  const plural=result.leaders.length>1;
  status.textContent=result.kind==="leading"?(plural?"Shared provisional lead":"Provisional daily leader"):result.kind==="final"?(plural?"Shared finalized victory":"Finalized daily champion"):result.kind==="pending"?(plural?"Shared provisional result":"Provisional result"):"";
  status.hidden=!status.textContent;
  // The pre-existing podium label must not claim an archived provisional result is a win.
  if(result.kind==="pending"&&state.view!=="today")q("hero-footnote").textContent=result.leaders.map(r=>r.name).join(" & ")+" · RESULT NOT FINAL";
  if(result.kind==="none"&&rows.length&&!all)q("hero-footnote").textContent="THE ARENA AWAITS A COMPETITIVE WIN";
  const yesterday=priorDay(state.data.today),prior=state.data.days[yesterday];
  const defending=prior?WorldData.champions(prior.overall,{view:"yesterday",date:yesterday,today:state.data.today,status:prior.roll_status||"legacy"}):null;
  defender.textContent=state.view==="today"&&defending?.kind==="final"?"Defending "+(defending.leaders.length>1?"champions: ":"champion: ")+defending.leaders.map(r=>r.name).join(" & "):"";
  defender.hidden=!defender.textContent;
  if(state.view!=="today"){clearBurst();return;}
  if(WorldData.transition(lastCelebration,result,state.view,!document.hidden)){lastCelebration=result.signature;celebrate();}
  else if(result.kind==="leading"&&!document.hidden)lastCelebration=result.signature;
  else if(result.kind!=="leading")clearBurst();
 }
 document.addEventListener("scoreboard:render",renderWorld);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)clearBurst();else renderWorld();});
 motion.addEventListener?.("change",()=>{if(motion.matches)clearBurst();});
 refreshWorld();if(state.data)renderWorld();
 setInterval(()=>{if(!document.hidden)refreshWorld();},15000);
})();
