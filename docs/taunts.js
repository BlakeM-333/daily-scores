"use strict";
window.Taunts=(()=>{
 const chicken="d45242a7ccd6dc47ee58eba1";
 const turkey="22adae45a088922f9730f7e0";
 const art=new Image();
 function loadTurkey(){
  if(!art.src)art.src="turkey-v3.webp";
  return art.decode();
 }
 const hero="74950f186eaeb0c5110b82d3";
 const deliverySheet=new Image();
 const deliveryFrames=[[450,0],[500,1],[550,2],[600,3],[650,4],[700,5],[750,6],[800,7],[850,8],[900,9],[950,10],[1000,11],[1050,12],[1100,13],[1150,14],[1350,15],[1550,16],[1850,17],[2050,18],[2100,19],[2150,20],[2200,21],[2250,22],[2300,23],[2350,24],[2400,23],[2450,22],[2500,21],[2550,20],[2600,19],[2650,24],[2700,25],[2750,26],[2800,27],[2850,28],[2900,29],[2950,30],[3000,31],[3050,32],[3150,33],[3250,34],[3300,35],[3350,36],[3400,37],[3450,38],[3500,39],[3550,40],[3600,41],[4650,42],[4750,34],[4850,33],[5000,32],[5100,31],[5150,43],[5200,44],[5250,45],[5300,46],[5350,47],[5400,48],[5450,7],[5500,8],[5550,49],[5600,50],[5650,51],[5700,52],[5750,53],[5800,54],[6150,0]];
 function loadDelivery(){
  if(!deliverySheet.src)deliverySheet.src="delivery-v6.webp";
  return deliverySheet.decode();
 }
 function paintDelivery(canvas,t,lift=.8){
  const ctx=canvas.getContext("2d"),frame=deliveryFrames.find(([end])=>end>t)[1];
  ctx.clearRect(0,0,240,259);
  const draw=i=>ctx.drawImage(deliverySheet,i%8*240,Math.floor(i/8)*259,240,259,0,0,240,259);
  if(frame<33||frame>42)return draw(frame);
  // Keep the boots and legs from the half squat. Pivot the reveal at the belt.
  const reach=frame>=35;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0,174);ctx.lineTo(145,164);ctx.lineTo(166,176);ctx.lineTo(179,186);ctx.lineTo(188,201);ctx.lineTo(240,201);ctx.lineTo(240,259);ctx.lineTo(0,259);ctx.clip();
  draw(32);
  ctx.restore();
  ctx.save();
  ctx.translate(120,170);
  ctx.rotate(reach?-.36*lift:-.065);
  ctx.translate(-133,reach?-193:-184);
  ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(240,0);ctx.lineTo(240,189);ctx.lineTo(189,reach?189:184);ctx.lineTo(168,reach?202:193);ctx.lineTo(124,217);ctx.lineTo(112,191);ctx.lineTo(87,205);ctx.lineTo(67,225);ctx.lineTo(58,236);ctx.lineTo(0,226);ctx.clip();
  draw(frame);
  ctx.restore();
 }
 const gestures=new Map([
  [hero,{id:"delivery",scope:"one",title:"Special Delivery",combo:"Special Delivery + Text",width:240,height:259,size:200,bottom:7,duration:6150,load:loadDelivery,paint:paintDelivery}],
  [chicken,{id:"chicken",title:"Chicken Taunt",combo:"Chicken + Text",width:190,height:266,size:190,bottom:3,duration:4800,load:loadChicken,paint:paintChicken}],
  [turkey,{id:"turkey",title:"Stone Cold Turkey",combo:"Stone Cold Turkey + Text",width:720,height:800,size:276,bottom:-37,duration:4970,load:loadTurkey,paint:paintTurkey}]
 ]);

 // Stable IDs allow several variants per target type. Null actor means league-wide.
 const catalog=[
  {id:"speech",label:"Text Taunt",scope:"both",actor:null},
  ...Array.from(gestures,([actor,g])=>[
   {id:g.id,label:g.title+" · 1 pt",scope:g.scope||"both",actor},
   {id:"both",label:g.combo+" · 2 pts",scope:g.scope||"both",actor}
  ]).flat(),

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
// All holds, including idle, use one sheet. Anchors are the midpoint between
// the soles, so changing the reach of the arms never recenters the sprite.
const poses=[
 [182,302],[496,302],[807,302],[1118,302],[1432,302],
 [181,630],[496,630],[808,630],[1119,630],[1433,630],
 [180,957],[494,957],[803,957],[1116,957],[1431,957]
];
const beats=[
 [280,14],[490,0],[615,1],[745,2],[885,3],[1260,4],
 [1430,5],[1570,6],[1720,7],[1880,8],[2090,9],[2320,10],
 [2570,11],[2760,10],[3050,11],[3220,10],[3350,9],
 [3440,8],[3540,4],[3710,12],[4390,13],[4970,14]
];
function sparks(c,t,x,y,n,power){
 if(t<0||t>.8)return;
 c.save();c.globalAlpha=1-t/.8;
 for(let i=0;i<n;i++){
  const vx=Math.sin(i*14.7)*power,vy=-(.35+.65*(i%9)/8)*power;
  c.fillStyle=['#fff7dd','#ffc240','#fff'][i%3];
  c.fillRect(x+vx*t,y+vy*t+475*t*t,3+i%5,5+i%6);
 }
 c.restore();
}
function paintTurkey(canvas,ms){
 const c=canvas.getContext("2d");
 c.clearRect(0,0,720,800);
 const id=beats.find(([end])=>ms<end)?.[1]??14;
 const [x,y]=poses[id],h=id<5?302:317,k=1.84;
 c.drawImage(art,x-150,y-h,300,h+4,360-150*k,686-h*k,300*k,(h+4)*k);
 sparks(c,(ms-280)/1000,350,490,25,240);
 sparks(c,(ms-1430)/1000,360,162,54,340);
 if(ms>1880&&ms<3490)for(let i=0;i<7;i++)sparks(c,(ms-1880)/1000-i*.18,360,232,14,130);
 for(let side of [-1,1]){
  const t=(ms-3710)/1000;
  if(t>=0&&t<.65){
   c.save();c.translate(360+side*(207+369*t),268-560*t+1050*t*t);c.rotate(side*(12*t));
   c.fillStyle='#29233c';c.fillRect(-22,-38,44,76);
   c.fillStyle='#e7e3d4';c.fillRect(-19,-35,38,70);
   c.fillStyle='#c3372a';c.fillRect(-19,-14,38,28);
   c.fillStyle='#24233755';c.fillRect(10,-35,9,70);
   c.fillStyle='#fff9';c.fillRect(-14,-33,5,66);c.restore();
  }
 }
 sparks(c,(ms-4390)/1000,354,485,28,250);
}
 function scene(e){
  const frame=node("section","taunt-scene");
  frame.append(node("strong",null,name(e.actor)+" → "+name(e.target)));
  if(e.speech)frame.append(node("blockquote",null,e.speech));
  const cast=node("div","taunt-cast");
  const gesture=e.gesture&&gestures.get(e.actor);
  if(gesture){
   const crop=node("div","chicken-window");
   crop.style.aspectRatio=gesture.width+"/"+gesture.height;
   const play=()=>{
    const film=node("canvas","chicken-film");
    film.width=gesture.width;film.height=gesture.height;
    film.setAttribute("role","img");
    film.setAttribute("aria-label",name(e.actor)+" performing "+gesture.title);
    crop.replaceChildren(film);
    gesture.load().then(()=>{
     let start;
     function draw(now){
      if(!film.isConnected||!modal.open)return;
      start??=now;
      gesture.paint(film,Math.min(gesture.duration-1,now-start));
      film.dataset.ready="true";
      if(now-start<gesture.duration)requestAnimationFrame(draw);
     }
     requestAnimationFrame(draw);
    }).catch(()=>crop.replaceChildren(node("span",null,"Animation unavailable")));
   };
   if(matchMedia("(prefers-reduced-motion: reduce)").matches)crop.append(button("Play "+gesture.title,play));
   else play();
   cast.append(crop);
  }else cast.append(avatar(name(e.actor),"","podium"));
  const targets=node("div","taunt-targets");
  for(const key of e.target==="all"?Object.keys(state.data.profiles).filter(k=>k!==e.actor):[e.target])
    targets.append(avatar(name(key),name(key)));
  cast.append(targets);frame.append(cast);

  return frame;
 }
 // Hold the six clean wing poses. The old intervening frames threw feathers
 // across a fixed scene, which doesn't line up with a responsive podium.
 const frames=[
  [50,0],[100,1],[150,2],[200,3],[250,4],[300,5],[650,6],
  [880,18],[1030,38],[1130,18],[1230,25],
  [1350,26],[1500,32],[1600,26],[1700,25],
  [1830,18],[1980,38],[2080,18],[2180,25],
  [2300,26],[2450,32],[2550,26],[2650,25],
  [2780,18],[2930,38],[3030,18],[3130,25],
  [3250,26],[3780,32],[4350,6],
  [4400,5],[4450,4],[4500,3],[4550,2],[4600,1],[4750,0],[4800,54]
 ];
 const atlas=new Image();
 function loadChicken(){
  if(!atlas.src)atlas.src="chicken-atlas.webp";
  return atlas.decode();
 }
 function paintChicken(canvas,t){
  const ctx=canvas.getContext("2d");
  const idx=frames.find(([end])=>end>t)[1];
  ctx.clearRect(0,0,190,266);
  ctx.drawImage(atlas,idx%10*190,Math.floor(idx/10)*266,190,266,0,0,190,266);
  // A compact costume change, contained entirely inside the character bounds.
  const p=(t-(t<2000?400:3530))/500;
  if(p<=0||p>=1)return;
  const scale=Math.sin(Math.PI*p),turn=p*1.2;
  ctx.save();
  ctx.translate(95,142-22*p);
  ctx.globalAlpha=Math.min(1,scale*2);
  function puff(x,y,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  puff(0,0,58*scale,"#fff0cb");
  for(let i=0;i<9;i++){
   const a=i*2*Math.PI/9+turn,x=Math.cos(a)*52*scale,y=Math.sin(a)*68*scale;
   puff(x,y,29*scale,"#fff0cb");
   puff(x,y-5*scale,24*scale,"#ffce71");
  }
  for(let i=0;i<7;i++){
   const a=i*2*Math.PI/7+turn;
   ctx.save();ctx.translate(Math.cos(a)*(55+28*p),Math.sin(a)*(63+35*p));
   ctx.rotate(a+1.15);
   ctx.fillStyle="#fff5d8";ctx.beginPath();ctx.ellipse(0,0,11,4,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#cf8036";ctx.fillRect(-10,-1,15,2);ctx.restore();
  }
  ctx.restore();
 }
 let active=null;
 function stop(){

  if(!active)return;
  cancelAnimationFrame(active.raf);
  active.figure?.classList.remove("performing");
  active.reaction.remove();active.canvas.remove();active.bubble.remove();active=null;
 }
 function locate(actor){
  return Array.from(q("podium").querySelectorAll(".champion-figure")).find(el=>el.dataset.actor===actor);
 }
 function perform(e,next=stop){
  stop();
  if(!locate(e.actor))return next();
  const canvas=node("canvas","podium-gesture"),bubble=node("div","podium-speech",e.speech||"");
  const dance=e.gesture&&gestures.get(e.actor);
  if(dance){canvas.width=dance.width;canvas.height=dance.height;canvas.dataset.gesture=dance.id}
  canvas.setAttribute("aria-hidden","true");
  bubble.setAttribute("role","status");
  if(e.target!=="all")bubble.prepend(node("strong",null,"@"+name(e.target)+" "));
  const reaction=node("span",null,"!");
  reaction.setAttribute("aria-hidden","true");
  reaction.style.cssText="position:absolute;left:50%;transform:translateX(-50%);color:#ffdc72;text-shadow:0 2px 2px #251329,-1px -1px #251329;font:900 clamp(17px,4vw,32px) system-ui;pointer-events:none;z-index:5";
  const play=active={canvas,bubble,reaction};

  let start;
  function tick(now){
   if(active!==play)return;
   const figure=locate(e.actor);
   if(!figure||state.view!=="today"||modal.open)return stop();
   start??=now;
   const t=now-start;
   if(t>=(dance?dance.duration:5000))return next();
   if(play.figure!==figure){
    play.figure=figure;
    if(dance){figure.append(canvas);figure.classList.add("performing")}
    if(e.speech)document.body.append(bubble);
   }
   const rect=figure.getBoundingClientRect(),unit=Math.min(rect.width,rect.height)/220;
   if(dance){
    let lift;
    if(dance.scope==="one"){
     const target=locate(e.target);
     const dest=target?.getBoundingClientRect();
     // Scale the vertical gap to the sprite, independent of device width.
     if(dest&&unit>0)lift=Math.max(0,Math.min(1,1-(dest.bottom-rect.bottom)/(70*unit)));
     canvas.style.transform=dest&&dest.left+dest.width/2<rect.left+rect.width/2?"translateX(-50%) scaleX(-1)":"translateX(-50%)";
     if(target&&t>=3250&&t<4650){
      if(reaction.parentNode!==target)target.append(reaction);
      reaction.style.bottom=Math.min(dest.width,dest.height)+"px";
     }else reaction.remove();
    }
    dance.paint(canvas,t,lift);
    canvas.style.width=dance.size*unit+"px";
    canvas.style.bottom=dance.bottom*unit+"px";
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
  dance.load().then(()=>tick(performance.now())).catch(()=>{
   if(active===play&&e.demo){
    
    q("champions-title").querySelector("button").textContent="Retry "+dance.title;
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
 const hall=q("taunt-hall");
 function drawHall(){
  hall.hidden=state.view!=="all";
  if(hall.hidden){hall.open=false;return}
  if(!hall.open)return;
  const list=q("taunt-ranks"),status=q("taunt-tally");
  list.replaceChildren();
  if(!ready){
   status.textContent=client&&version===0?"Loading taunts…":"Taunt history unavailable. Refresh the scoreboard to retry.";
   return;
  }
  const players=new Map();
  function player(key,label){
   if(!players.has(key))players.set(key,{label:label||"Former player",total:0,gestures:0});
   return players.get(key);
  }
  for(const [key,p] of Object.entries(state.data.profiles||{}))player(key,p.name);
  for(const p of state.data.all_time)if(p.profile_key)player(p.profile_key,p.name);
  // Historic speech is redacted. Cost still includes the text component.
  for(const e of log){
   const p=player(e.actor);
   p.total+=Number(e.cost);
   if(e.gesture)p.gestures++;
  }
  const rows=[...players.values()].sort((a,b)=>b.total-a.total||a.label.localeCompare(b.label));
  status.textContent=log.length?"Lifetime taunts sent · Text + gesture counts as two.":"No taunts sent yet.";
  let rank=0;
  for(const [i,p] of rows.entries()){
   if(!i||rows[i-1].total!==p.total)rank=i+1;
   const row=node("li",rank===1&&p.total?"leader":null),info=node("div");
   info.append(node("strong",null,p.label),node("small",null,(p.total-p.gestures)+" text · "+p.gestures+(p.gestures===1?" gesture":" gestures")));
   row.append(node("span",null,p.total?"#"+rank:"–"),p.label==="Former player"?node("span",null,"⚔"):avatar(p.label,""),info,node("b",null,p.total));
   list.append(row);
  }
 }
 hall.addEventListener("toggle",drawHall);
 document.addEventListener("scoreboard:render",drawHall);
 if(state.data)drawHall();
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
  }catch{if(id===version){ready=false;drawHall();if(!demoMode)stop()}}
 }
 function history(){
  const list=node("details");list.append(node("summary",null,"Taunt history · "+log.length));
  if(!log.length)list.append(node("p",null,"No taunts yet."));
  for(const e of log){
   const row=node("article");
   row.append(node("small",null,e.day+" · −"+e.cost+" pt"+(e.cost===1?"":"s")+" · "+(e.cost===2?gestures.get(e.actor)?.combo||"Gesture + Text":e.gesture?gestures.get(e.actor)?.title||"Gesture":"Text Taunt")),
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
  const gesture=gestures.get(key);
  const canDance=!!gesture&&!mine.some(e=>e.gesture||(gesture.scope==="one"&&e.target==="all"));
  body.replaceChildren(node("h2",null,practice?"Taunt test":"Champion taunts"));
  const leader=rows.find(r=>r.place===1);
  const banner=node("div","taunt-leader"),info=node("div");
  const leaders=rows.filter(r=>r.place===1);
  if(leader)banner.append(avatar(leader.name,""));
  info.append(node("small",null,practice?"Sample scores":leaders.length>1?"Tied for first":"Current leader"),
   node("strong",null,leaders.map(r=>r.name).join(" & ")||"Awaiting scores"));
  const badge=node("span",null,practice?"Free":"Cost 1 pt");
  banner.append(info,badge);
  body.append(banner,node("p","taunt-rule",practice?"Practice only. No points will be spent.":gesture?.scope==="one"?"Choose one opponent for Special Delivery. Text and gesture cost 1 point each and share a target.":gesture?"First place only. Text and gesture cost 1 point each, once per day. Both use the same target.": "First place can send one Text Taunt per day. Messages expire at midnight Central."));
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
    if(t.id==="speech"&&!canTalk||t.id===gesture?.id&&!canDance||t.id==="both"&&(!canTalk||!canDance))continue;
    const opt=new Option(t.label,t.id);
    if(t.id==="both"&&me.points<2)opt.disabled=true;
    if(t.file){opt.disabled=true;upcoming.append(opt)}
    else kind.add(opt);
   }

   upcoming.disabled=true;if(upcoming.children.length)kind.append(upcoming);
  }
  populate();
  if(edit){kind.value=edit.gesture?(edit.speech?"both":gesture.id):"speech";input.value=edit.speech||""}
  const message=field("Message",input);
  input.placeholder="Write your taunt";input.maxLength=40;
  const count=node("small","taunt-count");
  const action=button(practice?"Show test taunt":"Review taunt",review,"taunt-buy");
  const draft=()=>({actor:key,target:target.value,speech:kind.value===gesture?.id?null:input.value.trim(),gesture:[gesture?.id,"both"].includes(kind.value),cost:kind.value==="both"?2:1,day});
  function update(){
   preview.replaceChildren();
   const e=draft(),selected=["speech",gesture?.id,"both"].includes(kind.value);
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
    node("p",null,(e.gesture?gesture.title+" · ":"")+"This deduction lasts until midnight Central and cannot be undone."),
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
 const demoId=location.pathname==="/daily-scores-preview/"&&new URLSearchParams(location.search).get("podiumDemo");
 const demoActor=Array.from(gestures).find(([,g])=>g.id===demoId)?.[0];
 const demoMode=!!demoActor;
 if(demoMode){
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const demo=button("▶ Play "+gestures.get(demoActor).title,startDemo,"taunt-open");
  let started=false;
  function startDemo(){
   if(!locate(demoActor)||modal.open||document.hidden||state.view!=="today")return;
   started=true;
   demo.textContent="↻ Replay "+gestures.get(demoActor).title;
   const opponents=Array.from(q("podium").querySelectorAll(".champion-figure")).map(f=>f.dataset.actor).filter(k=>k&&k!==demoActor);
   perform({actor:demoActor,target:demoActor===hero?opponents[0]:"all",gesture:true,demo:true});
  }
  function syncDemo(){
   if(state.view!=="today"){stop();return}
   if(!locate(demoActor))return;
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
   day=today();log=[];ready=false;version++;drawHall();stop();modal.close();body.replaceChildren();refresh();
  }
  setInterval(reset,1000);
  document.addEventListener("visibilitychange",()=>{reset();if(!document.hidden&&!busy)refresh()});
  setInterval(()=>{if(!document.hidden&&!busy)refresh()},30000);
  show();refresh();
 }
 function awards(key){return key&&key===questIdentity?.key?TauntAwards.earned(key,state.data,log):[]}
 return {connect,adjust,awards};
})();
