"use strict";
// Presentation metadata only. The bot's published games and score rows remain authoritative.
// Never use names, aliases or this registry for authentication or roll authorization.
const LeagueRegistry=(()=>{
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const games=Object.freeze({
 wordle:{icon:"wordle",url:"https://www.nytimes.com/games/wordle/index.html"},
 maptap:{icon:"maptap",url:"https://maptap.gg/"},
 krillion:{icon:"krillion",url:"https://krillion.io/"},
 minute_cryptic:{icon:"minute_cryptic",url:"https://www.minutecryptic.com/"},
 draw_the_plot:{icon:"draw_the_plot",url:"https://drawtheplot.com/"},
 grey_is_odd:{icon:"grey_is_odd",url:"https://www.greyisodd.com/"},
 daily_tens:{icon:"daily_tens",url:"https://dailytens.com/"},
 quizl:{icon:"quizl",url:"https://quizl.io/"},
 tightrope:{icon:"tightrope",url:"https://www.britannica.com/quiz/tightrope"},
 strands:{icon:"strands",url:"https://www.nytimes.com/games/strands"},
 connections:{icon:"connections",url:"https://www.nytimes.com/games/connections"},
 nyt_midi:{icon:"nyt_midi",format:"svg",url:"https://www.nytimes.com/crosswords/game/midi"},
 geoguessr:{icon:"geoguessr",format:"svg",url:"https://www.geoguessr.com/daily-challenges"},
 kabloom:{icon:"kabloom",format:"svg",url:"https://kabloom.io/"},
 shrimply_countries:{icon:"shrimply_countries",format:"svg",url:"https://shrimply.andromeda-projects.com/"},
 paintswirl:{icon:"paintswirl",format:"svg",url:"https://paintswirl.com/"},
 nyt_mini:{icon:"nyt_mini",url:"https://www.nytimes.com/crosswords/game/mini"}
 });
 const characters=Object.freeze([
 {id:"dattboxx",name:"DattBoxx",aliases:[],art:"DattBoxx",role:"Box Rogue",color:"#b67b43",hair:false,beard:true,glasses:false,gear:"box"},
 {id:"bettergod",name:"bettergod",aliases:[],art:"bettergod",role:"Rogue",color:"#884d8a",hair:true,beard:true,glasses:true,gear:"dagger"},
 {id:"god",name:"God",aliases:[],art:"God",role:"Wizard",color:"#486dbb",hair:true,beard:false,glasses:false,gear:"staff"},
 {id:"badgerjahr",name:"badgerjahr",aliases:[],art:"badgerjahr",role:"Bardic Badger",color:"#9b5d87",hair:true,beard:true,glasses:true,gear:"lute"},
 {id:"bigturkey18",name:"BigTurkey18",aliases:["LukeBearLord"],art:"BigTurkey18",role:"Berserker",color:"#a85745",hair:true,beard:true,glasses:false,gear:"axe"}
 ].map(c=>Object.freeze({...c,aliases:Object.freeze(c.aliases),poses:Object.freeze({portrait:"assets/characters/"+c.art+"-portrait.png",podium:"assets/characters/"+c.art+"-podium.png"})})));
 const fallback=Object.freeze({role:"Adventurer",color:"#658995",hair:true,beard:false,glasses:false,gear:"sword",poses:Object.freeze({})});
 const byAlias=new Map();for(const c of characters)for(const name of [c.name,...c.aliases])byAlias.set(name.toLowerCase(),c);
 function character(name){return byAlias.get(String(name).toLowerCase())||fallback;}
 function characterArt(name,kind){const p=character(name).poses;return own(p,kind)?p[kind]:null;}
 function game(key,label){const m=own(games,key)?games[key]:null;return {key,label:label||key,icon:m?.icon?"assets/environment/"+m.icon+"."+(m.format||"png"):null,url:m?.url||null,registered:!!m};}
 function gameKeys(roster,extras=[]){return [...new Set([...Object.keys(roster||{}),...extras])];}
 function audit(roster,extras=[]){return gameKeys(roster,extras).map(key=>{const g=game(key,own(roster||{},key)?roster[key]:null);return {...g,missing:[...(!g.registered?["metadata"]:[]),...(!g.icon?["artwork"]:[]),...(!g.url?["play link"]:[])]};});}
 return Object.freeze({games,characters,character,characterArt,game,gameKeys,audit});
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LeagueRegistry;
