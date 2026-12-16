const fs=require('node:fs'),path=require('node:path');
const origin='https://blakem-333.github.io',base=origin+'/daily-scores-preview/',root=path.resolve(__dirname,'../docs');
const today='2026-12-13',yesterday='2026-12-12',key='a'.repeat(24),other='b'.repeat(24);
const games={wordle:'Wordle',maptap:'MapTap',krillion:'Krillion',minute_cryptic:'Minute Cryptic',draw_the_plot:'Draw the Plot',grey_is_odd:'Grey is Odd',daily_tens:'DailyTens',quizl:'Quizl',tightrope:'Tightrope',strands:'Strands'};
const p=(points,place,score='3/6',profile_key=key,name='DattBoxx')=>({points,place,score,profile_key,name});
const day={overall:[{name:'DattBoxx',profile_key:key,place:1,points:10,games:6,counted:4,roll:null},{name:'God',profile_key:other,place:2,points:3,games:2,counted:2,roll:null}],games:{wordle:[p(4,1)],maptap:[p(3,2)],krillion:[p(2,3)],minute_cryptic:[p(1,4)],draw_the_plot:[p(0,5)],grey_is_odd:[p(0,1)],daily_tens:[p(2,1,'5',other,'God')],quizl:[p(1,2,'6',other,'God')]},roll_status:'provisional'};
function fixture(){return {today,timezone:'America/Chicago',best_of:4,games,days:{[today]:structuredClone(day),[yesterday]:{...structuredClone(day),roll_status:'legacy'}},all_time:day.overall.map(r=>({...r,points:r.points*2,days:2,wins:r.place===1?1:0})),roll_launch:today,roll_history:{[today]:{status:'provisional',rolls:{}}}};}
async function mount(page,{signed=true,saved=null}={}){
 const data=fixture(),blocked=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-13T18:00:00Z')});
 await page.addInitScript(({key,today,signed,saved})=>{
  const qa=window.__qa={signed,saved,day:today,writes:0,fail:false,authEvents:[],rolls:{},rpcCalls:[]};
  const record=(day,value)=>({game_date:day,profile_key:key,value,rolled_at:day+'T18:00:00Z'});
  if(saved!==null)qa.rolls[today]=saved;
  window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:qa.signed?{user:{id:'synthetic-qa'}}:null},error:null}),onAuthStateChange:fn=>qa.authEvents.push(fn),signOut:async()=>{qa.signed=false;qa.authEvents.forEach(fn=>fn());return {error:null};},signInWithOAuth:async()=>{qa.signed=true;qa.authEvents.forEach(fn=>fn());return {error:null};}},rpc:async(name,args)=>{
   qa.rpcCalls.push(name);if(qa.fail)return {error:{message:'Synthetic outage'},data:null};
   if(name==='daily_roll_status')return {error:null,data:qa.signed?[record(qa.day,qa.rolls[qa.day]??null)]:[]};
   if(name==='fortune_history')return {data:qa.fortune??{count:0,rows:[]},error:null};
   if(name==='daily_roll_results')return {error:null,data:qa.rolls[args.p_date]===undefined?[]:[record(args.p_date,qa.rolls[args.p_date])]};
   if(name==='submit_daily_roll'&&qa.signed){qa.writes++;qa.rolls[qa.day]??=318;return {error:null,data:[record(qa.day,qa.rolls[qa.day])]};}
   return {error:{message:'Unexpected RPC'},data:null};
  }})};
 },{key,today,signed,saved});
 // ALL requests are intercepted. Even a coding mistake cannot reach any real backend.
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('supabase'))return route.fulfill({contentType:'application/javascript',body:'/* isolated synthetic auth already installed */'});
  if(u.origin!==origin||!u.pathname.startsWith('/daily-scores-preview/')){blocked.push(u.origin);return route.abort();}
  const rel=decodeURIComponent(u.pathname.slice('/daily-scores-preview/'.length))||'index.html';
  if(rel==='data.json')return route.fulfill({json:data});
  const file=path.resolve(root,rel);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
  return route.fulfill({path:file});
 });
 await page.goto(base);
 return {data,blocked,errors};
}
module.exports={mount,today,yesterday,key,other};
