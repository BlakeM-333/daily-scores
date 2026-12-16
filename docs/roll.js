"use strict";
(async()=>{
const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
let config=null;
if(location.origin==="https://blakem-333.github.io"&&location.pathname==="/daily-scores/"){
 try{const response=await fetch("roll-config.json",{cache:"no-store"});if(response.ok)config=await response.json();}catch{}
}
const environment=RollConfig.resolve(location.origin,location.pathname,config,today);
if(!environment)return;
const preview=environment.preview;
const el=id=>document.getElementById(id),root=el("roll-account"),status=el("roll-status"),identity=el("roll-identity"),login=el("roll-login"),logout=el("roll-logout"),roll=el("roll-submit"),refresh=el("roll-refresh"),replay=el("roll-replay"),practice=el("roll-practice");
const dialog=el("dice-dialog"),stage=el("dice-stage"),solid=el("dice-solid"),number=el("dice-number"),result=el("dice-result"),detail=el("dice-detail"),go=el("dice-go"),one=el("dice-one"),max=el("dice-max"),close=el("dice-close"),sparks=el("dice-sparks");
root.hidden=false;el("roll-board").hidden=false;const action=el("daily-roll-action"),modalLogin=el("dice-login");function viewChanged(){action.hidden=state.view!=="today";}document.addEventListener("scoreboard:render",viewChanged);viewChanged();const menu=el("roll-menu"),toolsPanel=el("dice-tools"),boardPanel=el("dice-standings");
toolsPanel.hidden=!preview;if(!preview){el("roll-board").querySelector(".panel-note").textContent="Daily Roll breaks equal-point ties only.";}
let signedIn=false;let client=null,generation=0,busy=false,animating=false,mode="practice",saved=null,eligible=false,boardGeneration=0,lastDay="";
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"});
function dayAt(ms){const p=Object.fromEntries(fmt.formatToParts(ms).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day;}
function nextMidnight(ms){const day=dayAt(ms);let lo=ms,hi=ms+27*3600000;while(hi-lo>1000){const mid=Math.floor((hi+lo)/2);if(dayAt(mid)===day)lo=mid;else hi=mid;}return hi;}
let midnight=nextMidnight(Date.now());
let liveRequest=null,liveLast=0,liveFailures=0;
function refreshLive(force=false){
 const day=dayAt(Date.now());
 if(!environment.live||!client||document.hidden||!RollView.current(state.data,state.view,day))return Promise.resolve();
 if(liveRequest)return liveRequest;
 if(Date.now()-liveLast<(force?5000:Math.min(900000,60000*2**liveFailures)))return Promise.resolve();
 liveLast=Date.now();
 liveRequest=(async()=>{
   let values=liveRollView?.day===day?new Map(liveRollView.values):new Map();
   let status="provisional";
   try{
     const r=await client.rpc("daily_roll_results",{p_date:day});
     if(r.error)throw r.error;
     const next=RollView.parse(r.data,day);
     // A recorded roll is immutable. A partial or conflicting feed is not a successful refresh.
     const exported=state.data?.roll_history?.[day]?.rolls||{};
     for(const [key,value] of [...Object.entries(exported),...values])if(next.get(key)!==value)throw Error("Incomplete or conflicting roll feed");
     values=next;liveFailures=0;
   }catch{status="unavailable";liveFailures=Math.min(4,liveFailures+1);}
   if(day!==dayAt(Date.now())||state.data?.today!==day||state.data?.days[day]?.roll_status==="final")return;
   const old=liveRollView;liveRollView={day,values,status};
   const changed=!old||old.day!==day||old.status!==status||old.values.size!==values.size||[...values].some(([k,v])=>old.values.get(k)!==v);
   if(changed&&state.view==="today")render();
 })().finally(()=>{liveRequest=null;});
 return liveRequest;
}
document.addEventListener("scoreboard:render",()=>{refreshLive();});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshLive(true);});

function tick(){const now=Date.now(),day=dayAt(now);if(day!==lastDay){lastDay=day;midnight=nextMidnight(now);if(client){generation++;eligible=false;saved=null;roll.hidden=false;replay.hidden=true;liveLast=0;liveFailures=0;safeSync().then(()=>{if(dialog.open&&!animating&&!busy&&mode!=="practice")configure(saved!==null?"replay":eligible?"daily":"guest");});if(dialog.open)loadBoard();refreshLive(true);load();}}const secs=Math.max(0,Math.ceil((midnight-now)/1000));el("roll-countdown").textContent="Next roll in "+[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(x=>String(x).padStart(2,"0")).join(":")+" · Central Time";}
function randomRoll(){const a=new Uint16Array(1);do{crypto.getRandomValues(a);}while(a[0]>=65520);return 1+a[0]%420;}
function getName(key,data=state.data){return data?.profiles?.[key]?.name||data?.all_time?.find(x=>x.profile_key===key)?.name;}
async function scores(){if(state.data)return state.data;try{const r=await fetch("data.json",{cache:"no-store"});return r.ok?await r.json():null;}catch{return null;}}
async function loadBoard(){if(!client)return;const version=++boardGeneration,day=dayAt(Date.now()),target=el("roll-board-list");el("roll-board-date").textContent=day;try{const [r,data]=await Promise.all([client.rpc("daily_roll_results",{p_date:day}),scores()]);if(version!==boardGeneration)return;if(r.error)throw r.error;target.replaceChildren();const rows=(r.data||[]).sort((a,b)=>b.value-a.value);if(!rows.length){target.append(node("p","empty","No adventurers have rolled today."));return;}rows.forEach((r,i)=>{const place=1+rows.filter(x=>x.value>r.value).length;const name=getName(r.profile_key,data)||"League player";const line=node("div","roll-board-row");line.append(node("span","roll-place","#"+place),avatar(name,"","portrait"),node("strong",null,name),node("span",r.value===420?"roll-gold":r.value===1?"roll-red":"",r.value+" / 420"));target.append(line);});}catch{if(version===boardGeneration)target.replaceChildren(node("p","empty","Roll standings unavailable. Try again shortly."));}}
async function sync(){if(!client||busy)return;const version=++generation;eligible=false;saved=null;roll.hidden=false;roll.textContent="⚄ Roll for 420";replay.hidden=true;refresh.hidden=true;identity.replaceChildren(node("strong",null,"Adventurer"));const {data,error}=await client.auth.getSession();if(version!==generation)return;if(error){setQuestIdentity(null);status.textContent="Could not restore session. Sign in again.";login.hidden=false;logout.hidden=true;menu.hidden=false;return;}signedIn=!!data.session;login.hidden=signedIn;logout.hidden=!signedIn;menu.hidden=!data.session;if(!data.session){setQuestIdentity(null);status.textContent="Sign in to link your existing player.";return;}status.textContent="Checking player eligibility…";const r=await client.rpc("daily_roll_status");if(version!==generation)return;refresh.hidden=false;if(r.error){setQuestIdentity(null);status.textContent="Account verification unavailable. Refresh status.";return;}const row=r.data?.[0];if(!row){setQuestIdentity(null);status.textContent="Signed in, but this account is not an approved league player.";return;}const dataScores=await scores();if(version!==generation)return;const name=getName(row.profile_key,dataScores);if(name)identity.replaceChildren(avatar(name,name+" portrait","portrait"),node("strong",null,name));else identity.replaceChildren(node("strong",null,"Verified league player"));eligible=true;saved=row.value==null?null:row.value;setQuestIdentity(row.profile_key,name,saved,row.game_date);status.textContent="Verified · "+row.game_date+(saved===null?" · Your roll is available.":" · Your saved roll: "+saved+" / 420");roll.hidden=saved!==null;replay.hidden=saved===null;replay.textContent="⚄ Roll: "+saved;roll.disabled=busy;}
function safeSync(){return sync().catch(()=>{setQuestIdentity(null);status.textContent="Account service unavailable.";});}
// An actual twenty-face icosahedron, projected and depth-sorted as it rotates.
const phi=(1+Math.sqrt(5))/2,vertices=[];for(const a of [-1,1])for(const b of [-phi,phi])vertices.push([0,a,b],[a,b,0],[b,0,a]);const faces=[];const dist=(a,b)=>a.reduce((s,x,i)=>s+(x-b[i])**2,0);for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if([dist(vertices[i],vertices[j]),dist(vertices[j],vertices[k]),dist(vertices[k],vertices[i])].every(d=>Math.abs(d-4)<.001))faces.push([i,j,k]);
const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 240 240");solid.append(svg);
function draw(ax,ay,az){const v=vertices.map(([x,y,z])=>{let Y=y*Math.cos(ax)-z*Math.sin(ax),Z=y*Math.sin(ax)+z*Math.cos(ax);let X=x*Math.cos(ay)+Z*Math.sin(ay);Z=-x*Math.sin(ay)+Z*Math.cos(ay);return [X*Math.cos(az)-Y*Math.sin(az),X*Math.sin(az)+Y*Math.cos(az),Z];});const polys=faces.map(f=>({p:f.map(i=>v[i]),z:f.reduce((s,i)=>s+v[i][2],0)/3})).sort((a,b)=>a.z-b.z);svg.replaceChildren();for(const f of polys){const poly=document.createElementNS(ns,"polygon");poly.setAttribute("points",f.p.map(([x,y,z])=>{const scale=65/(1-z/8);return (120+x*scale)+","+(120+y*scale);}).join(" "));poly.setAttribute("fill","hsl("+(stage.dataset.effect==="max"?42:stage.dataset.effect==="one"?350:215)+" 38% "+(25+Math.max(0,f.z)*19)+"%)");poly.setAttribute("stroke",stage.dataset.effect==="one"?"#e58c82":"#e5c17a");poly.setAttribute("stroke-width","1.4");svg.append(poly);}}
draw(.24,.45,.1);
function lock(on){animating=on;[go,one,max,close,practice,el("dice-return")].forEach(b=>b.disabled=on);dialog.setAttribute("aria-busy",String(on));}
function reset(){stage.dataset.effect="";stage.classList.remove("dice-land");sparks.replaceChildren();number.textContent="?";result.textContent="Your fate awaits";detail.textContent="";draw(.24,.45,.1);}
function configure(which){el("dice-concurrency").hidden=!preview||!eligible;el("dice-concurrency").textContent=saved===null?"Test first roll concurrency (records today’s roll)":"Test saved roll concurrency";el("dice-concurrency-result").textContent="";mode=which;reset();el("dice-mode").textContent=which==="practice"?"PRACTICE · NOT RECORDED":which==="replay"?"TODAY'S SAVED ROLL":which==="daily"?(preview?"DAILY TEST ROLL":"DAILY ROLL"):"DAILY ROLL";el("dice-note").textContent=which==="practice"?"Practice results never enter the database or standings.":which==="replay"?"Replaying does not create another roll.":which==="daily"?(preview?"One recorded development roll per Central Time day.":"One recorded roll per Central Time day."):"Sign in with an approved Discord account to record a roll.";go.textContent=which==="replay"?"Replay animation":which==="practice"?"Practice roll":"Roll dice";go.hidden=which==="guest";modalLogin.hidden=which!=="guest"||signedIn||!client;el("dice-return").hidden=which!=="practice";if(which==="replay"&&saved!==null){reveal(saved);stage.classList.remove("dice-land");sparks.replaceChildren();}if(which==="guest"){result.textContent="The arena awaits";detail.textContent=signedIn?"This account is not verified for rolling.":"Sign in to record your daily roll.";}}
function open(which){if(busy||animating)return;menu.open=false;toolsPanel.open=false;boardPanel.open=false;configure(which);dialog.showModal();loadBoard();}
function reveal(value){stage.dataset.effect=value===420?"max":value===1?"one":"";draw(.24,.45,.1);number.textContent=value;result.textContent=value===420?"BLAZE OF GLORY":value===1?"NATURAL DISASTER":value>=400?"EXCEPTIONAL ROLL":"YOUR FATE IS SEALED";detail.textContent=value+" / 420"+(mode==="practice"?" · Practice only":mode==="replay"?" · Saved result":(preview?" · Recorded test roll":" · Recorded daily roll"));stage.classList.add("dice-land");if(value===420&&!reduced()){for(let i=0;i<28;i++){const s=node("span","dice-spark",i%2?"✦":"✧");const a=i*2.39996,r=80+i%7*13;s.style.setProperty("--dx",Math.cos(a)*r+"px");s.style.setProperty("--dy",Math.sin(a)*r+"px");sparks.append(s);}}}
function animate(value){return new Promise(resolve=>{if(reduced()){reveal(value);resolve();return;}let start=null;const duration=1600;function frame(t){if(start===null)start=t;const p=Math.min(1,(t-start)/duration),ease=1-(1-p)**3;draw(.24+ease*12.56,.45+ease*18.85,.1+ease*6.28);number.textContent=p<.9?String(1+Math.floor(Math.random()*420)):"…";if(p<1)requestAnimationFrame(frame);else{reveal(value);resolve();}}requestAnimationFrame(frame);});}
async function play(forced){if(animating||busy)return;reset();lock(true);try{let value;if(mode==="practice")value=forced??randomRoll();else if(mode==="replay"){if(saved===null)throw Error("No saved roll");value=saved;}else{if(!eligible||saved!==null||!client)throw Error("Roll unavailable");busy=true;logout.disabled=true;result.textContent="Recording your roll…";const r=await client.rpc("submit_daily_roll");if(r.error||!r.data?.length)throw Error("Roll unconfirmed");value=r.data[0].value;saved=value;Fortune.refresh(true);roll.hidden=true;replay.hidden=false;replay.textContent="⚄ Roll: "+value;go.hidden=true;status.textContent="Recorded · "+r.data[0].game_date+" · "+value+" / 420";}if(!Number.isInteger(value)||value<1||value>420)throw Error("Invalid result");await animate(value);}catch{result.textContent="Roll could not be confirmed";detail.textContent=mode==="daily"?"Close and refresh status before retrying.":"Please try again.";if(mode==="daily")go.hidden=true;}finally{busy=false;logout.disabled=false;lock(false);if(mode==="daily"){await safeSync();loadBoard();if(liveRequest)await liveRequest;liveLast=0;await refreshLive(true);if(saved!==null&&dialog.open){mode="replay";go.textContent="Replay animation";go.hidden=false;el("dice-mode").textContent="TODAY’S SAVED ROLL";el("dice-note").textContent="Replaying does not create another roll.";}}}}
function practicePlay(value){if(!preview||busy||animating)return;configure("practice");toolsPanel.open=false;boardPanel.open=false;dialog.scrollTop=0;go.focus({preventScroll:true});play(value);}
el("dice-return").onclick=()=>{if(!animating&&!busy){toolsPanel.open=false;configure(saved!==null?"replay":eligible?"daily":"guest");}};
el("dice-concurrency").onclick=async()=>{
 if(!preview||busy||animating||!eligible||!client)return;
 const button=el("dice-concurrency"),out=el("dice-concurrency-result"),day=dayAt(Date.now()),expected=saved;
 // Confirm first-time recording and avoid crossing the midnight boundary.
 if(midnight-Date.now()<60000){out.textContent="Try again after the next daily roll.";return;}
 if(expected===null&&!confirm("This records your actual development roll for today. Continue?"))return;
 button.disabled=true;busy=true;logout.disabled=true;lock(true);out.textContent="Checking five simultaneous requests…";
 try{
 const before=await client.rpc("daily_roll_status");
 if(before.error||before.data?.length!==1||before.data[0].game_date!==day||before.data[0].value!==expected)throw Error("Roll state changed");
 if(midnight-Date.now()<60000)throw Error("Midnight approaching");
 const checks=await Promise.all(Array.from({length:5},()=>client.rpc("submit_daily_roll")));
 const records=checks.map(x=>{if(x.error||x.data?.length!==1)throw Error("Request failed");return x.data[0];});
 const first=records[0];
 if(!Number.isInteger(first.value)||first.value<1||first.value>420||!first.rolled_at||records.some(r=>r.game_date!==day||r.value!==first.value||r.rolled_at!==first.rolled_at)||(expected!==null&&first.value!==expected))throw Error("Mismatch");
 const after=await client.rpc("daily_roll_status");
 if(after.error||after.data?.length!==1||after.data[0].game_date!==day||after.data[0].value!==first.value)throw Error("Readback failed");
 out.textContent="PASS — "+(expected===null?"First roll":"Saved roll")+" "+first.value+"; five identical responses and matching database readback.";
 }catch{out.textContent="REVIEW — Concurrent requests could not be verified.";}
 finally{busy=false;button.disabled=false;logout.disabled=false;lock(false);await safeSync();if(saved!==null){mode="replay";reveal(saved);go.textContent="Replay animation";go.hidden=false;button.textContent="Test saved roll concurrency";}liveLast=0;refreshLive(true);loadBoard();}
};
practice.onclick=()=>practicePlay();roll.onclick=()=>open(eligible?"daily":"guest");replay.onclick=()=>open("replay");go.onclick=()=>play();one.onclick=()=>practicePlay(1);max.onclick=()=>practicePlay(420);close.onclick=()=>{if(!animating)dialog.close();};dialog.addEventListener("cancel",e=>{if(animating)e.preventDefault();});
if(window.supabase){client=window.supabase.createClient(environment.url,environment.key,{auth:{flowType:"pkce",storageKey:environment.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});Fortune.connect(client);if(preview)window.Taunts?.connect(client);login.onclick=modalLogin.onclick=async()=>{login.disabled=modalLogin.disabled=true;try{const {error}=await client.auth.signInWithOAuth({provider:"discord",options:{redirectTo:environment.redirect}});if(error)throw error;}catch{status.textContent="Discord sign-in could not start. Try again.";if(dialog.open)detail.textContent="Discord sign-in could not start. Try again.";login.disabled=modalLogin.disabled=false;}};logout.onclick=async()=>{if(busy)return;logout.disabled=true;try{const {error}=await client.auth.signOut({scope:"local"});if(error)throw error;await safeSync();}catch{status.textContent="Sign-out failed. Try again.";}finally{logout.disabled=false;login.disabled=false;modalLogin.disabled=false;menu.open=false;}};refresh.onclick=()=>{safeSync();loadBoard();};client.auth.onAuthStateChange(()=>setTimeout(safeSync,0));setInterval(()=>{if(!document.hidden){if(dialog.open&&boardPanel.open)loadBoard();refreshLive();}},60000);setInterval(()=>{if(!document.hidden&&signedIn&&!dialog.open&&!menu.open)safeSync();},120000);}else{menu.hidden=false;status.textContent="Authentication unavailable. Practice remains available.";el("roll-board-list").textContent="Roll standings unavailable.";}
tick();setInterval(tick,1000);
})();
