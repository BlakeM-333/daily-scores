"use strict";
(()=>{
 const preview=location.origin==="https://blakem-333.github.io"&&location.pathname==="/daily-scores-preview/";
 if(!preview)return;
 const root=document.getElementById("roll-account"), status=document.getElementById("roll-status"), identity=document.getElementById("roll-identity");
 const login=document.getElementById("roll-login"),logout=document.getElementById("roll-logout"),roll=document.getElementById("roll-submit"),refresh=document.getElementById("roll-refresh");
 root.hidden=false;
 if(!window.supabase){status.textContent="Authentication library unavailable. Leaderboard remains available.";return;}
 const client=window.supabase.createClient("https://jijnvzaxbxotjldxmzvh.supabase.co","sb_publishable_ErY0t_SJ46mB_593Y01HCA_I0s927DU",{auth:{flowType:"pkce",storageKey:"daily-scores-dev-auth",persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 let generation=0,busy=false;
 async function sync(){
   const version=++generation;roll.hidden=true;refresh.hidden=true;identity.replaceChildren();
   const {data,error}=await client.auth.getSession();if(version!==generation)return;
   if(error){status.textContent="Could not restore session. Sign in again.";login.hidden=false;logout.hidden=true;return;}
   login.hidden=!!data.session;logout.hidden=!data.session;
   if(!data.session){status.textContent="Sign in to link your existing player.";return;}
   status.textContent="Checking player eligibility…";
   const result=await client.rpc("daily_roll_status");if(version!==generation)return;
   refresh.hidden=false;
   if(result.error){status.textContent="Account verification unavailable. Try refreshing status.";return;}
   const row=result.data?.[0];
   if(!row){status.textContent="Signed in, but this account is not an approved league player.";return;}
   let name=state.data?.profiles?.[row.profile_key]?.name||state.data?.all_time?.find(x=>x.profile_key===row.profile_key)?.name;
   if(!name){try{const response=await fetch("data.json",{cache:"no-store"});if(response.ok){const scores=await response.json();name=scores.profiles?.[row.profile_key]?.name||scores.all_time?.find(x=>x.profile_key===row.profile_key)?.name;}}catch{}}
   if(version!==generation)return;
   if(name){identity.append(avatar(name,name+" portrait","portrait"),node("strong",null,name));}else{identity.append(node("strong",null,"Verified league player"));}
   status.textContent=row.value==null?"Verified · "+row.game_date+" · Your test roll is available.":"Verified · "+row.game_date+" · Your saved roll: "+row.value+" / 420";
   roll.hidden=row.value!=null;roll.disabled=busy;
 }
 login.onclick=async()=>{login.disabled=true;try{const {error}=await client.auth.signInWithOAuth({provider:"discord",options:{redirectTo:location.origin+"/daily-scores-preview/"}});if(error)throw error;}catch{status.textContent="Discord sign-in could not start. Try again.";login.disabled=false;}};
 logout.onclick=async()=>{if(busy)return;logout.disabled=true;try{const {error}=await client.auth.signOut({scope:"local"});if(error)throw error;await sync();}catch{status.textContent="Sign-out failed. Try again.";}finally{logout.disabled=false;login.disabled=false;}};
 refresh.onclick=()=>sync().catch(()=>{status.textContent="Unable to refresh account status.";});
 roll.onclick=async()=>{if(busy)return;busy=true;roll.disabled=true;logout.disabled=true;status.textContent="Recording your test roll…";try{const {data,error}=await client.rpc("submit_daily_roll");if(error||!data?.length)throw Error("Roll unavailable");await sync();}catch{status.textContent="Roll request could not be confirmed. Refresh status before retrying."; }finally{busy=false;roll.disabled=false;logout.disabled=false;}};
 client.auth.onAuthStateChange(()=>{setTimeout(()=>sync().catch(()=>{status.textContent="Account service unavailable.";}),0);});
 sync().catch(()=>{status.textContent="Account service unavailable.";});
})();
