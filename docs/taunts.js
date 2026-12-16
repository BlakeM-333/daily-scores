"use strict";
window.Taunts=(()=>{
 const hero="74950f186eaeb0c5110b82d3";
 // Stable IDs allow several variants per target type. Null actor means league-wide.
 const catalog=[
  {id:"speech",label:"Text Taunt",scope:"both",actor:null},
  {id:"delivery",label:"Special Delivery",scope:"one",actor:hero,file:"delivery.webp"},
  {id:"double",label:"Double Trouble",scope:"all",actor:hero,file:"double.webp"}
 ];
 function choices(actor,target){
  const scope=target==="all"?"all":"one";
  return catalog.filter(t=>(!t.actor||t.actor===actor)&&(t.scope==="both"||t.scope===scope));
 }
 const clock=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"});
 const today=()=>clock.format(new Date());
 let development=false,client,log=[],ready=false,version=0,busy=false,day=today(),shown="",timer;
 const modal=node("dialog","taunt-modal"),body=node("div"),open=node("button","taunt-open","Champion Taunts");
 modal.setAttribute("aria-label","Champion taunts");
 open.setAttribute("aria-haspopup","dialog");
 open.setAttribute("aria-label","Champion taunts");
 function button(label,fn,cls=""){const b=node("button",cls,label);b.type="button";b.onclick=fn;return b}
 const close=button("×",()=>modal.close(),"taunt-close");
 close.setAttribute("aria-label","Close taunts");
 modal.append(close,body);
 body.className="taunt-body";
 const icon=node("span","taunt-icon");icon.setAttribute("aria-hidden","true");open.prepend(icon);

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
  const cast=node("div","taunt-cast");
  cast.append(avatar(name(e.actor),"","podium"));
  const targets=node("div","taunt-targets");
  for(const key of e.target==="all"?Object.keys(state.data.profiles).filter(k=>k!==e.actor):[e.target])
    targets.append(avatar(name(key),name(key)));
  cast.append(targets);frame.append(cast);

  return frame;
 }
 const stage=node("div","taunt-stage");
 function stop(){clearTimeout(timer);stage.replaceChildren()}
 function show(){
  open.hidden=state.view!=="today"||!state.data;
  if(open.hidden||state.data.today!==day||!ready){stop();return}
  const leaders=visibleDay().overall.filter(r=>r.place===1).map(r=>r.profile_key);
  const list=log.filter(e=>e.day===day&&e.speech&&leaders.includes(e.actor));
  const id=list.map(e=>e.sent).join();
  if(id===shown)return;
  shown=id;stop();
  if(!list.length||modal.open||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const play=()=>{const e=list.pop();if(!e)return stop();
   stage.replaceChildren(scene(e),button("Skip",stop));
   timer=setTimeout(play,5000)};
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
   row.append(node("small",null,e.day+" · −"+e.cost+" pt"+(e.cost===1?"":"s")+" · "+(e.cost===2?"Both":e.gesture?"Gesture":"Text Taunt")),
    node("div",null,name(e.actor)+" → "+name(e.target)));
   if(e.day===day&&e.speech)row.append(node("p",null,e.speech));
   if(e.speech&&e.day===day)row.append(button("Replay",()=>{body.replaceChildren(scene(e),button("Back",()=>studio()))}));
   list.append(row);
  }
  return list;
 }
 function studio(practice=false,edit=null){
  const tools=node("details","taunt-tools");
  tools.append(node("summary",null,"Development tools"),button("Test with sample scores",()=>studio(true)));
  const key=practice?hero:questIdentity?.key;
  const rows=practice?Object.keys(state.data.profiles).sort((a,b)=>Number(b===hero)-Number(a===hero)).map((k,i)=>({profile_key:k,name:name(k),points:15-i,place:i+1})):visibleDay().overall;
  const me=rows.find(r=>r.profile_key===key);
  const mine=practice?[]:events(key);
  const canTalk=!mine.some(e=>e.speech);
  body.replaceChildren(node("h2",null,practice?"Taunt test":"Champion taunts"));
  const leader=rows.find(r=>r.place===1);
  const banner=node("div","taunt-leader"),info=node("div");
  const leaders=rows.filter(r=>r.place===1);
  if(leader)banner.append(avatar(leader.name,""));
  info.append(node("small",null,practice?"Sample scores":leaders.length>1?"Tied for first":"Current leader"),
   node("strong",null,leaders.map(r=>r.name).join(" & ")||"Awaiting scores"));
  banner.append(info,node("span",null,practice?"Free":"Cost 1 pt"));
  body.append(banner,node("p","taunt-rule",practice?"Practice only. No points will be spent.":"First place can send one Text Taunt per day. Messages expire at midnight Central."));
  const footer=()=>body.append(node("small","taunt-soon","Animations in development"),history(),...(development?[tools]:[]));
  if(!practice){
   const reason=!ready?"History unavailable. Reopen to retry.":!key?"":state.data.today!==day||questIdentity.day!==day?"Waiting for today’s standings.":me?.place!==1?"Take first place to send a taunt.":!canTalk?"You’ve used today’s Text Taunt.":me.points<1?"You need at least one point.":"";
   if(reason||!key){
    if(reason)body.append(node("p","taunt-status",reason));
    if(!key)body.append(button("Sign in with Discord",()=>{modal.close();q("roll-login").click()},"taunt-buy"));
    footer();return;
   }
  }else body.append(button("Exit test",()=>studio()));
  const target=node("select"),kind=node("select"),input=node("input"),summary=node("div","taunt-total"),preview=node("div");
  function field(label,control){
   const container=node("label","taunt-field",label);
   control.setAttribute("aria-label",label);container.append(control);return container;
  }
  for(const k of ["all",...Object.keys(state.data.profiles).filter(k=>k!==key)])target.add(new Option(name(k),k));
  if(edit)target.value=edit.target;
  function populate(){
   kind.replaceChildren(new Option("Choose a taunt…","",true,true));
   const upcoming=node("optgroup");upcoming.label="Animations · In development";
   for(const t of choices(key,target.value)){
    const opt=new Option(t.label,t.id);
    if(t.file){opt.disabled=true;upcoming.append(opt)}
    else kind.add(opt);
   }
   if(!upcoming.children.length)upcoming.append(new Option("Character animations","pending"));
   upcoming.disabled=true;kind.append(upcoming);
  }
  populate();
  if(edit){kind.value="speech";input.value=edit.speech}
  const message=field("Message",input);
  input.placeholder="Write your taunt";input.maxLength=40;
  const count=node("small","taunt-count");
  const action=button(practice?"Show test taunt":"Review taunt",review,"taunt-buy");
  const draft=()=>({actor:key,target:target.value,speech:input.value.trim(),gesture:false,cost:1,day});
  const result=RollView.project(rows.map(r=>r===me?{...r,points:r.points-1}:r),new Map()).find(r=>r.profile_key===key);
  summary.append(node("span",null,"Points  "+me.points+" → "+result.points),node("span",null,"Rank  #1 → #"+result.place));
  function update(){
   preview.replaceChildren();
   count.textContent=input.value.length+" / 40";
   const selected=kind.value==="speech";
   message.hidden=count.hidden=summary.hidden=!selected;
   action.disabled=!selected||!input.value.trim()||busy;
  }
  function review(){
   if(action.disabled||kind.value!=="speech"||!input.value.trim())return;
   const e=draft();
   if(practice){preview.replaceChildren(scene(e));preview.scrollIntoView({block:"nearest"});return}
   body.replaceChildren(node("h2",null,"Confirm taunt"),scene(e),summary,
    node("p",null,"This deduction lasts until midnight Central and cannot be undone."),
    button("Edit",()=>studio(false,e)),button("Spend "+e.cost+" point"+(e.cost===1?"":"s"),async()=>{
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

  target.onchange=()=>{populate();update()};
  kind.onchange=input.oninput=update;
  body.append(field("Target",target),field("Taunt",kind),

   message,count,summary,action,preview);
  if(!practice)footer();
  update();if(edit)input.focus();
 }
 function connect(c,preview=false){
  development=preview;
  client=c;document.body.append(modal);
  const actions=node("div","taunt-actions"),roll=q("daily-roll-action");
  roll.before(actions);actions.append(roll,open);document.body.append(stage);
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
 function awards(key){return key&&key===questIdentity?.key?TauntAwards.earned(key,state.data,log):[]}
 return {connect,adjust,awards};
})();
