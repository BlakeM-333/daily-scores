"use strict";
window.Taunts=(()=>{
 const chicken="d45242a7ccd6dc47ee58eba1";
 const hero="74950f186eaeb0c5110b82d3";
 // Stable IDs allow several variants per target type. Null actor means league-wide.
 const catalog=[
  {id:"speech",label:"Text Taunt",scope:"both",actor:null},
  {id:"chicken",label:"Chicken Taunt · 1 pt",scope:"both",actor:chicken},
  {id:"both",label:"Chicken + Text · 2 pts",scope:"both",actor:chicken},
  {id:"delivery",label:"Special Delivery",scope:"one",actor:hero,file:"delivery.webp"},
  {id:"double",label:"Double Trouble",scope:"all",actor:hero,file:"double.webp"}
 ];
 function choices(actor,target){
  const scope=target==="all"?"all":"one";
  return catalog.filter(t=>(!t.actor||t.actor===actor)&&(t.scope==="both"||t.scope===scope));
 }
 const clock=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"});
 const today=()=>clock.format(new Date());
 let development=false,client,log=[],ready=false,version=0,busy=false,day=today(),shown="";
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
  if(e.gesture&&e.actor===chicken){
   const crop=node("div","chicken-window");
   const play=()=>{
    const film=node("img","chicken-film");
    film.alt="bettergod performing the Chicken Taunt";
    film.onerror=()=>crop.replaceChildren(node("span",null,"Animation unavailable"));
    film.src="chicken.gif?play="+Date.now();
    crop.replaceChildren(film);
   };
   if(matchMedia("(prefers-reduced-motion: reduce)").matches)crop.append(button("Play Chicken Taunt",play));
   else play();
   cast.append(crop);
  }else cast.append(avatar(name(e.actor),"","podium"));
  const targets=node("div","taunt-targets");
  for(const key of e.target==="all"?Object.keys(state.data.profiles).filter(k=>k!==e.actor):[e.target])
    targets.append(avatar(name(key),name(key)));
  cast.append(targets);frame.append(cast);

  return frame;
 }
 const frames=[[50,0],[100,1],[150,2],[200,3],[250,4],[300,5],[400,6],[450,7],[500,8],[550,9],[600,10],[650,11],[730,12],[750,13],[780,14],[800,15],[830,16],[850,17],[880,18],[900,19],[930,20],[950,21],[980,22],[1000,23],[1030,24],[1130,18],[1230,25],[1350,26],[1380,27],[1400,28],[1430,29],[1450,30],[1480,31],[1500,32],[1600,26],[1700,25],[1830,18],[1850,33],[1880,34],[1900,35],[1930,36],[1950,37],[1980,38],[2080,18],[2180,25],[2300,26],[2330,27],[2350,28],[2380,29],[2400,30],[2430,31],[2450,32],[2550,26],[2650,25],[2780,18],[2800,33],[2830,34],[2850,35],[2880,36],[2900,37],[2930,38],[3030,18],[3130,25],[3250,26],[3280,27],[3300,28],[3330,29],[3350,30],[3380,31],[3550,32],[3600,39],[3650,40],[3700,41],[3750,42],[3800,43],[3850,44],[3900,45],[3950,46],[4000,47],[4050,48],[4100,49],[4150,50],[4200,51],[4250,52],[4300,53],[4350,6],[4400,5],[4450,4],[4500,3],[4550,2],[4600,1],[4750,0],[4800,54]];
 const atlas=new Image();
 let active=null;
 function stop(){

  if(!active)return;
  cancelAnimationFrame(active.raf);
  active.figure?.classList.remove("performing");
  active.canvas.remove();active.bubble.remove();active=null;
 }
 function locate(actor){
  return Array.from(q("podium").querySelectorAll(".champion-figure")).find(el=>el.dataset.actor===actor);
 }
 function perform(e,next=stop){
  stop();
  if(!locate(e.actor))return next();
  const canvas=node("canvas","podium-gesture"),bubble=node("div","podium-speech",e.speech||"");
  canvas.width=190;canvas.height=266;canvas.setAttribute("aria-hidden","true");
  bubble.setAttribute("role","status");
  if(e.target!=="all")bubble.prepend(node("strong",null,"@"+name(e.target)+" "));
  const play=active={canvas,bubble};
  const dance=e.gesture&&e.actor===chicken;
  let start,last=-1;
  function tick(now){
   if(active!==play)return;
   const figure=locate(e.actor);
   if(!figure||state.view!=="today"||modal.open)return stop();
   start??=now;
   const t=now-start;
   if(t>=(dance?4800:5000))return next();
   if(play.figure!==figure){
    play.figure=figure;
    if(dance){figure.append(canvas);figure.classList.add("performing")}
    if(e.speech)document.body.append(bubble);
   }
   const rect=figure.getBoundingClientRect(),unit=Math.min(rect.width,rect.height)/220;
   if(dance){
    const idx=frames.find(([end])=>end>t)[1];
    if(idx!==last){
     const ctx=canvas.getContext("2d");
     ctx.clearRect(0,0,190,266);
     ctx.drawImage(atlas,idx%10*190,Math.floor(idx/10)*266,190,266,0,0,190,266);
     last=idx;
    }
    canvas.style.width=190*unit+"px";
    canvas.style.bottom=3*unit+"px";
   }
   if(e.speech){
    const center=rect.left+rect.width/2;
    const x=Math.max(8,Math.min(innerWidth-bubble.offsetWidth-8,center-bubble.offsetWidth/2));
    bubble.style.left=x+"px";
    bubble.style.setProperty("--tail",center-x+"px");
    bubble.style.top=rect.bottom-unit*(dance?270:220)-bubble.offsetHeight-8+"px";
   }
   play.raf=requestAnimationFrame(tick);
  }
  if(!dance)return tick(performance.now());
  if(!atlas.src)atlas.src="chicken-atlas.webp";
  atlas.decode().then(()=>tick(performance.now())).catch(()=>{
   if(active===play&&e.demo){
    atlas.removeAttribute("src");
    q("champions-title").querySelector("button").textContent="Retry Chicken Taunt";
   }
   if(active===play)e.speech?perform({...e,gesture:false},next):next();
  });
 }
 modal.addEventListener("close",show);
 function show(){
  open.hidden=state.view!=="today"||!state.data;
  if(demoMode)return;
  if(open.hidden||state.data.today!==day||!ready){stop();return}
  const leaders=visibleDay().overall.filter(r=>r.place===1).map(r=>r.profile_key);
  const list=[];
  for(const e of log.filter(e=>e.day===day&&(e.speech||e.gesture)&&leaders.includes(e.actor))){
   const prior=list.find(t=>t.actor===e.actor&&t.target===e.target);
   if(prior){prior.gesture||=e.gesture;prior.speech||=e.speech;prior.sent+=":"+e.sent}
   else list.push({...e});
  }
  const id=list.map(e=>e.sent).join();
  if(id===shown||modal.open)return;
  shown=id;stop();
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const play=()=>list.length?perform(list.pop(),play):stop();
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
  }catch{if(id===version){ready=false;if(!demoMode)stop()}}
 }
 function history(){
  const list=node("details");list.append(node("summary",null,"Taunt history · "+log.length));
  if(!log.length)list.append(node("p",null,"No taunts yet."));
  for(const e of log){
   const row=node("article");
   row.append(node("small",null,e.day+" · −"+e.cost+" pt"+(e.cost===1?"":"s")+" · "+(e.cost===2?"Chicken + Text":e.gesture?"Chicken Taunt":"Text Taunt")),
    node("div",null,name(e.actor)+" → "+name(e.target)));
   if(e.day===day&&e.speech)row.append(node("p",null,e.speech));
   if(e.gesture||(e.speech&&e.day===day))row.append(button("Replay",()=>{body.replaceChildren(scene(e),button("Back",()=>studio()))}));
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
  const canDance=key===chicken&&!mine.some(e=>e.gesture);
  body.replaceChildren(node("h2",null,practice?"Taunt test":"Champion taunts"));
  const leader=rows.find(r=>r.place===1);
  const banner=node("div","taunt-leader"),info=node("div");
  const leaders=rows.filter(r=>r.place===1);
  if(leader)banner.append(avatar(leader.name,""));
  info.append(node("small",null,practice?"Sample scores":leaders.length>1?"Tied for first":"Current leader"),
   node("strong",null,leaders.map(r=>r.name).join(" & ")||"Awaiting scores"));
  const badge=node("span",null,practice?"Free":"Cost 1 pt");
  banner.append(info,badge);
  body.append(banner,node("p","taunt-rule",practice?"Practice only. No points will be spent.":key===chicken?"First place only. Text and Chicken cost 1 point each, once per day. Both use the same target.": "First place can send one Text Taunt per day. Messages expire at midnight Central."));
  const footer=()=>body.append(node("small","taunt-soon","More gestures in development"),history(),...(development?[tools]:[]));
  if(!practice){
   const reason=!ready?"History unavailable. Reopen to retry.":!key?"":state.data.today!==day||questIdentity.day!==day?"Waiting for today’s standings.":me?.place!==1?"Take first place to send a taunt.":!canTalk&&!canDance?"You’ve used today’s available taunts.":me.points<1?"You need at least one point.":"";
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
  if(mine.length){target.value=mine[0].target;target.disabled=true}
  function populate(){
   kind.replaceChildren(new Option("Choose a taunt…","",true,true));
   const upcoming=node("optgroup");upcoming.label="Animations · In development";
   for(const t of choices(key,target.value)){
    if(t.id==="speech"&&!canTalk||t.id==="chicken"&&!canDance||t.id==="both"&&(!canTalk||!canDance))continue;
    const opt=new Option(t.label,t.id);
    if(t.id==="both"&&me.points<2)opt.disabled=true;
    if(t.file){opt.disabled=true;upcoming.append(opt)}
    else kind.add(opt);
   }
   if(!upcoming.children.length)upcoming.append(new Option("Character animations","pending"));
   upcoming.disabled=true;kind.append(upcoming);
  }
  populate();
  if(edit){kind.value=edit.gesture?(edit.speech?"both":"chicken"):"speech";input.value=edit.speech||""}
  const message=field("Message",input);
  input.placeholder="Write your taunt";input.maxLength=40;
  const count=node("small","taunt-count");
  const action=button(practice?"Show test taunt":"Review taunt",review,"taunt-buy");
  const draft=()=>({actor:key,target:target.value,speech:kind.value==="chicken"?null:input.value.trim(),gesture:["chicken","both"].includes(kind.value),cost:kind.value==="both"?2:1,day});
  function update(){
   preview.replaceChildren();
   const e=draft(),selected=["speech","chicken","both"].includes(kind.value);
   count.textContent=input.value.length+" / 40";
   message.hidden=count.hidden=!selected||e.speech===null;
   summary.hidden=!selected;
   if(!practice)badge.textContent=e.cost===2?"Cost 2 pts":"Cost 1 pt";
   const result=RollView.project(rows.map(r=>r===me?{...r,points:r.points-e.cost}:r),new Map()).find(r=>r.profile_key===key);
   summary.replaceChildren(node("span",null,"Points  "+me.points+" → "+result.points),node("span",null,"Rank  #1 → #"+result.place));
   action.disabled=!selected||e.cost>me.points||e.speech===""||busy||(e.gesture&&!canDance)||(e.speech!==null&&!canTalk);
  }
  function review(){
   update();
   if(action.disabled)return;
   const e=draft();
   if(practice){preview.replaceChildren(scene(e));preview.scrollIntoView({block:"nearest"});return}
   body.replaceChildren(node("h2",null,"Confirm taunt"),scene(e),summary,
    node("p",null,(e.gesture?"Chicken Taunt · ":"")+"This deduction lasts until midnight Central and cannot be undone."),
    button("Edit",()=>studio(false,e)),button("Spend "+e.cost+" point"+(e.cost===1?"":"s"),async()=>{
     if(busy||key!==questIdentity?.key||e.day!==today())return studio();
     busy=true;version++;body.replaceChildren(node("p",null,"Checking first place…"));
     try{
      const r=await client.rpc("buy_taunt",{p_day:e.day,p_target:e.target,p_speech:e.speech,p_gesture:e.gesture,p_points:me.points});
      if(r.error)throw Error();
      accept(r.data);
      body.replaceChildren(node("h2",null,"Taunt sent"),button("Return to podium",()=>modal.close()),button("Back",()=>studio()));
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
 // The development demo is a visual preview only. It needs no session or taunt log.
 const demoMode=location.pathname==="/daily-scores-preview/"&&new URLSearchParams(location.search).get("podiumDemo")==="chicken";
 if(demoMode){
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const demo=button("▶ Play Chicken Taunt",startDemo,"taunt-open");
  let started=false;
  function startDemo(){
   if(!locate(chicken)||modal.open||document.hidden||state.view!=="today")return;
   started=true;
   demo.textContent="↻ Replay Chicken Taunt";
   perform({actor:chicken,target:"all",gesture:true,demo:true});
  }
  function syncDemo(){
   if(state.view!=="today"){stop();return}
   if(!locate(chicken))return;
   q("champions-title").replaceChildren(demo);
   if(!started&&!motion.matches)startDemo();
  }
  document.addEventListener("scoreboard:render",syncDemo);
  document.addEventListener("visibilitychange",syncDemo);
  if(state.data)syncDemo();
 }
 function connect(c,preview=false){
  development=preview;
  client=c;document.body.append(modal);
  const actions=node("div","taunt-actions"),roll=q("daily-roll-action");
  roll.before(actions);actions.append(roll,open);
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
