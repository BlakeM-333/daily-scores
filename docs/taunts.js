"use strict";
window.Taunts=(()=>{
 const hero="74950f186eaeb0c5110b82d3";
 const clips={[hero]:{one:["Special Delivery","delivery.webp"],all:["Double Trouble","double.webp"]}};
 const clock=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"});
 const today=()=>clock.format(new Date());
 let client,log=[],ready=false,version=0,busy=false,day=today(),shown="",timer;
 const modal=node("dialog","taunt-modal"),body=node("div"),open=node("button","taunt-open","✦ Champion taunts");
 modal.setAttribute("aria-label","Champion taunts");
 function button(label,fn,cls=""){const b=node("button",cls,label);b.type="button";b.onclick=fn;return b}
 modal.append(button("Close ×",()=>modal.close(),"taunt-close"),body);
 const name=k=>k==="all"?"Everyone":state.data.profiles[k]?.name||"Adventurer";
 const events=(k,d=day)=>log.filter(e=>e.actor===k&&e.day===d);
 function adjust(data,d){
  if(!ready||!log.some(e=>e.day===d))return data;
  const rows=data.overall.map(r=>{
   const gross=r.gross??r.points;
   const cost=events(r.profile_key,d).reduce((n,e)=>n+e.cost,0);
   return {...r,gross,points:gross-Math.max(cost,gross-r.points)};
  });
  return {...data,overall:RollView.project(rows,new Map())};
 }
 function scene(e){
  const frame=node("section","taunt-scene");
  frame.append(node("strong",null,name(e.actor)+" → "+name(e.target)));
  if(e.speech)frame.append(node("blockquote",null,e.speech));
  const cast=node("div","taunt-cast"),clip=e.gesture&&clips[e.actor]?.[e.target==="all"?"all":"one"];
  if(clip&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
   const img=node("img","taunt-film");img.alt=clip[0];img.src=clip[1]+"?play="+Date.now();
   img.onerror=()=>img.replaceWith(avatar(name(e.actor),"","podium"));cast.append(img);
  }else cast.append(avatar(name(e.actor),"","podium"));
  const targets=node("div","taunt-targets");
  for(const key of e.target==="all"?Object.keys(state.data.profiles).filter(k=>k!==e.actor):[e.target])
    targets.append(avatar(name(key),name(key)));
  cast.append(targets);frame.append(cast);
  if(clip)frame.append(node("b",null,clip[0]));
  return frame;
 }
 const stage=node("div","taunt-stage");
 function stop(){clearTimeout(timer);stage.replaceChildren()}
 function show(){
  open.hidden=state.view!=="today"||!state.data;
  if(open.hidden||state.data.today!==day||!ready){stop();return}
  const leaders=visibleDay().overall.filter(r=>r.place===1).map(r=>r.profile_key);
  const list=log.filter(e=>e.day===day&&leaders.includes(e.actor));
  const id=list.map(e=>e.sent).join();
  if(id===shown)return;
  shown=id;stop();
  if(!list.length||modal.open||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const play=()=>{const e=list.pop();if(!e)return stop();
   stage.replaceChildren(scene(e),button("Skip",stop));
   timer=setTimeout(play,e.gesture?6500:4000)};
  play();
 }
 function accept(rows){
  if(!Array.isArray(rows))throw Error();
  const changed=!ready||JSON.stringify(log)!==JSON.stringify(rows);
  log=rows;ready=true;
  if(changed&&state.data)render();
 }
 async function refresh(){
  const id=++version;
  try{
   const r=await client.rpc("taunt_log");
   if(id!==version)return;
   if(r.error)throw Error();
   accept(r.data);
  }catch{if(id===version){ready=false;stop()}}
 }
 function history(){
  const list=node("details");list.append(node("summary",null,"Taunt history · "+log.length));
  if(!log.length)list.append(node("p",null,"No taunts yet."));
  for(const e of log){
   const row=node("article");
   row.append(node("small",null,e.day+" · −"+e.cost+" pt"+(e.cost===1?"":"s")+" · "+(e.cost===2?"Both":e.gesture?"Gesture":"Speech")),
    node("div",null,name(e.actor)+" → "+name(e.target)));
   if(e.day===day&&e.speech)row.append(node("p",null,e.speech));
   if(e.gesture||e.day===day)row.append(button("Replay",()=>{body.replaceChildren(scene(e),button("Back",()=>studio()))}));
   list.append(row);
  }
  return list;
 }
 function studio(practice=false){
  const key=practice?hero:questIdentity?.key;
  const rows=practice?Object.keys(state.data.profiles).sort((a,b)=>Number(b===hero)-Number(a===hero)).map((k,i)=>({profile_key:k,name:name(k),points:15-i,place:i+1})):visibleDay().overall;
  const me=rows.find(r=>r.profile_key===key);
  const mine=practice?[]:events(key);
  const canTalk=!mine.some(e=>e.speech),canMove=!!clips[key]&&!mine.some(e=>e.gesture);
  body.replaceChildren(node("h2",null,practice?"Free rehearsal":"Champion taunts"),
    node("p",null,practice?"Sample standings · No points spent":"First place only · 1 point per effect, once each per Central day. Points stay spent even if you lose first."));
  if(!practice){
   body.append(button("Try a free rehearsal",()=>studio(true)),history());
   const reason=!ready?"History unavailable. Reopen to retry.":!key?"Sign in with Discord to spend points.":state.data.today!==day||questIdentity.day!==day?"Waiting for today’s standings.":me?.place!==1?"Take first place to taunt.":me.points<1?"You need at least one point.":!canTalk&&!canMove?"No more effects available today.":"";
   if(reason){body.append(node("p",null,reason));if(!key)body.append(button("Sign in with Discord",()=>{modal.close();q("roll-login").click()}));return}
   if(!clips[key])body.append(node("small",null,"Your gesture is still in development. Speech is available."));
  }else body.append(button("Back to live standings",()=>studio()));
  const target=node("select"),input=node("input"),options=node("div","taunt-options"),summary=node("div"),preview=node("div");
  target.setAttribute("aria-label","Target");
  for(const k of ["all",...Object.keys(state.data.profiles).filter(k=>k!==key)])target.add(new Option(name(k),k));
  input.placeholder="Your message · 40 characters";input.setAttribute("aria-label","Speech");input.maxLength=40;
  const talk=node("input"),move=node("input");
  for(const [box,label,allowed] of [[talk,"Speech",canTalk],[move,"Gesture",canMove]]){
   box.type="checkbox";box.disabled=!allowed;
   const line=node("label");line.append(box,label);options.append(line);
  }
  move.checked=canMove;talk.checked=!canMove;
  const action=button("",review,"taunt-buy"),play=button("Preview",()=>preview.replaceChildren(scene(draft())));
  const draft=()=>({actor:key,target:target.value,speech:talk.checked?input.value.trim():null,gesture:move.checked,cost:+talk.checked + +move.checked,day});
  function update(){
   const e=draft();preview.replaceChildren();input.hidden=!talk.checked;
   const result=RollView.project(rows.map(r=>r===me?{...r,points:r.points-e.cost}:r),new Map()).find(r=>r.profile_key===key);
   summary.textContent=me.points+" → "+result.points+" pts   ·   #1 → #"+result.place;
   play.disabled=!e.cost||talk.checked&&!e.speech;
   action.disabled=play.disabled||e.cost>me.points||busy;
   action.textContent=practice?"Play rehearsal":"Review −"+e.cost+" pt"+(e.cost===1?"":"s");
  }
  function review(){
   const e=draft();
   if(practice){preview.replaceChildren(scene(e));return}
   body.replaceChildren(node("h2",null,"Confirm taunt"),scene(e),summary,
    node("p",null,"This deduction lasts until midnight Central and cannot be undone."),
    button("Cancel",()=>studio()),button("Spend "+e.cost+" point"+(e.cost===1?"":"s"),async()=>{
     if(busy||key!==questIdentity?.key||e.day!==today())return studio();
     busy=true;version++;body.replaceChildren(node("p",null,"Checking first place…"));
     try{
      const r=await client.rpc("buy_taunt",{p_day:e.day,p_target:e.target,p_speech:e.speech,p_gesture:e.gesture,p_points:me.points});
      if(r.error)throw Error();
      accept(r.data);
      body.replaceChildren(node("h2",null,"Taunt sent"),scene(e),button("Back",()=>studio()));
     }catch{
      await refresh();
      body.replaceChildren(node("p",null,"Couldn’t confirm. Check history and refresh the standings before retrying."),button("View history",()=>studio()));
     }finally{busy=false}
    },"taunt-buy"));
  }
  for(const el of [input,target,talk,move])el.oninput=update;
  body.append(node("h3",null,"Choose your target"),target,options,input,summary,play,action,preview);update();
 }
 function connect(c){
  client=c;document.body.append(modal);
  document.querySelector(".arena-actions").append(open,stage);
  open.onclick=async()=>{if(busy)return;stop();body.replaceChildren(node("p",null,"Loading…"));modal.showModal();await refresh();studio()};
  document.addEventListener("scoreboard:render",show);
  function reset(){
   if(day===today())return;
   day=today();log=[];ready=false;version++;stop();modal.close();body.replaceChildren();refresh();
  }
  setInterval(reset,1000);
  document.addEventListener("visibilitychange",()=>{reset();if(!document.hidden&&!busy)refresh()});
  setInterval(()=>{if(!document.hidden&&!busy)refresh()},30000);
  show();refresh();
 }
 return {connect,adjust};
})();
